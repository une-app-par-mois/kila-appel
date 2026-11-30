/**
 * @jest-environment node
 */
// Migration 3 (ticket 053, décisions du porteur du 2026-11-30) : la base garde l'état d'une séance.
// EX-38 : une séance enregistrée ne change plus d'état (aucun passage depuis `recorded`).
// RM-03 (043d) : aucune séance ne passe à `recorded` sans `group_count`.
// Déclencheurs sur la mise à jour de `state` seulement : ni INSERT (restauration) ni DELETE (ABS-05).
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { seasonsRepo } from '@/data/seasonsRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';

const RECORDED_FINAL = 'sessions.state : seance enregistree, etat fige (EX-38)';
const GROUP_COUNT_REQUIRED = 'sessions.group_count requis pour enregistrer (RM-03)';

// Séances fictives ajoutées au jeu (la séance du jeu, enregistrée, a un groupe : group_count 1).
const PREPARED = 20;
const CANCELLED = 21;

describe('EX-38 RM-03 état d’une séance gardé par la base (migration 3, ticket 053)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    for (const [id, date, state] of [
      [PREPARED, '2026-12-09', 'prepared'],
      [CANCELLED, '2026-12-16', 'cancelled'],
    ] as const) {
      await db.execute(
        "INSERT INTO sessions (id, season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, '17:30', ?)",
        [id, s.seasonId, s.slotId, date, state],
      );
    }
  });
  afterEach(async () => {
    await db.close();
  });

  const row = (id: number) =>
    db.query('SELECT * FROM sessions WHERE id = ?', [id]).then((rows) => rows[0]);
  const setState = (id: number, state: string) =>
    db.execute('UPDATE sessions SET state = ? WHERE id = ?', [state, id]);

  it.each(['cancelled', 'unscheduled', 'prepared'])(
    'EX-38 refuse recorded → %s, ligne inchangée',
    async (state) => {
      const before = await row(s.sessionId);
      await expect(setState(s.sessionId, state)).rejects.toThrow(RECORDED_FINAL);
      expect(await row(s.sessionId)).toEqual(before);
    },
  );

  it('EX-38 refuse aussi l’annulation par INSERT … ON CONFLICT DO UPDATE (RM-05)', async () => {
    const before = await row(s.sessionId);
    await expect(
      db.execute(
        `INSERT INTO sessions (season_id, slot_id, date, start_time, state)
         VALUES (?, ?, '2026-11-25', '17:30', 'cancelled')
         ON CONFLICT (slot_id, date) WHERE slot_id IS NOT NULL DO UPDATE SET state = 'cancelled'`,
        [s.seasonId, s.slotId],
      ),
    ).rejects.toThrow(RECORDED_FINAL);
    expect(await row(s.sessionId)).toEqual(before);
    expect(await count(db, 'sessions')).toBe(3);
  });

  it('EX-38 un refus au milieu d’une instruction n’en applique aucune ligne', async () => {
    await expect(db.execute("UPDATE sessions SET state = 'cancelled'")).rejects.toThrow(
      RECORDED_FINAL,
    );
    expect(await db.query('SELECT id, state FROM sessions ORDER BY id')).toEqual([
      { id: s.sessionId, state: 'recorded' },
      { id: PREPARED, state: 'prepared' },
      { id: CANCELLED, state: 'cancelled' },
    ]);
  });

  it('RM-03 043d refuse prepared → recorded sans group_count, ligne inchangée', async () => {
    const before = await row(PREPARED);
    await expect(setState(PREPARED, 'recorded')).rejects.toThrow(GROUP_COUNT_REQUIRED);
    expect(await row(PREPARED)).toEqual(before);
  });

  it('RM-03 043d refuse aussi un group_count remis à NULL dans la même instruction', async () => {
    await db.execute('UPDATE sessions SET group_count = 2 WHERE id = ?', [PREPARED]);
    await expect(
      db.execute("UPDATE sessions SET state = 'recorded', group_count = NULL WHERE id = ?", [
        PREPARED,
      ]),
    ).rejects.toThrow(GROUP_COUNT_REQUIRED);
  });

  it('RM-03 043d accepte prepared → recorded avec group_count dans la même instruction', async () => {
    await db.execute("UPDATE sessions SET state = 'recorded', group_count = 2 WHERE id = ?", [
      PREPARED,
    ]);
    expect(await row(PREPARED)).toMatchObject({ state: 'recorded', group_count: 2 });
  });

  it.each([
    ['prepared → cancelled', PREPARED, 'cancelled'],
    ['prepared → unscheduled', PREPARED, 'unscheduled'],
    ['cancelled → prepared', CANCELLED, 'prepared'],
    ['cancelled → unscheduled', CANCELLED, 'unscheduled'],
  ])('EX-38 accepte %s', async (_cas, id, state) => {
    await setState(id, state);
    expect(await row(id)).toMatchObject({ state });
  });

  it('EX-38 accepte recorded → recorded sans effet, même avec group_count NULL', async () => {
    await db.execute('UPDATE sessions SET group_count = NULL WHERE id = ?', [s.sessionId]);
    const before = await row(s.sessionId);
    await setState(s.sessionId, 'recorded');
    expect(await row(s.sessionId)).toEqual(before);
  });

  it('EX-38 laisse modifier le reste d’une séance enregistrée (commentaire, EX-18)', async () => {
    await db.execute("UPDATE sessions SET comment = 'Terrain fictif' WHERE id = ?", [s.sessionId]);
    expect(await row(s.sessionId)).toMatchObject({ state: 'recorded', comment: 'Terrain fictif' });
  });

  it('ABS-04 le message de refus est fixe : ni identifiant, ni date, ni valeur', async () => {
    const messages: string[] = [];
    for (const attempt of [setState(s.sessionId, 'cancelled'), setState(PREPARED, 'recorded')])
      await attempt.catch((error: Error) => messages.push(error.message));
    expect(messages).toEqual([RECORDED_FINAL, GROUP_COUNT_REQUIRED]);
    for (const message of messages) expect(message).not.toMatch(/\d{4}-\d{2}|\b(1|20)\b/);
  });

  describe('non-régression : écritures de l’appli et suppressions', () => {
    it('EX-15 RM-03 sessionsRepo.record (INSERT recorded puis group_count) passe', async () => {
      const id = await sessionsRepo(db, '2026-12-02').record({
        slotId: s.slotId,
        groupId: s.groupId,
        date: '2026-12-02',
        startTime: '17:30',
        statuses: [{ memberId: s.memberId, status: 'present' }],
        comment: null,
      });
      expect(await row(id)).toMatchObject({ state: 'recorded', group_count: 1 });
    });

    it('EX-07 supprimer le créneau garde la séance enregistrée, sans créneau', async () => {
      await slotsRepo(db).remove(s.slotId);
      expect(await row(s.sessionId)).toMatchObject({ state: 'recorded', slot_id: null });
      expect(await count(db, 'slots')).toBe(0);
    });

    it('ABS-05 supprimer une séance enregistrée l’efface avec ses présences', async () => {
      await sessionsRepo(db, '2026-12-02').remove(s.sessionId);
      expect(await row(s.sessionId)).toBeUndefined();
      expect(await count(db, 'attendances', 'session_id = ?', [s.sessionId])).toBe(0);
    });

    it('ABS-05 supprimer la saison efface ses séances, enregistrées comprises', async () => {
      await seasonsRepo(db).remove(s.seasonId);
      expect(await count(db, 'sessions')).toBe(0);
      expect(await count(db, 'attendances')).toBe(0);
    });
  });
});
