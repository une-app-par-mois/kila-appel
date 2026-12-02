// Appel d'un créneau à plusieurs groupes : sections, titre, recherche, carte « Maintenant »
// (ticket 052c, EX-09, EX-11, EX-34, RM-03, Q13), sur node:sqlite et le jeu fictif, plus Aînés
// lié au créneau : Lou Essai y est inscrite, Alix Exemple aussi (aux deux groupes).
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  ...tabRoutes,
  appel: RollCall,
  'groupes/[id]/inscrire': () => null,
  'membres/nouveau': () => null,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.rollCall;
const st = labels.statuses;
const DATE = '2026-11-18';
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });
const header = (name: string) => screen.queryAllByRole('header', { name });
/** Noms d'une section (carte `roll-call-section-<groupe>`). */
const namesIn = (groupId: number) =>
  within(screen.getByTestId(`roll-call-section-${groupId}`))
    .getAllByTestId('roll-call-name')
    .map((n) => n.props.children);
const names = () => screen.getAllByTestId('roll-call-name').map((n) => n.props.children);

describe('Appel à plusieurs groupes : sections et titre (EX-34, ticket 052c)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  let louId: number;
  const insert = async (sql: string, params: (string | number)[]) =>
    (await db.execute(sql, params)).lastInsertRowId;
  const enroll = (memberId: number, groupId: number) =>
    db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
      [memberId, groupId],
    );
  const member = (lastName: string, firstName: string) =>
    insert('INSERT INTO members (last_name, first_name) VALUES (?, ?)', [lastName, firstName]);
  /** Groupe lié au créneau, sans inscrit. */
  const linkedGroup = async (name: string) => {
    const id = await insert('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      name,
    ]);
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    return id;
  };
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    ainesId = await linkedGroup('Aînés');
    louId = await member('Essai', 'Lou');
    await enroll(louId, ainesId);
    await enroll(s.memberId, ainesId);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });
  const openCall = () => open(`/appel?creneau=${s.slotId}&date=${DATE}`);

  it('EX-34 Q13 une section par groupe, ordre alphabétique ; membre des deux groupes une fois, dans la première', async () => {
    await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    expect(header('Aînés et Poussins')).toHaveLength(1);
    expect(header('Aînés')).toHaveLength(1);
    expect(header('Poussins')).toHaveLength(1);
    expect(namesIn(ainesId)).toEqual(['Lou Essai', 'Alix Exemple']);
    expect(namesIn(s.groupId)).toEqual(['Sam Fictif']);
    expect(screen.getByText(t.subtitle('Mer.', '18/11/2026', '17:30', 'Gymnase', 2))).toBeTruthy();
    expect(t.subtitle('Mer.', '18/11/2026', '17:30', 'Gymnase', 2)).toBe(
      'Mer. 18/11/2026 · 17:30 · Gymnase · 2 groupes',
    );
    // Compteur global, ligne du brouillon, commentaire gardés (décision du 2026-11-30).
    expect(screen.getByText(t.counter.attending(3, 0))).toBeTruthy();
    expect(screen.getByText(labels.draft.savedOnEachTap)).toBeTruthy();
    expect(screen.getByLabelText(t.comment)).toBeTruthy();
  });

  it('EX-34 titre : nom du créneau dès qu’il en a un, même à un seul groupe', async () => {
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    expect(header('Stage de Noël')).toHaveLength(1);
    expect(header('Aînés et Poussins')).toHaveLength(0);
  });

  it('NF-01 un seul groupe : ni titre de section, ni nombre de groupes (écran du jalon 1)', async () => {
    await db.execute('DELETE FROM slot_groups WHERE group_id = ?', [ainesId]);
    await openCall();
    expect(await row('Sam Fictif', st.present)).toBeTruthy();
    expect(header('Poussins')).toHaveLength(1);
    expect(screen.queryByTestId(`roll-call-section-${s.groupId}`)).toBeNull();
    expect(screen.getByText(t.subtitle('Mer.', '18/11/2026', '17:30', 'Gymnase'))).toBeTruthy();
    expect(t.subtitle('Mer.', '18/11/2026', '17:30', 'Gymnase', 1)).toBe(
      'Mer. 18/11/2026 · 17:30 · Gymnase',
    );
  });

  it('EX-11 recherche à partir de 20 membres au total : filtre toutes les sections, section vide masquée, un seul message', async () => {
    for (let i = 0; i < 18; i++) await enroll(await member('Témoin', `N${i}`), ainesId);
    await openCall();
    const search = await screen.findByLabelText(t.search);
    expect(screen.getByText(t.counter.attending(21, 0))).toBeTruthy();
    await fireEvent.changeText(search, 'fictif');
    expect(names()).toEqual(['Sam Fictif']);
    expect(header('Aînés')).toHaveLength(0);
    await fireEvent.changeText(search, 'essai');
    expect(names()).toEqual(['Lou Essai']);
    expect(header('Poussins')).toHaveLength(0);
    await fireEvent.changeText(search, 'xyz');
    expect(screen.getAllByText(labels.members.noMatch('xyz'))).toHaveLength(1);
    // Le compteur porte toujours sur tous les membres.
    expect(screen.getByText(t.counter.attending(21, 0))).toBeTruthy();
  });

  it('EX-12 section d’un groupe sans inscrit gardée, son bouton inscrit à ce groupe ; Q13 section vide seulement par le membre commun masquée', async () => {
    const cadetsId = await linkedGroup('Cadets');
    const zebresId = await linkedGroup('Zèbres');
    await enroll(s.memberId, zebresId);
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    expect(header('Zèbres')).toHaveLength(0);
    const cadets = within(screen.getByTestId(`roll-call-section-${cadetsId}`));
    expect(cadets.getByText(t.noMember)).toBeTruthy();
    await fireEvent.press(cadets.getByRole('button', { name: labels.group.addMembers }));
    expect(screenRouter.getPathname()).toBe(`/groupes/${cadetsId}/inscrire`);
  });

  it('RM-03 groupe archivé pendant l’appel (brouillon écrit) : titre et section gardés, sans mention', async () => {
    await openCall();
    await fireEvent.press(await row('Lou Essai', st.present));
    await waitFor(async () =>
      expect(await db.query('SELECT 1 FROM roll_call_draft_groups')).toHaveLength(2),
    );
    await db.execute("UPDATE groups SET archived_at = '2026-11-18' WHERE id = ?", [ainesId]);
    await act(async () => notifyDataChanged());
    expect(await row('Lou Essai', st.absent)).toBeTruthy();
    expect(header('Aînés et Poussins')).toHaveLength(1);
    expect(header('Aînés')).toHaveLength(1);
    expect(screen.queryByText(/Archivé/)).toBeNull();
  });

  it('F1 RM-03 statuts d’un membre sorti de la liste : non envoyés à l’enregistrement', async () => {
    await openCall();
    await fireEvent.press(await row('Lou Essai', st.present));
    await waitFor(async () =>
      expect(await db.query('SELECT 1 FROM roll_call_draft_groups')).toHaveLength(2),
    );
    // Aînés supprimé : Lou sort de la liste, son statut reste dans l'état.
    await groupsRepo(db).remove(ainesId);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText('Lou Essai')).toBeNull());
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    const rows = await db.query<{ member_id: number }>(
      'SELECT a.member_id FROM attendances a JOIN sessions se ON se.id = a.session_id WHERE se.date = ? ORDER BY a.member_id',
      [DATE],
    );
    expect(rows.map((r) => r.member_id)).toEqual([s.memberId, s.otherMemberId]);
  });

  it('EX-09 accueil : la carte « Maintenant » nomme tous les groupes du créneau', async () => {
    await open('/');
    // Les appels manquants les nomment déjà (051) : la carte ne nomme plus le seul premier groupe.
    expect(
      await screen.findByText(labels.home.session('17:30', '19:00', 'Gymnase', 3)),
    ).toBeTruthy();
    expect(screen.queryByText('Aînés')).toBeNull();
    expect(screen.getAllByText('Aînés et Poussins').length).toBeGreaterThan(1);
  });

  /** Brouillon de la séance sur les deux groupes (appel fermé en plein milieu). */
  const twoGroupDraft = async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, '18:00', '2026-11-18T18:01')",
      [s.seasonId, s.slotId, DATE],
    );
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?), (1, ?)', [
      s.groupId,
      ainesId,
    ]);
  };

  it.each([
    ['ses deux groupes archivés : pluriel', "UPDATE groups SET archived_at = '2026-11-18'", true],
    ['saison plus active : texte existant', 'UPDATE seasons SET is_active = 0', false],
  ])('EX-14 accueil : brouillon de deux groupes, %s', async (_c, sql, many) => {
    await twoGroupDraft();
    await db.execute(sql);
    await open('/');
    const d = labels.draft;
    expect(await screen.findByText(many ? d.unresumableMany : d.unresumable)).toBeTruthy();
    expect(screen.queryByText(many ? d.unresumable : d.unresumableMany)).toBeNull();
    expect(d.unresumableMany).toBe(
      'Ces groupes ne sont plus actifs : cet appel ne peut plus être repris, seulement abandonné.',
    );
  });

  it.each([
    ['archivé (sans brouillon)', false],
    ['supprimé (brouillon écrit)', true],
  ])(
    'RM-03 EX-34 groupe %s pendant l’appel : titre, sections et nombre de groupes suivent la liste',
    async (_c, removed) => {
      await openCall();
      if (removed) {
        await fireEvent.press(await row('Lou Essai', st.present));
        await waitFor(async () =>
          expect(await db.query('SELECT 1 FROM roll_call_draft_groups')).toHaveLength(2),
        );
        await groupsRepo(db).remove(ainesId);
      } else {
        expect(await row('Lou Essai', st.present)).toBeTruthy();
        await db.execute("UPDATE groups SET archived_at = '2026-11-18' WHERE id = ?", [ainesId]);
      }
      await act(async () => notifyDataChanged());
      await waitFor(() => expect(screen.queryByText('Lou Essai')).toBeNull());
      expect(header('Aînés et Poussins')).toHaveLength(0);
      expect(header('Poussins')).toHaveLength(1);
      expect(header('Aînés')).toHaveLength(0);
      expect(screen.getByText(t.subtitle('Mer.', '18/11/2026', '17:30', 'Gymnase'))).toBeTruthy();
    },
  );

  it('EX-34 EX-12 ordre des groupes du comparateur de l’appli (« élite » avant « Poussins ») : titre, sections, ajout', async () => {
    await db.execute("UPDATE groups SET name = 'élite' WHERE id = ?", [ainesId]);
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    expect(header('élite et Poussins')).toHaveLength(1);
    expect(namesIn(ainesId)).toEqual(['Lou Essai', 'Alix Exemple']);
    // « Ajouter un membre » : groupes à choisir dans l'ordre des sections (Q8, ticket 052d).
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/membres/nouveau'));
    expect(screenRouter.getSearchParams()).toMatchObject({ groupes: `${ainesId},${s.groupId}` });
  });

  it('EX-09 EX-17 accueil : « Maintenant » et appels manquants dans l’ordre des sections (« élite » avant « Poussins »)', async () => {
    await db.execute("UPDATE groups SET name = 'élite' WHERE id = ?", [ainesId]);
    await open('/');
    expect(await screen.findAllByText('élite et Poussins')).not.toHaveLength(0);
    expect(screen.queryByText('Poussins et élite')).toBeNull();
  });

  it('EX-14 carte « Appel en cours » : groupes dans l’ordre des sections (« élite » avant « Poussins »)', async () => {
    await db.execute("UPDATE groups SET name = 'élite' WHERE id = ?", [ainesId]);
    await twoGroupDraft();
    await open('/');
    const summary = labels.draft.summary('élite et Poussins', '18:00', 'aucun absent noté');
    expect(await screen.findByText(labels.draft.title)).toBeTruthy();
    expect(screen.getByText(summary)).toBeTruthy();
  });
});
