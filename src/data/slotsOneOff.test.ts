/**
 * @jest-environment node
 */
// Créneaux ponctuels dans le dépôt (F-10, EX-33, ticket 049b).
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db, SqlValue } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { type Slot, slotsRepo } from '@/data/slotsRepo';
import { isSlotDate, type SlotSchedule } from '@/domain/occurrences';
import type { SlotInput } from '@/domain/slotRules';

const TODAY = '2026-11-27';

describe('Créneaux ponctuels (F-10, EX-33)', () => {
  let db: Db;
  let s: Seeded;
  let second: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    ({ lastInsertRowId: second } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins')",
      [s.seasonId],
    ));
  });
  afterEach(async () => {
    await db.close();
  });

  const oneOff = (dates: string[], overrides = {}): SlotInput => ({
    weekday: null,
    startTime: '10:00',
    durationMin: 120,
    place: 'Dojo',
    name: 'Stage',
    groupIds: [s.groupId, second],
    dates,
    ...overrides,
  });
  const datesOf = async (slotId: number) =>
    (
      await db.query<{ date: string }>(
        'SELECT date FROM slot_dates WHERE slot_id = ? ORDER BY date',
        [slotId],
      )
    ).map((r) => r.date);

  it('EX-33 un ponctuel de trois dates à deux groupes s’enregistre et se relit', async () => {
    const repo = slotsRepo(db);
    const id = await repo.create(
      s.seasonId,
      oneOff(['2027-02-17', '2026-10-21', '2027-02-16']),
      TODAY,
    );
    const slot = await repo.get(id);
    expect(slot).toEqual({
      id,
      seasonId: s.seasonId,
      weekday: null,
      startTime: '10:00',
      durationMin: 120,
      place: 'Dojo',
      name: 'Stage',
      scheduleFrom: TODAY,
      dates: ['2026-10-21', '2027-02-16', '2027-02-17'],
      groups: [
        { id: second, name: 'Benjamins' },
        { id: s.groupId, name: 'Poussins' },
      ],
    });
    // Le créneau lu se donne tel quel au calcul des séances (048), sans conversion.
    const schedule: SlotSchedule | null = slot;
    expect(schedule?.weekday).toBeNull();
  });

  it('EX-33 date hors de la saison du créneau : refus, rien d’écrit', async () => {
    const repo = slotsRepo(db);
    for (const date of ['2026-08-31', '2027-08-01'])
      await expect(
        repo.create(s.seasonId, oneOff(['2026-10-21', date]), TODAY),
      ).rejects.toMatchObject({ code: 'DATE_OUTSIDE_SEASON' });
    expect(await count(db, 'slots')).toBe(1);
    expect(await count(db, 'slot_groups')).toBe(1);
    expect(await count(db, 'slot_dates')).toBe(0);
    // Bornes de la saison comprises ; une date passée est acceptée (elle réclamera un appel).
    const id = await repo.create(s.seasonId, oneOff(['2026-09-01', '2027-07-31']), TODAY);
    expect(await datesOf(id)).toEqual(['2026-09-01', '2027-07-31']);
  });

  it('EX-33 saisie refusée (aucune date, doublon) : rien d’écrit', async () => {
    const repo = slotsRepo(db);
    for (const [dates, code] of [
      [[], 'DATES_REQUIRED'],
      [['2026-10-21', '2026-10-21'], 'DATE_DUPLICATE'],
    ] as const)
      await expect(repo.create(s.seasonId, oneOff([...dates]), TODAY)).rejects.toMatchObject({
        code,
      });
    expect(await count(db, 'slots')).toBe(1);
  });

  it('Q6 le type d’un créneau ne change pas : SLOT_KIND_CHANGED, rien d’écrit', async () => {
    const repo = slotsRepo(db);
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21']), TODAY);
    const weekly: SlotInput = { ...oneOff([]), weekday: 3, dates: undefined };
    await expect(repo.update(id, weekly, TODAY)).rejects.toMatchObject({
      code: 'SLOT_KIND_CHANGED',
    });
    await expect(repo.update(s.slotId, oneOff(['2026-10-21']), TODAY)).rejects.toMatchObject({
      code: 'SLOT_KIND_CHANGED',
    });
    expect((await repo.get(id))?.weekday).toBeNull();
    expect((await repo.get(s.slotId))?.weekday).toBe(3);
    expect(await datesOf(id)).toEqual(['2026-10-21']);
  });

  it('EX-33 modifier : dates remplacées en entier ; date d’effet jamais avancée', async () => {
    const repo = slotsRepo(db);
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21', '2026-10-22']), TODAY);
    await repo.update(
      id,
      oneOff(['2026-12-28', '2026-10-22'], {
        startTime: '14:00',
        groupIds: [second],
      }),
      '2026-12-01',
    );
    expect(await repo.get(id)).toMatchObject({
      startTime: '14:00',
      scheduleFrom: TODAY,
      dates: ['2026-10-22', '2026-12-28'],
      groups: [{ id: second, name: 'Benjamins' }],
    });
    // Date hors saison à la modification : refus, rien de changé.
    await expect(repo.update(id, oneOff(['2027-09-01']), TODAY)).rejects.toMatchObject({
      code: 'DATE_OUTSIDE_SEASON',
    });
    expect(await datesOf(id)).toEqual(['2026-10-22', '2026-12-28']);
  });

  it('EX-07 ponctuel : nouveaux groupes appliqués aux dates passées sans appel', async () => {
    // File du porteur (049b) : la date d'effet d'un ponctuel ne bouge pas ; nouveaux groupes et
    // nouvelle heure valent pour toutes ses dates sans appel enregistré, passées comprises.
    const repo = slotsRepo(db);
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21', '2026-12-28']), TODAY);
    await repo.update(
      id,
      oneOff(['2026-10-21', '2026-12-28'], { startTime: '15:00', groupIds: [second] }),
      '2026-12-01',
    );
    const slot = await repo.get(id);
    expect(slot).toMatchObject({
      startTime: '15:00',
      scheduleFrom: TODAY,
      dates: ['2026-10-21', '2026-12-28'],
      groups: [{ id: second, name: 'Benjamins' }],
    });
    expect(slot && isSlotDate(slot, '2026-10-21', '2026-12-01')).toBe(true);
  });

  it('EX-07 retirer une date qui a une séance enregistrée : la séance reste', async () => {
    const repo = slotsRepo(db);
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21', '2026-10-22']), TODAY);
    const { lastInsertRowId: sessionId } = await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, '2026-10-21', '10:00', 'recorded')",
      [s.seasonId, id],
    );
    await repo.update(id, oneOff(['2026-10-22']), TODAY);
    expect(await datesOf(id)).toEqual(['2026-10-22']);
    const [kept] = await db.query<{
      slot_id: number;
      date: string;
      state: string;
    }>('SELECT slot_id, date, state FROM sessions WHERE id = ?', [sessionId]);
    expect(kept).toEqual({
      slot_id: id,
      date: '2026-10-21',
      state: 'recorded',
    });
  });

  it('EX-33 un ponctuel sans date en base est lu avec une liste vide', async () => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO slots (season_id, start_time, duration_min, schedule_from) VALUES (?, '10:00', 60, ?)",
      [s.seasonId, TODAY],
    );
    expect(await slotsRepo(db).get(id)).toMatchObject({
      weekday: null,
      dates: [],
      groups: [],
    });
  });

  it('D2 un hebdomadaire est lu sans dates, même s’il a une ligne slot_dates', async () => {
    // Une ligne slot_dates sur le créneau hebdomadaire (copie fabriquée, refusée par la sauvegarde
    // depuis le 059) : ignorée, jamais effacée.
    await db.execute("INSERT INTO slot_dates (slot_id, date) VALUES (?, '2026-12-05')", [s.slotId]);
    const repo = slotsRepo(db);
    const weekly = await repo.get(s.slotId);
    expect(weekly).not.toHaveProperty('dates');
    await repo.update(
      s.slotId,
      {
        weekday: 3,
        startTime: '18:00',
        durationMin: 90,
        place: null,
        name: null,
        groupIds: [s.groupId],
      },
      TODAY,
    );
    expect(await datesOf(s.slotId)).toEqual(['2026-12-05']);
    expect(await repo.get(s.slotId)).not.toHaveProperty('dates');
  });

  it('EX-07 liste : hebdomadaires par jour, puis ponctuels par première date et heure', async () => {
    const repo = slotsRepo(db);
    const late = await repo.create(s.seasonId, oneOff(['2027-03-01']), TODAY);
    const early = await repo.create(
      s.seasonId,
      oneOff(['2027-05-01', '2026-10-21'], { startTime: '14:00' }),
      TODAY,
    );
    const earlyMorning = await repo.create(s.seasonId, oneOff(['2026-10-21']), TODAY);
    const monday = await repo.create(
      s.seasonId,
      {
        weekday: 1,
        startTime: '18:00',
        durationMin: 60,
        place: null,
        name: null,
        groupIds: [second],
      },
      TODAY,
    );
    const list: Slot[] = await repo.listBySeason(s.seasonId);
    expect(list.map((x) => x.id)).toEqual([monday, s.slotId, earlyMorning, early, late]);
  });

  it('ABS-05 supprimer un ponctuel efface ses dates et ses groupes ; ses séances restent', async () => {
    const repo = slotsRepo(db);
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21']), TODAY);
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, '2026-10-21', '10:00', 'recorded')",
      [s.seasonId, id],
    );
    expect(await repo.deletionImpact(id)).toEqual({ rollCallDraft: false, sessions: 0 });
    await repo.remove(id);
    expect(await repo.get(id)).toBeNull();
    expect(await count(db, 'slot_dates', 'slot_id = ?', [id])).toBe(0);
    expect(await count(db, 'slot_groups', 'slot_id = ?', [id])).toBe(0);
    expect(await count(db, 'sessions', 'date = ? AND slot_id IS NULL', ['2026-10-21'])).toBe(1);
  });

  it('SEC-05 les dates passent en paramètres, jamais dans le texte SQL', async () => {
    const sqls: string[] = [];
    const spying = (inner: Db): Db => ({
      execute: (sql, params) => {
        sqls.push(sql);
        return inner.execute(sql, params);
      },
      query: <T>(sql: string, params?: readonly SqlValue[]) => {
        sqls.push(sql);
        return inner.query<T>(sql, params);
      },
      transaction: (fn) => inner.transaction((tx) => fn(spying(tx))),
      close: () => inner.close(),
    });
    const repo = slotsRepo(spying(db));
    const id = await repo.create(s.seasonId, oneOff(['2026-10-21', '2026-10-22']), TODAY);
    await repo.update(id, oneOff(['2026-10-23']), TODAY);
    await repo.get(id);
    expect(sqls.length).toBeGreaterThan(0);
    expect(sqls.some((sql) => /2026-10-2[123]/.test(sql))).toBe(false);
  });
});
