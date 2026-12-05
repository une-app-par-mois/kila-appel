// Ticket 111q, ABS-05, EX-44 (décision du porteur du 2026-12-05) : une fin de promotion qui échoue
// au démarrage (lecture, effacement ou déplacement) n'empêche pas l'appli de s'ouvrir. De bout en
// bout : vrai adaptateur expo sur node:fs, jusqu'à `useDatabaseState` ; `kila.db` s'ouvre, rien
// n'est effacé, l'état reste bloqué. Données fictives.
import { copyFileSync, writeFileSync } from 'node:fs';
import { renderHook, waitFor } from '@testing-library/react-native';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import type { Db } from '@/data/db';
import { expoLegacyFiles, expoUpgradePresence } from '@/data/legacy/expoLegacyFiles';
import { expoPromotionUnfinished } from '@/data/legacy/expoLegacyRestore';
import { resetDatabaseForTests, useDatabaseState } from '@/hooks/useDatabase';

let mockDir: unknown = null;
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoDb', () => ({
  ...jest.requireActual('@/data/expoDb'),
  openExpoDb: jest.fn(),
  deleteAppDatabase: jest.fn(),
}));
jest.mock('@/data/expoFiles', () => ({
  ...jest.requireActual('@/data/expoFiles'),
  expoStorage: () => ({ clear: async () => undefined }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
}));
jest.mock('@/data/open', () => ({
  ...jest.requireActual('@/data/open'),
  openAppDatabase: jest.fn(),
}));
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
jest.unmock('@/data/legacy/expoLegacyFiles');

type Method = (this: { uri: string }, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'move' | 'delete' | 'open', Method> };
};
const { openAppDatabase } = jest.requireMock('@/data/open') as { openAppDatabase: jest.Mock };
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const SAFETY = 'presence-secours.db';
const fakeDb = { query: jest.fn() } as unknown as Db;
let env: ReturnType<typeof legacyDir>;

/** Promotion coupée : marque posée (111r), `-wal` renommé, base copiée entière, source pas effacée. */
const cutPromotion = async () => {
  freezeWriting(env.at('presence.db'), 'wal', ['CREATE TABLE fictive (x)']);
  writeFileSync(env.at('promotion-en-cours'), 'presence.db');
  const files = expoLegacyFiles(env.dir, env.settingsPath);
  await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
  copyFileSync(env.at('presence.db'), env.at(SAFETY));
};
const failing = (method: 'move' | 'delete' | 'open') =>
  jest.spyOn(fs.File.prototype, method).mockImplementation(() => {
    throw new Error(`panne fictive ${env.dir}`);
  });

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  writeFileSync(env.at('kila.db'), 'kila fictive');
  resetDatabaseForTests();
  openAppDatabase.mockReset();
  openAppDatabase.mockResolvedValue(fakeDb);
  log.mockClear();
});
afterEach(() => {
  jest.restoreAllMocks();
  env.remove();
});

describe('ABS-05 fin de promotion en échec : l’appli s’ouvre (111q)', () => {
  it.each([
    ['open', 'LEGACY_PROMOTION_CUT_READ_FAILED'],
    ['delete', 'LEGACY_PROMOTION_FINISH_FAILED'],
  ] as const)('panne de %s : kila.db ouverte, code %s, rien effacé', async (method, code) => {
    await cutPromotion();
    const names = env.list();
    const shas = names.map((name) => env.sha(name));
    failing(method);
    const state = await renderHook(() => useDatabaseState(async () => fakeDb, expoUpgradePresence));
    await waitFor(() =>
      expect(state.result.current).toMatchObject({ status: 'ready', db: fakeDb }),
    );
    expect(openAppDatabase).toHaveBeenCalled();
    expect(log.mock.calls).toContainEqual([code]);
    expect(env.list()).toEqual(names);
    expect(names.map((name) => env.sha(name))).toEqual(shas);
    jest.restoreAllMocks();
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
  });
});
