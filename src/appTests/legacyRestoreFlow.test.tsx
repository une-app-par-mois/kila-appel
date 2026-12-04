// Ticket 111j, EX-22, EX-20, ABS-04 (zone sensible) : « Restaurer une sauvegarde » depuis
// « Reprise impossible », de bout en bout : réussite, Annuler, refus effacé, nettoyage du démarrage.
// Vrai layout racine, vraie action du 111c, vraie vérification et vraie recopie sur node:sqlite ;
// seuls les modules expo sont imités (comme src/hooks/upgradeChoicesRestore.test.tsx). Fichiers
// et données fictifs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { openNode } from '@/__fixtures__/backupFiles';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { env, gate, unchangedSince } from '@/__fixtures__/recoveryEnv';
import { backupFile, refusedFiles, rowCounts } from '@/__fixtures__/restoreFiles';
import RootLayout from '@/app/_layout';
import { labels } from '@/config/libelles';
import type * as LegacyFilesModule from '@/data/legacy/expoLegacyFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { fileLock } from '@/hooks/fileLock';
import { resetDatabaseForTests, retryUpgrade } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

let mockDir: unknown = null;
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
jest.mock('expo-sqlite', () =>
  Object.defineProperty(
    require('@/__fixtures__/expoModules').fakeSqlite(() => undefined),
    'defaultDatabaseDirectory',
    { get: () => mockDir },
  ),
);
jest.mock('@/data/expoDb', () => ({
  ...jest.requireActual('@/data/expoDb'),
  ...require('@/__fixtures__/recoveryEnv').fakeExpoDb(),
}));
jest.mock('@/data/expoFiles', () => ({
  ...jest.requireActual('@/data/expoFiles'),
  ...require('@/__fixtures__/recoveryEnv').fakeExpoFiles(),
}));
jest.mock('@/data/expoNotifications', () => ({
  ...jest.requireActual('@/data/expoNotifications'),
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const legacyFiles = jest.requireMock('@/data/legacy/expoLegacyFiles') as typeof LegacyFilesModule;
const t = labels.legacyUpgrade;
const r = labels.restore;
const Pile = () => <Text>pile fictive</Text>;
const button = (name: string) => screen.getByRole('button', { name });
const ASIDE = 'presence-illisible.db';

let legacy: ReturnType<typeof legacyDir>;

/** Prochaine reprise en échec. */
const nextUpgradeFails = () =>
  jest
    .spyOn(legacyFiles, 'expoUpgradePresence')
    .mockResolvedValueOnce({ status: 'failed', cause: 'invalid' });
const openFailed = async () => {
  nextUpgradeFails();
  await renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
  await screen.findByText(t.failedTitle);
  await waitFor(() => expect(button(t.restore)).toBeEnabled());
};
/** Fichier refusé choisi : sa carte s'affiche au-dessus des trois choix. */
const showRefusal = async () => {
  env.picker.next = join(dirname(legacy.dir), 'texte.db');
  await refusedFiles['fichier texte'].write(env.picker.next);
  await fireEvent.press(button(t.restore));
  expect(await screen.findByText(r.notABackup)).toBeTruthy();
};

beforeEach(async () => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  legacy = legacyDir();
  mockDir = legacy.dir;
  env.reset(dirname(legacy.dir));
  env.file = legacy.at('kila.db');
  writeFileSync(legacy.at('reprise-a-terminer'), 'fictif');
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
});
afterEach(async () => {
  await waitFor(() => expect(fileLock.holder()).toBeNull());
  // ABS-04 : ni chemin ni nom de fichier ni valeur au journal.
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/presence\.db|kila\.db|kila-import|Fictif|Alix/);
  log.mockClear();
  jest.restoreAllMocks();
  jest.useRealTimers();
  legacy.remove();
});

describe('EX-22 restaurer depuis « Reprise impossible », de bout en bout (ticket 111j)', () => {
  it('sans kila.db : carte « Restaurer », puis l’accueil ; ancienne base mise de côté intacte', async () => {
    const sha = legacy.sha('presence.db');
    await openFailed();
    await fireEvent.press(button(t.restore));
    await screen.findByText(t.restoreInto);
    expect(screen.getByText(t.legacyKept)).toBeTruthy();
    expect(existsSync(legacy.at('reprise-a-terminer'))).toBe(true);
    await fireEvent.press(button(t.restoreConfirm));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    // Base publiée remplie : autant de membres que la sauvegarde choisie (jamais une base vide).
    const [published, source] = [openNodeDb(env.file), await openNode(env.picker.next as string)];
    const members = (await rowCounts(source)).members;
    expect(members).toBeGreaterThan(0);
    expect((await rowCounts(published)).members).toBe(members);
    await Promise.all([published.close(), source.close()]);
    expect(legacy.sha(ASIDE)).toBe(sha);
    expect(existsSync(legacy.at('reprise-a-terminer'))).toBe(false);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_DONE']);
  });

  it('avec une kila.db : carte « remplacées », Annuler ne touche à rien', async () => {
    const existing = await prepareDatabase(openNodeDb(env.file));
    await existing.close();
    const bytes = readFileSync(env.file);
    await openFailed();
    await fireEvent.press(button(t.restore));
    await screen.findByText(r.confirm);
    expect(screen.queryByText(t.restoreInto)).toBeNull();
    expect(screen.getByText(t.legacyKept)).toBeTruthy();
    await fireEvent.press(button(r.cancel));
    await screen.findByText(t.failed);
    await act(async () => undefined);
    expect(unchangedSince(bytes)).toBe(true);
    expect(existsSync(legacy.at('presence.db'))).toBe(true);
    expect(screen.queryByText('pile fictive')).toBeNull();
  });

  it('pendant le nettoyage du démarrage : « Restaurer une sauvegarde » désactivé, aucun sélecteur', async () => {
    const cleaning = gate();
    env.clearGate = cleaning.wait;
    const pick = jest.fn(async () => null);
    env.pick = pick;
    nextUpgradeFails();
    await renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
    await screen.findByText(t.failedTitle);
    expect(button(t.restore)).toBeDisabled();
    await fireEvent.press(button(t.restore));
    await act(async () => cleaning.release());
    await waitFor(() => expect(button(t.restore)).toBeEnabled());
    expect(pick).not.toHaveBeenCalled();
  });

  it('refus effacé par « Réessayer »', async () => {
    await openFailed();
    await showRefusal();
    nextUpgradeFails();
    await fireEvent.press(button(t.retry));
    await screen.findByText(t.failedTitle);
    expect(screen.queryByText(r.notABackup)).toBeNull();
  });

  it('refus effacé par « Commencer sans » même quand il échoue avant le témoin', async () => {
    await openFailed();
    await showRefusal();
    jest.spyOn(legacyFiles, 'expoSetAsideLegacy').mockResolvedValueOnce('failedBeforeMarker');
    await fireEvent.press(button(t.startWithout));
    await waitFor(() => expect(button(t.startWithout)).toBeEnabled());
    expect(screen.getByText(t.failedTitle)).toBeTruthy();
    expect(screen.queryByText(r.notABackup)).toBeNull();
  });

  it('refus effacé quand le statut de la base change, sans autre choix à l’écran', async () => {
    await openFailed();
    await showRefusal();
    const run = gate();
    jest.spyOn(legacyFiles, 'expoUpgradePresence').mockImplementationOnce(async () => {
      await run.wait;
      return { status: 'failed', cause: 'invalid' };
    });
    // Nouvel essai lancé hors de l'écran : seul le changement de statut peut effacer la carte.
    await act(async () => retryUpgrade());
    expect(screen.getByText(t.runningStatus)).toBeTruthy();
    await act(async () => run.release());
    await screen.findByText(t.failedTitle);
    expect(screen.queryByText(r.notABackup)).toBeNull();
  });
});
