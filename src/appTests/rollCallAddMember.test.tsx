// Ajout d'un membre pendant l'appel d'un créneau à plusieurs groupes (ticket 052d, EX-12, Q8,
// NF-06), sur node:sqlite et le jeu fictif, plus Aînés lié au créneau : Lou Essai y est inscrite.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import NewMember from '@/app/membres/nouveau';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

// Pile comme dans l'appli (`_layout.tsx`) : l'appel reste ouvert sous Nouveau membre (EX-12).
const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'membres/nouveau': NewMember,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.rollCall;
const f = labels.memberForm;
const st = labels.statuses;
const DATE = '2026-11-18';
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });
const addButton = () => screen.getByRole('button', { name: f.rollCallCreate });
const chip = (name: string) => screen.queryByRole('button', { name });
const sectionNames = (groupId: number) =>
  within(screen.getByTestId(`roll-call-section-${groupId}`))
    .getAllByTestId('roll-call-name')
    .map((n) => n.props.children);

describe('Appel à plusieurs groupes : ajout d’un membre avec choix du groupe (EX-12, Q8, ticket 052d)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  const insert = async (sql: string, params: (string | number)[]) =>
    (await db.execute(sql, params)).lastInsertRowId;
  /** Groupe lié au créneau, avec un membre inscrit. */
  const linkedGroup = async (name: string, member: [string, string]) => {
    const id = await insert('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      name,
    ]);
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    const memberId = await insert(
      'INSERT INTO members (last_name, first_name) VALUES (?, ?)',
      member,
    );
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
      [memberId, id],
    );
    return id;
  };
  const archive = (groupId: number) =>
    db.execute("UPDATE groups SET archived_at = '2026-11-18' WHERE id = ?", [groupId]);
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    ainesId = await linkedGroup('Aînés', ['Essai', 'Lou']);
    mockDb = db;
    // Horloge figée : mercredi 18/11/2026 18:00, pendant la séance du jeu fictif.
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const openCall = () => open(`/appel?creneau=${s.slotId}&date=${DATE}`);
  /** Nouveau membre ouvert depuis l'appel avec ces groupes (paramètre `groupes`). */
  const openForm = (groupes: string) =>
    open(`/membres/nouveau?appel=1&retour=1&debut=${DATE}&groupes=${groupes}`);
  const fillName = async () => {
    await fireEvent.changeText(screen.getByLabelText(f.firstName), 'Yanis');
    await fireEvent.changeText(screen.getByLabelText(f.lastName), 'Colin');
  };
  const enrolledGroups = async () =>
    (
      await db.query<{ group_id: number }>(
        "SELECT e.group_id FROM enrollments e JOIN members m ON m.id = e.member_id WHERE m.first_name = 'Yanis'",
      )
    ).map((r) => r.group_id);

  it('EX-12 Q8 deux groupes : pastilles dans l’ordre des sections, aucune choisie, « Ajouter » désactivé', async () => {
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/membres/nouveau'));
    expect(screenRouter.getSearchParams()).toMatchObject({ groupes: `${ainesId},${s.groupId}` });
    expect(screenRouter.getSearchParams()).not.toHaveProperty('groupe');
    const shown = await screen.findAllByRole('button', { name: /^(Aînés|Poussins)$/ });
    expect(shown.map((c) => c.props.accessibilityLabel)).toEqual(['Aînés', 'Poussins']);
    expect(shown.every((c) => c.props.accessibilityState.selected === false)).toBe(true);
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(true);
    expect(screen.queryByText(f.rollCallNote('Poussins', null))).toBeNull();
    expect(screen.queryByText(labels.errors.NOT_FOUND)).toBeNull();
  });

  it('EX-12 Q8 NF-06 groupe choisi : pastille annoncée sélectionnée, aide, membre dans sa section et inscrit à son groupe', async () => {
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Poussins' }));
    expect(chip('Poussins')?.props.accessibilityState.selected).toBe(true);
    expect(chip('Aînés')?.props.accessibilityState.selected).toBe(false);
    expect(screen.getByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(addButton());
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/appel'));
    expect(await row('Yanis Colin', st.present)).toBeTruthy();
    expect(sectionNames(s.groupId)).toContain('Yanis Colin');
    expect(sectionNames(ainesId)).not.toContain('Yanis Colin');
    expect(await enrolledGroups()).toEqual([s.groupId]);
  });

  it('EX-12 un groupe lié pendant l’appel : ni titre, ni pastille, le membre va au groupe choisi', async () => {
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    // « Abeilles » passerait avant « Aînés » par son nom.
    const abeillesId = await linkedGroup('Abeilles', ['Témoin', 'Noa']);
    await act(async () => notifyDataChanged());
    expect(screen.getByRole('header', { name: 'Aînés et Poussins' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Aînés' }));
    expect(chip('Abeilles')).toBeNull();
    await fillName();
    await fireEvent.press(addButton());
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/appel'));
    expect(await row('Yanis Colin', st.present)).toBeTruthy();
    expect(sectionNames(ainesId)).toContain('Yanis Colin');
    expect(screen.queryByText('Noa Témoin')).toBeNull();
    expect(await enrolledGroups()).toEqual([ainesId]);
    // RM-03 : la séance n'est créditée qu'aux groupes appelés, sans le groupe lié ensuite.
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    const credited = await db.query<{ group_id: number }>(
      'SELECT sg.group_id FROM session_groups sg JOIN sessions se ON se.id = sg.session_id WHERE se.slot_id = ? AND se.date = ? ORDER BY sg.group_id',
      [s.slotId, DATE],
    );
    const ids = credited.map((r) => r.group_id);
    expect(ids).not.toContain(abeillesId);
    expect(ids).toEqual([s.groupId, ainesId].sort((a, b) => a - b));
  });

  it('EX-12 groupe délié du créneau pendant l’appel : jamais proposé, ni pris d’office si l’autre est archivé', async () => {
    const screenRouter = await openCall();
    // Brouillon écrit sur les deux groupes appelés (RM-03 : ils restent dans ses sections).
    await fireEvent.press(await row('Lou Essai', st.present));
    const draftGroups = () => db.query('SELECT group_id FROM roll_call_draft_groups');
    for (let n = 0; n < 100 && (await draftGroups()).length < 2; n++)
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(await draftGroups()).toHaveLength(2);
    await db.execute('DELETE FROM slot_groups WHERE group_id = ?', [ainesId]);
    await act(async () => notifyDataChanged());
    expect(await row('Lou Essai', st.absent)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/membres/nouveau'));
    expect(screenRouter.getSearchParams()).toMatchObject({ groupes: String(s.groupId) });
    expect(await screen.findByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    expect(chip('Aînés')).toBeNull();
    // Poussins archivé pendant la saisie : rien de proposable, Aînés jamais pris d'office.
    await archive(s.groupId);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText(f.rollCallNote('Poussins', null))).toBeNull());
    expect(screen.queryByText(f.rollCallNote('Aînés', null))).toBeNull();
    expect(chip('Aînés')).toBeNull();
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(true);
  });

  it('EX-12 NF-01 un seul groupe : paramètre `groupe`, aucune pastille, aide du groupe', async () => {
    const screenRouter = await open(`/appel?groupe=${s.groupId}&date=${DATE}`);
    expect(await row('Alix Exemple', st.present)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/membres/nouveau'));
    expect(screenRouter.getSearchParams()).toMatchObject({ groupe: String(s.groupId) });
    expect(screenRouter.getSearchParams()).not.toHaveProperty('groupes');
    expect(await screen.findByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    expect(chip('Poussins')).toBeNull();
  });

  it('EX-12 un seul groupe proposable (l’autre archivé pendant l’appel) : écran à un groupe, sans pastille', async () => {
    await archive(ainesId);
    await openForm(`${ainesId},${s.groupId}`);
    expect(await screen.findByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    expect(chip('Poussins')).toBeNull();
    expect(chip('Aînés')).toBeNull();
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(false);
  });

  it('EX-12 un seul groupe proposable, figé : l’autre désarchivé n’est pas pris, lui archivé désactive', async () => {
    await archive(ainesId);
    await openForm(`${ainesId},${s.groupId}`);
    expect(await screen.findByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    await db.execute('UPDATE groups SET archived_at = NULL WHERE id = ?', [ainesId]);
    await act(async () => notifyDataChanged());
    expect(screen.getByText(f.rollCallNote('Poussins', null))).toBeTruthy();
    expect(screen.queryByText(f.rollCallNote('Aînés', null))).toBeNull();
    expect(chip('Aînés')).toBeNull();
    await archive(s.groupId);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText(f.rollCallNote('Poussins', null))).toBeNull());
    expect(screen.queryByText(f.rollCallNote('Aînés', null))).toBeNull();
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(true);
  });

  it('Q8 `groupes` présent : `groupe` ignoré, aucune pastille choisie d’avance', async () => {
    await open(
      `/membres/nouveau?appel=1&retour=1&debut=${DATE}&groupe=${s.groupId}&groupes=${ainesId},${s.groupId}`,
    );
    expect(
      (await screen.findByRole('button', { name: 'Poussins' })).props.accessibilityState,
    ).toEqual({
      selected: false,
    });
    expect(screen.queryByText(f.rollCallNote('Poussins', null))).toBeNull();
  });

  it('EX-12 appui sur une pastille : l’erreur de l’enregistrement précédent s’efface', async () => {
    await open(
      `/membres/nouveau?appel=1&retour=1&debut=2020-01-01&groupes=${ainesId},${s.groupId}`,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Aînés' }));
    await fillName();
    await fireEvent.press(addButton());
    expect(await screen.findByText(labels.errors.DATE_OUTSIDE_SEASON)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Poussins' }));
    expect(screen.queryByText(labels.errors.DATE_OUTSIDE_SEASON)).toBeNull();
  });

  it('EX-12 groupe choisi archivé pendant la saisie : pastille retirée, « Ajouter » désactivé', async () => {
    const cadetsId = await linkedGroup('Cadets', ['Témoin', 'Noa']);
    await openForm(`${ainesId},${cadetsId},${s.groupId}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aînés' }));
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(false);
    await archive(ainesId);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(chip('Aînés')).toBeNull());
    expect(chip('Cadets')?.props.accessibilityState.selected).toBe(false);
    expect(addButton().props.accessibilityState.disabled).toBe(true);
    expect(screen.queryByText(f.rollCallNote('Aînés', null))).toBeNull();
  });

  it('EX-12 deux pastilles, le choix archivé, une seule reste : toujours à choisir, jamais d’office', async () => {
    await openForm(`${ainesId},${s.groupId}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Aînés' }));
    await archive(ainesId);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(chip('Aînés')).toBeNull());
    expect(chip('Poussins')?.props.accessibilityState.selected).toBe(false);
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(true);
  });

  it.each([
    ['vide', () => ''],
    ['pas des entiers', () => 'abc'],
    ['séparateur en trop', () => '1,,2'],
    ['plus de 50 groupes', () => Array.from({ length: 51 }, (_, i) => i + 1).join(',')],
    ['groupes inconnus', () => '9998,9999'],
    ['répété', () => '1&groupes=2'],
  ])('EX-12 paramètre `groupes` %s : aucun groupe proposable, erreur', async (_c, value) => {
    await openForm(value());
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expect(chip('Poussins')).toBeNull();
    await fillName();
    expect(addButton().props.accessibilityState.disabled).toBe(true);
  });

  it('EX-12 groupe d’une autre saison dans `groupes` : jamais proposé', async () => {
    const otherId = await insert('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.otherSeasonId,
      'Anciens',
    ]);
    await openForm(`${otherId},${ainesId},${s.groupId}`);
    expect(await screen.findByRole('button', { name: 'Aînés' })).toBeTruthy();
    expect(chip('Anciens')).toBeNull();
  });
});
