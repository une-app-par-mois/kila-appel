// Écran d'appel (ticket 054b4, RM-05, EX-14, EX-36, EX-38) : ce qui ne peut pas s'enregistrer
// est refusé dès l'ouverture, comme une séance déjà enregistrée : séance annulée, non planifiée,
// date du créneau hors de la saison. Vraie base node:sqlite et jeu fictif (créneau du mercredi
// 17:30, groupe Poussins, saison du 2026-09-01 au 2027-07-31).
import { renderRouter, screen } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const t = labels.rollCall;
const st = labels.statuses;
// Mercredis passés pour l'horloge figée (mercredi 18/11/2026 18:00).
const DATE = '2026-11-11';
const BEFORE_SEASON = '2026-08-26';

describe('Écran d’appel : refus à l’ouverture (054b4)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le brouillon du jeu fictif bloquerait tout autre appel (ticket 011) : chaque test part sans.
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    jest.mocked(log).mockClear();
    mockDb = null;
    await db.close();
  });

  const open = (date: string) =>
    renderRouter(
      { ...tabRoutes, appel: RollCall },
      { initialUrl: `/appel?creneau=${s.slotId}&date=${date}` },
    );
  // Annulée ou non planifiée la veille au matin par le vrai dépôt des états (EX-38).
  const states = () => sessionStatesRepo(db, { date: '2026-11-10', time: '09:00' });

  /** Refus affiché sans liste ni bouton d'appel ; aucun brouillon, aucune séance écrite (EX-14). */
  const expectRefused = async (text: string, sessions: number) => {
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(screen.queryByRole('button', { name: t.row('Sam Fictif', st.present) })).toBeNull();
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
    expect(await count(db, 'roll_call_drafts')).toBe(0);
    expect(await count(db, 'sessions')).toBe(sessions);
  };

  it('EX-38 RM-05 séance annulée : « Cette séance est annulée. » à l’ouverture', async () => {
    await states().cancel(s.slotId, DATE);
    await open(DATE);
    await expectRefused(labels.errors.SESSION_CANCELLED, 2);
  });

  it('EX-38 RM-05 séance non planifiée : « Cette séance n’est pas planifiée. » à l’ouverture', async () => {
    await states().unschedule(s.slotId, DATE);
    await open(DATE);
    await expectRefused(labels.errors.SESSION_UNSCHEDULED, 2);
  });

  it('EX-14 date hebdomadaire avant le début de la saison : refus DATE_OUTSIDE_SEASON', async () => {
    // Le créneau du jeu fictif a un horaire en vigueur depuis le 2025-09-01 : le mercredi 26/08
    // est une date du créneau, mais avant la saison (même ordre que l'enregistrement).
    await open(BEFORE_SEASON);
    await expectRefused(labels.errors.DATE_OUTSIDE_SEASON, 1);
  });

  it('RM-05 séance enregistrée : refus inchangé (« déjà enregistré »)', async () => {
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', 'recorded')",
      [s.seasonId, s.slotId, DATE],
    );
    await open(DATE);
    await expectRefused(labels.errors.ALREADY_RECORDED, 2);
  });

  it('EX-36 séance préparée : l’appel s’ouvre pour être reprise', async () => {
    await states().prepare(s.slotId, DATE, [{ memberId: s.otherMemberId, status: 'excused' }]);
    await open(DATE);
    expect(await screen.findByRole('button', { name: t.save })).toBeTruthy();
    expect(screen.queryByText(labels.errors.SESSION_CANCELLED)).toBeNull();
    expect(screen.queryByText(labels.errors.ALREADY_RECORDED)).toBeNull();
  });

  it('ABS-04 aucun nom de membre ni de groupe dans les journaux des refus', async () => {
    await states().cancel(s.slotId, DATE);
    await open(DATE);
    await screen.findByText(labels.errors.SESSION_CANCELLED);
    const logged = JSON.stringify(jest.mocked(log).mock.calls);
    for (const name of ['Alix', 'Sam', 'Exemple', 'Fictif', 'Poussins'])
      expect(logged).not.toContain(name);
  });
});
