// Ticket 111j, EX-22, EX-20, EX-45, ABS-04 (zone sensible) : « Restaurer une sauvegarde » depuis
// « Reprise impossible » (maquette `reprise-impossible`), côté écran. L'action du 111c
// (`restoreOverLegacy`, testée à part) est remplacée par une imitation que chaque test conduit :
// états montrés, décision de l'encadrant, issue. La réussite de bout en bout est dans
// legacyRestoreSuccess.test.tsx. Données fictives.
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { BackHandler, Text } from 'react-native';
import RootLayout from '@/app/_layout';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { UpgradeCause } from '@/data/legacy/presenceUpgradeFiles';
import { fileLock } from '@/hooks/fileLock';
import type { RestoreSummaryInfo } from '@/hooks/restoreFlow';
import type {
  LegacyRestoreOutcome,
  LegacyRestoreState,
  LegacyRestoreUi,
} from '@/hooks/upgradeChoices';
import { resetDatabaseForTests } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

const mockRestore = jest.fn();
jest.mock('@/hooks/useDatabase', () => ({
  ...jest.requireActual('@/hooks/useDatabase'),
  restoreOverLegacy: (...args: unknown[]) => mockRestore(...args),
}));
jest.mock('@/data/expoDb', () => ({
  openExpoDb: async () => {
    throw new Error('kila.db ne doit pas s’ouvrir');
  },
  deleteAppDatabase: async () => undefined,
}));
// Nettoyage du démarrage : tenu tant que le test ne le libère pas.
let mockCleaning: Promise<void> = Promise.resolve();
jest.mock('@/data/expoFiles', () => ({
  expoStorage: () => ({ clear: () => mockCleaning }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
  expoRestoreDeps: { fictif: true },
}));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const legacy = jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
  'expoUpgradePresence' | 'expoLegacyPresent',
  (...args: never[]) => Promise<unknown>
>;

const t = labels.legacyUpgrade;
const r = labels.restore;
const Pile = () => <Text>pile fictive</Text>;
const button = (name: string) => screen.getByRole('button', { name });
const names = () =>
  screen.getAllByRole('button').map((b) => within(b).getByText(/./).props.children as string);
const SUMMARY = { members: 65, groups: 3, recordedSessions: 112, backupDate: '2026-10-22' };
const LEGACY_SUMMARY = {
  ...SUMMARY,
  backupDate: null,
  legacy: { lastSession: null, corrections: { date: 0, fin: 0, invisible: 0 } },
};
const confirmState = (
  replaces: boolean,
  step: 'confirm' | 'restoring' = 'confirm',
  summary: RestoreSummaryInfo = SUMMARY,
): LegacyRestoreState => ({ step, summary, draft: null, replaces });

/** Imitation de l'action : le test montre chaque état, puis rend l'issue. */
const drive = () => {
  let ui: LegacyRestoreUi | null = null;
  let finish: (outcome: LegacyRestoreOutcome) => void = () => undefined;
  mockRestore.mockImplementationOnce((_deps: unknown, given: LegacyRestoreUi) => {
    ui = given;
    return new Promise((resolve) => (finish = resolve));
  });
  const current = () => {
    if (ui === null) throw new Error('action pas lancée');
    return ui;
  };
  return {
    show: (state: LegacyRestoreState) => act(async () => current().show(state)),
    decide: () => current().decide(),
    finish: (outcome: LegacyRestoreOutcome) => act(async () => finish(outcome)),
  };
};

/** Écouteurs du retour Android encore actifs. */
let handlers: Set<() => boolean | null | undefined>;
const press = () => [...handlers].map((handler) => handler());

const failWith = async (cause: UpgradeCause = 'invalid') => {
  jest.spyOn(legacy, 'expoUpgradePresence').mockResolvedValueOnce({ status: 'failed', cause });
  await renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
  await screen.findByText(t.failedTitle);
  await waitFor(() => expect(button(t.restore)).toBeEnabled());
};

beforeEach(() => {
  mockCleaning = Promise.resolve();
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  mockRestore.mockReset();
  log.mockClear();
  jest.spyOn(legacy, 'expoLegacyPresent').mockResolvedValue(true);
  handlers = new Set();
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
    const listener = handler as () => boolean;
    handlers.add(listener);
    return { remove: () => handlers.delete(listener) };
  });
});
afterEach(() => {
  // ABS-04 : aucun nom ni chemin au journal.
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/\.db|\/|Alix|fictif/);
  jest.restoreAllMocks();
});

