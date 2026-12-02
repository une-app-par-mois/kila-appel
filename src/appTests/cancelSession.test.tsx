// « Que s'est-il passé ? » (ticket 056, EX-38, Q5) : annuler une séance ou la marquer non
// planifiée, depuis la carte « Maintenant » ou un appel manquant. Vraie base node:sqlite et jeu
// fictif : créneau du mercredi 17:30 au Gymnase, groupe Poussins, séance du 25/11 enregistrée.
// Horloge figée au mercredi 18/11/2026 18:00, pendant la séance.
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import CancelSession from '@/app/seances/annuler';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
/** Lecture du brouillon par l'écran mise en échec quand ce drapeau est levé (066d). */
let mockGetFails = false;
jest.mock('@/data/draftsRepo', () => {
  const actual = jest.requireActual('@/data/draftsRepo');
  return {
    ...actual,
    draftsRepo: (db: Db) => {
      const repo = actual.draftsRepo(db);
      return { ...repo, get: () => (mockGetFails ? Promise.reject(new Error('x')) : repo.get()) };
    },
  };
});

const c = labels.cancelSession;
const h = labels.home;
const routes = {
  _layout: RootStack,
  ...tabRoutes,
  appel: RollCall,
  'seances/annuler': CancelSession,
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const ISSUES = [c.cancelled, c.unscheduled, c.keep];

describe('Que s’est-il passé ? (ticket 056)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    mockGetFails = false;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const stateOf = async (date: string) =>
    (
      await db.query<{ state: string }>(
        'SELECT state FROM sessions WHERE slot_id = ? AND date = ?',
        [s.slotId, date],
      )
    )[0]?.state ?? null;
  const openScreen = (query: string) =>
    renderRouter(routes, { initialUrl: `/seances/annuler?${query}` });
  const expectNoIssue = () => {
    for (const name of ISSUES) expect(screen.queryByRole('button', { name })).toBeNull();
  };

  it('EX-38 depuis la carte : « La séance a été annulée », puis la séance suivante est proposée', async () => {
    // Séance suivante du jour : un second créneau le mercredi à 19:30 (Q11, jamais un autre jour).
    const later = (
      await db.execute(
        "INSERT INTO slots (season_id, weekday, start_time, duration_min, place, schedule_from) VALUES (?, 3, '19:30', 60, 'Salle', '2026-11-18')",
        [s.seasonId],
      )
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      later,
      s.groupId,
    ]);
    const router = await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await button(h.cancel));
    expect(router.getPathname()).toBe('/seances/annuler');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-18',
    });
    expect(await screen.findByRole('header', { name: c.title })).toBeTruthy();
    expect(screen.getByText(c.subtitle('Poussins', 'Mer.', '18/11/2026', '17:30'))).toBeTruthy();
    expect(screen.getByText(c.unscheduledHint, { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf('2026-11-18')).toBe('cancelled');
    expect(await screen.findByText(h.session('19:30', '20:30', 'Salle', 2))).toBeTruthy();
    await fireEvent.press(await button(h.start));
    expect(router.getSearchParams()).toMatchObject({ creneau: String(later), date: '2026-11-18' });
  });

  it('Q5 depuis un appel manquant : « Aucune séance prévue ce jour-là », la ligne disparaît', async () => {
    const router = await renderRouter(routes, { initialUrl: '/' });
    const row = h.cancelRow('Poussins', 'Mercredi', 11, 'nov.', '17:30');
    await fireEvent.press(await button(row));
    expect(router.getSearchParams()).toMatchObject({ date: '2026-11-11' });
    await fireEvent.press(await button(c.unscheduled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf('2026-11-11')).toBe('unscheduled');
    await waitFor(() =>
      expect(screen.queryByText(h.missingRow('Mercredi', 11, 'nov.', '17:30'))).toBeNull(),
    );
    expect(screen.queryByRole('button', { name: row })).toBeNull();
  });

  it('F-13 Q17 sous-titre : nom du créneau s’il en a un, sinon ses groupes actifs joints', async () => {
    const elders = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      elders,
    ]);
    const query = `creneau=${s.slotId}&date=2026-11-18`;
    await openScreen(query);
    const when = ['Mer.', '18/11/2026', '17:30'] as const;
    expect(await screen.findByText(c.subtitle('Aînés et Poussins', ...when))).toBeTruthy();
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await openScreen(query);
    expect(await screen.findByText(c.subtitle('Stage de Noël', ...when))).toBeTruthy();
  });

  it('EX-38 « Garder la séance » revient sans rien écrire', async () => {
    const router = await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await button(h.cancel));
    await fireEvent.press(await button(c.keep));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await count(db, 'sessions')).toBe(1);
  });

  it('EX-36 EX-38 séance préparée : annulée, sa préparation gardée', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 10, 0));
    await sessionStatesRepo(db, { date: '2026-11-18', time: '10:00' }).prepare(
      s.slotId,
      '2026-11-18',
      [{ memberId: s.memberId, status: 'excused' }],
    );
    const router = await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await button(h.cancel));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf('2026-11-18')).toBe('cancelled');
    expect(await count(db, 'attendances')).toBe(3);
  });

  it('RM-05 séance enregistrée : refus à l’ouverture, sans issue', async () => {
    await openScreen(`creneau=${s.slotId}&date=2026-11-25`);
    expect(await screen.findByText(c.recorded)).toBeTruthy();
    expectNoIssue();
  });

  it.each([
    ['annulée', 'cancel', labels.errors.SESSION_CANCELLED],
    ['non planifiée', 'unschedule', labels.errors.SESSION_UNSCHEDULED],
  ] as const)('EX-38 séance déjà %s : refus à l’ouverture, sans issue', async (_, action, text) => {
    await sessionStatesRepo(db, { date: '2026-11-10', time: '09:00' })[action](
      s.slotId,
      '2026-11-11',
    );
    await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    expect(await screen.findByText(text)).toBeTruthy();
    expectNoIssue();
  });

  it.each([
    ['identifiant invalide', 'creneau=abc&date=2026-11-11'],
    ['date invalide', 'creneau=SLOT&date=2026-13-45'],
    ['créneau inconnu', 'creneau=999&date=2026-11-11'],
    ['jour qui n’est pas celui du créneau', 'creneau=SLOT&date=2026-11-12'],
    ['date hors de la saison active', 'creneau=SLOT&date=2026-08-26'],
  ])('paramètres refusés (%s) : « Cet élément n’existe plus. », sans issue', async (_, query) => {
    await openScreen(query.replace('SLOT', String(s.slotId)));
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expectNoIssue();
  });

  it('créneau hors de la saison active : « Cet élément n’existe plus. », sans issue', async () => {
    await db.execute('UPDATE seasons SET is_active = 1 - is_active');
    await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expectNoIssue();
  });

  it('RM-05 enregistrée entre l’ouverture et l’appui : refus affiché, rien d’écrit', async () => {
    const router = await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    await button(c.cancelled);
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, '2026-11-11', '17:30', 'recorded')",
      [s.seasonId, s.slotId],
    );
    await fireEvent.press(await button(c.cancelled));
    expect(await screen.findByText(c.recorded)).toBeTruthy();
    expect(router.getPathname()).toBe('/seances/annuler');
    expect(await stateOf('2026-11-11')).toBe('recorded');
    expectNoIssue();
  });

  it('EX-14 F-13 appel en cours de cette séance : son texte (065) à l’appui, on reste, rien d’écrit', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-11', '17:30', '2026-11-18T17:31')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    await fireEvent.press(await button(c.unscheduled));
    expect(await screen.findByText(labels.draft.sameSession)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
    expect(router.getPathname()).toBe('/seances/annuler');
    expect(await stateOf('2026-11-11')).toBeNull();
    expect(await button(c.keep)).toBeEnabled();
  });

  // Brouillon du 11/11 au seul groupe Aînés, lié au créneau puis archivé : plus repris (051) ;
  // Poussins, actif, reste au créneau (sinon NOT_FOUND passerait avant).
  const elderDraft = async () => {
    const { lastInsertRowId: aines } = await db.execute(
      "INSERT INTO groups (season_id, name, archived_at) VALUES (?, 'Aînés', '2026-11-12')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups VALUES (?, ?)', [s.slotId, aines]);
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-11', '17:30', '2026-11-11T17:31')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?)', [aines]);
  };
  const pressUnscheduled = async () => {
    await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    await fireEvent.press(await button(c.unscheduled));
  };

  it('EX-14 F-13 Q16 (066d) brouillon de cette séance qui ne peut plus être repris : « seulement abandonné », bouton gardé, rien d’écrit', async () => {
    await elderDraft();
    await pressUnscheduled();
    expect(await screen.findByText(labels.draft.notRecordable)).toBeTruthy();
    expect(screen.queryByText(labels.draft.sameSession)).toBeNull();
    expect(await stateOf('2026-11-11')).toBeNull();
    expect(await button(c.unscheduled)).toBeEnabled();
  });

  it('EX-14 Q16 (066d) lecture du brouillon en échec : repli sur « enregistrez-le ou abandonnez-le »', async () => {
    await elderDraft();
    mockGetFails = true;
    await pressUnscheduled();
    expect(await screen.findByText(labels.draft.sameSession)).toBeTruthy();
    expect(screen.queryByText(labels.draft.notRecordable)).toBeNull();
    expect(await stateOf('2026-11-11')).toBeNull();
  });

  it('NF-06 l’aide « Vacances, salle fermée… » est lue une fois, avec son issue', async () => {
    await openScreen(`creneau=${s.slotId}&date=2026-11-11`);
    expect((await button(c.unscheduled)).props.accessibilityHint).toBe(c.unscheduledHint);
    const shown = screen.getByText(c.unscheduledHint, { includeHiddenElements: true });
    expect(shown.props.accessibilityElementsHidden).toBe(true);
    expect(shown.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.queryByText(c.unscheduledHint)).toBeNull();
  });

  it('pendant l’écriture, ni « ‹ » ni le retour système ; un seul retour à la fin', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const real = db;
    mockDb = new Proxy(real, {
      get: (target, key) =>
        key === 'transaction'
          ? (fn: Parameters<Db['transaction']>[0]) => gate.then(() => target.transaction(fn))
          : Reflect.get(target, key),
    });
    const router = await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await button(h.cancel));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: labels.common.back })).toBeNull(),
    );
    await act(async () => appRouter.back());
    expect(router.getPathname()).toBe('/seances/annuler');
    await act(async () => release());
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf('2026-11-18')).toBe('cancelled');
    expect(appRouter.canGoBack()).toBe(false);
    expect(await screen.findByText(h.now)).toBeTruthy();
  });
});
