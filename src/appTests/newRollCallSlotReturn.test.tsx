// Nouvel appel (ticket 085, EX-39) : retour au formulaire après l'ouverture de l'appel, double
// appui, autre appel en cours (EX-14, décision du porteur du 2026-12-03). Vraie base node:sqlite,
// jeu fictif : groupe Poussins, membres Alix Exemple et Sam Fictif.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import FreeRollCall from '@/app/appel-libre';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'appel-libre': FreeRollCall,
};
const open = () => renderRouter(routes, { initialUrl: '/appel-libre' });
const f = labels.freeRollCall;
const sf = labels.slotForm;

describe('Nouvel appel : retour au formulaire, double appui, appel en cours (EX-39)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    mockDb = db;
    // Horloge figée : mardi 17/11/2026 10:05, aucun créneau ce jour-là.
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 17, 10, 5) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const field = (label: string) => screen.findByLabelText(label, {}, { timeout: 5000 });
  const type = async (label: string, value: string) =>
    fireEvent.changeText(await field(label), value);
  const chip = async (name: string) =>
    fireEvent.press(await screen.findByRole('checkbox', { name }));
  const submit = async () => fireEvent.press(await screen.findByRole('button', { name: f.submit }));
  const back = async () =>
    fireEvent.press(await screen.findByRole('button', { name: labels.common.back }));
  const slotCount = () => count(db, 'slots');
  /** Ouvre l'appel d'un nouveau créneau de Poussins, puis revient au formulaire. */
  const createThenBack = async () => {
    const router = await open();
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const first = router.getSearchParams();
    await back();
    await waitFor(() => expect(router.getPathname()).toBe('/appel-libre'));
    return { router, first };
  };

  it('EX-39 EX-38 appel quitté sans enregistrer : le créneau reste', async () => {
    const before = await slotCount();
    const { first } = await createThenBack();
    expect(await slotCount()).toBe(before + 1);
    expect(await db.query('SELECT id FROM slots WHERE id = ?', [Number(first.creneau)])).toEqual([
      { id: Number(first.creneau) },
    ]);
  });

  it('EX-39 revalidé sans rien changer : le même créneau est rouvert, aucun autre créé', async () => {
    const before = await slotCount();
    const { router, first } = await createThenBack();
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(router.getSearchParams()).toEqual(first);
    expect(await slotCount()).toBe(before + 1);
  });

  it('EX-39 revalidé après un changement : un nouveau créneau', async () => {
    const before = await slotCount();
    const { router, first } = await createThenBack();
    await type(sf.name, 'Rattrapage');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(router.getSearchParams().creneau).not.toBe(first.creneau);
    expect(await slotCount()).toBe(before + 2);
  });

  it('EX-39 deux appuis rapides sur « Faire l’appel » : un seul créneau', async () => {
    const router = await open();
    const before = await slotCount();
    await chip('Poussins');
    const button = await screen.findByRole('button', { name: f.submit });
    await fireEvent.press(button);
    await fireEvent.press(button);
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await slotCount()).toBe(before + 1);
  });

  it('EX-39 retour au formulaire plus tard : date et début non modifiés suivent l’horloge', async () => {
    const router = await open();
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    jest.setSystemTime(new Date(2026, 10, 18, 8, 40));
    await back();
    await waitFor(() => expect(router.getPathname()).toBe('/appel-libre'));
    await waitFor(() => expect(screen.getByLabelText(sf.start).props.value).toBe('08:40'));
    expect((await field(f.date)).props.value).toBe('18/11/2026');
  });

  it('EX-39 retour plus tard, début remis à l’heure, rien changé : le même créneau est rouvert', async () => {
    const router = await open();
    const before = await slotCount();
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const first = router.getSearchParams();
    jest.setSystemTime(new Date(2026, 10, 17, 10, 40));
    await back();
    await waitFor(() => expect(screen.getByLabelText(sf.start).props.value).toBe('10:40'));
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(router.getSearchParams()).toEqual(first);
    expect(await slotCount()).toBe(before + 1);
  });

  it('EX-39 retour au formulaire plus tard : un début saisi à la main est gardé', async () => {
    const router = await open();
    await type(sf.start, '09:30');
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    jest.setSystemTime(new Date(2026, 10, 17, 10, 40));
    await back();
    await waitFor(() => expect(router.getPathname()).toBe('/appel-libre'));
    expect((await field(sf.start)).props.value).toBe('09:30');
  });

  it('EX-39 EX-36 changer la date efface le refus du début', async () => {
    await open();
    await type(sf.start, '10:30');
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(f.startInFuture)).toBeTruthy();
    await type(f.date, '16/11/2026');
    await waitFor(() => expect(screen.queryByText(f.startInFuture)).toBeNull());
  });

  // Décision du porteur du 2026-12-03 (Q1 du 085) : l'écran lit l'existence du brouillon.
  it('EX-39 EX-14 un autre appel en cours : refusé avant de créer le créneau', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, NULL, '2026-11-16', '09:00', '2026-11-16T09:01')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await open();
    const before = await slotCount();
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(labels.errors.DRAFT_IN_PROGRESS)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });
});
