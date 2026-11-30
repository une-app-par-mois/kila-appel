/**
 * @jest-environment node
 */
// Sort des séances non enregistrées d'un créneau modifié ou supprimé (ticket 058a, zone sensible) :
// EX-07 (les séances enregistrées restent), ABS-05 (effacement réel, statuts compris), EX-14.
import { count, freezeGroupCount, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import { slotsRepo } from '@/data/slotsRepo';
import type { SlotInput } from '@/domain/slotRules';

const TODAY = '2026-11-27'; // vendredi ; le créneau du jeu fictif a lieu le mercredi (3) à 17:30

describe('Séances d’un créneau modifié ou supprimé (EX-07, ABS-05, EX-14)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const common = () => ({ durationMin: 90, place: null, name: null, groupIds: [s.groupId] });
  const weekly = (o: Partial<SlotInput> = {}) =>
    ({ ...common(), weekday: 3, startTime: '17:30', ...o }) as SlotInput;
  const oneOff = (dates: string[], o: Partial<SlotInput> = {}) =>
    ({ ...common(), weekday: null, startTime: '10:00', dates, ...o }) as SlotInput;

  /** Séance du créneau, avec son groupe et une présence (statuts d'une préparation compris). */
  const addSession = async (slotId: number, date: string, state: string, time = '17:30') => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [s.seasonId, slotId, date, time, state],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
    if (state === 'recorded') await freezeGroupCount(db, id);
    await db.execute(
      "INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, 'excused')",
      [id, s.memberId],
    );
    return id;
  };
  const row = async (id: number) =>
    (
      await db.query<{ slot_id: number | null; start_time: string; state: string }>(
        'SELECT slot_id, start_time, state FROM sessions WHERE id = ?',
        [id],
      )
    )[0];
  const groupsOf = async (id: number) =>
    (
      await db.query<{ group_id: number }>(
        'SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id',
        [id],
      )
    ).map((r) => r.group_id);

  describe('Sans appel en cours', () => {
    // L'appel en cours du jeu fictif n'intervient que dans les tests EX-14.
    beforeEach(async () => {
      await db.execute('DELETE FROM roll_call_drafts');
    });

    it('ABS-05 EX-07 supprimer : préparée, annulée, non planifiée effacées avec statuts et groupes', async () => {
      const repo = slotsRepo(db);
      const ids = [
        await addSession(s.slotId, '2026-12-09', 'prepared'),
        await addSession(s.slotId, '2026-12-16', 'cancelled'),
        await addSession(s.slotId, '2026-11-18', 'unscheduled'),
      ];
      expect(await repo.deletionImpact(s.slotId)).toEqual({ rollCallDraft: false, sessions: 3 });
      await repo.remove(s.slotId);
      for (const id of ids) {
        expect(await row(id)).toBeUndefined();
        expect(await count(db, 'attendances', 'session_id = ?', [id])).toBe(0);
        expect(await count(db, 'session_groups', 'session_id = ?', [id])).toBe(0);
      }
      // EX-07 : la séance enregistrée reste, sans créneau, avec ses présences.
      expect(await row(s.sessionId)).toMatchObject({ slot_id: null, state: 'recorded' });
      expect(await count(db, 'attendances', 'session_id = ?', [s.sessionId])).toBe(2);
      expect(await count(db, 'sessions', "slot_id IS NULL AND state <> 'recorded'")).toBe(0);
    });

    it('ABS-05 supprimer un créneau d’une saison inactive : même règle', async () => {
      const { lastInsertRowId: old } = await db.execute(
        "INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from) VALUES (?, 3, '17:30', 90, '2025-09-01')",
        [s.otherSeasonId],
      );
      const id = await addSession(old, '2026-02-04', 'cancelled');
      expect(await slotsRepo(db).deletionImpact(old)).toEqual({
        rollCallDraft: false,
        sessions: 1,
      });
      await slotsRepo(db).remove(old);
      expect(await row(id)).toBeUndefined();
    });

    it('EX-07 ABS-05 hebdomadaire, jour changé : les séances non enregistrées de l’ancien jour effacées', async () => {
      const repo = slotsRepo(db);
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      const cancelled = await addSession(s.slotId, '2026-12-16', 'cancelled');
      expect(await repo.updateImpact(s.slotId, weekly({ weekday: 1 }), TODAY)).toEqual({
        sessions: 2,
      });
      await repo.update(s.slotId, weekly({ weekday: 1 }), TODAY);
      expect(await row(prepared)).toBeUndefined();
      expect(await row(cancelled)).toBeUndefined();
      expect(await count(db, 'attendances', 'session_id IN (?, ?)', [prepared, cancelled])).toBe(0);
      expect(await row(s.sessionId)).toEqual({
        slot_id: s.slotId,
        start_time: '17:30',
        state: 'recorded',
      });
    });

    it('EX-07 heure seule : séances à venir gardées, heure réécrite ; l’enregistrée intacte', async () => {
      const repo = slotsRepo(db);
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      expect(await repo.updateImpact(s.slotId, weekly({ startTime: '18:00' }), TODAY)).toEqual({
        sessions: 0,
      });
      await repo.update(s.slotId, weekly({ startTime: '18:00' }), TODAY);
      expect(await row(prepared)).toEqual({
        slot_id: s.slotId,
        start_time: '18:00',
        state: 'prepared',
      });
      expect(await count(db, 'attendances', 'session_id = ?', [prepared])).toBe(1);
      expect((await row(s.sessionId))?.start_time).toBe('17:30');
    });

    it('EX-07 EX-34 groupes changés : séances gardées, groupes réécrits (groupes actifs du créneau)', async () => {
      const repo = slotsRepo(db);
      const { lastInsertRowId: second } = await db.execute(
        "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins')",
        [s.seasonId],
      );
      const cancelled = await addSession(s.slotId, '2026-12-09', 'cancelled');
      await repo.update(s.slotId, weekly({ groupIds: [s.groupId, second] }), TODAY);
      expect(await groupsOf(cancelled)).toEqual([s.groupId, second].sort((a, b) => a - b));
      expect(await groupsOf(s.sessionId)).toEqual([s.groupId]);
    });

    it('ABS-05 date d’effet avancée : séances passées non enregistrées effacées et comptées', async () => {
      const repo = slotsRepo(db);
      const past = await addSession(s.slotId, '2026-11-18', 'unscheduled');
      const future = await addSession(s.slotId, '2026-12-02', 'prepared');
      expect(await repo.updateImpact(s.slotId, weekly({ startTime: '18:00' }), TODAY)).toEqual({
        sessions: 1,
      });
      await repo.update(s.slotId, weekly({ startTime: '18:00' }), TODAY);
      expect(await row(past)).toBeUndefined();
      expect(await row(future)).toMatchObject({ start_time: '18:00' });
      expect(await row(s.sessionId)).toMatchObject({ slot_id: s.slotId, start_time: '17:30' });
    });

    it('EX-07 lieu ou nom seuls : rien d’effacé, même une séance passée', async () => {
      const past = await addSession(s.slotId, '2026-11-18', 'cancelled');
      expect(
        await slotsRepo(db).updateImpact(s.slotId, weekly({ name: 'Technique' }), TODAY),
      ).toEqual({ sessions: 0 });
      await slotsRepo(db).update(s.slotId, weekly({ name: 'Technique' }), TODAY);
      expect(await row(past)).toMatchObject({ state: 'cancelled' });
    });

    it('EX-33 ABS-05 ponctuel : date retirée → sa séance effacée, même passée ; heure réécrite ailleurs', async () => {
      const repo = slotsRepo(db);
      const id = await repo.create(
        s.seasonId,
        oneOff(['2026-10-21', '2026-12-10', '2026-12-17']),
        TODAY,
      );
      const past = await addSession(id, '2026-10-21', 'cancelled', '10:00');
      const kept = await addSession(id, '2026-12-10', 'prepared', '10:00');
      // EX-07 : une séance enregistrée forgée sur une date retirée n'est jamais touchée.
      const recorded = await addSession(id, '2026-12-17', 'recorded', '10:00');
      const input = oneOff(['2026-12-10'], { startTime: '11:00' });
      expect(await repo.updateImpact(id, input, TODAY)).toEqual({ sessions: 1 });
      await repo.update(id, input, TODAY);
      expect(await row(past)).toBeUndefined();
      expect(await row(kept)).toEqual({ slot_id: id, start_time: '11:00', state: 'prepared' });
      expect(await row(recorded)).toEqual({ slot_id: id, start_time: '10:00', state: 'recorded' });
      expect(await count(db, 'attendances', 'session_id = ?', [recorded])).toBe(1);
    });

    it('ABS-05 l’impact compte exactement ce que l’écriture efface', async () => {
      const repo = slotsRepo(db);
      for (const date of ['2026-11-04', '2026-11-11', '2026-12-09', '2026-12-16'])
        await addSession(s.slotId, date, date < TODAY ? 'cancelled' : 'prepared');
      const input = weekly({ weekday: 2 });
      const { sessions } = await repo.updateImpact(s.slotId, input, TODAY);
      const before = await count(db, 'sessions');
      await repo.update(s.slotId, input, TODAY);
      expect(sessions).toBe(4);
      expect(before - (await count(db, 'sessions'))).toBe(sessions);
      // Impact inconnu ou d'un autre type : mêmes refus que l'écriture.
      await expect(repo.updateImpact(9999, input, TODAY)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      await expect(
        repo.updateImpact(s.slotId, oneOff(['2026-12-10']), TODAY),
      ).rejects.toMatchObject({
        code: 'SLOT_KIND_CHANGED',
      });
    });
  });

  describe('Appel en cours sur le créneau (EX-14)', () => {
    const draftOn = (date: string) => db.execute('UPDATE roll_call_drafts SET date = ?', [date]);
    const slotRow = () =>
      db.query('SELECT weekday, start_time, schedule_from FROM slots WHERE id = ?', [s.slotId]);

    it('EX-14 jour changé pendant l’appel : refusé, rien d’écrit, même l’impact', async () => {
      const repo = slotsRepo(db);
      await draftOn('2026-11-25');
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      const before = await slotRow();
      const refused = { code: 'DRAFT_IN_PROGRESS' };
      const monday = weekly({ weekday: 1 });
      await expect(repo.updateImpact(s.slotId, monday, TODAY)).rejects.toMatchObject(refused);
      await expect(repo.update(s.slotId, monday, TODAY)).rejects.toMatchObject(refused);
      expect(await slotRow()).toEqual(before);
      expect(await count(db, 'sessions', 'id = ?', [prepared])).toBe(1);
      expect(await count(db, 'roll_call_drafts')).toBe(1);
    });

    it('EX-14 heure changée, appel d’un jour passé : refusé (avant la nouvelle date d’effet)', async () => {
      await draftOn('2026-11-18');
      await expect(
        slotsRepo(db).update(s.slotId, weekly({ startTime: '18:00' }), TODAY),
      ).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
    });

    it('EX-14 heure changée le jour de l’appel : acceptée, l’appel reste enregistrable', async () => {
      const today = '2026-12-02';
      await draftOn(today);
      await slotsRepo(db).update(s.slotId, weekly({ startTime: '18:00' }), today);
      await recordSession(db, today, {
        slotId: s.slotId,
        groupIds: [s.groupId],
        date: today,
        startTime: '18:00',
        statuses: [{ memberId: s.memberId, status: 'present' }],
        comment: null,
      });
      expect(await count(db, 'roll_call_drafts')).toBe(0);
      expect(
        await count(db, 'sessions', "slot_id = ? AND date = ? AND state = 'recorded'", [
          s.slotId,
          today,
        ]),
      ).toBe(1);
    });

    it('EX-14 lieu ou nom changés pendant l’appel : acceptée', async () => {
      await draftOn('2026-11-25');
      await slotsRepo(db).update(s.slotId, weekly({ name: 'Technique' }), TODAY);
      expect(await count(db, 'slots', "name = 'Technique'")).toBe(1);
    });

    it('EX-14 ponctuel : date de l’appel retirée → refusé ; une autre date retirée → acceptée', async () => {
      const repo = slotsRepo(db);
      const id = await repo.create(s.seasonId, oneOff(['2026-11-20', '2026-11-26']), TODAY);
      await db.execute('UPDATE roll_call_drafts SET slot_id = ?, date = ?', [id, '2026-11-26']);
      const refused = repo.update(id, oneOff(['2026-11-20', '2026-12-10']), TODAY);
      await expect(refused).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
      await repo.update(id, oneOff(['2026-11-26', '2026-12-10']), TODAY);
      expect((await repo.get(id))?.dates).toEqual(['2026-11-26', '2026-12-10']);
    });

    it('ABS-04 le refus ne porte qu’un code, aucun nom ; rien dans la console', async () => {
      const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
        jest.spyOn(console, m).mockImplementation(() => undefined),
      );
      await draftOn('2026-11-25');
      const error = await slotsRepo(db)
        .update(s.slotId, weekly({ weekday: 1 }), TODAY)
        .catch((e: unknown) => e);
      expect(String((error as Error).message)).toBe('Données : DRAFT_IN_PROGRESS');
      await slotsRepo(db).remove(s.slotId);
      for (const spy of spies) {
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
      }
    });
  });
});
