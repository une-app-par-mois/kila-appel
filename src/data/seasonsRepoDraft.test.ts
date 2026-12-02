/**
 * @jest-environment node
 */
// Ticket 067 (Q18 du jalon 4) : changer les dates d'une saison ne laisse pas l'appel en cours dehors.
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { seasonsRepo } from '@/data/seasonsRepo';

const dates = (startDate: string, endDate: string) => ({
  name: '2026-2027',
  startDate,
  endDate,
});

describe('Dépôt des saisons : appel en cours (EX-01, EX-14, ticket 067)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    // Saison du 2026-09-01 au 2027-07-31 ; séance au 2026-11-25 ; brouillon au 2026-12-02.
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const season = async () => (await seasonsRepo(db).list()).find((x) => x.id === s.seasonId);
  const draft = () => db.query('SELECT season_id, slot_id, date FROM roll_call_drafts');
  const moveDraft = (date: string) =>
    db.execute('UPDATE roll_call_drafts SET date = ? WHERE id = 1', [date]);

  it('EX-01 EX-14 refuse des dates qui laisseraient l’appel en cours dehors : DRAFT_OUTSIDE_SEASON, rien ne change', async () => {
    const repo = seasonsRepo(db);
    const before = { season: await season(), draft: await draft() };
    // Fin avant le brouillon ; puis début après lui (séance et inscriptions déplacées pour ne pas
    // bloquer avant).
    await expect(repo.update(s.seasonId, dates('2026-09-01', '2026-12-01'))).rejects.toMatchObject({
      code: 'DRAFT_OUTSIDE_SEASON',
    });
    await db.execute("UPDATE sessions SET date = '2026-12-10' WHERE id = ?", [s.sessionId]);
    await db.execute("UPDATE enrollments SET start_date = '2026-12-10'");
    await expect(repo.update(s.seasonId, dates('2026-12-03', '2027-07-31'))).rejects.toThrow(
      'DRAFT_OUTSIDE_SEASON',
    );
    expect(await season()).toEqual(before.season);
    expect(await draft()).toEqual(before.draft);
    expect(await count(db, 'roll_call_draft_statuses')).toBe(2);
  });

  it('EX-01 des dates qui gardent l’appel en cours dans la saison passent (bornes comprises)', async () => {
    const repo = seasonsRepo(db);
    await repo.update(s.seasonId, dates('2026-09-01', '2026-12-02'));
    expect((await season())?.endDate).toBe('2026-12-02');
    await repo.update(s.seasonId, dates('2026-08-01', '2027-08-31'));
    expect((await season())?.endDate).toBe('2027-08-31');
    expect(await count(db, 'roll_call_drafts')).toBe(1);
  });

  it('EX-01 sans appel en cours, rien ne change', async () => {
    await db.execute('DELETE FROM roll_call_drafts');
    await seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2026-11-25'));
    expect((await season())?.endDate).toBe('2026-11-25');
  });

  it('EX-01 un appel en cours déjà hors des anciennes dates ne bloque pas', async () => {
    // Sauvegarde restaurée ou saison réduite avant le 067 : brouillon après la fin de la saison.
    await moveDraft('2027-08-05');
    await seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2027-06-30'));
    expect((await season())?.endDate).toBe('2027-06-30');
  });

  it('EX-01 l’appel en cours d’une autre saison ne bloque pas', async () => {
    await db.execute('UPDATE roll_call_drafts SET season_id = ?, slot_id = NULL', [
      s.otherSeasonId,
    ]);
    await seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2026-11-25'));
    expect((await season())?.endDate).toBe('2026-11-25');
  });

  it('EX-14 un appel en cours qui ne peut plus être repris bloque aussi', async () => {
    // Groupe du brouillon archivé : le brouillon n'est plus repris, mais il existe toujours.
    await db.execute("UPDATE groups SET archived_at = '2026-12-01' WHERE id = ?", [s.groupId]);
    await expect(
      seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2026-12-01')),
    ).rejects.toThrow('DRAFT_OUTSIDE_SEASON');
  });

  it('EX-01 les trois contrôles existants passent avant celui de l’appel en cours', async () => {
    // La séance (2026-11-25) et le brouillon (2026-12-02) sortiraient tous deux.
    await expect(
      seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2026-11-24')),
    ).rejects.toThrow('SESSIONS_OUTSIDE_SEASON');
  });

  it('EX-01 une date de ponctuel qui sortirait passe avant l’appel en cours : SLOT_DATES_OUTSIDE_SEASON', async () => {
    const { lastInsertRowId: tournoi } = await db.execute(
      "INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from) VALUES (?, NULL, '10:00', 60, '2026-09-01')",
      [s.seasonId],
    );
    await db.execute("INSERT INTO slot_dates (slot_id, date) VALUES (?, '2027-06-15')", [tournoi]);
    // Le ponctuel (2027-06-15) et le brouillon (2027-06-20) sortiraient tous deux.
    await moveDraft('2027-06-20');
    await expect(
      seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2027-05-31')),
    ).rejects.toThrow('SLOT_DATES_OUTSIDE_SEASON');
  });

  it('EX-01 EX-04 un début d’inscription qui sortirait passe avant l’appel en cours : ENROLLMENTS_OUTSIDE_SEASON', async () => {
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2027-06-01')",
      [
        s.memberId,
        (await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Lundi')", [s.seasonId]))
          .lastInsertRowId,
      ],
    );
    // L'inscription (2027-06-01) et le brouillon (2027-06-20) sortiraient tous deux.
    await moveDraft('2027-06-20');
    await expect(
      seasonsRepo(db).update(s.seasonId, dates('2026-09-01', '2027-05-31')),
    ).rejects.toThrow('ENROLLMENTS_OUTSIDE_SEASON');
  });

  it('EX-01 renommer sans changer les dates passe, même avec un appel en cours déjà dehors', async () => {
    await moveDraft('2027-08-05');
    await seasonsRepo(db).update(s.seasonId, {
      ...dates('2026-09-01', '2027-07-31'),
      name: 'S',
    });
    expect((await season())?.name).toBe('S');
  });

  it('ABS-04 le message de l’erreur ne porte que le code', async () => {
    const error = await seasonsRepo(db)
      .update(s.seasonId, dates('2026-09-01', '2026-12-01'))
      .catch((e: unknown) => e);
    expect((error as Error).message).toBe('Données : DRAFT_OUTSIDE_SEASON');
  });
});
