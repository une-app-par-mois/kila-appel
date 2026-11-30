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
  let repo: ReturnType<typeof slotsRepo>;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    repo = slotsRepo(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const common = () => ({ durationMin: 90, place: null, name: null, groupIds: [s.groupId] });
  const weekly = (o: Partial<SlotInput> = {}) =>
    ({ ...common(), weekday: 3, startTime: '17:30', ...o }) as SlotInput;
  const oneOff = (dates: string[], o: Partial<SlotInput> = {}) =>
    ({ ...common(), weekday: null, startTime: '10:00', dates, ...o }) as SlotInput;
  const addGroup = async () =>
    (await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins')", [s.seasonId]))
      .lastInsertRowId;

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
  type Row = { slot_id: number | null; start_time: string; state: string };
  const ROW = 'SELECT slot_id, start_time, state FROM sessions WHERE id = ?';
  const row = async (id: number) => (await db.query<Row>(ROW, [id]))[0];
  const GROUPS = 'SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id';
  const groupsOf = async (id: number) =>
    (await db.query<{ group_id: number }>(GROUPS, [id])).map((r) => r.group_id);

  describe('Sans appel en cours', () => {
    // L'appel en cours du jeu fictif n'intervient que dans les tests EX-14.
    beforeEach(async () => {
      await db.execute('DELETE FROM roll_call_drafts');
    });

    it('ABS-05 EX-07 supprimer : préparée, annulée, non planifiée effacées avec statuts et groupes', async () => {
      const ids = [
        await addSession(s.slotId, '2026-12-09', 'prepared'),
        await addSession(s.slotId, '2026-12-16', 'cancelled'),
        await addSession(s.slotId, '2026-11-18', 'unscheduled'),
      ];
      expect(await repo.deletionImpact(s.slotId)).toEqual({ rollCallDraft: false, sessions: 3 });
      expect(await repo.remove(s.slotId, { rollCallDraft: false, sessions: 3 })).toBeNull();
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
      expect((await repo.deletionImpact(old)).sessions).toBe(1);
      await repo.remove(old);
      expect(await row(id)).toBeUndefined();
    });

    it('EX-07 ABS-05 hebdomadaire, jour changé : les séances non enregistrées de l’ancien jour effacées', async () => {
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      const cancelled = await addSession(s.slotId, '2026-12-16', 'cancelled');
      const monday = weekly({ weekday: 1 });
      expect(await repo.updateImpact(s.slotId, monday, TODAY)).toEqual({ sessions: 2 });
      await repo.update(s.slotId, monday, TODAY);
      expect(await row(prepared)).toBeUndefined();
      expect(await row(cancelled)).toBeUndefined();
      expect(await count(db, 'attendances', 'session_id IN (?, ?)', [prepared, cancelled])).toBe(0);
      expect(await row(s.sessionId)).toEqual({
        slot_id: s.slotId,
        start_time: '17:30',
        state: 'recorded',
      });
    });

    it('EX-07 ABS-05 heure changée : passées effacées et comptées, à venir réécrites, enregistrée intacte', async () => {
      const past = await addSession(s.slotId, '2026-11-18', 'unscheduled');
      const future = await addSession(s.slotId, '2026-12-02', 'prepared');
      const later = weekly({ startTime: '18:00' });
      expect(await repo.updateImpact(s.slotId, later, TODAY)).toEqual({ sessions: 1 });
      await repo.update(s.slotId, later, TODAY);
      expect(await row(past)).toBeUndefined();
      expect(await row(future)).toEqual({
        slot_id: s.slotId,
        start_time: '18:00',
        state: 'prepared',
      });
      expect(await count(db, 'attendances', 'session_id = ?', [future])).toBe(1);
      expect(await row(s.sessionId)).toMatchObject({ slot_id: s.slotId, start_time: '17:30' });
    });

    it('EX-07 EX-34 groupes changés : séances gardées, groupes réécrits (groupes actifs du créneau)', async () => {
      const second = await addGroup();
      const cancelled = await addSession(s.slotId, '2026-12-09', 'cancelled');
      await repo.update(s.slotId, weekly({ groupIds: [s.groupId, second] }), TODAY);
      expect(await groupsOf(cancelled)).toEqual([s.groupId, second].sort((a, b) => a - b));
      expect(await groupsOf(s.sessionId)).toEqual([s.groupId]);
    });

    it('EX-07 lieu ou nom seuls (groupe archivé depuis) : rien d’effacé ni de réécrit', async () => {
      const past = await addSession(s.slotId, '2026-11-18', 'cancelled', '17:00');
      const future = await addSession(s.slotId, '2026-12-09', 'prepared', '17:00');
      await db.execute('UPDATE groups SET archived_at = ? WHERE id = ?', [TODAY, s.groupId]);
      const renamed = weekly({ name: 'Technique', place: 'Dojo' });
      expect(await repo.updateImpact(s.slotId, renamed, TODAY)).toEqual({ sessions: 0 });
      await repo.update(s.slotId, renamed, TODAY);
      for (const id of [past, future]) {
        expect(await row(id)).toMatchObject({ start_time: '17:00' });
        expect(await groupsOf(id)).toEqual([s.groupId]);
      }
    });

    it('EX-33 ABS-05 ponctuel : date retirée effacée, même passée ; heure réécrite à partir d’aujourd’hui', async () => {
      const dates = ['2026-10-21', '2026-10-28', '2026-12-10', '2026-12-17'];
      const id = await repo.create(s.seasonId, oneOff(dates), TODAY);
      const removed = await addSession(id, '2026-10-21', 'cancelled', '10:00');
      const past = await addSession(id, '2026-10-28', 'cancelled', '10:00');
      const kept = await addSession(id, '2026-12-10', 'prepared', '10:00');
      // EX-07 : une séance enregistrée forgée sur une date retirée n'est jamais touchée.
      const recorded = await addSession(id, '2026-12-17', 'recorded', '10:00');
      const input = oneOff(['2026-10-28', '2026-12-10'], { startTime: '11:00' });
      expect(await repo.updateImpact(id, input, TODAY)).toEqual({ sessions: 1 });
      await repo.update(id, input, TODAY);
      expect(await row(removed)).toBeUndefined();
      expect(await row(past)).toEqual({ slot_id: id, start_time: '10:00', state: 'cancelled' });
      expect(await row(kept)).toEqual({ slot_id: id, start_time: '11:00', state: 'prepared' });
      expect(await row(recorded)).toEqual({ slot_id: id, start_time: '10:00', state: 'recorded' });
      expect(await count(db, 'attendances', 'session_id = ?', [recorded])).toBe(1);
    });

    it('ABS-05 l’impact compte exactement ce que l’écriture efface ; mêmes refus', async () => {
      for (const date of ['2026-11-04', '2026-11-11', '2026-12-09', '2026-12-16'])
        await addSession(s.slotId, date, date < TODAY ? 'cancelled' : 'prepared');
      const input = weekly({ weekday: 2 });
      const { sessions } = await repo.updateImpact(s.slotId, input, TODAY);
      const before = await count(db, 'sessions');
      await repo.update(s.slotId, input, TODAY);
      expect(sessions).toBe(4);
      expect(before - (await count(db, 'sessions'))).toBe(sessions);
      const unknown = repo.updateImpact(9999, input, TODAY);
      await expect(unknown).rejects.toMatchObject({ code: 'NOT_FOUND' });
      const kind = repo.updateImpact(s.slotId, oneOff(['2026-12-10']), TODAY);
      await expect(kind).rejects.toMatchObject({ code: 'SLOT_KIND_CHANGED' });
    });

    it('ABS-05 nombre annoncé dépassé ou appel apparu : rien d’écrit, le nouvel impact est rendu', async () => {
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      const monday = weekly({ weekday: 1 });
      expect(await repo.update(s.slotId, monday, TODAY, 0)).toEqual({ sessions: 1 });
      expect(await count(db, 'slots', 'weekday = 3')).toBe(1);
      const none = { rollCallDraft: false, sessions: 0 };
      expect(await repo.remove(s.slotId, none)).toEqual({ ...none, sessions: 1 });
      const draft = "VALUES (1, ?, ?, '2026-12-02', NULL, '17:32', '2026-12-02T17:35:00')";
      await db.execute(`INSERT INTO roll_call_drafts ${draft}`, [s.seasonId, s.slotId]);
      const announced = { rollCallDraft: false, sessions: 1 };
      expect(await repo.remove(s.slotId, announced)).toEqual({ rollCallDraft: true, sessions: 1 });
      expect(await count(db, 'slots')).toBe(1);
      expect(await row(prepared)).toMatchObject({ state: 'prepared' });
      expect(await repo.remove(s.slotId, { rollCallDraft: true, sessions: 1 })).toBeNull();
      expect(await row(prepared)).toBeUndefined();
    });

    it('SEC-10 séance non enregistrée avec un group_count : refus si l’opération la touche', async () => {
      const forged = await addSession(s.slotId, '2026-12-09', 'prepared');
      await db.execute('UPDATE sessions SET group_count = 1 WHERE id = ?', [forged]);
      const refused = { code: 'NOT_FOUND' };
      for (const touching of [weekly({ weekday: 1 }), weekly({ startTime: '18:00' })])
        await expect(repo.update(s.slotId, touching, TODAY)).rejects.toMatchObject(refused);
      await expect(repo.deletionImpact(s.slotId)).rejects.toMatchObject(refused);
      await expect(repo.remove(s.slotId)).rejects.toMatchObject(refused);
      expect(await count(db, 'slots', "weekday = 3 AND start_time = '17:30'")).toBe(1);
      // Renommage ou lieu : aucune séance touchée, la modification passe.
      await repo.update(s.slotId, weekly({ name: 'Technique', place: 'Dojo' }), TODAY);
      expect(await row(forged)).toMatchObject({ state: 'prepared', start_time: '17:30' });
    });
  });

  describe('Appel en cours sur le créneau (EX-14)', () => {
    const refused = { code: 'DRAFT_IN_PROGRESS' };
    const draftOn = (date: string) => db.execute('UPDATE roll_call_drafts SET date = ?', [date]);
    const slotRow = () =>
      db.query('SELECT weekday, start_time, schedule_from FROM slots WHERE id = ?', [s.slotId]);

    it('EX-14 jour changé pendant l’appel : refusé, rien d’écrit, même l’impact', async () => {
      await draftOn('2026-11-25');
      const prepared = await addSession(s.slotId, '2026-12-09', 'prepared');
      const before = await slotRow();
      const monday = weekly({ weekday: 1 });
      await expect(repo.updateImpact(s.slotId, monday, TODAY)).rejects.toMatchObject(refused);
      await expect(repo.update(s.slotId, monday, TODAY)).rejects.toMatchObject(refused);
      expect(await slotRow()).toEqual(before);
      expect(await count(db, 'sessions', 'id = ?', [prepared])).toBe(1);
      expect(await count(db, 'roll_call_drafts')).toBe(1);
    });

    it('EX-14 heure changée, appel d’un jour passé : refusé (avant la nouvelle date d’effet)', async () => {
      await draftOn('2026-11-18');
      const later = repo.update(s.slotId, weekly({ startTime: '18:00' }), TODAY);
      await expect(later).rejects.toMatchObject(refused);
    });

    it('EX-14 heure changée le jour de l’appel : acceptée, l’appel reste enregistrable', async () => {
      const today = '2026-12-02';
      const now = { date: today, time: '18:00' }; // à la nouvelle heure de début (F-13 Q3)
      await draftOn(today);
      await repo.update(s.slotId, weekly({ startTime: '18:00' }), today);
      await recordSession(db, now, {
        slotId: s.slotId,
        groupIds: [s.groupId],
        date: today,
        startTime: '18:00',
        statuses: [{ memberId: s.memberId, status: 'present' }],
        comment: null,
      });
      expect(await count(db, 'roll_call_drafts')).toBe(0);
      const recorded = "slot_id = ? AND date = ? AND state = 'recorded'";
      expect(await count(db, 'sessions', recorded, [s.slotId, today])).toBe(1);
    });

    it('EX-14 groupes remplacés pendant l’appel : refusé ; groupe ajouté ou nom changé : accepté', async () => {
      // Appel du jeu fictif le mercredi 2026-12-02 : sa date tombe encore sur le créneau.
      const second = await addGroup();
      const replaced = weekly({ groupIds: [second] });
      await expect(repo.updateImpact(s.slotId, replaced, TODAY)).rejects.toMatchObject(refused);
      await expect(repo.update(s.slotId, replaced, TODAY)).rejects.toMatchObject(refused);
      expect((await repo.get(s.slotId))?.groups.map((g) => g.id)).toEqual([s.groupId]);
      const both = [s.groupId, second];
      await repo.update(s.slotId, weekly({ groupIds: both, name: 'Technique' }), TODAY);
      expect(await count(db, 'slot_groups', 'slot_id = ?', [s.slotId])).toBe(2);
      expect(await count(db, 'slots', "name = 'Technique'")).toBe(1);
      // Groupe du brouillon archivé depuis, groupes inchangés : ce n'est pas la modification qui gêne.
      await db.execute('UPDATE groups SET archived_at = ? WHERE id = ?', [TODAY, s.groupId]);
      await repo.update(s.slotId, weekly({ groupIds: both, place: 'Dojo' }), TODAY);
    });

    it('EX-14 ponctuel : date de l’appel retirée → refusé ; une autre date retirée → acceptée', async () => {
      const id = await repo.create(s.seasonId, oneOff(['2026-11-20', '2026-11-26']), TODAY);
      await db.execute('UPDATE roll_call_drafts SET slot_id = ?, date = ?', [id, '2026-11-26']);
      const removed = repo.update(id, oneOff(['2026-11-20', '2026-12-10']), TODAY);
      await expect(removed).rejects.toMatchObject(refused);
      await repo.update(id, oneOff(['2026-11-26', '2026-12-10']), TODAY);
      expect((await repo.get(id))?.dates).toEqual(['2026-11-26', '2026-12-10']);
    });

    it('ABS-04 le refus ne porte qu’un code, aucun nom ; rien dans la console', async () => {
      const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
        jest.spyOn(console, m).mockImplementation(() => undefined),
      );
      await draftOn('2026-11-25');
      const error = await repo
        .update(s.slotId, weekly({ weekday: 1 }), TODAY)
        .catch((e: unknown) => e);
      expect(String((error as Error).message)).toBe('Données : DRAFT_IN_PROGRESS');
      await repo.remove(s.slotId);
      for (const spy of spies) {
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
      }
    });
  });
});
