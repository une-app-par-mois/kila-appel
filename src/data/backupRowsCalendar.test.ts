/**
 * @jest-environment node
 */
// SEC-10 (ticket 059) : lignes du calendrier rejouées contre les règles de l'appli, à la
// vérification d'une sauvegarde et au recontrôle de la restauration. Créneau ponctuel (F-10,
// EX-33, Q14), groupes d'un créneau ou d'une séance (F-11, borne du 052a), séances non
// enregistrées (EX-36, EX-38, RM-03). Données fictives seulement (SEC-13).
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { exportBackup, restoreBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import { checkRows } from '@/data/backupRows';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const TODAY = '2026-11-27';
// Identifiants fixes ajoutés au jeu fictif `seed` (créneau 1 hebdomadaire, saisons 1 et 2).
const ONE_OFF = 10;
const PREPARED = 20;
const FREE = 21;

/** Le jeu `seed`, plus un stage ponctuel à 3 dates et 2 groupes, une séance préparée du stage
 *  (Présent, Excusé) et une séance préparée sans créneau (EX-39). */
const calendar = async (db: Db, s: Seeded) => {
  await db.execute("INSERT INTO groups (id, season_id, name) VALUES (30, ?, 'Benjamins')", [
    s.seasonId,
  ]);
  await db.execute(
    `INSERT INTO slots (id, season_id, weekday, start_time, duration_min, name, schedule_from)
     VALUES (?, ?, NULL, '10:00', 120, 'Stage', '2026-11-27')`,
    [ONE_OFF, s.seasonId],
  );
  for (const group of [s.groupId, 30])
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [ONE_OFF, group]);
  for (const date of ['2026-12-19', '2026-12-20', '2026-12-21'])
    await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [ONE_OFF, date]);
  const prepared: [number, number | null][] = [
    [PREPARED, ONE_OFF],
    [FREE, null],
  ];
  for (const [id, slot] of prepared) {
    await db.execute(
      `INSERT INTO sessions (id, season_id, slot_id, date, start_time, state)
       VALUES (?, ?, ?, '2026-12-19', '10:00', 'prepared')`,
      [id, s.seasonId, slot],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
  }
  await db.execute(
    "INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, 'present'), (?, ?, 'excused')",
    [PREPARED, s.memberId, PREPARED, s.otherMemberId],
  );
};

/** `n` dates de plus au stage (à partir du 2027-01-01, jour après jour). */
const moreDates = (n: number) =>
  `WITH RECURSIVE k(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM k WHERE i < ${n - 1})
   INSERT INTO slot_dates (slot_id, date) SELECT ${ONE_OFF}, date('2027-01-01', '+' || i || ' days') FROM k`;

/** `n` groupes de plus dans la saison 1, liés à `table` (slot_groups ou session_groups). */
const moreGroups = (n: number, table: string, owner: string, id: number) => [
  `WITH RECURSIVE k(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM k WHERE i < ${n})
   INSERT INTO groups (id, season_id, name) SELECT 100 + i, 1, 'Groupe ' || i FROM k`,
  `INSERT INTO ${table} (${owner}, group_id) SELECT ${id}, id FROM groups WHERE id > 100`,
];

