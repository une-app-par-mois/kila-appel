/**
 * @jest-environment node
 */
// Ticket 111m, EX-44, EX-22, EX-20, ABS-04, ABS-05 (zone sensible) : « Reprendre les anciennes
// données » au niveau de l'action (l'écran viendra au 111n). Copie de l'ancienne base vérifiée
// (la source n'est jamais ouverte), confirmation, restauration en une transaction, puis l'ancienne
// base devient la copie de secours. Refus sans attente. Vrais fichiers fictifs sur node:fs.
import { copyFileSync, existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { openNode } from '@/__fixtures__/backupFiles';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { samplePresence, writeRandomBytes } from '@/__fixtures__/presenceDb';
import { dump } from '@/__fixtures__/restoreFiles';
import { seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { expoStorage, uriToPath } from '@/data/expoFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { type LegacyResumeState, resumeLegacy } from '@/hooks/legacyResume';
import { exclusive, resetUpgradeForTests, runUpgrade, setUpgrader } from '@/hooks/startupUpgrade';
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
jest.unmock('@/data/legacy/expoLegacyFiles');
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

const fs = jest.requireMock('expo-file-system') as {
  Paths: { availableDiskSpace: number; cache: { uri: string } };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const notifications = jest.requireMock('@/data/expoNotifications') as Record<string, jest.Mock>;
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const FAILED = { kind: 'show', state: { step: 'failed' } };
let legacy: ReturnType<typeof legacyDir>;
let db: Db;
const deps = () => ({ files: expoStorage('restauration'), open: openNode });
const ui = (answer = true) => {
  const shown: LegacyResumeState[] = [];
  return { shown, show: (s: LegacyResumeState) => shown.push(s), decide: async () => answer };
};
const restorationLeft = () => {
  const root = uriToPath(`${fs.Paths.cache.uri}restauration`);
  return existsSync(root) ? readdirSync(root) : [];
};
// Écriture validée restée dans le `-wal` : sans lui, les présences reviendraient.
const withWal = (name: string) => freezeWriting(legacy.at(name), 'wal', ['DELETE FROM presence']);
/** Ancienne base mise de côté (« Commencer sans ») avec son `-wal`. */
const setAside = () => {
  withWal('presence.db');
  for (const x of ['', '-wal']) {
    copyFileSync(legacy.at(`presence.db${x}`), legacy.at(`${ASIDE}${x}`));
    rmSync(legacy.at(`presence.db${x}`), { recursive: true });
  }
  return { base: legacy.sha(ASIDE), wal: legacy.sha(`${ASIDE}-wal`) };
};
const memberNames = async () =>
  (await db.query<{ last_name: string }>('SELECT last_name FROM members')).map((r) => r.last_name);

beforeEach(async () => {
  legacy = legacyDir();
  mockDir = legacy.dir;
  fs.Paths.availableDiskSpace = 1024 * 1024 * 1024;
  db = await prepareDatabase(openNodeDb(legacy.at('kila.db')));
  await seed(db);
  resetUpgradeForTests();
  resetStartupCleanupForTests();
  for (const mock of Object.values(notifications)) mock.mockClear();
});
afterEach(async () => {
  expect(fileLock.holder()).toBeNull();
  const logged = JSON.stringify(log.mock.calls);
  // ABS-04 : ni chemin ni nom de fichier ni valeur au journal.
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/presence|kila\.db|restauration\.db|Fictif|Alix/);
  log.mockClear();
  await db.close();
  legacy.remove();
});

describe('EX-44 « Reprendre » depuis presence-illisible.db (ticket 111m)', () => {
  it('vérifie, confirme, restaure ; l’ancienne base devient la copie de secours', async () => {
    const before = setAside();
    const changed = jest.fn();
    const unsubscribe = onDataChanged(changed);
    const steps = ui();
    const outcome = await resumeLegacy(deps(), db, steps);
    unsubscribe();
    // L'état final est rendu, montré par l'écran (comme `restoreOnce`).
    expect(steps.shown.map((s) => s.step)).toEqual(['verifying', 'confirm', 'restoring']);
    const confirm = steps.shown[1] as Extract<LegacyResumeState, { step: 'confirm' }>;
    expect(confirm.replaces).toBe(true);
    expect(confirm.draft).toEqual({ groupName: expect.any(String) });
    expect(confirm.summary.legacy?.corrections).toEqual({ date: 0, fin: 0, invisible: 0 });
    const { replaces: _, ...notice } = confirm;
    expect(outcome).toEqual({ kind: 'show', state: { ...notice, step: 'done' } });
    expect(await memberNames()).toHaveLength(samplePresence().members.length);
    // Le `-wal` a été copié avec la base : la copie vérifiée n'a plus aucune présence.
    expect(await db.query('SELECT * FROM attendances')).toEqual([]);
    expect(legacy.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([legacy.sha(SAFETY), legacy.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    // `jvp.preferences` suit la copie de secours : gardé jusqu'à son effacement.
    expect(existsSync(legacy.settingsPath)).toBe(true);
    expect(restorationLeft()).toEqual([]);
    expect(notifications.cancelAllReminders).toHaveBeenCalled();
    expect(notifications.dismissAllReminders).toHaveBeenCalled();
    expect(changed).toHaveBeenCalled();
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_DONE']);
  });

  it('aucune des deux marques ne reste après la validation (marque d’effacement retirée)', async () => {
    setAside();
    await settingsRepo(db).setSafetyErasePending();
    await resumeLegacy(deps(), db, ui());
    expect(await settingsRepo(db).safetyErasePending()).toBe(false);
    expect(await settingsRepo(db).safetyShelterPending()).toBe(false);
  });

  it('copie de secours déjà présente : effacée d’abord, puis la promotion', async () => {
    const before = setAside();
    writeFileSync(legacy.at(SAFETY), 'ancienne copie fictive');
    writeFileSync(legacy.at(`${SAFETY}-shm`), 'ancienne annexe fictive');
    await resumeLegacy(deps(), db, ui());
    expect(legacy.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect(legacy.sha(SAFETY)).toBe(before.base);
  });

  it('effacement de la copie impossible : pas de promotion, la restauration reste, un code', async () => {
    setAside();
    writeFileSync(legacy.at('reprise-a-terminer'), 'témoin fictif');
    writeFileSync(legacy.at(SAFETY), 'ancienne copie fictive');
    const outcome = await resumeLegacy(deps(), db, ui());
    expect(outcome).toMatchObject({ kind: 'show', state: { step: 'done' } });
    expect(await memberNames()).toHaveLength(samplePresence().members.length);
    expect(existsSync(legacy.at(ASIDE))).toBe(true);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_PROMOTE_SKIPPED']);
  });
});

describe('EX-22 cas `kept` : presence.db à côté de kila.db (ticket 111m)', () => {
  it('presence.db devient la copie de secours', async () => {
    withWal('presence.db');
    const base = legacy.sha('presence.db');
    await resumeLegacy(deps(), db, ui());
    expect(legacy.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect(legacy.sha(SAFETY)).toBe(base);
  });
});

describe('EX-20 rien n’est modifié sans confirmation ni après un échec (ticket 111m)', () => {
  const unchanged = async (
    run: () => Promise<unknown>,
    outcome: unknown = FAILED,
    arrange: () => void = () => undefined,
  ) => {
    setAside();
    arrange();
    const before = { base: legacy.sha(ASIDE), wal: legacy.sha(`${ASIDE}-wal`) };
    await settingsRepo(db).setSafetyErasePending();
    const data = await dump(db);
    await expect(run()).resolves.toEqual(outcome);
    expect(await dump(db)).toEqual(data);
    expect([legacy.sha(ASIDE), legacy.sha(`${ASIDE}-wal`)]).toEqual([before.base, before.wal]);
    expect(restorationLeft()).toEqual([]);
  };

  it('Annuler : `declined`', () =>
    unchanged(() => resumeLegacy(deps(), db, ui(false)), { kind: 'declined' }));

  it('ancienne base illisible : échec, code `LEGACY_RESUME_VERIFY_FAILED`', async () => {
    await unchanged(
      () => resumeLegacy(deps(), db, ui()),
      FAILED,
      () => writeRandomBytes(legacy.at(ASIDE)),
    );
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_VERIFY_FAILED']);
  });

  it('place insuffisante pour la copie : échec, code `LEGACY_RESUME_COPY_SPACE`', async () => {
    fs.Paths.availableDiskSpace = 1;
    await unchanged(() => resumeLegacy(deps(), db, ui()));
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_COPY_SPACE']);
  });

  it('transaction en échec : la marque d’effacement est remise, rien n’est promu', async () => {
    const failing = {
      ...db,
      execute: (sql: string, p?: never[]) =>
        /^ATTACH/.test(sql) ? Promise.reject(new Error('disque plein')) : db.execute(sql, p),
    };
    await unchanged(() => resumeLegacy(deps(), failing as Db, ui()));
    expect(await settingsRepo(db).safetyErasePending()).toBe(true);
  });
});

describe('EX-22 refus sans attente (ticket 111m)', () => {
  it.each([
    ['verrou des fichiers pris', 'BUSY', async () => void fileLock.acquire('export')],
    [
      'reprise du démarrage en cours',
      'UPGRADE',
      async () => {
        setUpgrader(() => new Promise(() => undefined));
        void runUpgrade();
      },
    ],
    [
      'nouvel essai de l’effacement en cours',
      'RETRY',
      async () => {
        void exclusive(() => new Promise(() => undefined));
        void retrySafetyEraseAtStartup(db);
      },
    ],
    ['marque de blocage posée', 'SHELTER', () => settingsRepo(db).setSafetyShelterPending()],
    [
      'promotion interrompue',
      'PROMOTION',
      async () => {
        writeFileSync(legacy.at(`${SAFETY}-wal`), 'annexe fictive');
      },
    ],
  ])('%s : rien n’est touché, code de refus', async (_case, code, arrange) => {
    const before = setAside();
    await arrange();
    const data = await dump(db);
    const steps = ui();
    await expect(resumeLegacy(deps(), db, steps)).resolves.toEqual(FAILED);
    expect(steps.shown).toEqual([]);
    expect(await dump(db)).toEqual(data);
    expect(legacy.sha(ASIDE)).toBe(before.base);
    expect(log.mock.calls).toContainEqual([`LEGACY_RESUME_REFUSED_${code}`]);
    fileLock.release('export');
  });

  it('aucune ancienne base : refus, code `LEGACY_RESUME_REFUSED_NONE`', async () => {
    rmSync(legacy.at('presence.db'), { recursive: true });
    await expect(resumeLegacy(deps(), db, ui())).resolves.toEqual(FAILED);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_REFUSED_NONE']);
  });
});
