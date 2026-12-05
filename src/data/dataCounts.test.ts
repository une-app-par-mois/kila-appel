// Ticket 111d (EX-44, EX-20) : comptes du message « Vos données ont été reprises ». Seules les
// séances enregistrées comptent, comme l'écran Restauration. Base node:sqlite en mémoire ; données
// fictives.
import { seed } from '@/__fixtures__/seed';
import { countData } from '@/data/dataCounts';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

describe('EX-20 countData (ticket 111d)', () => {
  it('membres, groupes, séances enregistrées seulement (préparée et annulée exclues)', async () => {
    const db = await prepareDatabase(openNodeDb(':memory:'));
    const { seasonId, slotId } = await seed(db);
    const n = async (sql: string) => (await db.query<{ n: number }>(sql))[0]?.n ?? 0;
    const recorded = await n("SELECT count(*) AS n FROM sessions WHERE state = 'recorded'");
    for (const [date, state] of [
      ['2026-11-18', 'prepared'],
      ['2026-11-11', 'cancelled'],
    ]) {
      await db.execute(
        'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
        [seasonId, slotId, date as string, '17:30', state as string],
      );
    }
    expect(await n('SELECT count(*) AS n FROM sessions')).toBe(recorded + 2);
    expect(await countData(db)).toEqual({
      members: await n('SELECT count(*) AS n FROM members'),
      groups: await n('SELECT count(*) AS n FROM groups'),
      recordedSessions: recorded,
    });
    await db.close();
  });
});
