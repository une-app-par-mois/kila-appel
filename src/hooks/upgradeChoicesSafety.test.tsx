/**
 * @jest-environment node
 */
// Ticket 111l, EX-22, EX-20, ABS-05, ABS-04 (zone sensible) : copie de secours après une
// restauration depuis « Reprise impossible » (décision du porteur du 2026-12-04). Ancienne base
// présente ou déjà mise de côté : la copie est effacée après la publication. Ancienne base disparue
// (`presence.db` et `presence-illisible.db` absentes) : la copie, dernière trace, est mise de côté
// dans la séquence, sous la même file ; une mise de côté en échec n'est suivie d'aucun effacement.
// `presence.db` et `presence-illisible.db` ne sont jamais effacées ; une mise de côté en échec pose
// la marque qui bloque l'effacement (décision du porteur du 2026-12-05). Fichiers fictifs sur node:fs.
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { legacyDir, stopper } from '@/__fixtures__/legacyFiles';
import { env } from '@/__fixtures__/recoveryEnv';
import { backupFile } from '@/__fixtures__/restoreFiles';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { openNodeDb } from '@/data/nodeDb';
import * as settingsModule from '@/data/settingsRepo';
import { settingsRepo } from '@/data/settingsRepo';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { resetUpgradeForTests } from '@/hooks/startupUpgrade';
import { resetDatabaseForTests, restoreOverLegacy, useDatabaseState } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests, retrySafetyEraseAtStartup } from '@/hooks/useStartupCleanup';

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
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));
jest.unmock('@/data/legacy/expoLegacyFiles');

type Method = (this: { uri: string }, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as { File: { prototype: Record<'move', Method> } };
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { openExpoDb } = jest.requireMock('@/data/expoDb') as { openExpoDb: () => Promise<Db> };
const LEGACY = 'presence.db';
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const failedUpgrade = async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'invalid' });

let legacy: ReturnType<typeof legacyDir>;
const deps = (): RestoreDeps => ({ ...jest.requireMock('@/data/expoFiles').expoRestoreDeps });
const ui = { show: () => undefined, decide: async () => true };
/** Échec de la reprise, puis restauration confirmée d'une sauvegarde fictive ; rend l'état final. */
const restore = async () => {
  env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
  const hook = await renderHook(() => useDatabaseState(openExpoDb, failedUpgrade));
  await waitFor(() => expect(hook.result.current.status).toBe('upgradeFailed'));
  await act(async () => {
    await expect(restoreOverLegacy(deps(), ui)).resolves.toMatchObject({
      state: { step: 'done' },
    });
  });
  return hook.result.current;
};
/** Renomme un fichier du dossier des bases (copie, puis effacement de la source). */
const move = (from: string, to: string) => {
  copyFileSync(legacy.at(from), legacy.at(to));
  rmSync(legacy.at(from), { recursive: true, force: true });
};
const codes = () => log.mock.calls.map(([code]) => code);

beforeEach(() => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  legacy = legacyDir();
  mockDir = legacy.dir;
  env.reset(dirname(legacy.dir));
  env.file = legacy.at('kila.db');
  writeFileSync(legacy.at('reprise-a-terminer'), 'fictif');
  resetDatabaseForTests();
  resetStartupCleanupForTests();
});
afterEach(async () => {
  await waitFor(() => expect(fileLock.holder()).toBeNull());
  // ABS-04 : ni chemin ni nom de fichier au journal.
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/\.db|secours|illisible|preferences/);
  log.mockClear();
  jest.restoreAllMocks();
  jest.useRealTimers();
  legacy.remove();
});

