// Écran d'appel (ticket 054b4, RM-05, EX-14, EX-36, EX-38) : ce qui ne peut pas s'enregistrer
// est refusé dès l'ouverture, comme une séance déjà enregistrée : séance annulée, non planifiée,
// date du créneau hors de la saison. Vraie base node:sqlite et jeu fictif (créneau du mercredi
// 17:30, groupe Poussins, saison du 2026-09-01 au 2027-07-31).
import { router } from 'expo-router';
import { act, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db, SqlValue } from '@/data/db';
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

  /** Début de la lecture de l'état de la séance (sessionStatesRepo.get, 055b). */
  const STATE_SQL = 'SELECT id, state, start_time, group_count FROM sessions';
  /** Fait échouer une fois la lecture de l'état de la séance. */
  const failStateOnce = () => {
    const query = db.query.bind(db);
    let failed = false;
    jest.spyOn(db, 'query').mockImplementation((sql: string, params?: readonly SqlValue[]) => {
      if (failed || !sql.startsWith(STATE_SQL)) return query(sql, params);
      failed = true;
      return Promise.reject(new Error('Alix Exemple'));
    });
  };

  it('ABS-04 lecture de l’état en échec : journalisée sans aucun nom de membre ni de groupe', async () => {
    failStateOnce();
    await open(DATE);
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(log).toHaveBeenCalledWith('SESSION_STATE_FAILED', { slotId: s.slotId });
    const logged = JSON.stringify(jest.mocked(log).mock.calls);
    for (const name of ['Alix', 'Sam', 'Exemple', 'Fictif', 'Poussins'])
      expect(logged).not.toContain(name);
  });

  it('RM-05 lecture en échec puis autre date : l’échec est oublié, l’appel s’ouvre', async () => {
    failStateOnce();
    await open(DATE);
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    await act(() => router.setParams({ date: '2026-11-18' }));
    expect(await screen.findByRole('button', { name: t.save })).toBeTruthy();
    expect(screen.queryByText(labels.common.loadFailed)).toBeNull();
  });

  it('RM-05 saisons pas encore lues : aucun refus d’état avant NOT_FOUND (saison non active)', async () => {
    // Créneau, groupe et séance annulée dans la saison non active du jeu fictif.
    await db.execute('UPDATE groups SET season_id = ? WHERE id = ?', [s.otherSeasonId, s.groupId]);
    await db.execute('UPDATE slots SET season_id = ? WHERE id = ?', [s.otherSeasonId, s.slotId]);
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', 'cancelled')",
      [s.otherSeasonId, s.slotId, DATE],
    );
    let release = () => {};
    const held = new Promise<void>((done) => {
      release = done;
    });
    const query = db.query.bind(db);
    const spy = jest
      .spyOn(db, 'query')
      .mockImplementation(async (sql: string, params?: readonly SqlValue[]) => {
        if (sql.startsWith('SELECT id, name, start_date, end_date, is_active FROM seasons'))
          await held;
        return query(sql, params);
      });
    await open(DATE);
    const read = (sql: string) => spy.mock.calls.some(([q]) => q.startsWith(sql));
    await waitFor(() => expect(read(STATE_SQL)).toBe(true));
    // L'état lu est rendu, les saisons toujours pas.
    await act(() => jest.advanceTimersByTimeAsync(50));
    expect(screen.queryByText(labels.errors.SESSION_CANCELLED)).toBeNull();
    expect(screen.queryByText(labels.errors.NOT_FOUND)).toBeNull();
    release();
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expect(screen.queryByText(labels.errors.SESSION_CANCELLED)).toBeNull();
  });

  it('EX-14 Q18 brouillon de cet appel sorti de la saison : l’écran s’ouvre pour la reprise', async () => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, '2026-09-02', '17:32', '2026-09-02T17:35:00'],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    await db.execute("UPDATE seasons SET start_date = '2026-09-05' WHERE id = ?", [s.seasonId]);
    await open('2026-09-02');
    expect(await screen.findByRole('button', { name: t.save })).toBeTruthy();
    expect(screen.queryByText(labels.errors.DATE_OUTSIDE_SEASON)).toBeNull();
  });
});