describe('EX-22 « Restaurer une sauvegarde » sur « Reprise impossible » (ticket 111j)', () => {
  // Ordre de la maquette ; `too_large` garde « Réessayer » masqué, `space` les trois choix.
  it.each([
    ['invalid', [t.retry, t.restore, t.startWithout]],
    ['space', [t.retry, t.restore, t.startWithout]],
    ['too_large', [t.restore, t.startWithout]],
  ] as const)('cause `%s` : choix %j', async (cause, expected) => {
    await failWith(cause);
    expect(names()).toEqual(expected);
  });

  it('sans données existantes : texte de la maquette, « Restaurer » en Encre, aucun appel en cours', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    expect(mockRestore).toHaveBeenCalledWith({ fictif: true }, expect.anything());
    await run.show(confirmState(false));
    for (const text of ['Sauvegarde du 22/10/2026', '65 membres · 3 groupes · 112 séances']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByText(t.restoreInto)).toBeTruthy();
    expect(screen.getByText(t.legacyKept)).toBeTruthy();
    expect(screen.queryByText(/remplacées/)).toBeNull();
    expect(screen.queryByText(/appel en cours/)).toBeNull();
    expect(names()).toEqual([r.cancel, t.restoreConfirm]);
    expect(button(t.restoreConfirm)).toHaveStyle({ backgroundColor: theme.colors.encre });
    const decided = run.decide();
    await fireEvent.press(button(t.restoreConfirm));
    expect(await decided).toBe(true);
    await run.show(confirmState(false, 'restoring'));
    expect(button(t.restoreConfirm)).toBeDisabled();
    expect(button(r.cancel)).toBeDisabled();
    await run.finish({ kind: 'declined' });
  });

  it('avec des données existantes : « remplacées », anciennes données gardées, bouton en Marge', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.show(confirmState(true, 'confirm', LEGACY_SUMMARY));
    expect(screen.getByText(r.legacy.title)).toBeTruthy();
    expect(screen.getByText(r.legacy.notKept)).toBeTruthy();
    expect(
      screen.getByText(
        'Toutes les données actuelles de l’appareil seront remplacées par celles de ce fichier.',
      ),
    ).toBeTruthy();
    expect(screen.getByText(t.legacyKept)).toBeTruthy();
    expect(screen.queryByText(t.restoreInto)).toBeNull();
    expect(names()).toEqual([r.cancel, r.confirm]);
    expect(button(r.confirm)).toHaveStyle({ backgroundColor: theme.colors.marge });
    const decided = run.decide();
    await fireEvent.press(button(r.cancel));
    expect(await decided).toBe(false);
    await run.finish({ kind: 'declined' });
    expect(names()).toEqual([t.retry, t.restore, t.startWithout]);
    expect(screen.getByText(t.failed)).toBeTruthy();
  });

  it('retour Android à la confirmation : Annuler, l’appli ne se ferme pas', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.show(confirmState(false));
    const decided = run.decide();
    expect(await act(async () => press())).toContain(true);
    expect(await decided).toBe(false);
    await run.finish({ kind: 'declined' });
    expect(button(t.restore)).toBeEnabled();
  });

  it('retour Android bloqué pendant la recopie, libéré ensuite', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.show(confirmState(false, 'restoring'));
    expect(press()).toContain(true);
    await run.finish({ kind: 'show', state: { step: 'failed' } });
    expect(press()).not.toContain(true);
  });

  it.each(['cancelled', 'ignored'] as const)(
    'issue `%s` : retour à l’écran sans message',
    async (kind) => {
      await failWith();
      const run = drive();
      await fireEvent.press(button(t.restore));
      expect(button(t.retry)).toBeDisabled();
      expect(button(t.startWithout)).toBeDisabled();
      await run.finish({ kind });
      for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeEnabled();
      expect(screen.queryByText(r.nothingChanged)).toBeNull();
    },
  );

  it('fichier refusé : message de Restauration au-dessus des boutons actifs, effacé au choix suivant', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.show({ step: 'verifying' });
    expect(screen.getByText(r.verifying)).toBeTruthy();
    expect(button(t.retry)).toBeDisabled();
    expect(button(t.startWithout)).toBeDisabled();
    await run.finish({ kind: 'show', state: { step: 'rejected', reason: 'NOT_SQLITE' } });
    expect(screen.getByText(r.notABackup)).toBeTruthy();
    expect(screen.getByText(r.nothingChanged)).toBeTruthy();
    for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeEnabled();
    // Le refus disparaît au choix suivant (ici « Restaurer » de nouveau, sélecteur fermé).
    const again = drive();
    await fireEvent.press(button(t.restore));
    expect(screen.queryByText(r.notABackup)).toBeNull();
    await again.finish({ kind: 'cancelled' });
  });

  it('refus effacé par « Réessayer »', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.finish({ kind: 'show', state: { step: 'rejected', reason: 'LEGACY_REFUSED' } });
    expect(screen.getByText(r.legacy.refused)).toBeTruthy();
    jest
      .spyOn(legacy, 'expoUpgradePresence')
      .mockResolvedValueOnce({ status: 'failed', cause: 'invalid' });
    await fireEvent.press(button(t.retry));
    await screen.findByText(t.failedTitle);
    expect(screen.queryByText(r.legacy.refused)).toBeNull();
  });

  it('échec : « La restauration n’a pas abouti » / « Rien n’a été modifié »', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await run.show(confirmState(false));
    void run.decide();
    await fireEvent.press(button(t.restoreConfirm));
    await run.show(confirmState(false, 'restoring'));
    await run.finish({ kind: 'show', state: { step: 'failed' } });
    expect(screen.getByText(r.failed)).toBeTruthy();
    expect(screen.getByText(r.nothingChanged)).toBeTruthy();
    expect(screen.getByText(t.failedTitle)).toBeTruthy();
    for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeEnabled();
  });

  it('action qui lève (jamais attendu) : carte de l’échec, choix de nouveau possibles', async () => {
    await failWith();
    mockRestore.mockRejectedValueOnce(new Error('panne fictive'));
    await fireEvent.press(button(t.restore));
    expect(await screen.findByText(r.failed)).toBeTruthy();
    for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeEnabled();
  });

  it('double appui : une seule action', async () => {
    await failWith();
    const run = drive();
    await fireEvent.press(button(t.restore));
    await fireEvent.press(button(t.restore));
    expect(mockRestore).toHaveBeenCalledTimes(1);
    await run.finish({ kind: 'cancelled' });
  });

  it('pendant le nettoyage du démarrage : « Restaurer une sauvegarde » désactivé', async () => {
    let release: () => void = () => undefined;
    mockCleaning = new Promise((resolve) => (release = resolve));
    jest
      .spyOn(legacy, 'expoUpgradePresence')
      .mockResolvedValueOnce({ status: 'failed', cause: 'invalid' });
    await renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
    await screen.findByText(t.failedTitle);
    expect(button(t.restore)).toBeDisabled();
    await fireEvent.press(button(t.restore));
    expect(mockRestore).not.toHaveBeenCalled();
    await act(async () => release());
    await waitFor(() => expect(button(t.restore)).toBeEnabled());
  });

  it('verrou des fichiers pris : les trois boutons désactivés, rendus actifs ensuite', async () => {
    await failWith();
    await act(async () => {
      fileLock.acquire('export');
    });
    for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeDisabled();
    await act(async () => fileLock.release('export'));
    for (const name of [t.retry, t.restore, t.startWithout]) expect(button(name)).toBeEnabled();
  });
});
