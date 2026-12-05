/**
 * @jest-environment node
 */
// Ticket 054b2 (zone sensible) : SEC-06, 2 000 statuts au plus à l'appel (EX-15), à la correction
// (EX-18) et à la préparation (EX-36), refus STATUS_INVALID avant toute lecture de la base. Données
// fictives seulement (SEC-13). Paramètres SQL validés sur node:sqlite, pas sur expo-sqlite.
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import type { LocalNow } from '@/domain/occurrences';
import {
  type AttendanceStatus,
  type MemberStatus,
  type RollCallInput,
  validateStatuses,
} from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

// Mardi soir : la séance du mercredi 02/12 (17:30) se prépare (EX-36).
const NOW: LocalNow = { date: '2026-12-01', time: '23:00' };
const WED = '2026-12-02';
const PAST = '2026-11-26';

describe('SEC-06 borne de 2 000 statuts (ticket 054b2)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Brouillon du jeu fictif sur une date passée : la séance du 02/12 se prépare (EX-14).
    await db.execute("UPDATE roll_call_drafts SET date = '2026-11-04'");
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    await db.close();
  });

  /** n membres fictifs inscrits au groupe du jeu fictif ; rend leurs identifiants. */
  const enrolled = (n: number) =>
    db.transaction(async (tx) => {
      const ids: number[] = [];
      for (let i = 0; i < n; i += 1) {
        const { lastInsertRowId: id } = await tx.execute(
          "INSERT INTO members (last_name, first_name) VALUES ('Fictif', ?)",
          [`Membre ${i}`],
        );
        await tx.execute(
          "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
          [id, s.groupId],
        );
        ids.push(id);
      }
      return ids;
    });
  const statusesOf = (ids: number[], status: AttendanceStatus): MemberStatus[] =>
    ids.map((memberId) => ({ memberId, status }));
  /** n statuts d'identifiants fictifs, jamais lus : la borne refuse avant. */
  const tooMany = (status: AttendanceStatus) =>
    statusesOf(
      Array.from({ length: 2001 }, (_, i) => i + 1),
      status,
    );
  const freeCall = (statuses: MemberStatus[]): RollCallInput => ({
    slotId: null,
    groupIds: [s.groupId],
    date: PAST,
    startTime: '18:00',
    statuses,
    comment: null,
  });

  /** Refus STATUS_INVALID sans aucune requête ni transaction, et rien d'écrit. */
  const refusedBeforeDb = async (action: () => Promise<unknown>) => {
    const before = [await count(db, 'sessions'), await count(db, 'attendances')];
    const spies = [
      jest.spyOn(db, 'query'),
      jest.spyOn(db, 'execute'),
      jest.spyOn(db, 'transaction'),
    ];
    await expect(action()).rejects.toMatchObject({ code: 'STATUS_INVALID' });
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
    expect([await count(db, 'sessions'), await count(db, 'attendances')]).toEqual(before);
  };

  it('SEC-06 EX-15 appel : 2 001 statuts refusés avant la base', async () => {
    await refusedBeforeDb(() => recordSession(db, NOW, freeCall(tooMany('present'))));
    const slotCall = { ...freeCall(tooMany('present')), slotId: s.slotId, date: WED };
    await refusedBeforeDb(() => recordSession(db, NOW, slotCall));
  });

  it('SEC-06 EX-18 correction : 2 001 statuts refusés avant la base', async () => {
    await refusedBeforeDb(() =>
      sessionsRepo(db, NOW.date).correct(s.sessionId, {
        statuses: tooMany('absent'),
        comment: null,
      }),
    );
  });

  it('SEC-06 EX-36 préparation : 2 001 statuts refusés avant la base', async () => {
    await refusedBeforeDb(() =>
      sessionStatesRepo(db, NOW).prepare(s.slotId, WED, tooMany('present')),
    );
  });

  it('SEC-06 entrée qui n’est pas un tableau : STATUS_INVALID avant la base', async () => {
    const forged = { length: 1 } as unknown as MemberStatus[];
    await refusedBeforeDb(() =>
      sessionsRepo(db, NOW.date).correct(s.sessionId, { statuses: forged, comment: null }),
    );
    await refusedBeforeDb(() => sessionStatesRepo(db, NOW).prepare(s.slotId, WED, forged));
    await refusedBeforeDb(() => recordSession(db, NOW, freeCall(forged)));
  });

  it('SEC-06 case vide, null ou nombre : STATUS_INVALID avant la base, sur les trois chemins', async () => {
    // Tableau à trous : case 0 vide, case 1 valide (entrée forgée).
    const sparse: unknown[] = new Array(2);
    sparse[1] = { memberId: s.memberId, status: 'present' };
    for (const forged of [[null], new Array(3), sparse, [1], ['present']]) {
      const statuses = forged as unknown as MemberStatus[];
      expect(() => validateStatuses(statuses)).toThrow(
        expect.objectContaining({ code: 'STATUS_INVALID' }),
      );
      await refusedBeforeDb(() =>
        sessionsRepo(db, NOW.date).correct(s.sessionId, { statuses, comment: null }),
      );
      await refusedBeforeDb(() => sessionStatesRepo(db, NOW).prepare(s.slotId, WED, statuses));
      await refusedBeforeDb(() => recordSession(db, NOW, freeCall(statuses)));
    }
  });

  it('SEC-06 chaque case et chaque champ lus une fois ; la copie validée est rendue', () => {
    const memberId = jest.fn().mockReturnValueOnce(7).mockReturnValue(0);
    const changing = {
      get memberId() {
        return memberId();
      },
      status: 'present',
    };
    const copy = validateStatuses([changing] as unknown as MemberStatus[]);
    expect(copy).toEqual([{ memberId: 7, status: 'present' }]);
    expect(copy[0]).not.toBe(changing);
    expect(memberId).toHaveBeenCalledTimes(1);
  });

  it('SEC-06 les cases sont lues par leurs indices, jamais par un itérateur propre', () => {
    const iterator = jest.fn(function* () {
      yield { memberId: 1, status: 'present' };
    });
    const invalid = Object.assign([{ memberId: 0, status: 'present' }], {
      [Symbol.iterator]: iterator,
    });
    expect(() => validateStatuses(invalid as unknown as MemberStatus[])).toThrow(
      expect.objectContaining({ code: 'STATUS_INVALID' }),
    );
    const valid = Object.assign([{ memberId: 2, status: 'late' }], {
      [Symbol.iterator]: iterator,
    });
    expect(validateStatuses(valid as unknown as MemberStatus[])).toEqual([
      { memberId: 2, status: 'late' },
    ]);
    expect(iterator).not.toHaveBeenCalled();
  });

  it('SEC-06 la longueur est lue une fois : une longueur qui varie ne contourne pas la borne', () => {
    const lengths = jest.fn().mockReturnValueOnce(1).mockReturnValue(1_000_000);
    const varying = new Proxy([{ memberId: 3, status: 'absent' }], {
      get: (target, key, receiver) =>
        key === 'length' ? lengths() : Reflect.get(target, key, receiver),
    });
    expect(validateStatuses(varying as unknown as MemberStatus[])).toEqual([
      { memberId: 3, status: 'absent' },
    ]);
    expect(lengths).toHaveBeenCalledTimes(1);
  });

  it('SEC-06 2 000 statuts acceptés : appel, correction et préparation', async () => {
    const ids = await enrolled(2000);
    const { id } = await recordSession(db, NOW, freeCall(statusesOf(ids, 'present')));
    expect(await count(db, 'attendances', 'session_id = ?', [id])).toBe(2000);

    await sessionsRepo(db, NOW.date).correct(id, {
      statuses: statusesOf(ids, 'absent'),
      comment: null,
    });
    expect(await count(db, 'attendances', "session_id = ? AND status = 'absent'", [id])).toBe(2000);

    await sessionStatesRepo(db, NOW).prepare(s.slotId, WED, statusesOf(ids, 'excused'));
    const prepared = await count(
      db,
      'attendances',
      "status = 'excused' AND session_id = (SELECT id FROM sessions WHERE slot_id = ? AND date = ?)",
      [s.slotId, WED],
    );
    expect(prepared).toBe(2000);
  }, 30_000);
});
