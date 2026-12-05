/**
 * @jest-environment node
 */
// Ticket 111m, ADR-010 point 8, ABS-05 (zone sensible) : course entre « Reprendre les anciennes
// données » et les effacements de la copie de secours. Un effacement demandé avant la validation
// et exécuté après rend `skipped` (compteur de génération) : la copie fraîchement promue n'est pas
// effacée par une marque lue avant « Reprendre » (useSafetyCopyRetry), ni par un déclencheur du
// 111g ou du 111o lancé avant. Vrais fichiers fictifs sur node:fs.
import { copyFileSync, rmSync } from 'node:fs';
import { openNode } from '@/__fixtures__/backupFiles';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { gate } from '@/__fixtures__/recoveryEnv';
import { seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { expoStorage } from '@/data/expoFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { SETTING_KEYS, settingsRepo } from '@/data/settingsRepo';
import { resumeLegacy } from '@/hooks/legacyResume';
import { safetyGeneration } from '@/hooks/safetyGeneration';
import { eraseSafetyCopyLocked, exclusive, resetUpgradeForTests } from '@/hooks/startupUpgrade';
import {
  eraseSafetyCopyAfterBackup,
  resetStartupCleanupForTests,
  retrySafetyEraseAtStartup,
} from '@/hooks/useStartupCleanup';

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
jest.unmock('@/data/legacy/expoLegacyFiles');
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const SAFETY = 'presence-secours.db';
const PENDING = SETTING_KEYS.safetyErasePending;
let legacy: ReturnType<typeof legacyDir>;
let db: Db;
const deps = () => ({ files: expoStorage('restauration'), open: openNode });

/** « Reprendre » lancé jusqu'à la confirmation ; `confirm()` le laisse continuer. */
const startResume = (on: Db = db) => {
  const answer = gate();
  let asked: () => void = () => undefined;
  const confirming = new Promise<void>((resolve) => (asked = resolve));
  const done = resumeLegacy(deps(), on, {
    show: () => undefined,
    decide: async () => {
      asked();
      await answer.wait;
      return true;
    },
  });
  return { confirming, confirm: answer.release, done };
};

beforeEach(async () => {
  legacy = legacyDir();
  mockDir = legacy.dir;
  copyFileSync(legacy.at('presence.db'), legacy.at('presence-illisible.db'));
  rmSync(legacy.at('presence.db'), { recursive: true });
  db = await prepareDatabase(openNodeDb(legacy.at('kila.db')));
  await seed(db);
  resetUpgradeForTests();
  resetStartupCleanupForTests();
});
afterEach(async () => {
  log.mockClear();
  await db.close();
  legacy.remove();
});

describe('ADR-010 point 8 effacement demandé avant « Reprendre » (ticket 111m)', () => {
  it('génération : un effacement demandé avant une validation rend `skipped`', async () => {
    const since = safetyGeneration();
    const resume = startResume();
    await resume.confirming;
    resume.confirm();
    await resume.done;
    expect(safetyGeneration()).toBe(since + 1);
    await expect(eraseSafetyCopyLocked(db, since)).resolves.toBe('skipped');
    expect(legacy.list()).toContain(SAFETY);
    expect(log.mock.calls).toContainEqual(['LEGACY_SAFETY_SUPERSEDED']);
  });

  it('déclencheur du 111g ou du 111o en file avant la validation : la copie promue reste', async () => {
    const hold = gate();
    const resume = startResume();
    await resume.confirming;
    void exclusive(() => hold.wait);
    resume.confirm();
    // La séquence attend derrière `hold` ; l'effacement se met en file derrière elle.
    await new Promise((resolve) => setTimeout(resolve, 20));
    const erase = eraseSafetyCopyAfterBackup(db);
    hold.release();
    await resume.done;
    await erase;
    expect(legacy.list()).toEqual(['kila.db', SAFETY]);
    expect(await settingsRepo(db).safetyErasePending()).toBe(false);
  });

  it('marque écrite après la validation par un déclencheur lancé avant : retirée', async () => {
    const write = gate();
    const slowWrites = {
      ...db,
      execute: async (sql: string, params?: never[]) => {
        if (params?.includes(PENDING as never) && /INSERT/.test(sql)) await write.wait;
        return db.execute(sql, params);
      },
    } as Db;
    const resume = startResume();
    await resume.confirming;
    const erase = eraseSafetyCopyAfterBackup(slowWrites);
    resume.confirm();
    await resume.done;
    write.release();
    await erase;
    expect(legacy.list()).toEqual(['kila.db', SAFETY]);
    expect(await settingsRepo(db).safetyErasePending()).toBe(false);
  });

  it('useSafetyCopyRetry : marque lue avant « Reprendre », copie promue jamais effacée', async () => {
    await settingsRepo(db).setSafetyErasePending();
    const read = gate();
    let reading: () => void = () => undefined;
    const readDone = new Promise<void>((resolve) => (reading = resolve));
    // La lecture de la marque se fait tout de suite, mais sa réponse n'arrive qu'après la reprise.
    const slowReads = {
      ...db,
      query: async <T>(sql: string, params?: never[]) => {
        const rows = await db.query<T>(sql, params);
        if (params?.includes(PENDING as never)) {
          reading();
          await read.wait;
        }
        return rows;
      },
    } as Db;
    const resume = startResume();
    await resume.confirming;
    const retry = retrySafetyEraseAtStartup(slowReads);
    await readDone;
    resume.confirm();
    await resume.done;
    read.release();
    await retry;
    expect(legacy.list()).toEqual(['kila.db', SAFETY]);
    expect(log.mock.calls).toContainEqual(['LEGACY_SAFETY_SUPERSEDED']);
  });
});
