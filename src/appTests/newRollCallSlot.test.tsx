// Nouvel appel par un créneau ponctuel d'une seule date (ticket 085, EX-39, maquette appel-libre,
// décisions du porteur du 2026-12-03), sur une vraie base node:sqlite et le jeu fictif : groupe
// Poussins, membres Alix Exemple et Sam Fictif, créneau hebdomadaire du mercredi.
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
const t = labels.rollCall;
const f = labels.freeRollCall;
const sf = labels.slotForm;

describe('Nouvel appel : créneau ponctuel d’une date, puis son appel (EX-39)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le brouillon du jeu fictif bloquerait tout autre appel (ticket 011) : chaque test part sans.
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

  const field = (label: string) => screen.findByLabelText(label);
  const type = async (label: string, value: string) =>
    fireEvent.changeText(await field(label), value);
  const chip = async (name: string) =>
    fireEvent.press(await screen.findByRole('checkbox', { name }));
  const submit = async () => fireEvent.press(await screen.findByRole('button', { name: f.submit }));
  const slotCount = () => count(db, 'slots');
  const addGroup = async (name: string) =>
    Number(
      (await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [s.seasonId, name]))
        .lastInsertRowId,
    );
  const recordedOn = async (groupId: number, date: string) => {
    await db.execute(
      "INSERT INTO sessions (season_id, date, start_time, state) VALUES (?, ?, '09:00', 'recorded')",
      [s.seasonId, date],
    );
    await db.execute(
      'INSERT INTO session_groups (session_id, group_id) SELECT max(id), ? FROM sessions',
      [groupId],
    );
  };
  const lastSlot = async () => {
    const [slot] = await db.query<{ id: number }>(
      'SELECT id, weekday, start_time, duration_min, place, name FROM slots ORDER BY id DESC LIMIT 1',
    );
    if (!slot) throw new Error('aucun créneau');
    return slot;
  };

  it('EX-39 EX-33 EX-34 créneau ponctuel d’une date créé, puis son appel, rattaché au créneau', async () => {
    const router = await open();
    expect(await screen.findByText(f.help)).toBeTruthy();
    // Préremplis : aujourd'hui, l'heure actuelle, 90 minutes ; aucun groupe choisi d'avance.
    expect((await field(f.date)).props.value).toBe('17/11/2026');
    expect((await field(sf.start)).props.value).toBe('10:05');
    expect((await field(sf.duration)).props.value).toBe('90');
    expect(
      (await screen.findByRole('checkbox', { name: 'Poussins' })).props.accessibilityState,
    ).toEqual({ checked: false });
    await chip('Poussins');
    await type(sf.place, 'Gymnase B');
    await type(sf.name, 'Rattrapage');
    const before = await slotCount();
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const slot = await lastSlot();
    expect(await slotCount()).toBe(before + 1);
    expect(slot).toEqual({
      id: expect.any(Number),
      weekday: null,
      start_time: '10:05',
      duration_min: 90,
      place: 'Gymnase B',
      name: 'Rattrapage',
    });
    expect(router.getSearchParams()).toEqual({ creneau: String(slot.id), date: '2026-11-17' });
    expect(await db.query('SELECT date FROM slot_dates WHERE slot_id = ?', [slot.id])).toEqual([
      { date: '2026-11-17' },
    ]);
    expect(await db.query('SELECT group_id FROM slot_groups WHERE slot_id = ?', [slot.id])).toEqual(
      [{ group_id: s.groupId }],
    );
    await fireEvent.press(
      await screen.findByRole('button', { name: t.row('Sam Fictif', labels.statuses.present) }),
    );
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    expect(
      await db.query("SELECT slot_id, start_time FROM sessions WHERE date = '2026-11-17'"),
    ).toEqual([{ slot_id: slot.id, start_time: '10:05' }]);
  });

  it('EX-39 date passée acceptée, même avec un début plus tard dans la journée', async () => {
    const router = await open();
    await type(f.date, '16/11/2026');
    await type(sf.start, '18:00');
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(router.getSearchParams()).toEqual({
      creneau: String((await lastSlot()).id),
      date: '2026-11-16',
    });
  });

  it.each([
    ['18/11/2026', labels.errors.DATE_IN_FUTURE],
    ['31/08/2026', labels.errors.DATE_OUTSIDE_SEASON],
    ['32/11/2026', labels.errors.DATE_INVALID],
  ])('EX-39 date %s refusée sous le champ, aucun créneau créé', async (date, message) => {
    const router = await open();
    const before = await slotCount();
    await type(f.date, date);
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(message)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });

  it('EX-39 EX-36 le jour même, un début après maintenant est refusé sous le champ', async () => {
    const router = await open();
    const before = await slotCount();
    await type(sf.start, '10:06');
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(f.startInFuture)).toBeTruthy();
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
  });

  it('EX-39 NF-06 chaque erreur sous son champ : aucun groupe, durée vide', async () => {
    await open();
    const before = await slotCount();
    await type(sf.duration, '');
    await submit();
    expect(await screen.findByText(labels.errors.GROUP_REQUIRED)).toBeTruthy();
    expect(screen.getByText(labels.errors.DURATION_INVALID)).toBeTruthy();
    expect(await slotCount()).toBe(before);
  });

  it('EX-39 EX-34 plusieurs groupes : un seul créneau, lié aux deux', async () => {
    const other = await addGroup('Vétérans');
    const router = await open();
    await chip('Poussins');
    await chip('Vétérans');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const { id } = await lastSlot();
    expect(
      await db.query('SELECT group_id FROM slot_groups WHERE slot_id = ? ORDER BY group_id', [id]),
    ).toEqual([{ group_id: s.groupId }, { group_id: other }]);
  });

  it('EX-39 un groupe choisi déjà appelé ce jour-là : prévenir, laisser choisir (2026-11-27)', async () => {
    await recordedOn(s.groupId, '2026-11-11');
    const router = await open();
    const before = await slotCount();
    await type(f.date, '11/11/2026');
    await chip('Poussins');
    await submit();
    expect(await screen.findByText(f.duplicateMessage('Poussins', '11/11/2026'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: labels.common.cancel }));
    expect(router.getPathname()).toBe('/appel-libre');
    expect(await slotCount()).toBe(before);
    await submit();
    await fireEvent.press(await screen.findByRole('button', { name: f.duplicateConfirm }));
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await slotCount()).toBe(before + 1);
  });

  it('EX-39 deux groupes choisis déjà appelés ce jour-là : nommés ensemble (2026-12-03)', async () => {
    const other = await addGroup('Vétérans');
    await recordedOn(s.groupId, '2026-11-11');
    await recordedOn(other, '2026-11-11');
    await open();
    await type(f.date, '11/11/2026');
    await chip('Poussins');
    await chip('Vétérans');
    await submit();
    expect(
      await screen.findByText(f.duplicateMessage('Poussins et Vétérans', '11/11/2026')),
    ).toBeTruthy();
  });

  it('EX-39 EX-38 appel quitté sans enregistrer : le créneau reste', async () => {
    const router = await open();
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    const { id } = await lastSlot();
    await fireEvent.press(await screen.findByRole('button', { name: labels.common.back }));
    await waitFor(() => expect(router.getPathname()).toBe('/appel-libre'));
    expect(await db.query('SELECT id FROM slots WHERE id = ?', [id])).toEqual([{ id }]);
  });

  // Le formulaire ne lit pas le brouillon (contrôle EX-14 des lecteurs, question au porteur dans
  // la fiche du 085) : le créneau est créé, puis l'appel ouvert refuse, sans rien enregistrer.
  it('EX-39 EX-14 un autre appel en cours : l’appel ouvert le dit et ne s’enregistre pas', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, NULL, '2026-11-16', '09:00', '2026-11-16T09:01')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await open();
    await chip('Poussins');
    await submit();
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await screen.findByText(labels.draft.inProgress('Poussins', '16/11/2026'))).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(await count(db, 'sessions', "date = '2026-11-17'")).toBe(0);
  });
});
