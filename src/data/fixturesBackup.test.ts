/**
 * @jest-environment node
 */
// SEC-10, RM-03 (ticket 043c) : les jeux fictifs des tests écrivent `sessions.group_count` comme
// `sessionsRepo.record` (nombre de lignes `session_groups` à l'écriture, NULL sans groupe), et
// chacun fait l'aller-retour export, vérification, restauration sans changer `checkRows`. Le jour
// de la vérification est pris dans les dates de chaque jeu. Données fictives seulement (SEC-13).

import { alertsWorld } from '@/__fixtures__/alertsSeed';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { oldSeason, TODAY as PURGE_TODAY } from '@/__fixtures__/purgeSeed';
import { seed } from '@/__fixtures__/seed';
import { STATS_TODAY, statsSeed } from '@/__fixtures__/statsSeed';
import { exportBackup, restoreBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import { checkRows } from '@/data/backupRows';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

/** Jeu des alertes : séances à un, deux et zéro groupe, et une séance préparée. */
const alertsSet = async (db: Db) => {
  const w = alertsWorld(db);
  const season = await w.season('Saison 2026-2027', '2026-09-01', '2027-07-31', true);
  const poussins = await w.group(season, 'Poussins');
  const benjamins = await w.group(season, 'Benjamins');
  const alix = await w.member('Exemple', 'Alix');
  await w.enroll(alix, poussins, '2026-09-01');
  await w.session(season, [poussins], '2026-11-02', '18:00', [[alix, 'absent']]);
  await w.session(season, [poussins, benjamins], '2026-11-03', '18:00', [[alix, 'absent']]);
  await w.session(season, [], '2026-11-04', '18:00', [[alix, 'absent']]);
  await w.session(season, [poussins], '2026-11-05', '18:00', [], 'prepared');
};

const SETS: [string, string, (db: Db) => Promise<unknown>][] = [
  ['seed', '2026-11-27', seed],
  ['alertsSeed', '2026-11-27', alertsSet],
  ['purgeSeed', PURGE_TODAY, async (db) => oldSeason(db, await seed(db))],
  ['statsSeed', STATS_TODAY, statsSeed],
];

/** Séances dont `group_count` n'est pas celui qu'écrirait `record` (aucun groupe supprimé ici). */
const mismatched = (db: Db) =>
  db.query<{ id: number }>(
    `SELECT id FROM sessions WHERE group_count IS NOT
       (SELECT NULLIF(count(*), 0) FROM session_groups sg WHERE sg.session_id = sessions.id)`,
  );

const withGroupsAndNull = (db: Db) =>
  db.query<{ id: number }>(
    `SELECT id FROM sessions s WHERE s.group_count IS NULL
       AND EXISTS (SELECT 1 FROM session_groups sg WHERE sg.session_id = s.id)`,
  );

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

describe('SEC-10 RM-03 jeux fictifs : group_count écrit comme record, aller-retour sauvegarde', () => {
  let dir: ReturnType<typeof tempDir>;
  const opened: Db[] = [];
  const open = async (path?: string) => {
    const db = await prepareDatabase(openNodeDb(path));
    opened.push(db);
    return db;
  };
  beforeEach(() => {
    dir = tempDir();
  });
  afterEach(async () => {
    for (const db of opened.splice(0)) await db.close();
    dir.remove();
  });

  it.each(SETS)('%s : chaque séance a le group_count de record', async (_name, _today, fill) => {
    const db = await open();
    await fill(db);
    expect(await withGroupsAndNull(db)).toEqual([]);
    expect(await mismatched(db)).toEqual([]);
  });

  it.each(SETS)(
    '%s : export, vérification et restauration à l’identique',
    async (_n, today, fill) => {
      const source = await open();
      await fill(source);
      const path = dir.path('copie.db');
      await exportBackup(source, path, today);
      const result = await verifyBackup(path, dir.path('verif.db'), {
        files: nodeFiles,
        open: openNode,
        today,
      });
      if (!result.ok) throw new Error(`sauvegarde refusée : ${result.reason}`);
      const target = await open(dir.path('kila.db'));
      await restoreBackup(target, result.backup);
      expect(await snapshot(target)).toEqual(await snapshot(source));
      expect(await withGroupsAndNull(target)).toEqual([]);
    },
  );

  // Règle stricte (ticket 043d) : une séance enregistrée à groupes doit avoir son nombre figé.
  it('SEC-10 RM-03 accepte une séance sans groupe à group_count NULL, refuse une séance enregistrée à groupes et NULL', async () => {
    const db = await open();
    await seed(db);
    await db.execute(
      "INSERT INTO sessions (season_id, date, start_time, state) VALUES (1, '2026-11-26', '10:00', 'recorded')",
    );
    expect(await checkRows(db, '2026-11-27')).toBeNull();
    await db.execute('UPDATE sessions SET group_count = NULL');
    expect(await checkRows(db, '2026-11-27')).toBe('INVALID_DATA');
  });
});
