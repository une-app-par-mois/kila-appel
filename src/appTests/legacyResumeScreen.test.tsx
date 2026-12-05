// Ticket 111n, EX-44, EX-22, EX-20 (zone sensible) : écran « Reprendre ? » (maquette
// `reprendre-anciennes`, mot pour mot). La séquence du 111m (`resumeLegacy`) est imitée : seul
// l'écran est testé ici (états, boutons, retour, navigation, message du 111d). Données fictives.
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { seed } from '@/__fixtures__/seed';
import ResumeScreen from '@/app/reprendre-anciennes';
import Reprise from '@/app/reprise';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import type { LegacyResumeState, LegacyResumeUi } from '@/hooks/legacyResume';
import type { Outcome } from '@/hooks/restoreFlow';
import { resetLegacyResumeForTests } from '@/hooks/useLegacyResume';
import { offerUpgradeNotice, resetUpgradeNoticeForTests } from '@/hooks/useUpgradeNotice';

let mockDb: Db | null = null;
let mockResume: (ui: LegacyResumeUi) => Promise<Outcome> = async () => ({ kind: 'declined' });
const mockCalls = jest.fn();
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoFiles', () => ({ expoRestoreDeps: {} }));
jest.mock('@/hooks/legacyResume', () => ({
  resumeLegacy: (_deps: unknown, _db: unknown, ui: LegacyResumeUi) => {
    mockCalls();
    return mockResume(ui);
  },
}));

const Home = () => <Text>accueil fictif</Text>;
const routes = {
  _layout: RootStack,
  ...tabRoutes,
  '(tabs)/index': Home,
  'reprendre-anciennes': ResumeScreen,
  reprise: Reprise,
};
const NONE = { date: 0, fin: 0, invisible: 0 };
const notice = (counts = [65, 3, 112], draft = true) => ({
  summary: {
    members: counts[0] ?? 0,
    groups: counts[1] ?? 0,
    recordedSessions: counts[2] ?? 0,
    backupDate: null,
    legacy: { lastSession: '2026-10-15', corrections: { date: 2, fin: 1, invisible: 0 } },
  },
  draft: draft ? { groupName: null } : null,
});
type Notice = ReturnType<typeof notice>;

/** Séquence imitée : vérification, confirmation, recopie retenue par `gate`, puis `end`. */
const sequence = (n: Notice, end: Outcome | null, gate: Promise<void> = Promise.resolve()) => {
  const answers: boolean[] = [];
  mockResume = async (ui) => {
    ui.show({ step: 'verifying' });
    ui.show({ step: 'confirm', ...n, replaces: true } as LegacyResumeState);
    const yes = await ui.decide();
    answers.push(yes);
    if (!yes) return { kind: 'declined' };
    ui.show({ step: 'restoring', ...n, replaces: true } as LegacyResumeState);
    await gate;
    return end ?? { kind: 'show', state: { step: 'done', ...n } };
  };
  return answers;
};
const open = async () => {
  const router = await renderRouter(routes, { initialUrl: '/parametres' });
  await act(() => appRouter.push('/reprendre-anciennes'));
  return router;
};

beforeEach(async () => {
  resetUpgradeNoticeForTests();
  resetLegacyResumeForTests();
  mockCalls.mockClear();
  mockDb = await prepareDatabase(openNodeDb());
  await seed(mockDb);
});
afterEach(async () => {
  await mockDb?.close();
  mockDb = null;
});

