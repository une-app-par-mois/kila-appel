/**
 * @jest-environment node
 */
// Ticket 058b : comptes des confirmations de membre et de saison (EX-01, ABS-05), dates d'une
// saison réduites (EX-01, EX-36). Données fictives seulement (SEC-13).
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { DataError } from '@/data/errors';
import { membersRepo } from '@/data/membersRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { purgeImpact } from '@/data/purge';
import { seasonsRepo } from '@/data/seasonsRepo';

const season = (startDate: string, endDate: string) => ({ name: '2026-2027', startDate, endDate });

/** Séance non enregistrée du créneau du jeu, avec un statut par membre (Présent, Excusé). */
const addSession = async (db: Db, s: Seeded, state: string, date: string) => {
  const { lastInsertRowId: id } = await db.execute(
    'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
    [s.seasonId, s.slotId, date, '17:30', state],
  );
  await db.execute(
    `INSERT INTO attendances (session_id, member_id, status)
     VALUES (?1, ?2, 'present'), (?1, ?3, 'excused')`,
    [id, s.memberId, s.otherMemberId],
  );
  return id;
};

/** Créneau de la saison du jeu à une date de `slot_dates` ; `weekday` NULL = ponctuel (F-10). */
const addSlotDate = async (db: Db, s: Seeded, weekday: number | null, date: string) => {
  const { lastInsertRowId: id } = await db.execute(
    `INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from)
     VALUES (?, ?, '10:00', 60, '2026-09-01')`,
    [s.seasonId, weekday],
  );
  await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [id, date]);
};

const NAMES = /Exemple|Alix|Fictif|Sam/;

