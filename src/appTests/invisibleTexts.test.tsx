// SEC-06, NF-06 (ticket 044c) : fiches saison, créneau et contact. Un caractère invisible est refusé,
// le message s'affiche sous le champ en cause seulement et il est annoncé (rôle alert) ; rien n'est
// écrit, et le texte saisi n'est jamais journalisé (ABS-04). Points de code écrits en clair.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { char } from '@/__fixtures__/codePoints';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import Contact from '@/app/contacts/[id]';
import SlotForm from '@/app/creneaux/[id]';
import SeasonForm from '@/app/saisons/[id]';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  ...tabRoutes,
  'saisons/[id]': SeasonForm,
  'creneaux/[id]': SlotForm,
  'contacts/[id]': Contact,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels;
const f = labels.slotForm;
const save = () => fireEvent.press(screen.getByRole('button', { name: t.common.save }));
const REVERSED = char(0x202e);

/** Un seul message annoncé, sous le champ donné (bordure d'erreur sur ce champ seul). */
const expectOnlyUnder = async (label: string, message: string) => {
  await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1));
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText(label)).toHaveStyle({ borderColor: theme.colors.marge });
};
/** ABS-04 : aucun appel au journal ne contient le texte saisi. */
const expectNotLogged = (text: string) =>
  expect(JSON.stringify((log as jest.Mock).mock.calls)).not.toContain(text);

