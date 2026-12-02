/**
 * @jest-environment node
 */
// SEC-10, RM-03 (ticket 043d, décision du porteur du 2026-11-28) : règle stricte de
// `sessions.group_count` au recontrôle de la copie attachée, dans la transaction de restauration
// (`backup.ts`, `recheck`). Fichiers temporaires produits à l'exécution, données fictives (SEC-13).
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { forceState, seed } from '@/__fixtures__/seed';
import { exportBackup, restoreBackup } from '@/data/backup';
import { type VerifiedBackup, verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const TODAY = '2026-11-27';
const deps = { files: nodeFiles, open: openNode, today: TODAY };

const snapshot = async (db: Db) => {
  const tables = await db.query<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name",
  );
  const content: Record<string, string[]> = {};
  for (const { name } of tables)
    content[name] = (await db.query(`SELECT * FROM "${name}"`))
      .map((r) => JSON.stringify(r))
      .sort();
  return content;
};

describe('SEC-10 RM-03 règle stricte de group_count à la restauration (ticket 043d)', () => {
  let dir: ReturnType<typeof tempDir>;
  let source: Db;
  let target: Db;
  let copies = 0;

  const verified = async (path: string) => {
    const result = await verifyBackup(path, `${path}.verif-${++copies}`, deps);
    if (!result.ok) throw new Error(`sauvegarde refusée : ${result.reason}`);
    return result.backup;
  };

  /** Fichier modifié hors de l'appli (après sa vérification : seule la restauration le voit). */
  const alter = async (path: string, ...statements: string[]) => {
    const copy = openNodeDb(path);
    // Un état de séance refusé par la base (ticket 053) est écrit outre ses déclencheurs.
    for (const statement of statements)
      await (statement.includes('SET state')
        ? forceState(copy, statement)
        : copy.execute(statement));
    await copy.close();
  };

  const expectRefusedAndIntact = async (backup: VerifiedBackup) => {
    const before = await snapshot(target);
    await expect(restoreBackup(target, backup)).rejects.toMatchObject({
      code: 'RESTORE_FAILED',
    });
    expect(await snapshot(target)).toEqual(before);
    expect(await target.query('PRAGMA database_list')).toHaveLength(1);
  };

  beforeEach(async () => {
    dir = tempDir();
    source = await prepareDatabase(openNodeDb());
    await seed(source);
    target = await prepareDatabase(openNodeDb(dir.path('kila.db')));
  });
  afterEach(async () => {
    await source.close();
    await target.close();
    dir.remove();
  });

  const exported = async () => {
    const path = dir.path('copie.db');
    await exportBackup(source, path, TODAY);
    return path;
  };

  // Séances visées par la règle stricte (le jeu fictif en a une, à un groupe).
  const RECORDED_WITH_GROUPS =
    "WHERE state = 'recorded' AND id IN (SELECT session_id FROM session_groups)";

  it('SEC-10 RM-03 recontrôle : séance enregistrée à groupes passée à NULL après la vérification', async () => {
    const backup = await verified(await exported());
    // NULL respecte la contrainte de la table : seul le recontrôle des lignes peut la refuser.
    await alter(backup.path, `UPDATE sessions SET group_count = NULL ${RECORDED_WITH_GROUPS}`);
    await expectRefusedAndIntact(backup);
  });

  // Témoins : la même modification, avec une valeur valide, passe le même chemin.
  it.each([
    [
      'le nombre de groupes',
      '(SELECT count(*) FROM session_groups WHERE session_id = sessions.id)',
      1,
    ],
    ['un nombre supérieur', '5', 5],
  ])(
    'SEC-10 RM-03 témoin : séance enregistrée passée à %s après la vérification, restaurée',
    async (_label, value, expected) => {
      const backup = await verified(await exported());
      await alter(
        backup.path,
        `UPDATE sessions SET group_count = ${value} ${RECORDED_WITH_GROUPS}`,
      );
      await restoreBackup(target, backup);
      expect(await target.query('SELECT group_count FROM sessions')).toEqual([
        { group_count: expected },
      ]);
    },
  );

  it('SEC-10 RM-03 recontrôle : séance préparée à groupes passée à NULL après la vérification, restaurée', async () => {
    const backup = await verified(await exported());
    // Présent ou Excusé seulement sur une séance non enregistrée (ticket 059).
    await alter(
      backup.path,
      "UPDATE sessions SET state = 'prepared', group_count = NULL",
      "UPDATE attendances SET status = 'excused' WHERE status = 'late'",
    );
    await restoreBackup(target, backup);
    expect(await target.query('SELECT state, group_count FROM sessions')).toEqual([
      { state: 'prepared', group_count: null },
    ]);
  });

  it('SEC-10 RM-03 aller-retour d’une séance préparée à groupes et group_count NULL', async () => {
    await source.execute(
      "INSERT INTO sessions (id, season_id, date, start_time, state) VALUES (9, 1, '2026-12-09', '17:30', 'prepared')",
    );
    await source.execute('INSERT INTO session_groups (session_id, group_id) VALUES (9, 1), (9, 2)');
    await restoreBackup(target, await verified(await exported()));
    expect(await target.query('SELECT group_count FROM sessions WHERE id = 9')).toEqual([
      { group_count: null },
    ]);
    const restored = await snapshot(target);
    const expected = await snapshot(source);
    for (const table of Object.keys(expected).filter((t) => t !== 'settings'))
      expect({ table, rows: restored[table] }).toEqual({
        table,
        rows: expected[table],
      });
  });

  // État inconnu : refusé par `checkRows` (isSessionState) et par le CHECK du schéma, à la
  // vérification (integrity_check, avant checkRows) et au recontrôle de la restauration.
  const FORGED_STATE = [
    'PRAGMA ignore_check_constraints = ON',
    "UPDATE sessions SET state = 'forged', group_count = NULL",
  ];

  it('SEC-10 état de séance inconnu refusé à la vérification', async () => {
    const path = await exported();
    await alter(path, ...FORGED_STATE);
    const result = await verifyBackup(path, dir.path('verif.db'), deps);
    expect(result).toEqual({ ok: false, reason: 'DAMAGED' });
  });

  it('SEC-10 état de séance inconnu passé après la vérification : refusé au recontrôle', async () => {
    const backup = await verified(await exported());
    await alter(backup.path, ...FORGED_STATE);
    await expectRefusedAndIntact(backup);
  });
});
