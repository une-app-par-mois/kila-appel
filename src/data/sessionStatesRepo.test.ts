/**
 * @jest-environment node
 */
// Ticket 054a (zone sensible) : préparer, annuler, non planifier, rétablir une séance (F-13).
// EX-36, EX-38, RM-03, RM-05 ; SEC-05, ABS-04. Données fictives seulement (SEC-13).
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import type { LocalNow } from '@/domain/occurrences';
import type { MemberStatus } from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

// Mardi soir : la séance du mercredi 02/12 (17:30, créneau du jeu fictif) est la veille au soir.
const NOW: LocalNow = { date: '2026-12-01', time: '23:00' };
const WED = '2026-12-02';
const NEXT_WED = '2026-12-09'; // J+8 : hors de la fenêtre de préparation.
const RECORDED_FINAL = 'sessions.state : seance enregistree, etat fige (EX-38)';

describe('Dépôt des états de séance (ticket 054a, F-13)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Brouillon du jeu fictif déplacé sur une date passée ; le test EX-14 le ramène au 02/12.
    await db.execute("UPDATE roll_call_drafts SET date = '2026-11-04'");
    ainesId = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      ainesId,
    ]);
  });
  afterEach(async () => {
    await db.close();
  });

  const repo = (now: LocalNow = NOW) => sessionStatesRepo(db, now);
  const none: MemberStatus[] = [];
  /** Refus attendu, avec son code. */
  const refusal = (p: Promise<unknown>, code: string) => expect(p).rejects.toMatchObject({ code });
  const statuses = (): MemberStatus[] => [
    { memberId: s.memberId, status: 'present' },
    { memberId: s.otherMemberId, status: 'excused' },
  ];
  const rowOf = async (date: string, slotId = s.slotId) =>
    (
      await db.query<{ id: number; state: string; group_count: number | null; comment: null }>(
        'SELECT id, state, group_count, comment FROM sessions WHERE slot_id = ? AND date = ?',
        [slotId, date],
      )
    )[0];
  const written = async (date: string) => {
    const row = await rowOf(date);
    if (!row) return null;
    const groups = await db.query<{ group_id: number }>(
      'SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id',
      [row.id],
    );
    const marks = await db.query<{ member_id: number; status: string }>(
      'SELECT member_id, status FROM attendances WHERE session_id = ? ORDER BY member_id',
      [row.id],
    );
    return {
      state: row.state,
      groupCount: row.group_count,
      groups: groups.map((g) => g.group_id),
      statuses: marks.map((m) => [m.member_id, m.status]),
    };
  };
  const recordedOn = async (date: string) => {
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', 'recorded')",
      [s.seasonId, s.slotId, date],
    );
  };
  /** Créneau ponctuel fictif à 10:00, lié au groupe du jeu. */
  const oneOff = async (dates: string[]) => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from) VALUES (?, NULL, '10:00', 60, '2025-09-01')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [id, s.groupId]);
    for (const date of dates)
      await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [id, date]);
    return id;
  };

  it('EX-36 préparer crée une séance préparée, group_count NULL, groupes actifs du créneau', async () => {
    await db.execute("UPDATE groups SET archived_at = '2026-11-30' WHERE id = ?", [ainesId]);
    await repo().prepare(s.slotId, WED, statuses());
    expect(await written(WED)).toEqual({
      state: 'prepared',
      groupCount: null,
      groups: [s.groupId],
      statuses: [
        [s.memberId, 'present'],
        [s.otherMemberId, 'excused'],
      ],
    });
    expect((await rowOf(WED))?.comment).toBeNull();
  });

  it.each(['absent', 'late', 'inconnu'])(
    'EX-36 statut %s refusé (STATUS_INVALID), rien d’écrit',
    async (status) => {
      const bad = [{ memberId: s.memberId, status }] as MemberStatus[];
      await refusal(repo().prepare(s.slotId, WED, bad), 'STATUS_INVALID');
      expect(await rowOf(WED)).toBeUndefined();
    },
  );

  it('EX-36 la veille au soir et J+7 acceptés ; J+8 et séance commencée refusés', async () => {
    const slot = await oneOff(['2026-12-08', '2026-12-09']);
    await repo().prepare(slot, '2026-12-08', none);
    await refusal(repo().prepare(slot, '2026-12-09', none), 'SESSION_NOT_PREPARABLE');
    await refusal(repo().prepare(s.slotId, NEXT_WED, none), 'SESSION_NOT_PREPARABLE');
    await repo({ date: WED, time: '17:29' }).prepare(s.slotId, WED, none);
    await refusal(
      repo({ date: WED, time: '17:30' }).prepare(s.slotId, WED, statuses()),
      'SESSION_NOT_PREPARABLE',
    );
    expect((await written(WED))?.statuses).toEqual([]);
    expect(await count(db, 'sessions', 'slot_id = ? AND date = ?', [slot, '2026-12-09'])).toBe(0);
  });

  it('EX-36 Q12 préparer à nouveau remplace les statuts en entier ; sans statut accepté', async () => {
    await repo().prepare(s.slotId, WED, statuses());
    await repo().prepare(s.slotId, WED, [{ memberId: s.otherMemberId, status: 'present' }]);
    expect((await written(WED))?.statuses).toEqual([[s.otherMemberId, 'present']]);
    await repo().prepare(s.slotId, WED, []);
    expect(await written(WED)).toMatchObject({ state: 'prepared', statuses: [] });
    expect(await count(db, 'sessions', 'date = ?', [WED])).toBe(1);
  });

  it('EX-36 EX-38 une séance enregistrée, annulée ou non planifiée ne se prépare pas', async () => {
    await recordedOn(WED);
    await refusal(repo().prepare(s.slotId, WED, none), 'ALREADY_RECORDED');
    const slot = await oneOff(['2026-12-03', '2026-12-04']);
    await repo().cancel(slot, '2026-12-03');
    await repo().unschedule(slot, '2026-12-04');
    await refusal(repo().prepare(slot, '2026-12-03', none), 'SESSION_CANCELLED');
    await refusal(repo().prepare(slot, '2026-12-04', none), 'SESSION_UNSCHEDULED');
  });

  it('EX-36 occurrence vérifiée : créneau, saison active, groupe actif, date du créneau', async () => {
    const refused = async (slotId: number, date: string, code: string) => {
      await refusal(repo().prepare(slotId, date, none), code);
      await refusal(repo().cancel(slotId, date), code);
    };
    await refused(9999, WED, 'NOT_FOUND');
    await refused(s.slotId, '2026-12-03', 'NOT_A_SLOT_SESSION');
    await refused(s.slotId, '2027-08-04', 'DATE_OUTSIDE_SEASON');
    await refused(s.slotId, '02/12/2026', 'DATE_INVALID');
    await db.execute('UPDATE groups SET archived_at = ? WHERE id IN (?, ?)', [
      '2026-11-30',
      s.groupId,
      ainesId,
    ]);
    await refused(s.slotId, WED, 'NOT_FOUND');
    await db.execute('UPDATE groups SET archived_at = NULL');
    await db.execute('UPDATE seasons SET is_active = 0');
    await refused(s.slotId, WED, 'NOT_FOUND');
    expect(await count(db, 'sessions')).toBe(1);
  });

  it('RM-03 membre non inscrit à la date à un groupe actif du créneau : NOT_ENROLLED, rien d’écrit', async () => {
    const { lastInsertRowId: lou } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Essai', 'Lou')",
    );
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-12-03')",
      [lou, ainesId],
    );
    const louPresent: MemberStatus = { memberId: lou, status: 'present' };
    for (const list of [[louPresent], [...statuses(), { memberId: 9999, status: 'present' }]])
      await refusal(repo().prepare(s.slotId, WED, list as MemberStatus[]), 'NOT_ENROLLED');
    await db.execute("UPDATE members SET archived_at = '2026-11-30' WHERE id = ?", [s.memberId]);
    await refusal(repo().prepare(s.slotId, WED, statuses()), 'NOT_ENROLLED');
    expect(await rowOf(WED)).toBeUndefined();
    await db.execute("UPDATE enrollments SET start_date = '2026-12-02' WHERE member_id = ?", [lou]);
    await repo().prepare(s.slotId, WED, [louPresent]);
    expect((await written(WED))?.statuses).toEqual([[lou, 'present']]);
  });

  it.each([
    ['cancel', 'cancelled'],
    ['unschedule', 'unscheduled'],
  ] as const)(
    'EX-38 %s sans ligne crée la séance %s, sans statut ni group_count',
    async (action, state) => {
      await repo()[action](s.slotId, NEXT_WED);
      expect(await written(NEXT_WED)).toEqual({
        state,
        groupCount: null,
        groups: [s.groupId, ainesId],
        statuses: [],
      });
      // EX-38 (Q5) : une séance passée sans appel s'annule aussi.
      await repo()[action](s.slotId, '2026-11-18');
      expect((await rowOf('2026-11-18'))?.state).toBe(state);
    },
  );

  it('EX-38 annuler une préparée garde ses statuts ; rétablir la rend intacte', async () => {
    await repo().prepare(s.slotId, WED, statuses());
    const prepared = await written(WED);
    await repo().cancel(s.slotId, WED);
    expect(await written(WED)).toEqual({ ...prepared, state: 'cancelled' });
    await repo().restore(s.slotId, WED);
    expect(await written(WED)).toEqual(prepared);
    await repo().unschedule(s.slotId, WED);
    expect((await written(WED))?.statuses).toEqual(prepared?.statuses);
  });

  it('EX-38 ABS-05 rétablir sans préparation supprime la ligne (groupes compris)', async () => {
    await repo().unschedule(s.slotId, NEXT_WED);
    const id = (await rowOf(NEXT_WED))?.id ?? 0;
    await repo().restore(s.slotId, NEXT_WED);
    expect(await rowOf(NEXT_WED)).toBeUndefined();
    expect(await count(db, 'session_groups', 'session_id = ?', [id])).toBe(0);
    expect(await count(db, 'attendances', 'session_id = ?', [id])).toBe(0);
  });

  it('EX-38 rétablir : sans ligne ou préparée NOT_FOUND, enregistrée refusée, saison inactive NOT_FOUND', async () => {
    await refusal(repo().restore(s.slotId, WED), 'NOT_FOUND');
    await repo().prepare(s.slotId, WED, statuses());
    await refusal(repo().restore(s.slotId, WED), 'NOT_FOUND');
    await refusal(repo().restore(s.slotId, '2026-11-25'), 'ALREADY_RECORDED');
    await repo().cancel(s.slotId, WED);
    await db.execute('UPDATE seasons SET is_active = 0');
    await refusal(repo().restore(s.slotId, WED), 'NOT_FOUND');
    expect((await rowOf(WED))?.state).toBe('cancelled');
    await db.execute('UPDATE seasons SET is_active = 1 WHERE id = ?', [s.seasonId]);
    await repo().restore(s.slotId, WED);
    expect((await rowOf(WED))?.state).toBe('prepared');
    await repo().cancel(s.slotId, WED); // Rétablie puis annulée à nouveau.
    expect((await rowOf(WED))?.state).toBe('cancelled');
  });

  it('EX-38 annuler ou non planifier une enregistrée : refusé par le dépôt et par la base', async () => {
    const before = await written('2026-11-25');
    for (const action of ['cancel', 'unschedule'] as const)
      await refusal(repo()[action](s.slotId, '2026-11-25'), 'ALREADY_RECORDED');
    await expect(
      db.execute("UPDATE sessions SET state = 'cancelled' WHERE id = ?", [s.sessionId]),
    ).rejects.toThrow(RECORDED_FINAL);
    expect(await written('2026-11-25')).toEqual(before);
  });

  it('EX-36 EX-38 EX-14 préparer ou annuler avec un appel en cours : refus, rien d’écrit', async () => {
    await repo().prepare(s.slotId, WED, statuses());
    const prepared = await written(WED);
    await db.execute('UPDATE roll_call_drafts SET date = ?', [WED]);
    for (const action of ['cancel', 'unschedule'] as const)
      await refusal(repo()[action](s.slotId, WED), 'DRAFT_IN_PROGRESS');
    await refusal(repo().prepare(s.slotId, WED, none), 'DRAFT_IN_PROGRESS');
    expect(await written(WED)).toEqual(prepared);
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    await repo().cancel(s.slotId, NEXT_WED);
  });

  it('EX-38 une annulée ne passe pas à non planifiée sans être rétablie (et inversement)', async () => {
    await repo().cancel(s.slotId, NEXT_WED);
    await refusal(repo().unschedule(s.slotId, NEXT_WED), 'SESSION_CANCELLED');
    await refusal(repo().cancel(s.slotId, NEXT_WED), 'SESSION_CANCELLED');
    await repo().restore(s.slotId, NEXT_WED);
    await repo().unschedule(s.slotId, NEXT_WED);
    await refusal(repo().cancel(s.slotId, NEXT_WED), 'SESSION_UNSCHEDULED');
  });

  it('RM-05 une seule ligne par créneau et par date, quel que soit l’état', async () => {
    await repo().prepare(s.slotId, WED, statuses());
    await repo().prepare(s.slotId, WED, none);
    await repo().cancel(s.slotId, WED);
    await repo().restore(s.slotId, WED);
    await repo().unschedule(s.slotId, WED);
    expect(await count(db, 'sessions', 'slot_id = ? AND date = ?', [s.slotId, WED])).toBe(1);
  });

  it('EX-18 RM-03 get d’une séance enregistrée : tous ses statuts, membre archivé compris', async () => {
    await db.execute("UPDATE members SET archived_at = '2026-11-30' WHERE id = ?", [
      s.otherMemberId,
    ]);
    expect(await repo().get(s.slotId, '2026-11-25')).toEqual({
      state: 'recorded',
      statuses: [
        { memberId: s.memberId, status: 'present' },
        { memberId: s.otherMemberId, status: 'late' },
      ],
    });
  });
});