describe('SEC-06 fiches saison, créneau, contact (ticket 044c)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    mockDb = db;
    (log as jest.Mock).mockClear();
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
  });

  it('SEC-06 NF-06 saison : nom avec U+202E, erreur sous le nom, rien d’écrit', async () => {
    await open(`/saisons/${s.seasonId}`);
    const name = await screen.findByLabelText(t.seasonForm.name);
    await waitFor(() => expect(name.props.value).toBe('Saison 2026-2027'));
    const bad = `Saison${REVERSED} 2026`;
    await fireEvent.changeText(name, bad);
    await save();
    await expectOnlyUnder(t.seasonForm.name, t.errors.NAME_INVALID_CHAR);
    expect(await count(db, 'seasons', 'name = ?', [bad])).toBe(0);
    expectNotLogged(bad);
  });

  it('SEC-06 saison : nouvelle saison avec U+2060, erreur sous le nom', async () => {
    await open('/saisons/nouvelle');
    const bad = `Saison${char(0x2060)} 2028`;
    await fireEvent.changeText(await screen.findByLabelText(t.seasonForm.name), bad);
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.start), '01/09/2028');
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.end), '31/07/2029');
    await save();
    await expectOnlyUnder(t.seasonForm.name, t.errors.NAME_INVALID_CHAR);
    expect(await count(db, 'seasons')).toBe(2);
  });

  it('SEC-06 NF-06 saison : nom avec U+202E et fin invalide, les deux erreurs au premier appui', async () => {
    await open(`/saisons/${s.seasonId}`);
    const name = await screen.findByLabelText(t.seasonForm.name);
    await waitFor(() => expect(name.props.value).toBe('Saison 2026-2027'));
    await fireEvent.changeText(name, `Saison${REVERSED} 2026`);
    await fireEvent.changeText(screen.getByLabelText(t.seasonForm.end), '31/13/2027');
    await save();
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
    const texts = screen.getAllByRole('alert').map((a) => a.props.children);
    expect(texts).toEqual([t.errors.NAME_INVALID_CHAR, t.errors.DATE_INVALID]);
    expect(screen.getByLabelText(t.seasonForm.name)).toHaveStyle({
      borderColor: theme.colors.marge,
    });
    expect(screen.getByLabelText(t.seasonForm.end)).toHaveStyle({
      borderColor: theme.colors.marge,
    });
  });

  it.each([
    ['U+0301', 0x0301],
    ['U+200D', 0x200d],
  ])(
    'SEC-06 NF-06 saison : nom fait de %s seul et fin invalide, deux erreurs au premier appui',
    async (_, code) => {
      await open(`/saisons/${s.seasonId}`);
      const name = await screen.findByLabelText(t.seasonForm.name);
      await waitFor(() => expect(name.props.value).toBe('Saison 2026-2027'));
      await fireEvent.changeText(name, char(code));
      await fireEvent.changeText(screen.getByLabelText(t.seasonForm.end), '31/13/2027');
      await save();
      await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
      const texts = screen.getAllByRole('alert').map((a) => a.props.children);
      expect(texts).toEqual([t.errors.NAME_INVALID_CHAR, t.errors.DATE_INVALID]);
      expect(await count(db, 'seasons', 'name = ?', ['Saison 2026-2027'])).toBe(1);
      expect(await count(db, 'seasons', 'name = ?', [char(code)])).toBe(0);
    },
  );

  const openSlot = async () => {
    await open(`/creneaux/${s.slotId}`);
    const place = await screen.findByLabelText(f.place);
    await waitFor(() => expect(place.props.value).toBe('Gymnase'));
  };

  it('SEC-06 NF-06 créneau : lieu avec U+202E, texte du lieu sous le lieu seulement', async () => {
    await openSlot();
    const bad = `Gym${REVERSED}nase`;
    await fireEvent.changeText(screen.getByLabelText(f.place), bad);
    await save();
    await expectOnlyUnder(f.place, f.placeInvalidChar);
    expect(screen.getByLabelText(f.name)).not.toHaveStyle({ borderColor: theme.colors.marge });
    expect(await count(db, 'slots', 'place = ?', ['Gymnase'])).toBe(1);
    expectNotLogged(bad);
  });

  it('SEC-06 NF-06 créneau : nom avec U+E0001, message commun sous le nom seulement', async () => {
    await openSlot();
    const bad = `Tech${char(0xe0001)}nique`;
    await fireEvent.changeText(screen.getByLabelText(f.name), bad);
    await save();
    await expectOnlyUnder(f.name, t.errors.NAME_INVALID_CHAR);
    expect(screen.getByLabelText(f.place)).not.toHaveStyle({ borderColor: theme.colors.marge });
    expect(await count(db, 'slots', 'name = ?', [bad])).toBe(0);
  });

  it('SEC-06 créneau : l’erreur du lieu s’efface à la saisie ; émoji composé enregistré', async () => {
    await openSlot();
    await fireEvent.changeText(screen.getByLabelText(f.place), `Gym${REVERSED}nase`);
    await save();
    await expectOnlyUnder(f.place, f.placeInvalidChar);
    const family = `Gymnase ${char(0x1f469, 0x200d, 0x1f467)}${char(0x2764, 0xfe0f)}`;
    await fireEvent.changeText(screen.getByLabelText(f.place), family);
    expect(screen.queryByRole('alert')).toBeNull();
    await save();
    await waitFor(async () => expect(await count(db, 'slots', 'place = ?', [family])).toBe(1));
  });

  it('SEC-06 NF-06 contact : libellé avec U+202E, erreur sous « Qui est-ce ? »', async () => {
    await open(`/contacts/nouveau?membre=${s.memberId}`);
    const before = await count(db, 'emergency_contacts');
    const bad = `Sa${REVERSED} mère`;
    await fireEvent.changeText(await screen.findByLabelText(t.contactForm.label), bad);
    await fireEvent.changeText(screen.getByLabelText(t.contactForm.phone), '06 12 34 56 78');
    await save();
    await expectOnlyUnder(t.contactForm.label, t.errors.NAME_INVALID_CHAR);
    expect(await count(db, 'emergency_contacts')).toBe(before);
    expectNotLogged(bad);
  });

  it('SEC-06 contact : modification avec U+200B refusée, libellé inchangé', async () => {
    const [contact] = await db.query<{ id: number }>(
      'SELECT id FROM emergency_contacts WHERE member_id = ?',
      [s.memberId],
    );
    await open(`/contacts/${contact?.id}`);
    const label = await screen.findByLabelText(t.contactForm.label);
    await waitFor(() => expect(label.props.value).toBe('Parent'));
    await fireEvent.changeText(label, `Par${char(0x200b)}ent`);
    await save();
    await expectOnlyUnder(t.contactForm.label, t.errors.NAME_INVALID_CHAR);
    expect(
      await count(db, 'emergency_contacts', 'id = ? AND label = ?', [contact?.id ?? 0, 'Parent']),
    ).toBe(1);
  });

  it('SEC-06 NF-06 contact : libellé fait de U+200D seul et téléphone invalide, deux erreurs', async () => {
    await open(`/contacts/nouveau?membre=${s.memberId}`);
    const before = await count(db, 'emergency_contacts');
    await fireEvent.changeText(await screen.findByLabelText(t.contactForm.label), char(0x200d));
    await fireEvent.changeText(screen.getByLabelText(t.contactForm.phone), '12');
    await save();
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
    const texts = screen.getAllByRole('alert').map((a) => a.props.children);
    expect(texts).toEqual([t.errors.NAME_INVALID_CHAR, t.errors.PHONE_INVALID]);
    expect(await count(db, 'emergency_contacts')).toBe(before);
  });

  it('SEC-06 contact : U+0301 seul et téléphone valide, erreur sous le libellé, rien d’écrit', async () => {
    await open(`/contacts/nouveau?membre=${s.memberId}`);
    const before = await count(db, 'emergency_contacts');
    const bad = char(0x0301);
    await fireEvent.changeText(await screen.findByLabelText(t.contactForm.label), bad);
    await fireEvent.changeText(screen.getByLabelText(t.contactForm.phone), '06 12 34 56 78');
    await save();
    await expectOnlyUnder(t.contactForm.label, t.errors.NAME_INVALID_CHAR);
    expect(await count(db, 'emergency_contacts')).toBe(before);
    expectNotLogged(bad);
  });

  it('SEC-06 contact : émoji composé accepté', async () => {
    const family = `Famille ${char(0x1f469, 0x200d, 0x1f467)}`;
    await open(`/contacts/nouveau?membre=${s.memberId}`);
    await fireEvent.changeText(await screen.findByLabelText(t.contactForm.label), family);
    await fireEvent.changeText(screen.getByLabelText(t.contactForm.phone), '06 12 34 56 78');
    await save();
    await waitFor(async () =>
      expect(await count(db, 'emergency_contacts', 'label = ?', [family])).toBe(1),
    );
  });

  it('SEC-06 saison : émoji composé accepté', async () => {
    const family = `Saison ${char(0x1f469, 0x200d, 0x1f467)}`;
    await open(`/saisons/${s.seasonId}`);
    const name = await screen.findByLabelText(t.seasonForm.name);
    await waitFor(() => expect(name.props.value).toBe('Saison 2026-2027'));
    await fireEvent.changeText(name, family);
    await save();
    await waitFor(async () => expect(await count(db, 'seasons', 'name = ?', [family])).toBe(1));
  });

  it('SEC-06 contact : modification avec U+0301 seul, erreur sous le libellé, rien d’écrit', async () => {
    const [contact] = await db.query<{ id: number }>(
      'SELECT id FROM emergency_contacts WHERE member_id = ?',
      [s.memberId],
    );
    await open(`/contacts/${contact?.id}`);
    const label = await screen.findByLabelText(t.contactForm.label);
    await waitFor(() => expect(label.props.value).toBe('Parent'));
    const bad = char(0x0301);
    await fireEvent.changeText(label, bad);
    await save();
    await expectOnlyUnder(t.contactForm.label, t.errors.NAME_INVALID_CHAR);
    expect(
      await count(db, 'emergency_contacts', 'id = ? AND label = ?', [contact?.id ?? 0, 'Parent']),
    ).toBe(1);
    expectNotLogged(bad);
  });
});