describe('Comptes des confirmations et dates de saison (ticket 058b, EX-01, ABS-05)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  it('EX-01 membre : seules les présences des séances enregistrées sont comptées', async () => {
    await addSession(db, s, 'prepared', '2026-12-09');
    await addSession(db, s, 'cancelled', '2026-12-16');
    expect((await membersRepo(db).deletionImpact(s.memberId)).attendances).toBe(1);
  });

  it('ABS-05 membre : la suppression efface aussi les statuts non comptés, rien de plus', async () => {
    await addSession(db, s, 'prepared', '2026-12-09');
    const before = await count(db, 'attendances');
    await membersRepo(db).remove(s.memberId);
    expect(await count(db, 'attendances', 'member_id = ?', [s.memberId])).toBe(0);
    expect(await count(db, 'attendances')).toBe(before - 2);
    expect(await count(db, 'sessions')).toBe(2);
  });

  it('EX-01 saison : présences des séances enregistrées ; séances de tout état', async () => {
    await addSession(db, s, 'prepared', '2026-12-09');
    await addSession(db, s, 'unscheduled', '2026-12-16');
    expect(await seasonsRepo(db).deletionImpact(s.seasonId)).toMatchObject({
      sessions: 3,
      attendances: 2,
    });
  });

  it('EX-24 la confirmation de purge suit le compte de la saison', async () => {
    await addSession(db, s, 'prepared', '2026-12-09');
    expect(await purgeImpact(db, [s.seasonId])).toMatchObject({ sessions: 2, attendances: 2 });
  });

  it('ABS-05 saison : la suppression efface toutes les séances et tous les statuts', async () => {
    await addSession(db, s, 'prepared', '2026-12-09');
    await seasonsRepo(db).remove(s.seasonId);
    expect(await count(db, 'sessions')).toBe(0);
    expect(await count(db, 'attendances')).toBe(0);
    expect(await count(db, 'members')).toBe(2);
  });

  it('EX-01 dates réduites : une séance annulée hors des nouvelles dates refuse, rien d’écrit', async () => {
    await addSession(db, s, 'cancelled', '2027-06-30');
    await expect(
      seasonsRepo(db).update(s.seasonId, season('2026-09-01', '2027-06-29')),
    ).rejects.toThrow(new DataError('SESSIONS_OUTSIDE_SEASON'));
    expect(await count(db, 'seasons', "end_date = '2027-07-31'")).toBe(1);
  });

  it('EX-01 dates réduites : une date de créneau ponctuel hors des nouvelles dates refuse', async () => {
    await addSlotDate(db, s, null, '2027-06-15');
    const repo = seasonsRepo(db);
    await expect(repo.update(s.seasonId, season('2026-09-01', '2027-06-14'))).rejects.toThrow(
      new DataError('SLOT_DATES_OUTSIDE_SEASON'),
    );
    await expect(repo.update(s.seasonId, season('2027-06-16', '2027-07-31'))).rejects.toThrow(
      'SESSIONS_OUTSIDE_SEASON',
    );
    expect(
      await count(db, 'seasons', "start_date = '2026-09-01' AND end_date = '2027-07-31'"),
    ).toBe(1);
    await repo.update(s.seasonId, season('2026-09-01', '2027-06-15'));
    expect(await count(db, 'slot_dates')).toBe(1);
  });

  it('EX-01 une date de ponctuel déjà hors de la saison (sauvegarde, 059 D10) ne bloque rien', async () => {
    await addSlotDate(db, s, null, '2027-08-15');
    const repo = seasonsRepo(db);
    await repo.update(s.seasonId, season('2026-09-01', '2027-08-10'));
    await repo.update(s.seasonId, season('2026-09-01', '2027-07-30'));
    expect(await count(db, 'seasons', "end_date = '2027-07-30'")).toBe(1);
    // Une date dans les bornes qui en sortirait refuse toujours.
    await addSlotDate(db, s, null, '2027-07-01');
    await expect(repo.update(s.seasonId, season('2026-09-01', '2027-06-30'))).rejects.toThrow(
      'SLOT_DATES_OUTSIDE_SEASON',
    );
    expect(await count(db, 'seasons', "end_date = '2027-07-30'")).toBe(1);
  });

  it('EX-01 une saison inconnue reste introuvable', async () => {
    await expect(seasonsRepo(db).update(42, season('2026-09-01', '2027-06-30'))).rejects.toThrow(
      new DataError('NOT_FOUND'),
    );
  });

  it('EX-01 ordre des refus : séances, puis dates de ponctuel, puis inscriptions', async () => {
    await addSlotDate(db, s, null, '2026-09-02');
    // Les inscriptions du jeu commencent le 2026-09-01 : hors des nouvelles dates aussi.
    await expect(
      seasonsRepo(db).update(s.seasonId, season('2026-09-03', '2027-07-31')),
    ).rejects.toThrow('SLOT_DATES_OUTSIDE_SEASON');
  });

  it('EX-01 les dates de `slot_dates` d’un créneau hebdomadaire sont ignorées', async () => {
    await addSlotDate(db, s, 3, '2027-06-16');
    await seasonsRepo(db).update(s.seasonId, season('2026-09-01', '2027-06-01'));
    expect(await count(db, 'seasons', "end_date = '2027-06-01'")).toBe(1);
  });

  it('EX-01 un renommage sans changement de dates ne contrôle rien', async () => {
    await db.execute("UPDATE seasons SET end_date = '2027-06-14' WHERE id = ?", [s.seasonId]);
    await addSlotDate(db, s, null, '2027-06-15');
    await seasonsRepo(db).update(s.seasonId, {
      name: 'Renommée',
      startDate: '2026-09-01',
      endDate: '2027-06-14',
    });
    expect(await count(db, 'seasons', "name = 'Renommée'")).toBe(1);
  });

  it('ABS-04 le refus ne porte qu’un code, aucun nom', async () => {
    await addSlotDate(db, s, null, '2027-06-15');
    const error = await seasonsRepo(db)
      .update(s.seasonId, season('2026-09-01', '2027-06-14'))
      .catch((e: unknown) => e as Error);
    expect(error).toBeInstanceOf(DataError);
    expect((error as Error).message).not.toMatch(NAMES);
    expect((error as Error).message).toBe('Données : SLOT_DATES_OUTSIDE_SEASON');
  });
});