describe('111l restauration depuis « Reprise impossible » : copie de secours', () => {
  it('ancienne base présente : mise de côté, copie effacée après la publication', async () => {
    copyFileSync(legacy.at(LEGACY), legacy.at(SAFETY));
    const sha = legacy.sha(LEGACY);
    const seen: string[] = [];
    const off = onDataChanged(() => seen.push(existsSync(legacy.at(SAFETY)) ? 'copie' : 'sans'));
    const state = await restore();
    off();
    expect(state).toMatchObject({ status: 'ready' });
    expect(seen).toEqual(['copie']);
    expect(legacy.list()).toEqual(['kila.db', ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
    // Une ancienne base reste (mise de côté) : les réglages de l'ancienne version sont gardés.
    expect(existsSync(legacy.settingsPath)).toBe(true);
    const done = codes().indexOf('LEGACY_RESTORE_DONE');
    expect(codes().indexOf('LEGACY_SAFETY_ERASED')).toBeGreaterThan(done);
  });

  it('ancienne base disparue : la copie, dernière trace, est mise de côté intacte', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    await restore();
    expect(legacy.list()).toEqual(['kila.db', ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
    expect(existsSync(legacy.settingsPath)).toBe(true);
    expect(codes()).toContain('LEGACY_RESTORE_SAFETY_ASIDE_DONE');
    expect(codes().filter((code) => code.startsWith('LEGACY_SAFETY_'))).toEqual([]);
  });

  it('ancienne base déjà mise de côté : la copie est effacée, la base de côté intacte', async () => {
    move(LEGACY, ASIDE);
    writeFileSync(legacy.at(SAFETY), 'copie fictive');
    const sha = legacy.sha(ASIDE);
    await restore();
    expect(legacy.list()).toEqual(['kila.db', ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
    expect(codes()).toContain('LEGACY_SAFETY_ERASED');
  });

  it('mise de côté de la copie en échec : la restauration tient, rien n’est effacé', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    const original = fs.File.prototype.move;
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(function (
      this: { uri: string },
      ...args: never[]
    ) {
      if (this.uri.includes(SAFETY)) throw new Error('panne fictive');
      return original.apply(this, args);
    });
    const state = await restore();
    expect(state).toMatchObject({ status: 'ready' });
    expect(legacy.list()).toEqual(['kila.db', SAFETY]);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(existsSync(legacy.settingsPath)).toBe(true);
    expect(codes()).toContain('LEGACY_RESTORE_SAFETY_ASIDE_FAILED');
    expect(codes().filter((code) => code.startsWith('LEGACY_SAFETY_'))).toEqual([]);
    // Décision du porteur du 2026-12-05 : marque posée, tout effacement de la copie bloqué.
    expect(await settingsRepo((state as { db: Db }).db).safetyShelterPending()).toBe(true);
  });
});

describe('111l issues de la mise de côté de presence.db (mutations M2, M4, M5)', () => {
  it('M2 mise de côté de presence.db en échec (`failed`) : la copie reste intacte, marque posée', async () => {
    copyFileSync(legacy.at(LEGACY), legacy.at(SAFETY));
    const sha = legacy.sha(SAFETY);
    const original = fs.File.prototype.move;
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(function (
      this: { uri: string },
      ...args: never[]
    ) {
      if (this.uri.endsWith(`/${LEGACY}`)) throw new Error('panne fictive');
      return original.apply(this, args);
    });
    const state = await restore();
    expect(legacy.list()).toEqual(['kila.db', SAFETY, LEGACY]);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(codes()).toContain('LEGACY_RESTORE_ASIDE_FAILED');
    expect(codes().filter((code) => code.startsWith('LEGACY_SAFETY_'))).toEqual([]);
    expect(await settingsRepo((state as { db: Db }).db).safetyShelterPending()).toBe(true);
  });

  it('M4 base déjà de côté, presence.db gardée (`kept`) : la copie est effacée', async () => {
    copyFileSync(legacy.at(LEGACY), legacy.at(ASIDE));
    copyFileSync(legacy.at(LEGACY), legacy.at(SAFETY));
    const shas = [legacy.sha(LEGACY), legacy.sha(ASIDE)];
    await restore();
    expect(legacy.list()).toEqual(['kila.db', ASIDE, LEGACY]);
    expect([legacy.sha(LEGACY), legacy.sha(ASIDE)]).toEqual(shas);
    expect(codes()).toContain('LEGACY_RESTORE_ASIDE_KEPT');
    expect(codes()).toContain('LEGACY_SAFETY_ERASED');
  });

  it('M5 aucune ancienne base ni copie (`none`) : jvp.preferences est effacé', async () => {
    rmSync(legacy.at(LEGACY), { recursive: true, force: true });
    const state = await restore();
    expect(legacy.list()).toEqual(['kila.db']);
    expect(existsSync(legacy.settingsPath)).toBe(false);
    expect(codes()).toContain('LEGACY_RESTORE_SAFETY_ASIDE_NONE');
    expect(await settingsRepo((state as { db: Db }).db).safetyShelterPending()).toBe(false);
  });
});

describe('111l marque posée avec les données, avant la mise de côté (seconde revue)', () => {
  it('écriture de la marque en échec : restauration refusée, rien de modifié, copie intacte', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    const actual = settingsModule.settingsRepo;
    jest.spyOn(settingsModule, 'settingsRepo').mockImplementation((db) => ({
      ...actual(db),
      setSafetyShelterPending: () => Promise.reject(new Error('panne fictive')),
    }));
    env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
    const hook = await renderHook(() => useDatabaseState(openExpoDb, failedUpgrade));
    await waitFor(() => expect(hook.result.current.status).toBe('upgradeFailed'));
    let outcome: unknown;
    await act(async () => {
      outcome = await restoreOverLegacy(deps(), ui);
    });
    expect(outcome).toEqual({ kind: 'show', state: { step: 'failed' } });
    expect(legacy.list()).toEqual([SAFETY]);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(hook.result.current).toMatchObject({ status: 'upgradeFailed', pending: false });
  });

  it('arrêt entre la marque et la mise de côté : le démarrage suivant fait la mise de côté', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
    const hook = await renderHook(() => useDatabaseState(openExpoDb, failedUpgrade));
    await waitFor(() => expect(hook.result.current.status).toBe('upgradeFailed'));
    const stop = stopper();
    const original = fs.File.prototype.move;
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(function (
      this: { uri: string },
      ...args: never[]
    ) {
      return this.uri.includes(SAFETY) ? stop.stop() : original.apply(this, args);
    });
    await act(async () => {
      void restoreOverLegacy(deps(), ui);
      await stop.reached;
    });
    expect(legacy.list()).toEqual(['kila.db', SAFETY]);
    // Appli tuée : la file, le verrou et le module repartent de zéro au lancement suivant.
    jest.restoreAllMocks();
    fileLock.release('restore');
    resetUpgradeForTests();
    resetStartupCleanupForTests();
    const db = openNodeDb(legacy.at('kila.db'));
    expect(await settingsRepo(db).safetyShelterPending()).toBe(true);
    await retrySafetyEraseAtStartup(db);
    expect(await settingsRepo(db).safetyShelterPending()).toBe(false);
    await db.close();
    expect(legacy.list()).toEqual(['kila.db', ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
  });

  it('copie hors de danger (mise de côté faite) : la marque est retirée', async () => {
    move(LEGACY, SAFETY);
    const state = await restore();
    expect(await settingsRepo((state as { db: Db }).db).safetyShelterPending()).toBe(false);
  });
});

describe('111l, 111m aucune entrée « Locked » depuis la file (elle n’est pas réentrante)', () => {
  it('startupUpgrade.ts, legacyRestoreLocked.ts et legacyResumeLocked.ts : aucun appel « …Locked »', () => {
    const code = ['startupUpgrade.ts', 'legacyRestoreLocked.ts', 'legacyResumeLocked.ts']
      .map((name) => readFileSync(join(__dirname, name), 'utf8'))
      .join('\n')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(code.match(/export const \w+Locked\b/g)?.length).toBeGreaterThanOrEqual(7);
    expect(code.match(/\b\w+Locked\s*\(/g)).toBeNull();
  });
});
