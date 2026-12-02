/**
 * @jest-environment node
 */
// Historique : séances annulées et non planifiées, groupes joints (ticket 057, EX-16, EX-38), sur
// le jeu fictif : séance enregistrée du mercredi 25/11 17:30 (Poussins), créneau du mercredi.
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { type HistoryFilter, sessionsRepo } from '@/data/sessionsRepo';

const TODAY = '2026-12-02';
const ALL: HistoryFilter = { seasonId: null, groupId: null, from: null };

describe('Historique : séances fermées et groupes joints (ticket 057)', () => {
  let db: Db;
  let s: Seeded;
  let aines: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    aines = (
      await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [s.seasonId, 'Aînés'])
    ).lastInsertRowId;
  });
  afterEach(async () => {
    await db.close();
  });

  const repo = () => sessionsRepo(db, TODAY);
  /** Séance d'un état donné, du créneau du jeu, avec ses groupes. */
  const add = async (date: string, state: string, groups: number[], seasonId = s.seasonId) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [seasonId, s.slotId, date, '17:30', state],
    );
    for (const g of groups)
      await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [id, g]);
    return id;
  };

  it('EX-38 EX-16 annulées et non planifiées lues jusqu’à aujourd’hui, préparée absente (EX-36)', async () => {
    const cancelled = await add('2026-11-18', 'cancelled', [s.groupId]);
    const unscheduled = await add('2026-11-11', 'unscheduled', [s.groupId]);
    const today = await add(TODAY, 'cancelled', [s.groupId]);
    await add('2026-12-09', 'cancelled', [s.groupId]);
    await add('2026-11-04', 'prepared', [s.groupId]);
    expect(await repo().closedHistory(ALL)).toEqual([
      {
        id: today,
        date: TODAY,
        startTime: '17:30',
        state: 'cancelled',
        groupIds: [s.groupId],
        sessionName: 'Poussins',
      },
      expect.objectContaining({ id: cancelled, state: 'cancelled' }),
      expect.objectContaining({ id: unscheduled, state: 'unscheduled' }),
    ]);
    expect(await repo().hasClosed()).toBe(true);
  });

  it('EX-16 séances fermées : filtres par saison, par groupe (session_groups), à partir d’une date', async () => {
    const shared = await add('2026-11-18', 'cancelled', [s.groupId, aines]);
    const alone = await add('2026-11-11', 'cancelled', [aines]);
    const [{ id: benjamins } = { id: 0 }] = await db.query<{ id: number }>(
      'SELECT id FROM groups WHERE season_id = ?',
      [s.otherSeasonId],
    );
    const old = await add('2026-03-04', 'unscheduled', [benjamins], s.otherSeasonId);
    const ids = async (f: Partial<HistoryFilter>) =>
      (await repo().closedHistory({ ...ALL, ...f })).map((r) => r.id);
    expect(await ids({})).toEqual([shared, alone, old]);
    expect(await ids({ seasonId: s.seasonId })).toEqual([shared, alone]);
    expect(await ids({ groupId: s.groupId })).toEqual([shared]);
    expect(await ids({ groupId: aines })).toEqual([shared, alone]);
    expect(await ids({ from: '2026-11-15' })).toEqual([shared]);
    await expect(repo().closedHistory({ ...ALL, from: '18/11/2026' })).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
  });

  it('F-11 Q17 séance fermée nommée par ses groupes actifs (comme 056), sinon par tous ; enregistrée : archivés compris', async () => {
    const shared = await add('2026-11-18', 'cancelled', [s.groupId, aines]);
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      s.sessionId,
      aines,
    ]);
    await db.execute("UPDATE groups SET archived_at = '2026-11-20' WHERE id = ?", [aines]);
    const [closed] = await repo().closedHistory(ALL);
    expect(closed).toMatchObject({ sessionName: 'Poussins', groupIds: [aines, s.groupId] });
    expect((await repo().getClosed(shared))?.sessionName).toBe('Poussins');
    expect((await repo().history(ALL))[0]?.sessionName).toBe('Aînés et Poussins');
    expect((await repo().get(s.sessionId))?.sessionName).toBe('Aînés et Poussins');
    await db.execute("UPDATE groups SET archived_at = '2026-11-20' WHERE id = ?", [s.groupId]);
    expect((await repo().getClosed(shared))?.sessionName).toBe('Aînés et Poussins');
  });

  it('F-11 Q17 séance commune nommée par tous ses groupes, triés par nom ; « null » sans groupe', async () => {
    const shared = await add('2026-11-18', 'cancelled', [s.groupId, aines]);
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      s.sessionId,
      aines,
    ]);
    const [row] = await repo().closedHistory(ALL);
    expect(row).toMatchObject({ id: shared, groupIds: [aines, s.groupId] });
    expect(row?.sessionName).toBe('Aînés et Poussins');
    const [recorded] = await repo().history(ALL);
    expect(recorded).toMatchObject({ id: s.sessionId, sessionName: 'Aînés et Poussins' });
    expect((await repo().get(s.sessionId))?.sessionName).toBe('Aînés et Poussins');
    await db.execute('DELETE FROM groups WHERE id IN (?, ?)', [s.groupId, aines]);
    expect(await repo().closedHistory(ALL)).toEqual([
      expect.objectContaining({ id: shared, groupIds: [], sessionName: null }),
    ]);
  });

  it('EX-38 séance fermée lue par identifiant ; enregistrée, préparée ou absente : null', async () => {
    const id = await add('2026-11-11', 'unscheduled', [s.groupId]);
    const prepared = await add('2026-11-04', 'prepared', [s.groupId]);
    expect(await repo().getClosed(id)).toEqual({
      id,
      seasonId: s.seasonId,
      slotId: s.slotId,
      date: '2026-11-11',
      state: 'unscheduled',
      sessionName: 'Poussins',
    });
    expect(await repo().getClosed(s.sessionId)).toBeNull();
    expect(await repo().getClosed(prepared)).toBeNull();
    expect(await repo().getClosed(9999)).toBeNull();
    expect(await repo().getClosed(Number.NaN)).toBeNull();
    // history() et get() gardent leur contrat : enregistrées seulement.
    expect(await repo().get(id)).toBeNull();
    expect((await repo().history(ALL)).map((r) => r.id)).toEqual([s.sessionId]);
  });

  it('EX-09 Q17 (066a) créneau nommé : son nom dans l’historique, le détail et « Rétablir », groupes archivés compris', async () => {
    const shared = await add('2026-11-18', 'cancelled', [s.groupId, aines]);
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      s.sessionId,
      aines,
    ]);
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    const names = async () => [
      (await repo().history(ALL))[0]?.sessionName,
      (await repo().get(s.sessionId))?.sessionName,
      (await repo().closedHistory(ALL))[0]?.sessionName,
      (await repo().getClosed(shared))?.sessionName,
    ];
    expect(await names()).toEqual(Array(4).fill('Stage de Noël'));
    await db.execute('UPDATE groups SET archived_at = ? WHERE id IN (?, ?)', [
      '2026-11-20',
      s.groupId,
      aines,
    ]);
    expect(await names()).toEqual(Array(4).fill('Stage de Noël'));
    // Créneau renommé : son nom actuel.
    await db.execute("UPDATE slots SET name = 'Stage d’hiver' WHERE id = ?", [s.slotId]);
    expect(await names()).toEqual(Array(4).fill('Stage d’hiver'));
    expect(await repo().history(ALL)).toEqual([
      expect.not.objectContaining({ slotName: expect.anything() }),
    ]);
  });

  it('F-11 Q17 (066a) créneau sans nom ou supprimé : groupes joints ; aucun groupe : null', async () => {
    const shared = await add('2026-11-18', 'cancelled', [s.groupId, aines]);
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      s.sessionId,
      aines,
    ]);
    await db.execute("UPDATE slots SET name = '' WHERE id = ?", [s.slotId]);
    expect((await repo().history(ALL))[0]?.sessionName).toBe('Aînés et Poussins');
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await db.execute('DELETE FROM slots WHERE id = ?', [s.slotId]);
    expect((await repo().get(s.sessionId))?.sessionName).toBe('Aînés et Poussins');
    expect((await repo().getClosed(shared))?.sessionName).toBe('Aînés et Poussins');
    await db.execute('DELETE FROM groups WHERE id IN (?, ?)', [s.groupId, aines]);
    expect((await repo().closedHistory(ALL))[0]?.sessionName).toBeNull();
    expect((await repo().history(ALL))[0]?.sessionName).toBeNull();
  });

  it('EX-16 état vide : aucune séance fermée jusqu’à aujourd’hui', async () => {
    await add('2026-12-09', 'cancelled', [s.groupId]);
    expect(await repo().hasClosed()).toBe(false);
  });
});