// Refus : chaque modification d'une copie que l'appli n'aurait jamais écrite.
const REFUSED: [string, string[]][] = [
  ['F-10 date d’un créneau hebdomadaire', ["INSERT INTO slot_dates VALUES (1, '2026-12-05')"]],
  ['EX-33 créneau ponctuel sans date', [`DELETE FROM slot_dates WHERE slot_id = ${ONE_OFF}`]],
  ['Q14 créneau ponctuel à 61 dates', [moreDates(58)]],
  ['EX-07 jour de créneau 0', ['UPDATE slots SET weekday = 0 WHERE id = 1']],
  ['EX-07 jour de créneau 8', ['UPDATE slots SET weekday = 8 WHERE id = 1']],
  ['F-11 groupe d’une autre saison sur un créneau', ['INSERT INTO slot_groups VALUES (10, 2)']],
  ['F-11 créneau à 51 groupes', moreGroups(49, 'slot_groups', 'slot_id', ONE_OFF)],
  ['F-11 séance à 51 groupes', moreGroups(50, 'session_groups', 'session_id', PREPARED)],
  ...(['absent', 'late'] as const).flatMap((status): [string, string[]][] =>
    (['prepared', 'cancelled', 'unscheduled'] as const).map((state) => [
      `EX-36 EX-38 séance ${state} qui porte ${status}`,
      [
        `UPDATE sessions SET state = '${state}' WHERE id = ${PREPARED}`,
        `UPDATE attendances SET status = '${status}' WHERE session_id = ${PREPARED}`,
      ],
    ]),
  ),
  ...(['prepared', 'cancelled', 'unscheduled'] as const).map((state): [string, string[]] => [
    `RM-03 séance ${state} qui porte un group_count`,
    [`UPDATE sessions SET state = '${state}', group_count = 1 WHERE id = ${PREPARED}`],
  ]),
  [
    'SEC-10 séance d’une autre saison que son créneau',
    [`UPDATE sessions SET season_id = 2 WHERE id = ${PREPARED}`],
  ],
  [
    'SEC-10 séance enregistrée d’une autre saison que son créneau',
    ['UPDATE sessions SET season_id = 2 WHERE id = 1'],
  ],
];

// Acceptés : ce que l'appli écrit ou admet.
const ACCEPTED: [string, string[]][] = [
  ['Q14 créneau ponctuel à 60 dates', [moreDates(57)]],
  ['F-11 créneau à 50 groupes', moreGroups(48, 'slot_groups', 'slot_id', ONE_OFF)],
  ['F-11 séance à 50 groupes', moreGroups(49, 'session_groups', 'session_id', PREPARED)],
  [
    'EX-38 séance annulée qui garde Présent et Excusé',
    [`UPDATE sessions SET state = 'cancelled' WHERE id = ${PREPARED}`],
  ],
  [
    'EX-38 séance non planifiée qui garde Présent et Excusé',
    [`UPDATE sessions SET state = 'unscheduled' WHERE id = ${PREPARED}`],
  ],
  [
    'EX-39 séance non enregistrée sans créneau, à statut',
    [`INSERT INTO attendances VALUES (${FREE}, 1, 'excused')`],
  ],
  [
    'EX-07 séance dont la date ne tombe plus sur son créneau',
    [`UPDATE sessions SET date = '2026-12-24' WHERE id = ${PREPARED}`],
  ],
  [
    'EX-33 date de ponctuel hors des dates de sa saison (058b, découpage du 058)',
    ["INSERT INTO slot_dates VALUES (10, '2028-01-01')"],
  ],
];

