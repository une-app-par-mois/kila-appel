/**
 * @jest-environment node
 */
// Frise de l'accueil (ticket 060, F-12, EX-35) sur une vraie base et le jeu fictif : Poussins le
// mercredi 17:30 (90 min), séance du 25/11 enregistrée. Maintenant : mercredi 18/11/2026 18:00.
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { loadStrip } from '@/data/stripRepo';
import type { LocalNow } from '@/domain/occurrences';
import { loadMissingRollCalls } from '@/hooks/useRollCall';

const NOW: LocalNow = { date: '2026-11-18', time: '18:00' };

describe('Frise de l’accueil : lecture (ticket 060)', () => {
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

  /** Séance d'un état donné, avec ses groupes ; `slotId` null : sans créneau (EX-39). */
  const add = async (
    date: string,
    state: string,
    groups: number[],
    { slotId = s.slotId as number | null, seasonId = s.seasonId, time = '17:30' } = {},
  ) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [seasonId, slotId, date, time, state],
    );
    for (const g of groups)
      await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [id, g]);
    return id;
  };
  const brief = async (now = NOW) =>
    (await loadStrip(db, now)).items.map((i) => `${i.date} ${i.state} ${i.label}`);

  it('F-12 EX-35 occurrences du créneau et séance enregistrée, sur 35 jours', async () => {
    const strip = await loadStrip(db, NOW);
    expect(strip.empty).toBeNull();
    expect(strip.date).toBe(NOW.date);
    expect(await brief()).toEqual([
      '2026-10-21 missing Poussins',
      '2026-10-28 missing Poussins',
      '2026-11-04 missing Poussins',
      '2026-11-11 missing Poussins',
      '2026-11-18 now Poussins',
      '2026-11-25 done Poussins',
    ]);
    expect(strip.items.at(-1)).toMatchObject({ sessionId: s.sessionId, slotId: s.slotId });
  });

  it('EX-17 EX-09 la frise et les appels manquants de l’accueil disent la même chose', async () => {
    for (const time of ['18:00', '19:30', '09:00']) {
      const now = { date: NOW.date, time };
      const pills = (await loadStrip(db, now)).items
        .filter((i) => i.state === 'missing')
        .map((i) => `${i.slotId}|${i.date}`);
      const list = (await loadMissingRollCalls(db, now))
        .filter((m) => m.date >= '2026-10-21')
        .map((m) => `${m.slotId}|${m.date}`);
      expect(pills).toEqual(list.reverse());
    }
  });

  it('EX-39 Q17 appel sans créneau : Fait, tous ses groupes joints, archivé compris', async () => {
    await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [aines]);
    const id = await add('2026-11-16', 'recorded', [s.groupId, aines], {
      slotId: null,
      time: '10:05',
    });
    const strip = await loadStrip(db, NOW);
    expect(strip.items.find((i) => i.sessionId === id)).toMatchObject({
      state: 'done',
      slotId: null,
      startTime: '10:05',
      label: 'Aînés et Poussins',
    });
  });

  it('EX-38 séance fermée : ses groupes actifs ; groupes tous supprimés : sans nom', async () => {
    await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [aines]);
    await add('2026-11-11', 'cancelled', [s.groupId, aines]);
    const gone = await add('2026-11-16', 'unscheduled', [], { slotId: null });
    const strip = await loadStrip(db, NOW);
    expect(strip.items.find((i) => i.date === '2026-11-11')).toMatchObject({
      state: 'cancelled',
      label: 'Poussins',
    });
    expect(strip.items.find((i) => i.sessionId === gone)).toMatchObject({
      state: 'unscheduled',
      label: null,
    });
  });

  it('EX-36 séance préparée : Préparée, sous le nom du créneau', async () => {
    await db.execute('DELETE FROM sessions WHERE id = ?', [s.sessionId]);
    const id = await add('2026-11-25', 'prepared', [s.groupId]);
    expect((await loadStrip(db, NOW)).items.at(-1)).toMatchObject({
      sessionId: id,
      state: 'prepared',
      label: 'Poussins',
    });
  });

  it('EX-09 créneau sans groupe actif : pas d’occurrence, sa séance fermée reste montrée', async () => {
    await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [s.groupId]);
    await add('2026-11-11', 'cancelled', [s.groupId]);
    expect(await brief()).toEqual(['2026-11-11 cancelled Poussins', '2026-11-25 done Poussins']);
  });

  it('EX-09 Q17 (066a) créneau nommé : son nom sur toutes ses pastilles, groupes archivés compris', async () => {
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await add('2026-11-11', 'cancelled', [s.groupId]);
    const free = await add('2026-11-16', 'recorded', [s.groupId], { slotId: null, time: '10:05' });
    const labels = async () =>
      Object.fromEntries((await loadStrip(db, NOW)).items.map((i) => [i.date, i.label]));
    expect(await labels()).toMatchObject({
      '2026-10-21': 'Stage de Noël',
      '2026-11-11': 'Stage de Noël',
      '2026-11-16': 'Poussins',
      '2026-11-18': 'Stage de Noël',
      '2026-11-25': 'Stage de Noël',
    });
    await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [s.groupId]);
    expect(await labels()).toEqual({
      '2026-11-11': 'Stage de Noël',
      '2026-11-16': 'Poussins',
      '2026-11-25': 'Stage de Noël',
    });
    // Créneau supprimé : ses séances gardent les groupes joints (slot_id mis à null).
    await db.execute('DELETE FROM slots WHERE id = ?', [s.slotId]);
    await db.execute(
      "INSERT INTO slots (season_id, weekday, start_time, duration_min, place, name, schedule_from) VALUES (?, 1, '09:00', 60, NULL, NULL, '2026-09-01')",
      [s.seasonId],
    );
    const strip = await loadStrip(db, NOW);
    expect(strip.items.find((i) => i.sessionId === s.sessionId)?.label).toBe('Poussins');
    expect(strip.items.find((i) => i.sessionId === free)?.label).toBe('Poussins');
  });

  // Report du 072c (ticket 073). La base refuse un nom vide (CHECK) : contrainte levée le temps de
  // l'écrire. Une tabulation passerait le CHECK, mais le libellé « \t » n'est pas vide (pas de trim).
  it('F-12 EX-09 seul groupe actif au nom vide (sauvegarde) : pas de pastille sans nom', async () => {
    await db.execute('DELETE FROM sessions');
    await db.execute('PRAGMA ignore_check_constraints = ON');
    await db.execute("UPDATE groups SET name = '' WHERE id = ?", [s.groupId]);
    await db.execute('PRAGMA ignore_check_constraints = OFF');
    expect(await brief()).toEqual([]);
  });

  it('F-12 autre saison et séances hors période ignorées', async () => {
    await add('2026-11-11', 'recorded', [s.groupId], { slotId: null, seasonId: s.otherSeasonId });
    await add('2026-10-20', 'recorded', [s.groupId], { slotId: null });
    await add('2026-11-26', 'cancelled', [s.groupId], { slotId: null });
    expect(await brief()).toHaveLength(6);
  });

  it('F-12 état vide : aucune saison active, ou aucun créneau (appel sans créneau compris)', async () => {
    await add('2026-11-16', 'recorded', [s.groupId], { slotId: null });
    await db.execute('DELETE FROM slots');
    expect(await loadStrip(db, NOW)).toEqual({ date: NOW.date, empty: 'noSlot', items: [] });
    await db.execute('UPDATE seasons SET is_active = 0');
    expect(await loadStrip(db, NOW)).toEqual({ date: NOW.date, empty: 'noSeason', items: [] });
  });

  it('F-12 saison terminée depuis plus de 28 jours : aucune pastille', async () => {
    expect(await loadStrip(db, { date: '2027-09-15', time: '10:00' })).toEqual({
      date: '2027-09-15',
      empty: null,
      items: [],
    });
  });
});
