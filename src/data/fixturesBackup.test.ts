/**
 * @jest-environment node
 */
// SEC-10, RM-03 (ticket 043c) : les jeux fictifs des tests écrivent `sessions.group_count` comme
// `sessionsRepo.record` (nombre de lignes `session_groups` à l'écriture, NULL sans groupe ; NULL
// sur une séance non enregistrée, ticket 059), et chacun fait l'aller-retour export, vérification,
// restauration sans changer `checkRows`. Le jour de la vérification est pris dans les dates de
// chaque jeu. Données fictives seulement (SEC-13).

import { alertsWorld } from '@/__fixtures__/alertsSeed';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { oldSeason, TODAY as PURGE_TODAY } from '@/__fixtures__/purgeSeed';
import { seed } from '@/__fixtures__/seed';
import { STATS_TODAY, statsSeed } from '@/__fixtures__/statsSeed';
import { exportBackup, restoreBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import { checkRows } from '@/data/backupRows';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { slotsRepo } from '@/data/slotsRepo';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const NOW = { date: '2026-11-27', time: '12:00' }; // après les séances enregistrées (F-13 Q3)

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

/**
 * Jeu du jalon 4 (ticket 059), écrit par les dépôts : un stage ponctuel à deux groupes (F-10,
 * F-11), sa séance commune enregistrée, des séances préparée, annulée, non planifiée, et annulée
 * puis rétablie (EX-36, EX-38) ; un tournoi enregistré et préparé, puis supprimé : la séance
 * enregistrée reste sans créneau (EX-07), la préparée est effacée (058a) ;
 * un groupe archivé encore lié au stage (EX-02). Heure de l'appareil injectée.
 */
const calendarSet = async (db: Db) => {
  const s = await seed(db);
  const { lastInsertRowId: benjamins } = await db.execute(
    "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins')",
    [s.seasonId],
  );
  const groupIds = [s.groupId, benjamins];
  const stage = await slotsRepo(db).create(
    s.seasonId,
    {
      weekday: null,
      startTime: '10:00',
      durationMin: 120,
      place: 'Dojo',
      name: 'Stage',
      groupIds,
      dates: ['2026-11-21', '2026-11-29', '2026-12-01', '2026-12-02', '2026-12-03'],
    },
    '2026-11-20',
  );
  await recordSession(db, NOW, {
    slotId: stage,
    groupIds,
    date: '2026-11-21',
    startTime: '10:00',
    statuses: [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'absent' },
    ],
    comment: null,
  });
  const states = sessionStatesRepo(db, NOW);
  await states.prepare(stage, '2026-11-29', [{ memberId: s.memberId, status: 'excused' }]);
  await states.prepare(stage, '2026-12-01', [{ memberId: s.otherMemberId, status: 'present' }]);
  await states.cancel(stage, '2026-12-01');
  await states.unschedule(stage, '2026-12-02');
  await states.prepare(stage, '2026-12-03', [{ memberId: s.memberId, status: 'excused' }]);
  await states.cancel(stage, '2026-12-03');
  await states.restore(stage, '2026-12-03');
  const tournament = await slotsRepo(db).create(
    s.seasonId,
    {
      weekday: null,
      startTime: '14:00',
      durationMin: 60,
      place: null,
      name: 'Tournoi',
      groupIds,
      dates: ['2026-11-22', '2026-11-30'],
    },
    '2026-11-20',
  );
  await recordSession(db, NOW, {
    slotId: tournament,
    groupIds,
    date: '2026-11-22',
    startTime: '14:00',
    statuses: [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'late' },
    ],
    comment: null,
  });
  await states.prepare(tournament, '2026-11-30', [
    { memberId: s.memberId, status: 'present' },
    { memberId: s.otherMemberId, status: 'excused' },
  ]);
  await slotsRepo(db).remove(tournament);
  await groupsRepo(db).archive(benjamins, '2026-11-27');
};

const SETS: [string, string, (db: Db) => Promise<unknown>][] = [
  ['seed', '2026-11-27', seed],
  ['alertsSeed', '2026-11-27', alertsSet],
  ['purgeSeed', PURGE_TODAY, async (db) => oldSeason(db, await seed(db))],
  ['statsSeed', STATS_TODAY, statsSeed],
  ['jalon 4', '2026-11-27', calendarSet],
];

