/**
 * @jest-environment node
 */
// Ticket 054c (zone sensible) : F-13 EX-36 Q3, une séance ne s'enregistre pas avant son heure de
// début (canRecord). Refus SESSION_NOT_STARTED : rien d'écrit, brouillon gardé.
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import type { LocalNow } from '@/domain/occurrences';
import type { RollCallInput } from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

// Mercredi : jour du créneau hebdomadaire du jeu fictif (mercredi 17:30), brouillon de ce jour.
const TODAY = '2026-12-02';
const at = (time: string, date = TODAY): LocalNow => ({ date, time });
const NAMES = ['Alix', 'Exemple', 'Sam', 'Fictif', 'Poussins'];

describe('F-13 Q3 : pas d’enregistrement avant l’heure de début (ticket 054c)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const call = (overrides: Partial<RollCallInput> = {}): RollCallInput => ({
    slotId: s.slotId,
    groupIds: [s.groupId],
    date: TODAY,
    startTime: '17:30',
    statuses: [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'absent' },
    ],
    comment: null,
    ...overrides,
  });
  const written = async () => ({
    sessions: await count(db, 'sessions', 'date = ?', [TODAY]),
    groups: await count(
      db,
      'session_groups',
      'session_id IN (SELECT id FROM sessions WHERE date = ?)',
      [TODAY],
    ),
    attendances: await count(
      db,
      'attendances',
      'session_id IN (SELECT id FROM sessions WHERE date = ?)',
      [TODAY],
    ),
  });
  const draft = () =>
    db.query('SELECT member_id, status FROM roll_call_draft_statuses ORDER BY member_id');
  /** Créneau ponctuel du mercredi 2 décembre à 10:00, lié au groupe des Poussins. */
  const oneOff = async () => {
    const { lastInsertRowId: id } = await db.execute(
      `INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from)
       VALUES (?, NULL, '10:00', 60, '2026-09-01')`,
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [id, s.groupId]);
    await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [id, TODAY]);
    return id;
  };

  it('Q3 F-13 à 17:29 pour 17:30 : SESSION_NOT_STARTED, rien d’écrit, brouillon intact', async () => {
    const before = await draft();
    await expect(recordSession(db, at('17:29'), call())).rejects.toMatchObject({
      code: 'SESSION_NOT_STARTED',
    });
    expect(await written()).toEqual({ sessions: 0, groups: 0, attendances: 0 });
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    expect(await draft()).toEqual(before);
  });

  it('Q3 F-13 à 17:30 pile : acceptée ; après l’heure : acceptée', async () => {
    const { id } = await recordSession(db, at('17:30'), call());
    expect(await count(db, 'attendances', 'session_id = ?', [id])).toBe(2);
    expect(await count(db, 'roll_call_drafts')).toBe(0);
    const { id: later } = await recordSession(db, at('23:59'), call({ date: '2026-11-18' }));
    expect(later).toBeGreaterThan(id);
  });

  it('Q3 F-13 séance d’un jour passé, enregistrée à une heure du matin : acceptée', async () => {
    const { id } = await recordSession(db, at('01:00'), call({ date: '2026-11-18' }));
    expect(await count(db, 'sessions', 'id = ?', [id])).toBe(1);
  });

  it('Q3 F-13 ordre des refus : saison, NOT_A_SLOT_SESSION, état (054b) et brouillon passent avant SESSION_NOT_STARTED', async () => {
    const early = at('09:00');
    const outside = recordSession(db, at('09:00', '2027-08-04'), call({ date: '2027-08-04' }));
    await expect(outside).rejects.toMatchObject({ code: 'DATE_OUTSIDE_SEASON' });
    await expect(recordSession(db, early, call({ startTime: '18:00' }))).rejects.toMatchObject({
      code: 'NOT_A_SLOT_SESSION',
    });
    // Brouillon de cet appel qui ne peut plus être repris (son seul groupe est archivé, 051).
    await db.execute("UPDATE groups SET archived_at = '2026-11-30' WHERE id = ?", [s.groupId]);
    await expect(recordSession(db, early, call())).rejects.toMatchObject({
      code: 'DRAFT_IN_PROGRESS',
    });
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', 'cancelled')",
      [s.seasonId, s.slotId, TODAY],
    );
    await expect(recordSession(db, early, call())).rejects.toMatchObject({
      code: 'SESSION_CANCELLED',
    });
  });

  it('Q3 F-13 EX-33 ponctuel du jour : refusé avant 10:00, accepté à 10:00', async () => {
    const slotId = await oneOff();
    const input = call({ slotId, startTime: '10:00', statuses: [] });
    await expect(recordSession(db, at('09:59'), input)).rejects.toMatchObject({
      code: 'SESSION_NOT_STARTED',
    });
    expect(await count(db, 'sessions', 'slot_id = ?', [slotId])).toBe(0);
    await recordSession(db, at('10:00'), input);
    expect(await count(db, 'sessions', 'slot_id = ?', [slotId])).toBe(1);
  });

  it('EX-39 appel sans créneau : pas de refus d’heure (recul d’horloge), borné par DATE_IN_FUTURE', async () => {
    // Décision du porteur du 2026-11-30 : ouvert à 02:40, enregistré à 02:10 (heure d'hiver).
    const free = call({ slotId: null, startTime: '02:40', statuses: [] });
    await recordSession(db, at('02:10'), free);
    expect(await count(db, 'sessions', 'slot_id IS NULL AND date = ?', [TODAY])).toBe(1);
    const future = call({ slotId: null, date: '2026-12-03', statuses: [] });
    await expect(recordSession(db, at('23:59'), future)).rejects.toMatchObject({
      code: 'DATE_IN_FUTURE',
    });
  });

  it('RM-04 heure de l’appareil invalide : refusée avant toute lecture', async () => {
    const cases = [
      [at('25:00'), 'TIME_INVALID'],
      [at(''), 'TIME_INVALID'],
      [at('17:30', '2026-02-30'), 'DATE_INVALID'],
    ] as const;
    for (const [bad, code] of cases)
      await expect(recordSession(db, bad, call())).rejects.toMatchObject({ code });
    expect(await written()).toEqual({ sessions: 0, groups: 0, attendances: 0 });
  });

  it('ABS-04 aucun nom dans le refus ni au journal', async () => {
    const error = await recordSession(db, at('17:00'), call()).catch((e: unknown) => e);
    const seen = JSON.stringify({ ...(error as object), message: (error as Error).message });
    for (const name of NAMES) expect(seen).not.toContain(name);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(new RegExp(NAMES.join('|')));
  });
});
