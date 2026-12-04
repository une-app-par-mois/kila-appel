// Ticket 111j, EX-22, EX-20, ABS-04 (zone sensible) : « Restaurer une sauvegarde » depuis
// « Reprise impossible », de bout en bout. Vrai layout racine, vraie action du 111c, vraie
// vérification et vraie recopie sur node:sqlite ; seuls les modules expo sont imités (comme
// src/hooks/upgradeChoicesRestore.test.tsx). Fichiers et données fictifs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { env, unchangedSince } from '@/__fixtures__/recoveryEnv';
import { backupFile } from '@/__fixtures__/restoreFiles';
import RootLayout from '@/app/_layout';
import { labels } from '@/config/libelles';
import type * as LegacyFilesModule from '@/data/legacy/expoLegacyFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { fileLock } from '@/hooks/fileLock';
import { resetDatabaseForTests } from '@/hooks/useDatabase';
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

const openFailed = async () => {
  jest
    .spyOn(legacyFiles, 'expoUpgradePresence')
    .mockResolvedValueOnce({ status: 'failed', cause: 'invalid' });
  await renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
  await screen.findByText(t.failedTitle);
  await waitFor(() => expect(button(t.restore)).toBeEnabled());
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
});
