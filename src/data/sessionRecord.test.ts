/**
 * @jest-environment node
 */
// Ticket 051 (zone sensible) : appel d'un créneau ponctuel ou à plusieurs groupes. Une séance
// commune, tous les groupes actifs du créneau écrits, group_count figé (043d), RM-03, RM-05, EX-14.
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import { attendanceExportRepo } from '@/data/attendanceExportRepo';
import { exportBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { reportRepo } from '@/data/reportRepo';
import { recordSession } from '@/data/sessionRecord';
import { slotsRepo } from '@/data/slotsRepo';
import { statsRepo } from '@/data/statsRepo';
import { customPeriod } from '@/domain/statsPeriod';
import type { RollCallInput } from '@/domain/validation';
import { loadMissingRollCalls } from '@/hooks/useRollCall';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

// Mercredi : jour du créneau hebdomadaire du jeu fictif (mercredi 17:30).
const TODAY = '2026-12-02';
const NAMES = ['Alix', 'Exemple', 'Sam', 'Fictif', 'Lou', 'Essai', 'Poussins', 'Aînés'];

describe('Enregistrement d’un appel de créneau commun ou ponctuel (ticket 051)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  let louId: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Deuxième groupe du créneau du mercredi, avec son membre fictif.
    ainesId = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      ainesId,
    ]);
    louId = (
      await db.execute("INSERT INTO members (last_name, first_name) VALUES ('Essai', 'Lou')")
    ).lastInsertRowId;
    await enroll(louId, ainesId);
  });
  afterEach(async () => {
    await db.close();
  });

  const enroll = (memberId: number, groupId: number) =>
    db.execute('INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, ?)', [
      memberId,
      groupId,
      '2026-09-01',
    ]);
  const call = (overrides: Partial<RollCallInput> = {}): RollCallInput => ({
    slotId: s.slotId,
    groupId: s.groupId,
    date: TODAY,
    startTime: '17:30',
    statuses: [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'absent' },
      { memberId: louId, status: 'late' },
    ],
    comment: null,
    ...overrides,
  });
  const groupsOf = (id: number) =>
    db.query('SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id', [id]);
  const groupCount = async (id: number) =>
    (await db.query<{ n: number }>('SELECT group_count AS n FROM sessions WHERE id = ?', [id]))[0]
      ?.n;
  /** Créneau ponctuel du samedi 10:00, à ces dates, lié au groupe des Poussins. */
  const oneOff = async (dates: string[]) => {
    const { lastInsertRowId: id } = await db.execute(
      `INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from)
       VALUES (?, NULL, '10:00', 60, '2026-09-01')`,
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [id, s.groupId]);
    for (const date of dates)
      await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [id, date]);
    return id;
  };
  const poussins = (overrides: Partial<RollCallInput> = {}) =>
    call({ statuses: [{ memberId: s.memberId, status: 'present' }], ...overrides });

  it('RM-03 séance commune à deux groupes : une séance, deux groupes, une présence par membre', async () => {
    const id = await recordSession(db, TODAY, call());
    expect(await count(db, 'sessions', 'slot_id = ? AND date = ?', [s.slotId, TODAY])).toBe(1);
    expect(await groupsOf(id)).toEqual(
      [{ group_id: s.groupId }, { group_id: ainesId }].sort((a, b) => a.group_id - b.group_id),
    );
    expect(await count(db, 'attendances', 'session_id = ?', [id])).toBe(3);
  });

  it('RM-03 group_count = 2 puis verifyBackup accepte la sauvegarde (043d)', async () => {
    const id = await recordSession(db, TODAY, call());
    expect(await groupCount(id)).toBe(2);
    const dir = tempDir();
    try {
      const path = dir.path('copie.db');
      await exportBackup(db, path, TODAY);
      const result = await verifyBackup(path, dir.path('verif.db'), {
        files: nodeFiles,
        open: openNode,
        today: TODAY,
      });
      expect(result.ok).toBe(true);
    } finally {
      dir.remove();
    }
  });

  it('RM-03 groupe archivé non écrit, group_count = 1 ; son membre refusé', async () => {
    await db.execute("UPDATE groups SET archived_at = '2026-11-30' WHERE id = ?", [ainesId]);
    await expect(recordSession(db, TODAY, call())).rejects.toMatchObject({ code: 'NOT_ENROLLED' });
    const id = await recordSession(db, TODAY, call({ statuses: call().statuses.slice(0, 2) }));
    expect(await groupsOf(id)).toEqual([{ group_id: s.groupId }]);
    expect(await groupCount(id)).toBe(1);
  });

  it('RM-03 groupe d’une autre saison lié au créneau : non écrit, son membre refusé', async () => {
    // Lien forgé (sauvegarde modifiée) : Benjamins, de la saison précédente, sur le créneau.
    const [other] = await db.query<{ id: number }>('SELECT id FROM groups WHERE season_id = ?', [
      s.otherSeasonId,
    ]);
    const otherId = other?.id ?? 0;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      otherId,
    ]);
    const { lastInsertRowId: noa } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Témoin', 'Noa')",
    );
    await enroll(noa, otherId);
    const statuses = [...call().statuses, { memberId: noa, status: 'present' as const }];
    await expect(recordSession(db, TODAY, call({ statuses }))).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    await expect(recordSession(db, TODAY, call({ groupId: otherId }))).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    const id = await recordSession(db, TODAY, call());
    expect(await groupsOf(id)).toEqual(
      [{ group_id: s.groupId }, { group_id: ainesId }].sort((a, b) => a.group_id - b.group_id),
    );
    expect(await groupCount(id)).toBe(2);
  });

  it('RM-05 un deuxième appel du créneau à la même date est refusé, par l’un ou l’autre groupe', async () => {
    await recordSession(db, TODAY, call());
    for (const groupId of [s.groupId, ainesId])
      await expect(recordSession(db, TODAY, call({ groupId }))).rejects.toMatchObject({
        code: 'ALREADY_RECORDED',
      });
    expect(await count(db, 'sessions', 'date = ?', [TODAY])).toBe(1);
  });

  it('EX-33 ponctuel : date passée enregistrée, date hors de ses dates refusée', async () => {
    const slotId = await oneOff(['2026-11-21', '2026-12-19']);
    const id = await recordSession(
      db,
      TODAY,
      poussins({ slotId, date: '2026-11-21', startTime: '10:00' }),
    );
    expect(await groupCount(id)).toBe(1);
    for (const bad of [
      { date: '2026-11-28' }, // samedi hors de ses dates
      { date: '2026-12-19' }, // une de ses dates, future
      { date: '2026-11-21', startTime: '17:30' }, // autre heure
    ])
      await expect(
        recordSession(db, TODAY, poussins({ slotId, startTime: '10:00', ...bad })),
      ).rejects.toMatchObject({ code: 'NOT_A_SLOT_SESSION' });
    const empty = await oneOff([]);
    await expect(
      recordSession(db, TODAY, poussins({ slotId: empty, date: '2026-11-21', startTime: '10:00' })),
    ).rejects.toMatchObject({ code: 'NOT_A_SLOT_SESSION' });
  });

  it('EX-33 EX-17 appel manquant d’un ponctuel créé par slotsRepo : la date passée, puis enregistrée', async () => {
    const dates = ['2026-11-21', '2026-12-19'];
    const input = { weekday: null, startTime: '10:00', durationMin: 60, place: null, name: null };
    const slotId = await slotsRepo(db).create(
      s.seasonId,
      { ...input, groupIds: [s.groupId], dates },
      TODAY,
    );
    const missing = async () =>
      (await loadMissingRollCalls(db, { date: TODAY, time: '12:00' }, { keepShown: true }))
        .filter((m) => m.slotId === slotId)
        .map((m) => [m.date, m.groupName]);
    expect(await missing()).toEqual([['2026-11-21', 'Poussins']]);
    await recordSession(db, TODAY, poussins({ slotId, date: '2026-11-21', startTime: '10:00' }));
    expect(await missing()).toEqual([]);
  });

  it('RM-03 membre inscrit à aucun des groupes refusé, rien n’est écrit ; inscrit aux deux : une présence', async () => {
    const { lastInsertRowId: nobody } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Témoin', 'Noa')",
    );
    const statuses = [...call().statuses, { memberId: nobody, status: 'present' as const }];
    await expect(recordSession(db, TODAY, call({ statuses }))).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    expect(await count(db, 'sessions', 'date = ?', [TODAY])).toBe(0);
    await enroll(s.memberId, ainesId);
    const id = await recordSession(db, TODAY, call());
    expect(
      await count(db, 'attendances', 'session_id = ? AND member_id = ?', [id, s.memberId]),
    ).toBe(1);
  });

  it('RM-03 un membre archivé est refusé ; une liste vide s’enregistre', async () => {
    await db.execute("UPDATE members SET archived_at = '2026-11-30' WHERE id = ?", [louId]);
    await expect(recordSession(db, TODAY, call())).rejects.toMatchObject({ code: 'NOT_ENROLLED' });
    const id = await recordSession(db, TODAY, call({ statuses: [] }));
    expect(await groupCount(id)).toBe(2);
  });

  it('EX-15 EX-34 groupId hors des groupes actifs du créneau, créneau inconnu ou saison inactive : NOT_FOUND', async () => {
    const { lastInsertRowId: other } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins lundi')",
      [s.seasonId],
    );
    await db.execute("UPDATE groups SET archived_at = '2026-11-30' WHERE id = ?", [ainesId]);
    for (const bad of [{ groupId: other }, { groupId: ainesId }, { slotId: 9999 }])
      await expect(recordSession(db, TODAY, call({ statuses: [], ...bad }))).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    await db.execute('UPDATE seasons SET is_active = 0');
    await expect(recordSession(db, TODAY, poussins())).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await count(db, 'sessions', 'date = ?', [TODAY])).toBe(0);
  });

  it('EX-14 brouillon de cet appel effacé (même né d’un autre groupe du créneau), jamais celui d’un autre appel', async () => {
    // Le jeu fictif a un brouillon du créneau au 02/12, né du groupe des Poussins.
    await db.execute('UPDATE roll_call_draft_groups SET group_id = ?', [ainesId]);
    await recordSession(db, TODAY, call({ date: '2026-11-18' }));
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    await recordSession(db, TODAY, poussins({ slotId: null, startTime: '09:00' }));
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    await recordSession(db, TODAY, call());
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('EX-14 EX-39 appel sans créneau : seul le brouillon sans créneau de ce groupe et cette date part', async () => {
    await db.execute('UPDATE roll_call_drafts SET slot_id = NULL');
    await recordSession(db, TODAY, call({ slotId: null, groupId: ainesId, statuses: [] }));
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    await recordSession(db, TODAY, poussins({ slotId: null }));
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('RM-03 séance commune lue par les statistiques, l’export CSV et le rapport : une séance, présences par groupe', async () => {
    await enroll(s.memberId, ainesId); // Alix compte pour les deux groupes (Q13).
    await recordSession(db, TODAY, call());
    const period = customPeriod(TODAY, TODAY);
    const perGroup = (groups: { name: string; sessions: number; counts: object }[]) =>
      groups
        .map(({ name, sessions, counts }) => ({ name, sessions, counts }))
        .sort((a, b) => a.name.localeCompare(b.name));
    const expected = [
      { name: 'Aînés', sessions: 1, counts: { present: 1, late: 1, excused: 0, absent: 0 } },
      { name: 'Poussins', sessions: 1, counts: { present: 1, late: 0, excused: 0, absent: 1 } },
    ];
    const stats = await statsRepo(db).overview(period);
    expect(stats.sessions).toBe(1);
    expect(stats.counts).toEqual({ present: 1, late: 1, excused: 0, absent: 1 });
    expect(perGroup(stats.groups)).toEqual(expected);
    const report = await reportRepo(db).report(period, null, TODAY);
    expect(report?.sessions).toBe(1);
    expect(perGroup(report?.groups ?? [])).toEqual(expected);
    const rows = await attendanceExportRepo(db).rows(period, null);
    expect(rows.map((r) => [r.firstName, r.groups])).toEqual([
      ['Lou', ['Aînés']],
      ['Alix', ['Aînés', 'Poussins']],
      ['Sam', ['Poussins']],
    ]);
  });

  it('ABS-04 aucun nom dans les messages d’erreur ni au journal', async () => {
    await db.execute("UPDATE members SET archived_at = '2026-11-30' WHERE id = ?", [louId]);
    const errors: unknown[] = [];
    for (const bad of [call(), call({ groupId: 9999 }), call({ date: '2026-11-30' })])
      await recordSession(db, TODAY, bad).catch((e: unknown) => errors.push(e));
    expect(errors).toHaveLength(3);
    const seen = JSON.stringify(
      errors.map((e) => ({ ...(e as object), message: (e as Error).message })),
    );
    for (const name of NAMES) expect(seen).not.toContain(name);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(new RegExp(NAMES.join('|')));
  });
});