describe('EX-44 écran « Reprendre ? » (ticket 111n)', () => {
  it('« Vérification des anciennes données… » tant que la copie est vérifiée', async () => {
    mockResume = () => new Promise(() => undefined);
    await open();
    expect(await screen.findByRole('header', { name: 'Reprendre ?' })).toBeTruthy();
    expect(screen.getByText('Vérification des anciennes données…')).toBeTruthy();
    expect(mockCalls).toHaveBeenCalledTimes(1);
  });

  it('EX-20 carte de la maquette, dans l’ordre, sans dernière séance', async () => {
    sequence(notice(), null);
    await open();
    const card = await screen.findByTestId('restore-summary');
    const texts = within(card)
      .getAllByText(/./)
      .map((node) => node.props.children)
      .filter((c) => typeof c === 'string' || Array.isArray(c));
    expect(within(card).getByText('Données de l’ancienne version')).toBeTruthy();
    for (const text of [
      '65 membres · 3 groupes · 112 séances',
      'Corrections qui seront faites : 2 dates invalides vidées, 1 fin d’inscription ramenée à son début.',
      'Le lieu et le nom de chaque séance n’ont pas été repris.',
      'Toutes les données actuelles de l’appareil seront remplacées par celles de l’ancienne version.',
      'L’appel en cours sera aussi remplacé.',
    ]) {
      expect(within(card).getByText(text)).toBeTruthy();
    }
    expect(within(card).getByText('remplacées')).toHaveStyle({ fontFamily: 'IBMPlexSans-Bold' });
    const save = within(card).getByText(
      'Faites d’abord une sauvegarde pour garder les appels faits depuis.',
    );
    expect(save).toHaveStyle({ fontSize: 14 });
    expect(within(card).queryByText(/Dernière séance/)).toBeNull();
    // La phrase de la sauvegarde vient après celle de l'appel en cours.
    const flat = JSON.stringify(texts);
    expect(flat.indexOf('L’appel en cours')).toBeLessThan(flat.indexOf('Faites d’abord'));
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Remplacer mes données' })).toBeEnabled();
  });

  it('sans appel en cours : pas de phrase de l’appel, la phrase de la sauvegarde reste', async () => {
    sequence(notice(undefined, false), null);
    await open();
    await screen.findByTestId('restore-summary');
    expect(screen.queryByText(/L’appel en cours/)).toBeNull();
    expect(
      screen.getByText('Faites d’abord une sauvegarde pour garder les appels faits depuis.'),
    ).toBeTruthy();
  });

  it('Annuler : « non » rendu, retour à Paramètres', async () => {
    const answers = sequence(notice(), null);
    const router = await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
    expect(answers).toEqual([false]);
  });

  it('retour pendant la confirmation : « non » rendu, retour à Paramètres', async () => {
    const answers = sequence(notice(), null);
    const router = await open();
    await screen.findByTestId('restore-summary');
    await act(() => appRouter.back());
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
    await waitFor(() => expect(answers).toEqual([false]));
  });

  it('retour pendant la vérification : retour à Paramètres, puis « non » à la confirmation', async () => {
    let verified: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (verified = resolve));
    const answers: boolean[] = [];
    mockResume = async (ui) => {
      ui.show({ step: 'verifying' });
      await gate;
      ui.show({ step: 'confirm', ...notice(), replaces: true } as LegacyResumeState);
      answers.push(await ui.decide());
      return { kind: 'declined' };
    };
    const router = await open();
    await screen.findByText('Vérification des anciennes données…');
    await fireEvent.press(screen.getByLabelText('Retour'));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
    verified();
    await waitFor(() => expect(answers).toEqual([false]));
  });

  it('pendant la recopie : boutons désactivés, pas de flèche, retour sans effet', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    sequence(notice(), null, gate);
    const router = await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Remplacer mes données' })).toBeDisabled(),
    );
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
    expect(screen.queryByLabelText('Retour')).toBeNull();
    await act(() => appRouter.back());
    expect(router.getPathname()).toBe('/reprendre-anciennes');
    release();
    await waitFor(() => expect(router.getPathname()).toBe('/reprise'));
  });

  const FAILED: Outcome = { kind: 'show', state: { step: 'failed' } };
  it.each([
    ['refus sans attente', () => (mockResume = async () => FAILED)],
    ['échec après la confirmation', () => sequence(notice(), FAILED)],
  ])('%s : carte d’échec unique, seul bouton Annuler vers Paramètres', async (cause, arrange) => {
    arrange();
    const router = await open();
    if (cause.startsWith('échec')) {
      await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    }
    expect(
      await screen.findByText('Les anciennes données n’ont pas pu être reprises'),
    ).toBeTruthy();
    expect(screen.getByText('Rien n’a été modifié.')).toBeTruthy();
    expect(screen.queryByTestId('restore-summary')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Annuler' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Remplacer mes données' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
  });

  it('séquence qui rejette (jamais attendu) : la même carte d’échec', async () => {
    mockResume = async () => {
      throw new Error('imprévu');
    };
    await open();
    expect(
      await screen.findByText('Les anciennes données n’ont pas pu être reprises'),
    ).toBeTruthy();
  });

  it('EX-44 réussite : « Vos données ont été reprises », puis Continuer mène à l’accueil', async () => {
    sequence(notice(), null);
    const router = await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    expect(
      await screen.findByRole('header', { name: 'Vos données ont été reprises' }),
    ).toBeTruthy();
    expect(
      await screen.findByText(
        'Corrections faites : 2 dates invalides vidées, 1 fin d’inscription ramenée à son début.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(screen.getByText('accueil fictif')).toBeTruthy();
    // Retour impossible vers la confirmation : la pile a été vidée.
    const stack = router.getRouterState()?.routes[0]?.state?.routes.map((r) => r.name);
    expect(stack).toEqual(['(tabs)']);
  });

  it('message indépendant de celui du démarrage : celui-ci reste à proposer', async () => {
    sequence(notice(), null);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    await screen.findByRole('header', { name: 'Vos données ont été reprises' });
    const summary = { counts: { members: 1 }, corrections: NONE } as never;
    expect(offerUpgradeNotice({ status: 'done', summary } as never)).toBe(true);
  });

  // Décision du porteur du 2026-12-05 (contradiction sur D4) : toujours le message, zéros compris.
  it('ancienne base vide : le message, avec les comptes à 0', async () => {
    await mockDb?.close();
    mockDb = await prepareDatabase(openNodeDb());
    sequence(notice([0, 0, 0]), null);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    expect(
      await screen.findByRole('header', { name: 'Vos données ont été reprises' }),
    ).toBeTruthy();
    expect(await screen.findByText('0 membre · 0 groupe · 0 séance')).toBeTruthy();
  });
});
