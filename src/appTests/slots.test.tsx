// Écrans des créneaux (ticket 009b, EX-07), sur une vraie base node:sqlite et le jeu fictif.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import SlotForm from '@/app/creneaux/[id]';
import Slots from '@/app/creneaux/index';
import Groups from '@/app/groupes/index';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { toIsoDate } from '@/domain/formats';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  ...tabRoutes,
  'creneaux/index': Slots,
  'creneaux/[id]': SlotForm,
  'groupes/index': Groups,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels;
const f = labels.slotForm;
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const TODAY = toIsoDate(new Date());
const checked = (name: string) =>
  screen.getByRole('checkbox', { name }).props.accessibilityState.checked;

describe('Écrans des créneaux (EX-07)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    mockDb = db;
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
  });

  it('EX-07 Paramètres → Créneaux : « Mercredi 17:30 – 19:00 », groupe · lieu', async () => {
    const router = await open('/parametres');
    await fireEvent.press(await button(t.rowAccessibility(t.settings.slots, t.slots.count(1))));
    expect(router.getPathname()).toBe('/creneaux');
    expect(await screen.findByText('Mercredi 17:30 – 19:00')).toBeTruthy();
    expect(screen.getByText('Poussins · Gymnase')).toBeTruthy();
  });

  it('EX-34 liste des créneaux : groupes dans l’ordre de sortGroups (075)', async () => {
    // Ordre binaire de SQLite (withGroups) : « Poussins » avant « Écureuils ».
    await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      'Écureuils',
    ]);
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) SELECT ?, MAX(id) FROM groups', [
      s.slotId,
    ]);
    await open('/creneaux');
    expect(await screen.findByText('Écureuils et Poussins · Gymnase')).toBeTruthy();
  });

  it('EX-07 nouveau créneau : erreurs sous les champs, puis enregistré avec la date d’effet du jour', async () => {
    const router = await open('/creneaux');
    await fireEvent.press(await button(t.slots.create));
    expect(await screen.findByRole('header', { name: f.createTitle })).toBeTruthy();
    // Q6 (ticket 050) : « Chaque semaine » par défaut, le jour en tête du formulaire.
    expect(screen.getByRole('button', { name: f.kindWeekly }).props.accessibilityState).toEqual({
      selected: true,
    });
    await fireEvent.changeText(screen.getByLabelText(f.duration), '1,5');
    await fireEvent.press(screen.getByRole('button', { name: f.create }));
    expect(await screen.findByText(t.errors.WEEKDAY_INVALID)).toBeTruthy();
    expect(screen.getByText(t.errors.TIME_INVALID)).toBeTruthy();
    expect(screen.getByText(t.errors.DURATION_INVALID)).toBeTruthy();
    expect(screen.getByText(t.errors.GROUP_REQUIRED)).toBeTruthy();
    expect(await count(db, 'slots')).toBe(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Lundi' }));
    expect(screen.getByRole('button', { name: 'Lundi' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.changeText(screen.getByLabelText(f.start), '18h00');
    await fireEvent.changeText(screen.getByLabelText(f.duration), '90');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Poussins' }));
    await fireEvent.changeText(screen.getByLabelText(f.place), 'Dojo municipal');
    await fireEvent.press(screen.getByRole('button', { name: f.create }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await screen.findByText('Lundi 18:00 – 19:30')).toBeTruthy();
    const [row] = await db.query<{
      duration_min: number;
      schedule_from: string;
      name: string | null;
    }>('SELECT duration_min, schedule_from, name FROM slots WHERE weekday = 1');
    expect(row).toEqual({ duration_min: 90, schedule_from: TODAY, name: null });
  });

  it('EX-07 EX-33 ticket 090 : début au pavé, « : » ajouté ; durée en minutes de 1 à 1440', async () => {
    await open('/creneaux/nouveau');
    const start = await screen.findByLabelText(f.start);
    expect(start.props.keyboardType).toBe('number-pad');
    await fireEvent.changeText(start, '1830');
    expect(screen.getByLabelText(f.start).props.value).toBe('18:30');
    await fireEvent.changeText(screen.getByLabelText(f.start), '');
    await fireEvent.changeText(screen.getByLabelText(f.start), '930');
    expect(screen.getByLabelText(f.start).props.value).toBe('09:30');
    const duration = screen.getByLabelText('Durée (minutes)');
    expect(duration.props).toMatchObject({ keyboardType: 'number-pad', placeholder: '90' });
    for (const text of ['0', '1441', '1 h 30', '12345', '9 0']) {
      await fireEvent.changeText(screen.getByLabelText(f.duration), text);
      expect(screen.getByLabelText(f.duration).props.value).toBe(text);
      await fireEvent.press(screen.getByRole('button', { name: f.create }));
      expect(await screen.findByText('Durée en minutes, de 1 à 1440.')).toBeTruthy();
    }
    await fireEvent.changeText(screen.getByLabelText(f.duration), '90');
    await fireEvent.press(screen.getByRole('button', { name: f.create }));
    await waitFor(() => expect(screen.queryByText(t.errors.DURATION_INVALID)).toBeNull());
  });

  it('EX-07 modification : champs remplis, lieu et nom modifiables ; séance intacte', async () => {
    const router = await open(`/creneaux/${s.slotId}`);
    expect(await screen.findByRole('header', { name: 'Mercredi 17:30' })).toBeTruthy();
    // Ticket 090 : durée préremplie en minutes.
    await waitFor(() => expect(screen.getByLabelText(f.duration).props.value).toBe('90'));
    expect(screen.getByLabelText(f.place).props.value).toBe('Gymnase');
    expect(checked('Poussins')).toBe(true);
    // Q6 (ticket 050) : type fixé à la création, pas de bascule en modification.
    expect(screen.queryByRole('button', { name: f.kindWeekly })).toBeNull();
    expect(screen.queryByRole('button', { name: f.kindOneOff })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(f.place), '');
    await fireEvent.changeText(screen.getByLabelText(f.name), 'Technique');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(
      await db.query('SELECT place, name, schedule_from FROM slots WHERE id = ?', [s.slotId]),
    ).toEqual([{ place: null, name: 'Technique', schedule_from: '2025-09-01' }]);
    expect(await count(db, 'sessions', "slot_id = ? AND start_time = '17:30'", [s.slotId])).toBe(1);
  });

  it('EX-07 supprimer : la confirmation dit l’appel interrompu effacé ; séances conservées', async () => {
    const router = await open(`/creneaux/${s.slotId}`);
    await fireEvent.press(await button(f.delete));
    expect(await screen.findByText(t.slotDeletion.message(true))).toBeTruthy();
    // Même nom de l'appel en cours partout (décision du porteur du 2026-11-27, ticket 011b).
    expect(t.slotDeletion.message(true)).toBe(
      'Le créneau sera supprimé. L’appel en cours (non enregistré) sur ce créneau sera effacé.',
    );
    expect(screen.getByText(t.slotDeletion.note)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.slotDeletion.confirm }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await screen.findByText(t.slots.empty)).toBeTruthy();
    expect(await count(db, 'slots')).toBe(0);
    expect(await count(db, 'sessions', 'id = ? AND slot_id IS NULL', [s.sessionId])).toBe(1);
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('EX-07 supprimer sans appel interrompu : message court ; « Garder » ne touche à rien', async () => {
    await db.execute('DELETE FROM roll_call_drafts');
    await open(`/creneaux/${s.slotId}`);
    await fireEvent.press(await button(f.delete));
    expect(await screen.findByText(t.slotDeletion.message(false))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.common.keep }));
    expect(await count(db, 'slots')).toBe(1);
  });

  it('EX-07 sans saison active : un message, pas de « Nouveau créneau »', async () => {
    await db.execute('UPDATE seasons SET is_active = 0');
    await open('/creneaux');
    expect(await screen.findByText(t.slots.noActiveSeason)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.slots.create })).toBeNull();
  });

  it('EX-07 sans saison active : pas de formulaire de création', async () => {
    await db.execute('UPDATE seasons SET is_active = 0');
    await open('/creneaux/nouveau');
    expect(await screen.findByText(t.slots.noActiveSeason)).toBeTruthy();
    expect(screen.queryByRole('button', { name: f.create })).toBeNull();
  });

  it('EX-07 créneau introuvable : le dit, sans formulaire', async () => {
    await open('/creneaux/999');
    expect(await screen.findByText(t.errors.NOT_FOUND)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.save })).toBeNull();
  });

  it('EX-34 groupe du créneau archivé depuis : pastille cochée « · Archivé », gardé', async () => {
    await db.execute('UPDATE groups SET archived_at = ? WHERE id = ?', [TODAY, s.groupId]);
    const router = await open(`/creneaux/${s.slotId}`);
    const archived = f.archivedGroup('Poussins');
    expect(archived).toBe(t.attendanceExport.archivedGroup('Poussins'));
    expect(await screen.findByRole('checkbox', { name: archived })).toBeTruthy();
    expect(checked(archived)).toBe(true);
    // Décoché, il reste affiché et se recoche tant que l'écran est ouvert.
    await fireEvent.press(screen.getByRole('checkbox', { name: archived }));
    expect(checked(archived)).toBe(false);
    await fireEvent.press(screen.getByRole('checkbox', { name: archived }));
    await fireEvent.changeText(screen.getByLabelText(f.name), 'Technique');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await count(db, 'slot_groups', 'group_id = ?', [s.groupId])).toBe(1);
  });

  it('EX-34 modification : formulaire affiché une fois les groupes chargés, sans « · Archivé » faux', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slow: Db = {
      ...db,
      query: async (sql, params) => {
        if (sql.includes('archived_at FROM groups')) await gate;
        return db.query(sql, params);
      },
    };
    mockDb = slow;
    await open(`/creneaux/${s.slotId}`);
    expect(await screen.findByRole('header', { name: 'Mercredi 17:30' })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: f.archivedGroup('Poussins') })).toBeNull();
    expect(screen.queryByRole('button', { name: t.common.save })).toBeNull();
    release();
    await waitFor(() => expect(checked('Poussins')).toBe(true));
    expect(screen.getByLabelText(f.place).props.value).toBe('Gymnase');
  });

  it('EX-07 saison sans groupe : le formulaire envoie vers les groupes au lieu de bloquer', async () => {
    await db.execute('UPDATE groups SET archived_at = ? WHERE season_id = ?', [TODAY, s.seasonId]);
    const router = await open('/creneaux/nouveau');
    expect(await screen.findByText(t.slots.noGroup)).toBeTruthy();
    expect(screen.queryByRole('button', { name: f.create })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t.slots.toGroups }));
    expect(router.getPathname()).toBe('/groupes');
  });

  it('EX-34 hebdomadaire à deux groupes : créé, listé avec les groupes joints, puis modifié', async () => {
    await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      'Benjamins',
    ]);
    const router = await open('/creneaux/nouveau');
    await fireEvent.press(await button('Jeudi'));
    await fireEvent.changeText(screen.getByLabelText(f.start), '20:00');
    await fireEvent.changeText(screen.getByLabelText(f.duration), '90');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Poussins' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Benjamins' }));
    await fireEvent.changeText(screen.getByLabelText(f.place), 'Dojo');
    await fireEvent.press(screen.getByRole('button', { name: f.create }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await screen.findByText('Jeudi 20:00 – 21:30')).toBeTruthy();
    expect(screen.getByText('Benjamins et Poussins · Dojo')).toBeTruthy();
    await fireEvent.press(screen.getByText('Jeudi 20:00 – 21:30'));
    expect(await screen.findByRole('header', { name: 'Jeudi 20:00' })).toBeTruthy();
    await waitFor(() => expect(checked('Benjamins')).toBe(true));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Benjamins' }));
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await screen.findByText('Poussins · Dojo')).toBeTruthy();
  });

  // Ticket 052b2 (décision du porteur du 2026-11-30, « même borne partout ») : 50 groupes au plus.
  it('EX-34 F-11 créneau existant à 51 groupes : refusé sous les groupes tant qu’on n’en retire pas', async () => {
    // Ticket 078 : l'appel en cours du jeu fictif (daté du 2026-12-02) n'est pas l'objet de ce test.
    // Retirer un groupe fait repartir l'horaire d'aujourd'hui : dès le lendemain de cette date,
    // EX-14 refusait la modification (DRAFT_IN_PROGRESS), à raison, et le test dépendait du jour.
    await db.execute('DELETE FROM roll_call_drafts WHERE id = 1');
    for (let i = 1; i <= 50; i += 1) {
      await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
        s.seasonId,
        `Groupe ${i}`,
      ]);
      await db.execute(
        'INSERT INTO slot_groups (slot_id, group_id) SELECT ?, MAX(id) FROM groups',
        [s.slotId],
      );
    }
    const router = await open(`/creneaux/${s.slotId}`);
    await waitFor(() => expect(checked('Groupe 50')).toBe(true));
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(t.errors.TOO_MANY_GROUPS)).toBeTruthy();
    expect(t.errors.TOO_MANY_GROUPS).toBe('50 groupes au plus.');
    expect(await count(db, 'slot_groups', 'slot_id = ?', [s.slotId])).toBe(51);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Groupe 50' }));
    expect(screen.queryByText(t.errors.TOO_MANY_GROUPS)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/creneaux'));
    expect(await count(db, 'slot_groups', 'slot_id = ?', [s.slotId])).toBe(50);
  });

  it('EX-07 créneau de 24 h : la liste montre la durée, pas « 14:00 – 14:00 »', async () => {
    await db.execute('UPDATE slots SET duration_min = 1440 WHERE id = ?', [s.slotId]);
    await open('/creneaux');
    expect(await screen.findByText('Mercredi 17:30 · 24 h')).toBeTruthy();
  });
});
