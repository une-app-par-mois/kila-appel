// Écrans des saisons (ticket 006c, EX-01), sur une vraie base node:sqlite et le jeu fictif (SEC-13).
// Les tests d'écrans vivent hors de src/app : Expo Router y prend chaque fichier pour une route.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import SeasonForm from '@/app/saisons/[id]';
import Seasons from '@/app/saisons/index';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, 'saisons/index': Seasons, 'saisons/[id]': SeasonForm };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels;

describe('Écrans des saisons (EX-01)', () => {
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

  it('Paramètres montre la saison active et mène aux saisons', async () => {
    const router = await open('/parametres');
    await fireEvent.press(
      await screen.findByRole('button', {
        name: `${t.settings.seasons}, Active : Saison 2026-2027`,
      }),
    );
    expect(router.getPathname()).toBe('/saisons');
  });

  it('liste les saisons ; « Activer » change la saison active (une seule)', async () => {
    await open('/saisons');
    expect(
      await screen.findByRole('button', {
        name: `Saison 2026-2027, 01/09/2026 – 31/07/2027, ${t.seasons.active}`,
      }),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.seasons.activate }));
    await screen.findByRole('button', {
      name: `Saison 2025-2026, 01/09/2025 – 31/07/2026, ${t.seasons.active}`,
    });
    expect(await count(db, 'seasons', 'is_active = 1 AND id = ?', [s.otherSeasonId])).toBe(1);
  });

  it('crée une saison : erreurs sous les champs (RM-04), puis retour à la liste', async () => {
    const router = await open('/saisons');
    await fireEvent.press(await screen.findByRole('button', { name: t.seasons.create }));
    expect(router.getPathname()).toBe('/saisons/nouvelle');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.name), '2027-2028');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.start), '31/02/2027');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.end), '31/07/2028');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors.DATE_INVALID);
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.start), '01/09/2028');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors.END_BEFORE_START);
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.start), '01/09/2027');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/saisons'));
    expect(await screen.findByText('2027-2028')).toBeTruthy();
  });

  it('un double appui sur « Enregistrer » ne crée qu’une saison', async () => {
    await open('/saisons/nouvelle');
    await fireEvent.changeText(await screen.findByLabelText(t.seasonForm.name), '2027-2028');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.start), '01/09/2027');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.end), '31/07/2028');
    const save = screen.getByRole('button', { name: t.common.save });
    await fireEvent.press(save);
    await fireEvent.press(save);
    await waitFor(async () => expect(await count(db, 'seasons', "name = '2027-2028'")).toBe(1));
  });

  it('le retour de la liste ouverte directement mène à Paramètres', async () => {
    const router = await open('/saisons');
    await fireEvent.press(await screen.findByRole('button', { name: t.common.back }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
  });

  it('une saison introuvable : message, ni champ ni « Enregistrer »', async () => {
    await open('/saisons/999');
    expect(await screen.findByText(t.errors.NOT_FOUND)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.save })).toBeNull();
    expect(screen.queryByLabelText(t.seasonForm.name)).toBeNull();
  });

  it('refuse des dates qui laisseraient une séance hors de la saison', async () => {
    await open(`/saisons/${s.seasonId}`);
    const start = await screen.findByLabelText(t.seasonForm.start);
    await waitFor(() => expect(start.props.value).toBe('01/09/2026'));
    await fireEvent.changeText(start, '01/12/2026');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Des séances tombent hors de ces dates.',
    );
    expect(await count(db, 'seasons', "start_date = '2026-09-01'")).toBe(1);
  });

  it('EX-04 refuse des dates qui laisseraient une inscription commencer hors de la saison', async () => {
    const { lastInsertRowId: lundi } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins lundi')",
      [s.seasonId],
    );
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2027-06-01')",
      [s.memberId, lundi],
    );
    await open(`/saisons/${s.seasonId}`);
    const end = await screen.findByLabelText(t.seasonForm.end);
    await waitFor(() => expect(end.props.value).toBe('31/07/2027'));
    await fireEvent.changeText(end, '31/05/2027');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors.ENROLLMENTS_OUTSIDE_SEASON);
    expect(await count(db, 'seasons', "end_date = '2027-07-31'")).toBe(1);
  });

  it('EX-01 refuse des dates qui laisseraient une date de créneau ponctuel hors de la saison (058b)', async () => {
    const { lastInsertRowId: tournoi } = await db.execute(
      "INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from) VALUES (?, NULL, '10:00', 60, '2026-09-01')",
      [s.seasonId],
    );
    await db.execute("INSERT INTO slot_dates (slot_id, date) VALUES (?, '2027-06-15')", [tournoi]);
    await open(`/saisons/${s.seasonId}`);
    const end = await screen.findByLabelText(t.seasonForm.end);
    await waitFor(() => expect(end.props.value).toBe('31/07/2027'));
    await fireEvent.changeText(end, '31/05/2027');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Des créneaux ont des dates hors de ces dates de saison : retirez-les d’abord.',
    );
    expect(await count(db, 'seasons', "end_date = '2027-07-31'")).toBe(1);
  });

  it('EX-01 EX-14 refuse des dates qui laisseraient l’appel en cours dehors (067), sous les dates', async () => {
    // Brouillon du jeu fictif au 2026-12-02 ; séance au 2026-11-25.
    await open(`/saisons/${s.seasonId}`);
    const end = await screen.findByLabelText(t.seasonForm.end);
    await waitFor(() => expect(end.props.value).toBe('31/07/2027'));
    await fireEvent.changeText(end, '01/12/2026');
    await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'L’appel en cours tombe hors de ces dates : enregistrez-le ou abandonnez-le d’abord.',
    );
    // Erreur du formulaire (errors.form) : une seule alerte, aucun champ marqué en erreur.
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    for (const label of [t.seasonForm.name, t.seasonForm.start, t.seasonForm.end])
      expect(screen.getByLabelText(label)).toHaveStyle({
        borderColor: theme.colors.quadrillage,
      });
    expect(screen.getByLabelText(t.seasonForm.end).props.value).toBe('01/12/2026');
    expect(await count(db, 'seasons', "end_date = '2027-07-31'")).toBe(1);
    expect(await count(db, 'roll_call_drafts', "date = '2026-12-02'")).toBe(1);
  });

  it('EX-01 la suppression dit ce qui sera effacé ; « Garder » ne touche à rien', async () => {
    const router = await open(`/saisons/${s.seasonId}`);
    await fireEvent.press(await screen.findByRole('button', { name: t.seasonForm.delete }));
    expect(
      await screen.findByRole('header', { name: 'Supprimer Saison 2026-2027 ?' }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Seront effacés définitivement : 1 groupe, 2 inscriptions, 1 créneau, 1 séance, 2 présences et l’appel en cours (non enregistré).',
      ),
    ).toBeTruthy();
    expect(screen.getByText(t.seasonDeletion.kept)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.common.keep }));
    expect(await count(db, 'seasons')).toBe(2);
    await fireEvent.press(screen.getByRole('button', { name: t.seasonForm.delete }));
    await fireEvent.press(await screen.findByRole('button', { name: t.common.deleteForever }));
    await waitFor(() => expect(router.getPathname()).toBe('/saisons'));
    expect(await count(db, 'seasons')).toBe(1);
    expect(await count(db, 'members')).toBe(2);
  });

  it('une saison sans aucune donnée liée : le message le dit', async () => {
    await open(`/saisons/${s.otherSeasonId}`);
    await db.execute('DELETE FROM groups WHERE season_id = ?', [s.otherSeasonId]);
    await fireEvent.press(await screen.findByRole('button', { name: t.seasonForm.delete }));
    expect(await screen.findByText(t.seasonDeletion.nothingElse)).toBeTruthy();
  });

  it('sans aucune saison : carte d’état vide et bouton principal « Nouvelle saison »', async () => {
    await db.execute('DELETE FROM seasons');
    const router = await open('/saisons');
    expect(await screen.findByText(t.seasons.empty)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.seasons.create }));
    expect(router.getPathname()).toBe('/saisons/nouvelle');
  });

  it('CONV-15 un échec de lecture affiche un message au lieu d’attendre sans fin', async () => {
    await db.close();
    mockDb = db;
    await open('/saisons');
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    db = await prepareDatabase(openNodeDb());
  });
});
