/**
 * @jest-environment node
 */
// Ticket 054a (zone sensible) : une séance préparée ou annulée n'est comptée nulle part (EX-36,
// EX-38) ; une préparée reste un appel manquant et garde sa relance, une annulée non. Lecture
// `get` du dépôt ; SEC-05 et ABS-04 sur des noms piégés. Données fictives seulement (SEC-13).
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import { alertsRepo } from '@/data/alertsRepo';
import { attendanceExportRepo } from '@/data/attendanceExportRepo';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { reportRepo } from '@/data/reportRepo';
import { seasonsRepo } from '@/data/seasonsRepo';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import { statsRepo } from '@/data/statsRepo';
import type { LocalNow } from '@/domain/occurrences';
import { plannedReminders, type ReminderSlot } from '@/domain/reminders';
import { customPeriod } from '@/domain/statsPeriod';
import type { MemberStatus } from '@/domain/validation';
import { loadMissingRollCalls } from '@/hooks/useRollCall';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

const NOW: LocalNow = { date: '2026-12-01', time: '08:00' };
const WED = '2026-12-02';
const TRAP = "Robert'); DROP TABLE sessions; --";
const NAMES = ['Alix', 'Exemple', 'Sam', 'Fictif', 'Poussins', TRAP];

describe('Séances préparées et annulées dans les lectures (ticket 054a)', () => {
  let db: Db;
  let s: Seeded;
  let oneOff: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Créneau ponctuel fictif (jeudi 03/12 et vendredi 04/12, 10:00, 60 min) du groupe du jeu.
    oneOff = (
      await db.execute(
        "INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from) VALUES (?, NULL, '10:00', 60, '2025-09-01')",
        [s.seasonId],
      )
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      oneOff,
      s.groupId,
    ]);
    for (const date of ['2026-12-03', '2026-12-04'])
      await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [oneOff, date]);
  });
  afterEach(async () => {
    await db.close();
  });

  const repo = () => sessionStatesRepo(db, NOW);
  const statuses = (): MemberStatus[] => [
    { memberId: s.memberId, status: 'present' },
    { memberId: s.otherMemberId, status: 'excused' },
  ];
  /** Une préparée le 02/12 et le 03/12, une annulée (préparée avant) le 04/12, statuts écrits. */
  const prepareAndCancel = async () => {
    await repo().prepare(s.slotId, WED, statuses());
    await repo().prepare(oneOff, '2026-12-03', statuses());
    await repo().prepare(oneOff, '2026-12-04', statuses());
    await repo().cancel(oneOff, '2026-12-04');
    expect(
      await count(
        db,
        'attendances',
        "session_id IN (SELECT id FROM sessions WHERE state <> 'recorded')",
      ),
    ).toBe(6);
  };
  const reads = async () => {
    const period = customPeriod('2026-09-01', '2026-12-31');
    const sessions = sessionsRepo(db, '2026-12-31');
    return {
      overview: await statsRepo(db).overview(period),
      group: await statsRepo(db).group(s.groupId, period),
      member: await statsRepo(db).member(s.memberId, s.groupId, period),
      history: await sessions.history({ seasonId: null, groupId: null, from: null }),
      alerts: await alertsRepo(db).list('2026-12-31', 2),
      exportRows: await attendanceExportRepo(db).rows(period, null),
      exportCount: await attendanceExportRepo(db).count(period, null),
      report: await reportRepo(db).report(period, null, '2026-12-31'),
    };
  };

  it('EX-36 EX-38 statistiques, historique, alertes, export CSV et rapport ignorent préparées et annulées', async () => {
    const before = await reads();
    await prepareAndCancel();
    expect(await reads()).toEqual(before);
    const ids = await db.query<{ id: number }>("SELECT id FROM sessions WHERE state <> 'recorded'");
    expect(ids).toHaveLength(3);
    for (const { id } of ids) expect(await sessionsRepo(db, '2026-12-31').get(id)).toBeNull();
  });

  it('EX-36 hasRecorded et firstRecordedDate ne voient pas une préparée ni une annulée', async () => {
    await db.execute('DELETE FROM sessions WHERE id = ?', [s.sessionId]);
    await prepareAndCancel();
    const sessions = sessionsRepo(db, '2026-12-31');
    expect(await sessions.hasRecorded()).toBe(false);
    expect(await sessions.firstRecordedDate()).toBeNull();
  });

  it('EX-17 EX-36 EX-38 une préparée reste un appel manquant, une annulée non', async () => {
    await prepareAndCancel();
    const missing = (await loadMissingRollCalls(db, { date: '2026-12-05', time: '12:00' })).map(
      (m) => `${m.slotId}|${m.date}`,
    );
    expect(missing).toEqual(expect.arrayContaining([`${s.slotId}|${WED}`, `${oneOff}|2026-12-03`]));
    expect(missing).not.toContain(`${oneOff}|2026-12-04`);
  });

  it('EX-28 EX-36 EX-38 la relance d’une préparée part, celle d’une annulée non', async () => {
    await prepareAndCancel();
    const season = await seasonsRepo(db).getActive();
    const seasonId = season?.id ?? 0;
    const planned = plannedReminders({
      slots: (await slotsRepo(db).listBySeason(seasonId)) as ReminderSlot[],
      activeGroupIds: (await groupsRepo(db).listBySeason(seasonId)).map((g) => g.id),
      season,
      sessions: await sessionsRepo(db, NOW.date).reminderSessions(seasonId),
      settings: { enabled: true, delayMin: 30 },
      now: NOW,
    }).map((r) => `${r.slotId}|${r.date}`);
    expect(planned).toEqual(expect.arrayContaining([`${s.slotId}|${WED}`, `${oneOff}|2026-12-03`]));
    expect(planned).not.toContain(`${oneOff}|2026-12-04`);
  });

  it('get : état et statuts des membres encore inscrits à la date dans un groupe actif', async () => {
    expect(await repo().get(s.slotId, WED)).toEqual({ state: null, statuses: [] });
    await repo().prepare(s.slotId, WED, statuses());
    await db.execute("UPDATE enrollments SET end_date = '2026-12-02' WHERE member_id = ?", [
      s.otherMemberId,
    ]);
    expect(await repo().get(s.slotId, WED)).toEqual({
      state: 'prepared',
      statuses: [{ memberId: s.memberId, status: 'present' }],
    });
    await db.execute("UPDATE groups SET archived_at = '2026-11-30' WHERE id = ?", [s.groupId]);
    expect(await repo().get(s.slotId, WED)).toEqual({ state: 'prepared', statuses: [] });
    await expect(repo().get(s.slotId, '02/12/2026')).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
  });

  it('SEC-05 ABS-04 noms piégés écrits tels quels ; aucune saisie exécutée, aucun nom dans les erreurs', async () => {
    await db.execute('UPDATE members SET first_name = ?, last_name = ? WHERE id = ?', [
      TRAP,
      TRAP,
      s.memberId,
    ]);
    await repo().prepare(s.slotId, WED, statuses());
    const errors: unknown[] = [];
    const attempts = [
      () => repo().prepare(s.slotId, `${WED}' OR '1'='1`, statuses()),
      () => repo().prepare(s.slotId, WED, [{ memberId: s.memberId, status: 'absent' }]),
      () => repo().prepare(s.slotId, WED, [{ memberId: 9999, status: 'present' }]),
      () => repo().cancel(s.slotId, '2026-11-25'),
      () => repo().restore(s.slotId, WED),
      () => repo().prepare(s.slotId, '2026-12-09', statuses()),
    ];
    for (const attempt of attempts) await attempt().catch((e: unknown) => errors.push(e));
    expect(errors).toHaveLength(attempts.length);
    const seen = JSON.stringify(
      errors.map((e) => ({ ...(e as object), message: (e as Error).message })),
    );
    for (const name of NAMES) expect(seen).not.toContain(name);
    expect(JSON.stringify(log.mock.calls)).not.toContain(TRAP);
    expect(await count(db, 'sessions')).toBe(2);
    expect((await repo().get(s.slotId, WED)).statuses).toHaveLength(2);
  });
});
