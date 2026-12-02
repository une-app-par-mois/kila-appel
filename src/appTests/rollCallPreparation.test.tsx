// Préparation d'un appel (ticket 055, EX-36, Q3, Q12), sur node:sqlite et le jeu fictif : créneau
// du mercredi 17:30, groupe Poussins, membres Alix Exemple et Sam Fictif. Heure simulée.
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { StyleSheet, type ViewStyle } from 'react-native';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { StatusPill } from '@/ui/Attendance';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, appel: RollCall };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.rollCall;
const p = t.prepare;
const st = labels.statuses;
const DATE = '2026-11-18';
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });
const prepared = (db: Db, date = DATE) =>
  db.query(
    `SELECT a.member_id AS memberId, a.status FROM attendances a JOIN sessions s
       ON s.id = a.session_id WHERE s.date = ? AND s.state = 'prepared' ORDER BY a.member_id`,
    [date],
  );

describe('Préparation d’un appel (EX-36, ticket 055)', () => {
  let db: Db;
  let s: Seeded;
  const openCall = (date = DATE) => open(`/appel?creneau=${s.slotId}&date=${date}`);
  /** Brouillon d'un appel (EX-14), écrit comme dans le jeu fictif. */
  const draftOf = async (date: string) => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, date, '16:50', `${date}T16:50:00`],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
  };
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    mockDb = db;
    // Mercredi 18/11/2026 17:00, avant la séance de 17:30 (Q3 : le jour même).
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 17, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-36 Q3 avant l’heure le jour même : préparation, Attendu, sans compteur, brouillon, commentaire ni ajout', async () => {
    await openCall();
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
    expect(screen.getByText(`Mer. 18/11/2026 · 17:30 · Gymnase · ${p.mode}`)).toBeTruthy();
    expect(screen.getByText(p.explanation)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Sam Fictif', p.expected) }).props).toEqual(
      expect.objectContaining({ accessibilityHint: p.rowHint }),
    );
    expect(screen.getByRole('button', { name: p.save })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(screen.queryByText(t.counter.absent(0))).toBeNull();
    expect(screen.queryByText(labels.draft.savedOnEachTap)).toBeNull();
    expect(screen.queryByLabelText(t.comment)).toBeNull();
    expect(screen.queryByRole('button', { name: t.addMember })).toBeNull();
  });

  it('EX-36 Q12 un appui bascule Attendu ↔ Excusé ; aucun brouillon, rien d’écrit avant l’appui', async () => {
    await openCall();
    await fireEvent.press(await row('Sam Fictif', p.expected));
    await fireEvent.press(await row('Sam Fictif', st.excused));
    await fireEvent.press(await row('Sam Fictif', p.expected));
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    expect(await count(db, 'roll_call_drafts')).toBe(0);
    expect(await count(db, 'sessions', 'date = ?', [DATE])).toBe(0);
  });

  it('EX-36 enregistrer : séance préparée (Attendu écrit Présent), aucun brouillon, retour à l’accueil', async () => {
    const router = await openCall();
    await fireEvent.press(await row('Sam Fictif', p.expected));
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await prepared(db)).toEqual([
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('EX-36 une préparation déjà posée revient intacte', async () => {
    await sessionStatesRepo(db, { date: DATE, time: '09:00' }).prepare(s.slotId, DATE, [
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
    await openCall();
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Alix Exemple', p.expected) })).toBeTruthy();
  });

  it('EX-36 au plus 7 jours avant : J+7 en préparation', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await openCall();
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
  });

  it('EX-36 au-delà de 7 jours : refusé dès l’ouverture', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await openCall('2026-12-02');
    expect(await screen.findByText(labels.errors.SESSION_NOT_PREPARABLE)).toBeTruthy();
    expect(screen.queryByTestId('roll-call-name')).toBeNull();
  });

  it('EX-38 séance annulée à venir : le message, sans liste ni bouton', async () => {
    await sessionStatesRepo(db, { date: DATE, time: '09:00' }).cancel(s.slotId, DATE);
    await openCall();
    expect(await screen.findByText(labels.errors.SESSION_CANCELLED)).toBeTruthy();
    expect(screen.queryByRole('button', { name: p.save })).toBeNull();
    expect(screen.queryByTestId('roll-call-name')).toBeNull();
  });

  it('EX-14 le brouillon d’une autre séance ne bloque pas la préparation (en attente du porteur)', async () => {
    await draftOf('2026-11-11');
    await openCall();
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
  });

  it('EX-14 F-13 Q3 brouillon de cette séance écrit avant l’heure : appel, refusé avant 17:30 (brouillon gardé), accepté à 17:30', async () => {
    await draftOf(DATE);
    await openCall();
    await fireEvent.press(await row('Sam Fictif', st.present));
    expect(screen.queryByRole('button', { name: p.save })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(labels.errors.SESSION_NOT_STARTED)).toBeTruthy();
    expect(await row('Sam Fictif', st.absent)).toBeTruthy();
    expect(await count(db, 'sessions', 'date = ?', [DATE])).toBe(0);
    expect(await db.query('SELECT member_id, status FROM roll_call_draft_statuses')).toEqual([
      { member_id: s.otherMemberId, status: 'absent' },
    ]);
    jest.setSystemTime(new Date(2026, 10, 18, 17, 30));
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
  });

  it('EX-39 appel sans créneau avant l’heure du créneau : jamais en préparation', async () => {
    await open(`/appel?groupe=${s.groupId}&date=${DATE}`);
    expect(await row('Alix Exemple', st.present)).toBeTruthy();
    expect(screen.queryByRole('button', { name: p.save })).toBeNull();
  });

  it('EX-36 EX-14 Q3 préparation ouverte avant l’heure, enregistrée après : l’appel prend le relais sans rien perdre, avec un message', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 29));
    await openCall();
    await fireEvent.press(await row('Sam Fictif', p.expected));
    jest.setSystemTime(new Date(2026, 10, 18, 17, 30));
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    expect(await row('Alix Exemple', st.present)).toBeTruthy();
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.save })).toBeTruthy();
    expect(screen.getByText(p.started)).toBeTruthy();
    await waitFor(async () =>
      expect(await db.query('SELECT member_id, status FROM roll_call_draft_statuses')).toEqual([
        { member_id: s.otherMemberId, status: 'excused' },
      ]),
    );
    expect(await count(db, 'sessions', 'date = ?', [DATE])).toBe(0);
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    const excused = `status = 'excused' AND session_id IN (SELECT id FROM sessions WHERE date = ? AND state = 'recorded')`;
    expect(await count(db, 'attendances', excused, [DATE])).toBe(1);
  });

  // EX-09 Q17 (066c) : l'autre appel est nommé par son créneau, sinon par ses groupes.
  it.each([
    [null, 'Poussins'],
    ['Stage de Noël', 'Stage de Noël'],
  ])(
    'EX-36 EX-14 EX-09 Q3 séance commencée avant l’appui et brouillon d’un autre appel (créneau %p) : reste en préparation, « Un appel est en cours »',
    async (slotName, name) => {
      await db.execute('UPDATE slots SET name = ? WHERE id = ?', [slotName, s.slotId]);
      await draftOf('2026-11-11');
      jest.setSystemTime(new Date(2026, 10, 18, 17, 29));
      await openCall();
      await fireEvent.press(await row('Sam Fictif', p.expected));
      jest.setSystemTime(new Date(2026, 10, 18, 17, 30));
      await fireEvent.press(screen.getByRole('button', { name: p.save }));
      expect(await screen.findByText(labels.draft.inProgress(name, '11/11/2026'))).toBeTruthy();
      expect(await row('Sam Fictif', st.excused)).toBeTruthy();
      expect(screen.queryByRole('button', { name: t.save })).toBeNull();
      expect(await db.query('SELECT date FROM roll_call_drafts')).toEqual([{ date: '2026-11-11' }]);
    },
  );

  it('EX-36 EX-14 relais vers l’appel : seuls les membres de la liste passent au brouillon', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 29));
    await openCall();
    await fireEvent.press(await row('Alix Exemple', p.expected));
    await fireEvent.press(await row('Sam Fictif', p.expected));
    // Alix est archivée pendant la préparation : elle sort de la liste, son statut reste en mémoire.
    await db.execute("UPDATE members SET archived_at = '2026-11-18' WHERE id = ?", [s.memberId]);
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText('Alix Exemple')).toBeNull());
    jest.setSystemTime(new Date(2026, 10, 18, 17, 30));
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    expect(await screen.findByText(p.started)).toBeTruthy();
    await waitFor(async () =>
      expect(await db.query('SELECT member_id, status FROM roll_call_draft_statuses')).toEqual([
        { member_id: s.otherMemberId, status: 'excused' },
      ]),
    );
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
  });

  it('EX-36 au-delà de 7 jours, séance annulée : « annulée » sans afficher « ne se prépare pas » pendant le chargement', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await sessionStatesRepo(db, { date: '2026-11-11', time: '18:00' }).cancel(
      s.slotId,
      '2026-12-02',
    );
    let flashed = false;
    await openCall('2026-12-02');
    await waitFor(
      () => {
        if (screen.queryByText(labels.errors.SESSION_NOT_PREPARABLE)) flashed = true;
        expect(screen.getByText(labels.errors.SESSION_CANCELLED)).toBeTruthy();
      },
      { interval: 1 },
    );
    expect(flashed).toBe(false);
  });

  it('EX-36 refus à l’enregistrement : le message, statuts gardés à l’écran', async () => {
    await openCall();
    await fireEvent.press(await row('Sam Fictif', p.expected));
    await sessionStatesRepo(db, { date: DATE, time: '09:00' }).cancel(s.slotId, DATE);
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    expect(await screen.findByText(labels.errors.SESSION_CANCELLED)).toBeTruthy();
    // Une bascule efface le message.
    await fireEvent.press(await row('Sam Fictif', st.excused));
    expect(await row('Sam Fictif', p.expected)).toBeTruthy();
    expect(screen.queryByText(labels.errors.SESSION_CANCELLED)).toBeNull();
  });

  it('EX-36 groupe vide : texte gardé, sans « Ajouter des membres » ; préparation vide enregistrée', async () => {
    await db.execute('DELETE FROM enrollments WHERE group_id = ?', [s.groupId]);
    const router = await openCall();
    expect(await screen.findByText(t.noMember)).toBeTruthy();
    expect(screen.queryByRole('button', { name: labels.group.addMembers })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await count(db, 'sessions', "date = ? AND state = 'prepared'", [DATE])).toBe(1);
  });

  it('EX-34 deux groupes : « 2 groupes · préparation » et une section par groupe', async () => {
    const aines = await db.execute('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      'Aînés',
    ]);
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      aines.lastInsertRowId,
    ]);
    await openCall();
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
    expect(
      screen.getByText(`Mer. 18/11/2026 · 17:30 · Gymnase · 2 groupes · ${p.mode}`),
    ).toBeTruthy();
    expect(screen.getByTestId(`roll-call-section-${s.groupId}`)).toBeTruthy();
  });

  it('NF-06 pastille « Attendu » : contour 1,5 sans changer la taille de la pastille', () => {
    const box = (prepared: boolean, status: 'present' | 'excused') => {
      // Composant sans état : son élément racine porte le style de la pastille.
      const view = StatusPill({ status, prepared }) as { props: { style: ViewStyle } };
      const style = StyleSheet.flatten(view.props.style) ?? {};
      const border = Number(style.borderWidth ?? 0);
      return {
        border,
        vertical: Number(style.paddingVertical) + border,
        horizontal: Number(style.paddingHorizontal) + border,
      };
    };
    const expected = box(true, 'present');
    const excused = box(true, 'excused');
    expect(expected.border).toBe(1.5);
    expect(expected.vertical).toBe(excused.vertical);
    expect(expected.horizontal).toBe(excused.horizontal);
  });
});