describe('SEC-10 checkRows : lignes du calendrier (ticket 059)', () => {
  let db: Db;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    await calendar(db, await seed(db));
    // Les contraintes de la base sont contournées : seule checkRows doit refuser.
    await db.execute('PRAGMA ignore_check_constraints = ON');
    await db.execute('PRAGMA foreign_keys = OFF');
  });
  afterEach(async () => {
    await db.close();
  });

  it('SEC-10 EX-36 accepte le jeu : ponctuel, séance préparée à Présent et Excusé', async () => {
    expect(await checkRows(db, TODAY)).toBeNull();
  });

  it.each(REFUSED)('SEC-10 refuse : %s', async (_cas, statements) => {
    for (const statement of statements) await db.execute(statement);
    expect(await checkRows(db, TODAY)).toBe('INVALID_DATA');
  });

  it.each(ACCEPTED)('SEC-10 accepte : %s', async (_cas, statements) => {
    for (const statement of statements) await db.execute(statement);
    expect(await checkRows(db, TODAY)).toBeNull();
  });

  // F3 (revue de sécurité du 059) : statuts permis par checkRows = statuts que `prepare` écrit.
  it.each(['present', 'absent', 'late', 'excused'] as const)(
    'SEC-10 EX-36 statut %s sur une séance préparée : checkRows et prepare d’accord',
    async (status) => {
      const repo = sessionStatesRepo(db, { date: '2026-12-15', time: '12:00' });
      const written = await repo.prepare(ONE_OFF, '2026-12-19', [{ memberId: 1, status }]).then(
        () => true,
        () => false,
      );
      await db.execute(`UPDATE attendances SET status = ? WHERE session_id = ${PREPARED}`, [
        status,
      ]);
      expect((await checkRows(db, TODAY)) === null).toBe(written);
      expect(written).toBe(status === 'present' || status === 'excused');
    },
  );

  // Ticket 043d, venu de backupRows.test.ts : NULL admis hors d'une séance enregistrée.
  it.each(['prepared', 'cancelled', 'unscheduled'])(
    'SEC-10 RM-03 accepte une séance %s à groupes et group_count NULL, pas un nombre nul',
    async (state) => {
      await db.execute(`UPDATE sessions SET state = ? WHERE id = ${PREPARED}`, [state]);
      expect(await checkRows(db, TODAY)).toBeNull();
      await db.execute(`UPDATE sessions SET group_count = 0 WHERE id = ${PREPARED}`);
      expect(await checkRows(db, TODAY)).toBe('INVALID_DATA');
    },
  );
});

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

describe('SEC-10 recontrôle de la restauration : lignes du calendrier (ticket 059)', () => {
  let dir: ReturnType<typeof tempDir>;
  let source: Db;
  let target: Db;
  let copies = 0;
  beforeEach(async () => {
    dir = tempDir();
    source = await prepareDatabase(openNodeDb());
    await calendar(source, await seed(source));
    target = await prepareDatabase(openNodeDb(dir.path('kila.db')));
    await seed(target);
  });
  afterEach(async () => {
    await source.close();
    await target.close();
    dir.remove();
  });

  /** Sauvegarde vérifiée, puis modifiée hors de l'appli : seule la restauration la voit. */
  const verifiedThenAltered = async (statements: string[]) => {
    const path = dir.path('copie.db');
    await exportBackup(source, path, TODAY);
    const result = await verifyBackup(path, `${path}.verif-${++copies}`, {
      files: nodeFiles,
      open: openNode,
      today: TODAY,
    });
    if (!result.ok) throw new Error(`sauvegarde refusée : ${result.reason}`);
    const copy = openNodeDb(result.backup.path);
    await copy.execute('PRAGMA ignore_check_constraints = ON');
    for (const statement of statements) await copy.execute(statement);
    await copy.close();
    return result.backup;
  };

  // F1 (revue de sécurité du 059) : les jours 0 et 8 sont aussi arrêtés par le CHECK de la base
  // de l'appli à l'insertion : au recontrôle, ce ne sont que des témoins.
  const RECHECKED = REFUSED.map(([cas, statements]): [string, string[]] => [
    cas.startsWith('EX-07 jour') ? `${cas} (témoin : aussi arrêté par le CHECK)` : cas,
    statements,
  ]);

  it.each(RECHECKED)('SEC-10 recontrôle refuse, base inchangée : %s', async (_cas, statements) => {
    const backup = await verifiedThenAltered(statements);
    const before = await snapshot(target);
    await expect(restoreBackup(target, backup)).rejects.toMatchObject({
      code: 'RESTORE_FAILED',
    });
    expect(await snapshot(target)).toEqual(before);
  });

  it('SEC-10 témoin : la même copie, non modifiée, est restaurée à l’identique', async () => {
    await restoreBackup(target, await verifiedThenAltered([]));
    const withoutSettings = async (db: Db) => {
      const { settings: _ignored, ...rest } = await snapshot(db);
      return rest;
    };
    expect(await withoutSettings(target)).toEqual(await withoutSettings(source));
  });
});
