/**
 * @jest-environment node
 */
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordedSessionId } from '@/data/sessionLookup';

// Jeu fictif : séance du créneau du mercredi enregistrée le 2026-11-25.
describe('Identifiant de la séance enregistrée d’un créneau (EX-09, EX-18, ticket 081b)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const insert = (date: string, state: string) =>
    db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, date, '17:30', state],
    );

  it('EX-18 rend l’identifiant de la séance enregistrée du créneau à cette date', async () => {
    const [row] = await db.query<{ id: number }>(
      "SELECT id FROM sessions WHERE slot_id = ? AND date = '2026-11-25'",
      [s.slotId],
    );
    expect(await recordedSessionId(db, s.slotId, '2026-11-25')).toBe(row?.id);
  });

  it.each(['prepared', 'cancelled', 'unscheduled'])(
    'EX-36 EX-38 séance %s : `null`, elle n’a pas de détail',
    async (state) => {
      await insert('2026-11-18', state);
      expect(await recordedSessionId(db, s.slotId, '2026-11-18')).toBeNull();
    },
  );

  it('EX-09 sans séance ce jour-là, ou créneau inconnu : `null`', async () => {
    expect(await recordedSessionId(db, s.slotId, '2026-11-11')).toBeNull();
    expect(await recordedSessionId(db, 9999, '2026-11-25')).toBeNull();
  });

  it('SEC-05 identifiant ou date invalides : `null`, sans requête', async () => {
    const query = jest.spyOn(db, 'query');
    expect(await recordedSessionId(db, 0, '2026-11-25')).toBeNull();
    expect(await recordedSessionId(db, s.slotId, '25/11/2026')).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
});
