// Ticket 111n, EX-44, EX-20 (zone sensible ; revue de sécurité du 2026-12-05) : courses de l'écran
// « Reprendre ? ». Réouverture pendant qu'une séquence quittée tient encore le verrou ; retour
// juste après « Remplacer mes données », avant l'état `restoring` ; état `rejected`. La séquence
// du 111m est imitée. Données fictives.
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import ResumeScreen from '@/app/reprendre-anciennes';
import Reprise from '@/app/reprise';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import type { LegacyResumeState, LegacyResumeUi } from '@/hooks/legacyResume';
import type { Outcome } from '@/hooks/restoreFlow';
import { resetLegacyResumeForTests } from '@/hooks/useLegacyResume';
import { resetUpgradeNoticeForTests } from '@/hooks/useUpgradeNotice';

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
const NOTICE = {
  summary: {
    members: 2,
    groups: 1,
    recordedSessions: 3,
    backupDate: null,
    legacy: { lastSession: null, corrections: { date: 0, fin: 0, invisible: 0 } },
  },
  draft: null,
};
const CONFIRM = { step: 'confirm', ...NOTICE, replaces: true } as LegacyResumeState;
const RESTORING = { step: 'restoring', ...NOTICE, replaces: true } as LegacyResumeState;
const FAILED_CARD = 'Les anciennes données n’ont pas pu être reprises';
const gate = () => {
  let open: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => (open = resolve));
  return { wait, open };
};

beforeEach(async () => {
  resetUpgradeNoticeForTests();
  resetLegacyResumeForTests();
  mockCalls.mockClear();
  mockDb = await prepareDatabase(openNodeDb());
});
afterEach(async () => {
  await mockDb?.close();
  mockDb = null;
});

describe('EX-44 « Reprendre ? » : courses (ticket 111n)', () => {
  it('retour pendant la vérification puis réouverture : « Vérification… », jamais l’échec', async () => {
    const verified = gate();
    const answers: boolean[] = [];
    mockResume = async (ui) => {
      ui.show({ step: 'verifying' });
      // Seule la première séquence est retenue : elle tient le verrou du 111m.
      if (mockCalls.mock.calls.length === 1) await verified.wait;
      ui.show(CONFIRM);
      answers.push(await ui.decide());
      return { kind: 'declined' };
    };
    const router = await renderRouter(routes, { initialUrl: '/parametres' });
    await act(() => appRouter.push('/reprendre-anciennes'));
    await screen.findByText('Vérification des anciennes données…');
    await fireEvent.press(screen.getByLabelText('Retour'));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
    await act(() => appRouter.push('/reprendre-anciennes'));
    await act(async () => undefined);
    expect(screen.getByText('Vérification des anciennes données…')).toBeTruthy();
    expect(screen.queryByText(FAILED_CARD)).toBeNull();
    expect(mockCalls).toHaveBeenCalledTimes(1);
    verified.open();
    expect(await screen.findByRole('button', { name: 'Remplacer mes données' })).toBeTruthy();
    expect(mockCalls).toHaveBeenCalledTimes(2);
    expect(answers).toEqual([false]);
  });

  it('retour juste après « Remplacer mes données », avant la recopie : sans effet', async () => {
    const shown = gate();
    const finished = gate();
    mockResume = async (ui) => {
      ui.show(CONFIRM);
      if (!(await ui.decide())) return { kind: 'declined' };
      await shown.wait;
      ui.show(RESTORING);
      await finished.wait;
      return { kind: 'show', state: { step: 'done', ...NOTICE } };
    };
    const router = await renderRouter(routes, { initialUrl: '/parametres' });
    await act(() => appRouter.push('/reprendre-anciennes'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    expect(screen.queryByLabelText('Retour')).toBeNull();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
    await act(() => appRouter.back());
    expect(router.getPathname()).toBe('/reprendre-anciennes');
    shown.open();
    finished.open();
    expect(
      await screen.findByRole('header', { name: 'Vos données ont été reprises' }),
    ).toBeTruthy();
  });

  it('échec après la confirmation : la carte s’affiche et Annuler ramène à Paramètres', async () => {
    mockResume = async (ui) => {
      ui.show(CONFIRM);
      await ui.decide();
      return { kind: 'show', state: { step: 'failed' } };
    };
    const router = await renderRouter(routes, { initialUrl: '/parametres' });
    await act(() => appRouter.push('/reprendre-anciennes'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Remplacer mes données' }));
    expect(await screen.findByText(FAILED_CARD)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
  });

  it('état `rejected` : la même carte d’échec', async () => {
    mockResume = async () => ({ kind: 'show', state: { step: 'rejected', reason: 'DAMAGED' } });
    await renderRouter(routes, { initialUrl: '/parametres' });
    await act(() => appRouter.push('/reprendre-anciennes'));
    expect(await screen.findByText(FAILED_CARD)).toBeTruthy();
    expect(screen.getByText('Rien n’a été modifié.')).toBeTruthy();
  });
});
