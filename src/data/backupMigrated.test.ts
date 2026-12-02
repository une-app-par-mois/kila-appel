/**
 * @jest-environment node
 */
// EX-20, SEC-10 (ticket 053) : sauvegardes des versions 1 et 2 vérifiées, migrées en version 3
// (ARCHITECTURE §4.3), puis restaurées sans perte, séances des quatre états comprises : aucun
// déclencheur sur INSERT. Fichiers temporaires produits à l'exécution, données fictives (SEC-13).
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { seed } from '@/__fixtures__/seed';
import { exportBackup, restoreBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { LATEST_VERSION, MIGRATIONS, migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const TODAY = '2026-11-27';
const deps = { files: nodeFiles, open: openNode, today: TODAY };

/** Contenu de chaque table hors réglages (la date de sauvegarde n'est écrite que dans la copie). */
const snapshot = async (db: Db) => {
  const tables = await db.query<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' AND name <> 'settings' ORDER BY name",
  );
  const content: Record<string, string[]> = {};
  for (const { name } of tables)
    content[name] = (await db.query(`SELECT * FROM "${name}"`))
      .map((r) => JSON.stringify(r))
      .sort();
  return content;
};

// Séances fictives ajoutées au jeu (sa séance enregistrée a l'id 1) : un état chacune.
const OTHER_STATES = [
  [20, '2026-12-09', 'prepared'],
  [21, '2026-12-16', 'cancelled'],
  [22, '2026-12-23', 'unscheduled'],
] as const;

describe('EX-20 SEC-10 sauvegardes des versions 1 et 2 restaurées en version 3 (ticket 053)', () => {
  let dir: ReturnType<typeof tempDir>;
  let target: Db;
  let copies = 0;

  beforeEach(async () => {
    dir = tempDir();
    target = await prepareDatabase(openNodeDb(dir.path('kila.db')));
  });
  afterEach(async () => {
    await target.close();
    dir.remove();
  });

  /** Base d'une version passée, jeu fictif et séances des quatre états, exportée. */
  const oldBackup = async (version: number) => {
    const old = openNodeDb();
    await old.execute('PRAGMA foreign_keys = ON');
    await migrate(old, MIGRATIONS.slice(0, version));
    const s = await seed(old);
    for (const [id, date, state] of OTHER_STATES) {
      await old.execute(
        "INSERT INTO sessions (id, season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, '17:30', ?)",
        [id, s.seasonId, s.slotId, date, state],
      );
    }
    // Séance préparée à un groupe (group_count NULL en v2, 043d) : RM-03 la garde en base. En v1
    // seulement sans groupe : la migration 2 figerait son nombre, refusé sur une séance non
    // enregistrée (ticket 059) ; aucune version 1 n'écrivait de séance non enregistrée.
    if (version === 2)
      await old.execute('INSERT INTO session_groups (session_id, group_id) VALUES (20, ?)', [
        s.groupId,
      ]);
    const path = dir.path(`v${version}.db`);
    await exportBackup(old, path, '2026-10-22');
    return { old, path };
  };

  const verify = (path: string) => verifyBackup(path, `${path}.verif-${++copies}`, deps);

  it.each([1, 2])(
    'EX-20 une sauvegarde de la version %i est vérifiée, migrée puis restaurée sans perte',
    async (version) => {
      const { old, path } = await oldBackup(version);
      const result = await verify(path);
      if (!result.ok) throw new Error(`sauvegarde refusée : ${result.reason}`);
      const copy = openNodeDb(result.backup.path);
      expect(await copy.query('PRAGMA user_version')).toEqual([{ user_version: LATEST_VERSION }]);
      await copy.close();
      await restoreBackup(target, result.backup);
      // Migration 2 sur la version 1 : group_count = nombre de groupes de la séance, NULL sans groupe.
      if (version === 1) await migrate(old, MIGRATIONS.slice(0, 2));
      expect(await snapshot(target)).toEqual(await snapshot(old));
      expect(await target.query('SELECT id, state FROM sessions ORDER BY id')).toEqual([
        { id: 1, state: 'recorded' },
        ...OTHER_STATES.map(([id, , state]) => ({ id, state })),
      ]);
      await old.close();
    },
  );

  it('EX-38 RM-03 après la restauration, les déclencheurs de la migration 3 sont actifs', async () => {
    const { old, path } = await oldBackup(2);
    const result = await verify(path);
    if (!result.ok) throw new Error(`sauvegarde refusée : ${result.reason}`);
    await restoreBackup(target, result.backup);
    await expect(
      target.execute("UPDATE sessions SET state = 'cancelled' WHERE id = 1"),
    ).rejects.toThrow(/EX-38/);
    await expect(
      target.execute("UPDATE sessions SET state = 'recorded' WHERE id = 20"),
    ).rejects.toThrow(/RM-03/);
    expect(
      await target.query('SELECT state FROM sessions WHERE id IN (1, 20) ORDER BY id'),
    ).toEqual([{ state: 'recorded' }, { state: 'prepared' }]);
    await old.close();
  });

  it.each([
    ['une copie de la version 3 sans son déclencheur', 'DROP TRIGGER sessions_recorded_final'],
    ['une copie de la version 3 qui se dit en version 2', 'PRAGMA user_version = 2'],
  ])('SEC-10 refuse %s (NOT_A_BACKUP)', async (_cas, ...statements) => {
    const db = await prepareDatabase(openNodeDb());
    await seed(db);
    const path = dir.path('copie.db');
    await exportBackup(db, path, '2026-10-22');
    await db.close();
    const copy = openNodeDb(path);
    for (const statement of statements) await copy.execute(statement);
    await copy.close();
    expect(await verify(path)).toEqual({ ok: false, reason: 'NOT_A_BACKUP' });
  });
});