/**
 * Séances dont `group_count` n'est pas celui qu'écrirait l'appli (aucun groupe supprimé ici) :
 * enregistrée, le nombre de groupes écrits (NULL sans groupe) ; non enregistrée, NULL (054a F3).
 */
const mismatched = (db: Db) =>
  db.query<{ id: number }>(
    `SELECT id FROM sessions WHERE group_count IS NOT CASE WHEN state = 'recorded' THEN
       (SELECT NULLIF(count(*), 0) FROM session_groups sg WHERE sg.session_id = sessions.id) END`,
  );

const withGroupsAndNull = (db: Db) =>
  db.query<{ id: number }>(
    `SELECT id FROM sessions s WHERE s.state = 'recorded' AND s.group_count IS NULL
       AND EXISTS (SELECT 1 FROM session_groups sg WHERE sg.session_id = s.id)`,
  );

/** Le jeu du jalon 4 a bien ses trois états et son ponctuel (ticket 059). */
it('SEC-10 F-10 EX-38 jeu du jalon 4 : ponctuels, séances des quatre états, créneau supprimé, groupe archivé', async () => {
  const db = await prepareDatabase(openNodeDb());
  await calendarSet(db);
  expect(
    await db.query(
      `SELECT s.date, s.slot_id AS slot, s.state, s.group_count, (SELECT count(*)
         FROM session_groups g WHERE g.session_id = s.id) AS groups,
         (SELECT group_concat(a.status) FROM attendances a WHERE a.session_id = s.id) AS statuses
       FROM sessions s WHERE s.id > 1 ORDER BY s.date`,
    ),
  ).toEqual([
    {
      date: '2026-11-21',
      slot: 2,
      state: 'recorded',
      group_count: 2,
      groups: 2,
      statuses: 'present,absent',
    },
    // Créneau supprimé après l'appel : la séance enregistrée reste, sans créneau, avec ses groupes
    // et ses statuts (EX-07).
    {
      date: '2026-11-22',
      slot: null,
      state: 'recorded',
      group_count: 2,
      groups: 2,
      statuses: 'present,late',
    },
    {
      date: '2026-11-29',
      slot: 2,
      state: 'prepared',
      group_count: null,
      groups: 2,
      statuses: 'excused',
    },
    {
      date: '2026-12-01',
      slot: 2,
      state: 'cancelled',
      group_count: null,
      groups: 2,
      statuses: 'present',
    },
    {
      date: '2026-12-02',
      slot: 2,
      state: 'unscheduled',
      group_count: null,
      groups: 2,
      statuses: null,
    },
    // Préparée, annulée puis rétablie (EX-38) : préparée à nouveau, ses statuts gardés.
    {
      date: '2026-12-03',
      slot: 2,
      state: 'prepared',
      group_count: null,
      groups: 2,
      statuses: 'excused',
    },
  ]);
  // 058a : la séance préparée du créneau supprimé a disparu ; aucune séance non enregistrée
  // sans créneau n'est écrite par l'appli.
  expect(
    await db.query("SELECT date FROM sessions WHERE slot_id IS NULL AND state <> 'recorded'"),
  ).toEqual([]);
  expect(await db.query("SELECT id FROM sessions WHERE date = '2026-11-30'")).toEqual([]);
  expect(await db.query('SELECT count(*) AS n FROM slot_dates WHERE slot_id = 2')).toEqual([
    { n: 5 },
  ]);
  // EX-02 : un groupe archivé reste lié au créneau.
  expect(
    await db.query(
      `SELECT count(*) AS n FROM slot_groups sg JOIN groups g ON g.id = sg.group_id
       WHERE sg.slot_id = 2 AND g.archived_at IS NOT NULL`,
    ),
  ).toEqual([{ n: 1 }]);
  await db.close();
});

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

  it.each(SETS)(
    '%s : chaque séance a le group_count qu’écrirait l’appli',
    async (_name, _today, fill) => {
      const db = await open();
      await fill(db);
      expect(await withGroupsAndNull(db)).toEqual([]);
      expect(await mismatched(db)).toEqual([]);
    },
  );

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
