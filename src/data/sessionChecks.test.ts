/**
 * @jest-environment node
 */
// Ticket 054b2 (zone sensible) : contrôles communs de l'appel, de la préparation et du brouillon.
// RM-03 (inscription), RM-05, EX-36, EX-38, SEC-10 (état de la séance), créneau de la saison active
// et dates d'un ponctuel ; SEC-05, ABS-04. Données fictives seulement (SEC-13).
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { checkCallDate, checkSessionState } from '@/data/draftChecks';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import {
  activeSlot,
  checkEnrolled,
  oneOffDates,
  refuseState,
  sessionToResume,
} from '@/data/sessionChecks';
import { recordSession } from '@/data/sessionRecord';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const DATE = '2026-11-26';
const WED = '2026-12-02';
const NAMES = /Poussins|Aînés|Alix|Exemple|Sam|Fictif|Lou|Essai/;

describe('Contrôles communs des séances (ticket 054b2)', () => {
  let db: Db;
  let s: Seeded;
  let aines: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    aines = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
  });
  afterEach(async () => {
    await db.close();
  });

  const member = async (start: string, end: string | null, groupId = s.groupId) => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Essai', 'Lou')",
    );
    await db.execute(
      'INSERT INTO enrollments (member_id, group_id, start_date, end_date) VALUES (?, ?, ?, ?)',
      [id, groupId, start, end],
    );
    return id;
  };
  const enrolled = (groupIds: number[], ids: number[]) => checkEnrolled(db, DATE, groupIds, ids);
  const notEnrolled = (groupIds: number[], ids: number[]) =>
    expect(enrolled(groupIds, ids)).rejects.toMatchObject({ code: 'NOT_ENROLLED' });
  const noQuery = () => ({ ...db, query: jest.fn() }) as unknown as Db;

  it('RM-03 inscription courante acceptée, membre de deux groupes appelés compté une fois', async () => {
    await expect(enrolled([s.groupId], [s.memberId, s.otherMemberId])).resolves.toBeUndefined();
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
      [s.memberId, aines],
    );
    await expect(enrolled([s.groupId, aines], [s.memberId])).resolves.toBeUndefined();
  });

  it('RM-03 inscription future ou finie, membre archivé ou inconnu : NOT_ENROLLED', async () => {
    await notEnrolled([s.groupId], [await member('2026-11-27', null)]);
    await notEnrolled([s.groupId], [await member('2026-09-01', DATE)]);
    await expect(enrolled([s.groupId], [await member('2026-09-01', '2026-11-27')])).resolves.toBe(
      undefined,
    );
    await db.execute("UPDATE members SET archived_at = '2026-11-20' WHERE id = ?", [s.memberId]);
    await notEnrolled([s.groupId], [s.memberId]);
    await notEnrolled([s.groupId], [s.otherMemberId, 9999]);
  });

  it('RM-03 groupe non appelé : NOT_ENROLLED (tous les membres ou aucun)', async () => {
    const lou = await member('2026-09-01', null, aines);
    await notEnrolled([s.groupId], [lou]);
    await notEnrolled([s.groupId], [s.memberId, lou]);
    await expect(enrolled([aines], [lou])).resolves.toBeUndefined();
  });

  it('RM-03 liste de membres vide acceptée ; liste de groupes vide : NOT_ENROLLED, sans requête', async () => {
    const tx = noQuery();
    await expect(checkEnrolled(tx, DATE, [s.groupId], [])).resolves.toBeUndefined();
    await expect(checkEnrolled(tx, DATE, [], [])).resolves.toBeUndefined();
    await expect(checkEnrolled(tx, DATE, [], [s.memberId])).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    expect(tx.query).not.toHaveBeenCalled();
  });

  it('SEC-05 une requête paramétrée : date, groupes et membres en paramètres', async () => {
    const query = jest.spyOn(db, 'query');
    await enrolled([s.groupId, aines], [s.memberId, s.otherMemberId]);
    expect(query.mock.calls).toEqual([
      [expect.any(String), [DATE, s.groupId, aines, s.memberId, s.otherMemberId]],
    ]);
    expect(String(query.mock.calls[0]?.[0])).not.toContain(DATE);
  });

  const addSession = (state: string, seasonId = s.seasonId, date = WED) =>
    db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', ?)",
      [seasonId, s.slotId, date, state],
    );
  const resume = () => sessionToResume(db, s.slotId, WED, s.seasonId);

  it('RM-05 EX-36 EX-38 état de la séance : aucune, préparée, enregistrée, annulée, non planifiée', async () => {
    await expect(resume()).resolves.toBeNull();
    const { lastInsertRowId: id } = await addSession('prepared');
    await expect(resume()).resolves.toBe(id);
    for (const [state, code] of [
      ['cancelled', 'SESSION_CANCELLED'],
      ['unscheduled', 'SESSION_UNSCHEDULED'],
      ['recorded', 'ALREADY_RECORDED'],
    ] as const) {
      await db.execute('UPDATE sessions SET state = ? WHERE id = ?', [state, id]);
      await expect(resume()).rejects.toMatchObject({ code });
    }
  });

  it('SEC-10 ordre des refus : état inconnu, enregistrée, copie modifiée, puis état', async () => {
    const { lastInsertRowId: id } = await addSession('cancelled', s.otherSeasonId);
    // Autre saison avant l'état : copie modifiée (NOT_FOUND), même annulée.
    await expect(resume()).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await db.execute('UPDATE sessions SET season_id = ?, group_count = 2 WHERE id = ?', [
      s.seasonId,
      id,
    ]);
    await expect(resume()).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await db.execute("UPDATE sessions SET group_count = NULL, state = 'recorded' WHERE id = ?", [
      id,
    ]);
    await expect(sessionToResume(db, s.slotId, WED, s.otherSeasonId)).rejects.toMatchObject({
      code: 'ALREADY_RECORDED',
    });
    const other = await addSession('prepared', s.seasonId, '2026-12-09');
    await db.execute('PRAGMA ignore_check_constraints = ON');
    await db.execute("UPDATE sessions SET state = 'inconnu' WHERE id = ?", [other.lastInsertRowId]);
    await db.execute('PRAGMA ignore_check_constraints = OFF');
    await expect(sessionToResume(db, s.slotId, '2026-12-09', s.seasonId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('EX-38 refuseState : codes propres à l’état ; aucune séance ou préparée acceptée', () => {
    expect(() => refuseState(null)).not.toThrow();
    expect(() => refuseState('prepared')).not.toThrow();
    expect(() => refuseState('recorded')).toThrow(
      expect.objectContaining({ code: 'ALREADY_RECORDED' }),
    );
    expect(() => refuseState('cancelled')).toThrow(
      expect.objectContaining({ code: 'SESSION_CANCELLED' }),
    );
    expect(() => refuseState('unscheduled')).toThrow(
      expect.objectContaining({ code: 'SESSION_UNSCHEDULED' }),
    );
  });

  it('RM-05 EX-38 SEC-10 priorité des refus par chemin : appel, brouillon, préparation', async () => {
    // Sans brouillon : la préparation et l'appel ne sont pas bloqués par lui (EX-14).
    await db.execute('DELETE FROM roll_call_drafts');
    const record = () =>
      recordSession(
        db,
        { date: WED, time: '18:00' },
        {
          slotId: s.slotId,
          groupIds: [s.groupId],
          date: WED,
          startTime: '17:30',
          statuses: [],
          comment: null,
        },
      );
    const draft = () => checkSessionState(db, s.slotId, WED, s.seasonId);
    const prepare = () =>
      sessionStatesRepo(db, { date: '2026-12-01', time: '23:00' }).prepare(s.slotId, WED, []);
    const { lastInsertRowId: id } = await addSession('cancelled', s.otherSeasonId);
    const cases: [string, () => Promise<unknown>, [string, string, string]][] = [
      ['annulée, autre saison', async () => {}, ['NOT_FOUND', 'NOT_FOUND', 'SESSION_CANCELLED']],
      [
        'non planifiée, group_count',
        () =>
          db.execute(
            "UPDATE sessions SET season_id = ?, state = 'unscheduled', group_count = 2 WHERE id = ?",
            [s.seasonId, id],
          ),
        ['NOT_FOUND', 'NOT_FOUND', 'NOT_FOUND'],
      ],
      [
        'enregistrée, autre saison',
        () =>
          db.execute(
            "UPDATE sessions SET season_id = ?, state = 'recorded', group_count = NULL WHERE id = ?",
            [s.otherSeasonId, id],
          ),
        ['ALREADY_RECORDED', 'ALREADY_RECORDED', 'ALREADY_RECORDED'],
      ],
    ];
    for (const [label, setUp, [onRecord, onDraft, onPrepare]] of cases) {
      await setUp();
      const codes = [];
      for (const path of [record, draft, prepare])
        codes.push(((await path().catch((e: unknown) => e)) as { code?: string }).code);
      expect([label, ...codes]).toEqual([label, onRecord, onDraft, onPrepare]);
    }
  });

  it('EX-33 RM-03 créneau de la saison active seulement (NOT_FOUND sinon) ; dates d’un ponctuel', async () => {
    expect(await activeSlot(db, s.slotId)).toEqual({
      season_id: s.seasonId,
      start_date: '2026-09-01',
      end_date: '2027-07-31',
      weekday: 3,
      start_time: '17:30',
      schedule_from: '2025-09-01',
    });
    await expect(activeSlot(db, 9999)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await db.execute('UPDATE seasons SET is_active = 0 WHERE id = ?', [s.seasonId]);
    await expect(activeSlot(db, s.slotId)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    // Brouillon : même lecture du créneau (activeSlot, changée après contradiction).
    const draftDate = checkCallDate(db, { slotId: s.slotId, date: '2026-11-25' }, s.seasonId, WED);
    await expect(draftDate).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await db.execute("INSERT INTO slot_dates (slot_id, date) VALUES (?, '2026-12-05')", [s.slotId]);
    expect(await oneOffDates(db, s.slotId)).toEqual(['2026-12-05']);
    expect(await oneOffDates(db, 9999)).toEqual([]);
  });

  it('ABS-04 un refus ne nomme ni groupe ni membre', async () => {
    const errors = await Promise.all([
      enrolled([s.groupId], [9999]).catch((e: unknown) => e),
      activeSlot(db, 9999).catch((e: unknown) => e),
    ]);
    for (const e of errors) {
      expect(e).toBeInstanceOf(Error);
      expect(`${String(e)} ${JSON.stringify(e)}`).not.toMatch(NAMES);
    }
  });
});
