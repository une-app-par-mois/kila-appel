// Confirmations d'un créneau modifié ou supprimé qui efface des séances non enregistrées (ticket
// 058a, zone sensible : EX-07, ABS-05, EX-14), sur une vraie base node:sqlite et le jeu fictif.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import SlotForm from '@/app/creneaux/[id]';
import Slots from '@/app/creneaux/index';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { toIsoDate } from '@/domain/formats';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, 'creneaux/index': Slots, 'creneaux/[id]': SlotForm };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels;
const f = labels.slotForm;
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const TODAY = toIsoDate(new Date());
/** Un mercredi à venir, dans tous les cas après aujourd'hui (le créneau fictif a lieu le mercredi). */
const nextWednesday = (weeks: number) => {
  const d = new Date();
  d.setDate(d.getDate() + ((3 - d.getDay() + 7) % 7 || 7) + 7 * weeks);
  return toIsoDate(d);
};

describe('Séances effacées d’un créneau modifié ou supprimé (EX-07, ABS-05)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Dates du jeu fictif fixes : saison élargie autour d'aujourd'hui, appel en cours retiré.
    await db.execute("UPDATE seasons SET start_date = '2000-01-01', end_date = '2099-12-31'");
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
  });

  const addSession = async (date: string, state: string) => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', ?)",
      [s.seasonId, s.slotId, date, state],
    );
    await db.execute(
      "INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, 'excused')",
      [id, s.memberId],
    );
    return id;
  };
  const nonRecorded = () => count(db, 'sessions', "state <> 'recorded'");
  const openForm = async () => {
    const router = await open(`/creneaux/${s.slotId}`);
    await waitFor(() => expect(screen.getByLabelText(f.duration).props.value).toBe('90'));
    return router;
  };

  it('ABS-05 EX-07 supprimer : la confirmation compte les séances effacées (pluriel)', async () => {
    await addSession(nextWednesday(0), 'prepared');
    await addSession(nextWednesday(1), 'cancelled');
    const router = await openForm();
    await fireEvent.press(await button(f.delete));
    const message = `${t.slotDeletion.message(false)}\n\n${t.slotDeletion.sessions(2)}`;
    expect(await screen.findByText(message)).toBeTruthy();
    expect(t.slotDeletion.sessions(2)).toBe(
      '2 séances préparées, annulées ou non planifiées de ce créneau seront effacées.',
    );
    await fireEvent.press(screen.getByRole('button', { name: t.slotDeletion.confirm }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await nonRecorded()).toBe(0);
    expect(await count(db, 'sessions', 'id = ? AND slot_id IS NULL', [s.sessionId])).toBe(1);
  });

  it('ABS-05 supprimer : singulier, et « Garder » n’efface rien', async () => {
    await addSession(nextWednesday(0), 'unscheduled');
    await openForm();
    await fireEvent.press(await button(f.delete));
    expect(t.slotDeletion.sessions(1)).toBe(
      '1 séance préparée, annulée ou non planifiée de ce créneau sera effacée.',
    );
    expect(
      await screen.findByText(`${t.slotDeletion.message(false)}\n\n${t.slotDeletion.sessions(1)}`),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.common.keep }));
    expect(await nonRecorded()).toBe(1);
    expect(await count(db, 'slots')).toBe(1);
  });

  it('ABS-05 modifier le jour : confirmation ; « Garder » n’écrit rien, « Enregistrer » efface', async () => {
    await addSession(nextWednesday(0), 'prepared');
    const router = await openForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Lundi' }));
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('header', { name: t.slotUpdate.title })).toBeTruthy();
    expect(screen.getByText(t.slotDeletion.sessions(1))).toBeTruthy();
    expect(screen.getByText(t.slotUpdate.note)).toBeTruthy();
    expect(t.slotUpdate.title).toBe('Enregistrer les modifications ?');
    expect(t.slotUpdate.note).toBe('Les séances déjà enregistrées sont conservées.');
    await fireEvent.press(screen.getByRole('button', { name: t.common.keep }));
    expect(await count(db, 'slots', 'weekday = 3')).toBe(1);
    expect(await nonRecorded()).toBe(1);
    expect(router.getPathname()).toBe(`/creneaux/${s.slotId}`);

    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await screen.findByRole('header', { name: t.slotUpdate.title });
    // Le formulaire reste rendu sous la confirmation : son bouton « Enregistrer » vient en dernier.
    const [, confirm] = screen.getAllByRole('button', { name: t.slotUpdate.confirm });
    if (!confirm) throw new Error('confirmation absente');
    await fireEvent.press(confirm);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await count(db, 'slots', 'weekday = 1 AND schedule_from = ?', [TODAY])).toBe(1);
    expect(await nonRecorded()).toBe(0);
  });

  /** Le formulaire reste rendu sous la confirmation : son bouton vient en premier. */
  const pressConfirm = async (name: string) => {
    const buttons = screen.getAllByRole('button', { name });
    const confirm = buttons[buttons.length - 1];
    if (!confirm) throw new Error('confirmation absente');
    await fireEvent.press(confirm);
  };

  it('ABS-05 séance ajoutée pendant la confirmation de suppression : rien d’effacé, nouveau nombre demandé', async () => {
    await addSession(nextWednesday(0), 'prepared');
    const router = await openForm();
    await fireEvent.press(await button(f.delete));
    expect(await screen.findByText(t.slotDeletion.sessions(1), { exact: false })).toBeTruthy();
    await addSession(nextWednesday(1), 'cancelled');
    await pressConfirm(t.slotDeletion.confirm);
    expect(await screen.findByText(t.slotDeletion.sessions(2), { exact: false })).toBeTruthy();
    expect(await count(db, 'slots')).toBe(1);
    expect(await nonRecorded()).toBe(2);
    await pressConfirm(t.slotDeletion.confirm);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await nonRecorded()).toBe(0);
  });

  it('EX-14 appel commencé pendant la confirmation de suppression : redemandée en le disant', async () => {
    const router = await openForm();
    await fireEvent.press(await button(f.delete));
    expect(await screen.findByText(t.slotDeletion.message(false))).toBeTruthy();
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, nextWednesday(0), '17:32', `${TODAY}T17:35:00`],
    );
    await pressConfirm(t.slotDeletion.confirm);
    expect(await screen.findByText(t.slotDeletion.message(true))).toBeTruthy();
    expect(await count(db, 'slots')).toBe(1);
    await pressConfirm(t.slotDeletion.confirm);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('ABS-05 séance ajoutée pendant la confirmation de modification : redemandée avec le bon nombre', async () => {
    await addSession(nextWednesday(0), 'prepared');
    const router = await openForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Lundi' }));
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(t.slotDeletion.sessions(1))).toBeTruthy();
    await addSession(nextWednesday(1), 'cancelled');
    await pressConfirm(t.slotUpdate.confirm);
    expect(await screen.findByText(t.slotDeletion.sessions(2))).toBeTruthy();
    expect(await count(db, 'slots', 'weekday = 3')).toBe(1);
    await pressConfirm(t.slotUpdate.confirm);
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await nonRecorded()).toBe(0);
  });

  it('EX-07 modification qui n’efface rien : enregistrée sans confirmation', async () => {
    const kept = await addSession(nextWednesday(1), 'prepared');
    const router = await openForm();
    await fireEvent.changeText(screen.getByLabelText(f.start), '18:00');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(screen.queryByText(t.slotUpdate.title)).toBeNull();
    expect(await count(db, 'sessions', "id = ? AND start_time = '18:00'", [kept])).toBe(1);
  });

  it('EX-07 ticket 090 : durée préremplie « 90 », enregistrée sans changement, rien de réécrit', async () => {
    const kept = await addSession(nextWednesday(1), 'prepared');
    const slotRow =
      'SELECT weekday, start_time, duration_min, place, name, schedule_from FROM slots';
    const before = await db.query(slotRow);
    const router = await openForm();
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await db.query(slotRow)).toEqual(before);
    expect(await count(db, 'sessions', "id = ? AND start_time = '17:30'", [kept])).toBe(1);
    expect(await count(db, 'attendances', 'session_id = ?', [kept])).toBe(1);
  });

  it('EX-14 appel en cours que la modification empêcherait : refus expliqué, rien d’écrit', async () => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, nextWednesday(0), '17:32', `${TODAY}T17:35:00`],
    );
    await openForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Lundi' }));
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(t.slotUpdate.draftInProgress)).toBeTruthy();
    expect(t.slotUpdate.draftInProgress).toBe(
      'Un appel est en cours sur ce créneau : enregistrez-le ou abandonnez-le d’abord.',
    );
    expect(await count(db, 'slots', 'weekday = 3')).toBe(1);
  });
});
