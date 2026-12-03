// Nouvel appel (ticket 085, EX-39), seconde revue : le créneau que l'écran vient de créer n'est
// rouvert que s'il existe encore, n'est ni annulé ni enregistré, n'est pas fini, et qu'aucun autre
// appel n'est en cours ; saisie comparée sans l'ordre des groupes ni les espaces autour ; brouillon
// illisible : refus. Vraie base node:sqlite, jeu fictif (groupe Poussins).
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import FreeRollCall from '@/app/appel-libre';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'appel-libre': FreeRollCall,
};
const f = labels.freeRollCall;
const sf = labels.slotForm;

describe('Nouvel appel : réouverture du créneau créé, seulement si elle a un sens (EX-39)', () => {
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

  const open = () => renderRouter(routes, { initialUrl: '/appel-libre' });
  const field = (label: string) => screen.findByLabelText(label, {}, { timeout: 5000 });
  const type = async (label: string, value: string) =>
    fireEvent.changeText(await field(label), value);
  const chip = async (name: string) =>
    fireEvent.press(await screen.findByRole('checkbox', { name }));
  const submit = async () => fireEvent.press(await screen.findByRole('button', { name: f.submit }));
  const slotCount = () => count(db, 'slots');
  const changed = () => act(async () => notifyDataChanged());
  const addGroup = async (name: string) =>
    Number(
      (await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [s.seasonId, name]))
        .lastInsertRowId,
    );
  /** Crée un créneau par le formulaire, puis revient au formulaire ; rend son identifiant. */
  const createThenBack = async (router: Awaited<ReturnType<typeof open>>) => {
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const id = Number(router.getSearchParams().creneau);
    await fireEvent.press(await screen.findByRole('button', { name: labels.common.back }));
    await waitFor(() => expect(router.getPathname()).toBe('/appel-libre'));
    return id;
  };
  const resubmit = async (router: Awaited<ReturnType<typeof open>>) => {
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    return Number(router.getSearchParams().creneau);
  };
  const sessionOf = async (slotId: number, state: 'recorded' | 'cancelled') => {
    await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, '2026-11-17', '10:05', ?)",
      [s.seasonId, slotId, state],
    );
    await db.execute(
      'INSERT INTO session_groups (session_id, group_id) SELECT max(id), ? FROM sessions',
      [s.groupId],
    );
  };

  it('EX-39 RM-05 appel du créneau déjà enregistré : pas de réouverture, l’avertissement revient', async () => {
    const router = await open();
    await chip('Poussins');
    const id = await createThenBack(router);
    await sessionOf(id, 'recorded');
    await submit();
    expect(await screen.findByText(f.duplicateMessage('Poussins', '17/11/2026'))).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
  });

  it('EX-39 EX-38 séance du créneau annulée : un nouveau créneau', async () => {
    const router = await open();
    await chip('Poussins');
    const id = await createThenBack(router);
    await sessionOf(id, 'cancelled');
    expect(await resubmit(router)).not.toBe(id);
  });

  it('EX-39 ABS-05 créneau supprimé entre-temps : un nouveau créneau', async () => {
    const router = await open();
    await chip('Poussins');
    const id = await createThenBack(router);
    await db.execute('DELETE FROM slots WHERE id = ?', [id]);
    await changed();
    // SQLite peut redonner le même identifiant : on compte les créneaux.
    const before = await slotCount();
    const other = await resubmit(router);
    expect(await slotCount()).toBe(before + 1);
    expect(await count(db, 'slot_dates', 'slot_id = ?', [other])).toBe(1);
  });

  it('EX-39 EX-14 brouillon d’un autre appel apparu entre-temps : refusé, rien créé', async () => {
    const router = await open();
    await chip('Poussins');
    await createThenBack(router);
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-11', '17:30', '2026-11-11T17:31')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    await changed();
    const before = await slotCount();
    await submit();
    expect(await screen.findByText(labels.errors.DRAFT_IN_PROGRESS)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });

  it('EX-39 séance du créneau finie (début + durée passés) : un nouveau créneau, à l’heure', async () => {
    const router = await open();
    await chip('Poussins');
    const id = await resubmit(router);
    // Fin à 11:35 ; retour au formulaire à 11:40 : le début affiché suit l'horloge.
    jest.setSystemTime(new Date(2026, 10, 17, 11, 40));
    await fireEvent.press(await screen.findByRole('button', { name: labels.common.back }));
    await waitFor(() => expect(screen.getByLabelText(sf.start).props.value).toBe('11:40'));
    const other = await resubmit(router);
    expect(other).not.toBe(id);
    expect(await db.query('SELECT start_time FROM slots WHERE id = ?', [other])).toEqual([
      { start_time: '11:40' },
    ]);
  });

  it('EX-39 même saisie à l’ordre des groupes et aux espaces près : le même créneau', async () => {
    await addGroup('Vétérans');
    const router = await open();
    await chip('Poussins');
    await chip('Vétérans');
    await type(sf.name, 'Rattrapage');
    const id = await createThenBack(router);
    await chip('Poussins');
    await chip('Poussins');
    await type(sf.name, '  Rattrapage ');
    expect(await resubmit(router)).toBe(id);
  });

  it('EX-14 brouillon illisible : refusé avec le message d’échec de lecture, rien créé', async () => {
    await db.execute('DROP TABLE roll_call_draft_statuses');
    await db.execute('DROP TABLE roll_call_draft_groups');
    await db.execute('DROP TABLE roll_call_drafts');
    const router = await open();
    const before = await slotCount();
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });

  it('EX-39 EX-14 avertissement confirmé après l’arrivée d’un autre appel : refusé, rien créé', async () => {
    await db.execute(
      "INSERT INTO sessions (season_id, date, start_time, state) VALUES (?, '2026-11-17', '09:00', 'recorded')",
      [s.seasonId],
    );
    await db.execute(
      'INSERT INTO session_groups (session_id, group_id) SELECT max(id), ? FROM sessions',
      [s.groupId],
    );
    const router = await open();
    const before = await slotCount();
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(f.duplicateMessage('Poussins', '17/11/2026'))).toBeTruthy();
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-11', '17:30', '2026-11-11T17:31')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    await changed();
    await fireEvent.press(screen.getByRole('button', { name: f.duplicateConfirm }));
    expect(await screen.findByText(labels.errors.DRAFT_IN_PROGRESS)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });
});
