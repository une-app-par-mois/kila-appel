// Créneau ponctuel et plusieurs groupes depuis l'écran (ticket 050, EX-33, EX-34, Q6), sur une
// vraie base node:sqlite et le jeu fictif (saison active du 01/09/2026 au 31/07/2027).
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { TextInput } from 'react-native';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import SlotForm from '@/app/creneaux/[id]';
import Slots from '@/app/creneaux/index';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, 'creneaux/index': Slots, 'creneaux/[id]': SlotForm };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels;
const f = labels.slotForm;
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const tick = async (name: string) => fireEvent.press(await screen.findByRole('checkbox', { name }));
const selected = (name: string) => screen.getByRole('button', { name }).props.accessibilityState;

/** Tape une date et l'ajoute par « + date » (le champ s'ouvre au premier appui). */
const addDate = async (text: string, by: 'button' | 'enter' = 'button') => {
  if (screen.queryByLabelText(f.dateField) === null) await press(f.addDateOpen);
  await fireEvent.changeText(screen.getByLabelText(f.dateField), text);
  if (by === 'enter') await fireEvent(screen.getByLabelText(f.dateField), 'submitEditing');
  else await press(f.addDateConfirm);
};

const insertOneOff = async (db: Db, s: Seeded, dates: string[], name: string | null) => {
  const { lastInsertRowId: id } = await db.execute(
    `INSERT INTO slots (season_id, weekday, start_time, duration_min, place, name, schedule_from)
     VALUES (?, NULL, '10:00', 180, 'Dojo', ?, '2026-11-01')`,
    [s.seasonId, name],
  );
  await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [id, s.groupId]);
  for (const date of dates)
    await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [id, date]);
  return id;
};

describe('Créneau ponctuel depuis l’écran (EX-33, ticket 050)', () => {
  let db: Db;
  let s: Seeded;
  let benjamins: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    benjamins = (
      await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
        s.seasonId,
        'Benjamins',
      ])
    ).lastInsertRowId;
    mockDb = db;
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
  });

  it('Q6 NF-06 bascule : « Chaque semaine » par défaut, état annoncé ; le jour est gardé', async () => {
    await open('/creneaux/nouveau');
    expect(await button(f.kindWeekly)).toBeTruthy();
    expect(selected(f.kindWeekly)).toMatchObject({ selected: true });
    expect(selected(f.kindOneOff)).toMatchObject({ selected: false });
    await press('Lundi');
    await press(f.kindOneOff);
    expect(selected(f.kindOneOff)).toMatchObject({ selected: true });
    expect(screen.getByText(f.dates)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Lundi' })).toBeNull();
    // Au repos, pas de champ de saisie (maquette) : il s'ouvre au premier « + date ».
    expect(screen.queryByLabelText(f.dateField)).toBeNull();
    await addDate('27/12/2026');
    await press(f.kindWeekly);
    expect(selected('Lundi')).toMatchObject({ selected: true });
    await press(f.kindOneOff);
    expect(await button(f.removeDate('27/12/2026'))).toBeTruthy();
  });

  it('EX-33 dates : ajoutées par « + date » ou Entrée, triées, champ vidé ; un appui retire', async () => {
    await open('/creneaux/nouveau');
    await press(f.kindOneOff);
    await addDate('29/12/2026');
    await addDate('27/12/2026', 'enter');
    expect(screen.getByLabelText(f.dateField).props.value).toBe('');
    const chips = screen.getAllByRole('button', { name: /^Retirer le / });
    expect(chips.map((c) => c.props.accessibilityLabel)).toEqual([
      'Retirer le 27/12/2026',
      'Retirer le 29/12/2026',
    ]);
    expect(screen.getByText('27/12')).toBeTruthy();
    await press(f.removeDate('27/12/2026'));
    expect(screen.queryByRole('button', { name: f.removeDate('27/12/2026') })).toBeNull();
  });

  it('NF-06 « + date » lu selon l’état ; champ vide : curseur remis, aucune erreur', async () => {
    await open('/creneaux/nouveau');
    await press(f.kindOneOff);
    expect(screen.queryByRole('button', { name: f.addDateConfirm })).toBeNull();
    await addDate('27/12/2026');
    expect(screen.queryByRole('button', { name: f.addDateOpen })).toBeNull();
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockClear();
    await press(f.addDateConfirm);
    await fireEvent(screen.getByLabelText(f.dateField), 'submitEditing');
    expect(focus).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.errors.DATE_INVALID)).toBeNull();
  });

  it('EX-33 titre de modification sans nom : dates et heure, ou « 5 dates » au-delà de 4', async () => {
    const three = await insertOneOff(db, s, ['2026-12-27', '2026-12-28', '2026-12-29'], null);
    await open(`/creneaux/${three}`);
    expect(await screen.findByRole('header', { name: '27, 28 et 29/12 10:00' })).toBeTruthy();
    screen.unmount();
    const dates = ['2026-12-27', '2027-01-03', '2027-01-10', '2027-02-07', '2027-03-15'];
    await open(`/creneaux/${await insertOneOff(db, s, dates, null)}`);
    expect(await screen.findByRole('header', { name: '5 dates' })).toBeTruthy();
  });

  it('EX-33 NF-06 erreurs sous les dates : format, doublon, hors saison nommée, aucune date', async () => {
    await open('/creneaux/nouveau');
    await press(f.kindOneOff);
    // Date incomplète (088 : un collage « 2026-12-27 » serait remis en « 20/26/1227 »).
    await addDate('27/12/26');
    expect(await screen.findByText(t.errors.DATE_INVALID)).toBeTruthy();
    expect(screen.getByLabelText(f.dateField).props.value).toBe('27/12/26');
    await addDate('27/12/2026');
    await addDate('27/12/2026');
    expect(await screen.findByText(t.errors.DATE_DUPLICATE)).toBeTruthy();
    await addDate('27/12/2027');
    const outside = await screen.findByText('Le 27/12/2027 est en dehors de la saison.');
    expect(outside.props.accessibilityRole).toBe('alert');
    await press(f.removeDate('27/12/2026'));
    await fireEvent.changeText(screen.getByLabelText(f.dateField), '');
    await press(f.create);
    expect(await screen.findByText(t.errors.DATES_REQUIRED)).toBeTruthy();
    expect(await count(db, 'slots')).toBe(1);
  });

  it('EX-33 Q14 au plus 60 dates : la 61e est refusée sous le champ', async () => {
    const dates = Array.from({ length: 60 }, (_, i) =>
      new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10),
    );
    const id = await insertOneOff(db, s, dates, 'Vacances');
    await open(`/creneaux/${id}`);
    await addDate('15/01/2027');
    expect(await screen.findByText(t.errors.TOO_MANY_DATES)).toBeTruthy();
  });

  it('EX-33 EX-34 ponctuel de 3 dates à 2 groupes créé, listé, puis modifié sans bascule', async () => {
    const router = await open('/creneaux');
    await press(t.slots.create);
    await press(f.kindOneOff);
    for (const date of ['28/12/2026', '27/12/2026', '29/12/2026']) await addDate(date);
    await fireEvent.changeText(screen.getByLabelText(f.start), '10:00');
    await fireEvent.changeText(screen.getByLabelText(f.duration), '180');
    await tick('Poussins');
    await tick('Benjamins');
    expect(screen.getByRole('checkbox', { name: 'Benjamins' }).props.accessibilityState).toEqual({
      checked: true,
    });
    await fireEvent.changeText(screen.getByLabelText(f.place), 'Gymnase Jean-Moulin');
    await fireEvent.changeText(screen.getByLabelText(f.name), 'Stage de Noël');
    await press(f.create);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await screen.findByText('Stage de Noël')).toBeTruthy();
    expect(screen.getByText('27, 28 et 29/12 · Benjamins et Poussins')).toBeTruthy();
    const [slot] = await db.query<{ id: number; weekday: number | null }>(
      "SELECT id, weekday FROM slots WHERE name = 'Stage de Noël'",
    );
    expect(slot?.weekday).toBeNull();
    const id = slot?.id ?? 0;
    expect(await count(db, 'slot_groups', 'slot_id = ?', [id])).toBe(2);

    await fireEvent.press(screen.getByText('Stage de Noël'));
    // Contradicteur (D12) : un ponctuel nommé a son nom pour titre, comme dans la liste.
    expect(await screen.findByRole('header', { name: 'Stage de Noël' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: f.kindWeekly })).toBeNull();
    await press(f.removeDate('29/12/2026'));
    await tick('Poussins');
    await press(t.common.save);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(
      await db.query('SELECT date FROM slot_dates WHERE slot_id = ? ORDER BY date', [id]),
    ).toEqual([{ date: '2026-12-27' }, { date: '2026-12-28' }]);
    expect(await db.query('SELECT group_id FROM slot_groups WHERE slot_id = ?', [id])).toEqual([
      { group_id: benjamins },
    ]);
  });

  it('EX-33 ponctuel sans nom : titre = dates et horaire, détails = groupes et lieu', async () => {
    await insertOneOff(db, s, ['2026-12-27', '2026-12-28', '2026-12-29'], null);
    await open('/creneaux');
    expect(await screen.findByText('27, 28 et 29/12 10:00 – 13:00')).toBeTruthy();
    expect(screen.getByText('Poussins · Dojo')).toBeTruthy();
    // Hebdomadaires d'abord, ponctuels ensuite (maquette : deux cartes).
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('Mercredi 17:30 – 19:00')).toBeLessThan(tree.indexOf('27, 28 et 29/12'));
  });

  it('EX-33 date tapée non ajoutée : valide, ajoutée à l’enregistrement ; invalide, rien envoyé', async () => {
    const router = await open('/creneaux/nouveau');
    await press(f.kindOneOff);
    await fireEvent.changeText(screen.getByLabelText(f.start), '10:00');
    await fireEvent.changeText(screen.getByLabelText(f.duration), '120');
    await tick('Poussins');
    await addDate('27/12/2026');
    await fireEvent.changeText(screen.getByLabelText(f.dateField), '31/02/2027');
    await press(f.create);
    expect(await screen.findByText(t.errors.DATE_INVALID)).toBeTruthy();
    expect(await count(db, 'slots')).toBe(1);
    await fireEvent.changeText(screen.getByLabelText(f.dateField), '28/12/2026');
    await press(f.create);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(
      await db.query('SELECT date FROM slot_dates WHERE date >= ? ORDER BY date', ['2026-12-27']),
    ).toEqual([{ date: '2026-12-27' }, { date: '2026-12-28' }]);
  });

  it('EX-33 date hors saison refusée par le dépôt : la date fautive est nommée', async () => {
    const id = await insertOneOff(db, s, ['2026-12-27', '2027-08-05'], 'Stage');
    await open(`/creneaux/${id}`);
    await press(t.common.save);
    expect(await screen.findByText('Le 05/08/2027 est en dehors de la saison.')).toBeTruthy();
  });
});

describe('EX-33 dates courtes d’un ponctuel (liste, titre)', () => {
  it.each([
    [[], 'Aucune date'],
    [['2026-12-27'], '27/12'],
    [['2026-12-27', '2026-12-28', '2026-12-29'], '27, 28 et 29/12'],
    [['2026-12-30', '2026-12-31', '2027-01-02'], '30/12, 31/12 et 02/01'],
    [
      ['2026-12-27', '2027-01-03', '2027-01-10', '2027-02-07', '2027-03-15'],
      '5 dates, du 27/12 au 15/03',
    ],
  ])('EX-33 %j → « %s »', (dates, text) => {
    expect(t.slots.shortDates(dates)).toBe(text);
  });

  it('RM-04 date stockée invalide : erreur sans la valeur (passe par toDisplayDate)', () => {
    expect(() => t.slots.shortDates(['2026-13-45'])).toThrow('Date stockée invalide (RM-04)');
  });
});
