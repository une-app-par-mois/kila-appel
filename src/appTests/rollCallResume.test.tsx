// Reprise de la préparation à l'heure de début (ticket 055b, EX-36, EX-14, Q3), sur node:sqlite et
// le jeu fictif : créneau du mercredi passé à 20:00, groupe Poussins, membres Alix Exemple et Sam
// Fictif. Heure simulée (jest.setSystemTime).
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db, SqlValue } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const t = labels.rollCall;
const p = t.prepare;
const st = labels.statuses;
const DATE = '2026-11-18';
const at = (hour: number, minute: number) => new Date(2026, 10, 18, hour, minute);
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });

describe('Appel : reprise de la préparation à l’heure de début (055b)', () => {
  let db: Db;
  let s: Seeded;
  const open = (url = `/appel?creneau=${s.slotId}&date=${DATE}`) =>
    renderRouter({ ...tabRoutes, appel: RollCall }, { initialUrl: url });
  /** Préparée le matin par le vrai dépôt des états : Sam Excusé, Alix Attendu. */
  const prepareMorning = () =>
    sessionStatesRepo(db, { date: DATE, time: '09:00' }).prepare(s.slotId, DATE, [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
  /** Fermeture de l'écran (retour à l'accueil) puis réouverture du même appel. */
  const reopen = async () => {
    await act(async () => router.replace('/'));
    await act(async () => router.push(`/appel?creneau=${s.slotId}&date=${DATE}`));
  };
  const recorded = () =>
    db.query(
      `SELECT a.member_id AS memberId, a.status FROM attendances a JOIN sessions s
         ON s.id = a.session_id WHERE s.date = ? AND s.slot_id = ? AND s.state = 'recorded'
         ORDER BY a.member_id`,
      [DATE, s.slotId],
    );
  const draftStatuses = () =>
    db.query('SELECT member_id, status FROM roll_call_draft_statuses ORDER BY member_id');

  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    await db.execute("UPDATE slots SET start_time = '20:00' WHERE id = ?", [s.slotId]);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: at(20, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-36 Q3 à 19:59 : préparation ; à 20:00 : appel avec les Excusés gardés et les Attendus à Présent', async () => {
    await prepareMorning();
    jest.setSystemTime(at(19, 59));
    await open();
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    expect(screen.getByRole('button', { name: p.save })).toBeTruthy();
    jest.setSystemTime(at(20, 0));
    await reopen();
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Alix Exemple', st.present) })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.save })).toBeTruthy();
    expect(screen.getByText(t.counter.excused(1))).toBeTruthy();
    // D9 : aucun message à l'ouverture.
    expect(screen.queryByText(p.started)).toBeNull();
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
  });

  it('EX-36 « Enregistrer l’appel » garde les Excusés préparés non modifiés', async () => {
    await prepareMorning();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    expect(await recorded()).toEqual([
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
  });

  it('EX-14 EX-36 le brouillon s’applique par-dessus la préparation après remontage ; il l’emporte', async () => {
    await prepareMorning();
    await open();
    await fireEvent.press(await row('Alix Exemple', st.present));
    await waitFor(async () =>
      expect(await draftStatuses()).toEqual([{ member_id: s.memberId, status: 'absent' }]),
    );
    await reopen();
    expect(await row('Alix Exemple', st.absent)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Sam Fictif', st.excused) })).toBeTruthy();
    // Sam passe d'Excusé à Présent : le brouillon l'emporte à l'enregistrement.
    await fireEvent.press(await row('Sam Fictif', st.excused));
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    expect(await recorded()).toEqual([
      { memberId: s.memberId, status: 'absent' },
      { memberId: s.otherMemberId, status: 'present' },
    ]);
  });

  it('EX-36 inscrit depuis la préparation à Présent ; membre parti retiré, jamais envoyé', async () => {
    await sessionStatesRepo(db, { date: DATE, time: '09:00' }).prepare(s.slotId, DATE, [
      { memberId: s.memberId, status: 'excused' },
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
    await db.execute('DELETE FROM enrollments WHERE member_id = ? AND group_id = ?', [
      s.memberId,
      s.groupId,
    ]);
    const lou = (
      await db.execute("INSERT INTO members (last_name, first_name) VALUES ('Essai', 'Lou')")
    ).lastInsertRowId;
    await db.execute('INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, ?)', [
      lou,
      s.groupId,
      DATE,
    ]);
    await open();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Sam Fictif', st.excused) })).toBeTruthy();
    expect(screen.queryByText('Alix Exemple')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    expect(await recorded()).toEqual([
      { memberId: s.otherMemberId, status: 'excused' },
      { memberId: lou, status: 'present' },
    ]);
  });

  it('EX-36 D4 lecture de la préparation en échec : « illisible », ni liste ni « Enregistrer l’appel »', async () => {
    await prepareMorning();
    const query = db.query.bind(db);
    jest
      .spyOn(db, 'query')
      .mockImplementation((sql: string, params?: readonly SqlValue[]) =>
        sql.startsWith('SELECT a.member_id AS memberId, a.status FROM attendances a')
          ? Promise.reject(new Error('lecture'))
          : query(sql, params),
      );
    await open();
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(screen.queryByTestId('roll-call-name')).toBeNull();
  });

  it('EX-36 EX-14 relais à 20:00 : tout statut changé depuis la préparation passe au brouillon, Présent compris', async () => {
    await prepareMorning();
    jest.setSystemTime(at(19, 59));
    await open();
    await fireEvent.press(await row('Sam Fictif', st.excused));
    await fireEvent.press(await row('Alix Exemple', p.expected));
    jest.setSystemTime(at(20, 0));
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    expect(await screen.findByText(p.started)).toBeTruthy();
    await waitFor(async () =>
      expect(await draftStatuses()).toEqual([
        { member_id: s.memberId, status: 'excused' },
        { member_id: s.otherMemberId, status: 'present' },
      ]),
    );
    await reopen();
    expect(await row('Sam Fictif', st.present)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Alix Exemple', st.excused) })).toBeTruthy();
  });

  it('EX-14 F-13 séance annulée depuis l’ouverture : refus du brouillon avec son texte, statuts et bouton gardés', async () => {
    await prepareMorning();
    await open();
    await row('Sam Fictif', st.excused);
    await sessionStatesRepo(db, { date: DATE, time: '20:00' }).cancel(s.slotId, DATE);
    await fireEvent.press(await row('Alix Exemple', st.present));
    expect(await screen.findByText(labels.errors.SESSION_CANCELLED)).toBeTruthy();
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
    expect(screen.getByRole('button', { name: t.row('Alix Exemple', st.absent) })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.save })).toBeTruthy();
  });

  it('EX-14 RM-03 membre parti depuis l’ouverture : NOT_ENROLLED, effacé à la prochaine écriture réussie', async () => {
    await open();
    await row('Alix Exemple', st.present);
    await db.execute('DELETE FROM enrollments WHERE member_id = ? AND group_id = ?', [
      s.memberId,
      s.groupId,
    ]);
    await fireEvent.press(await row('Alix Exemple', st.present));
    expect(await screen.findByText(labels.errors.NOT_ENROLLED)).toBeTruthy();
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
    await fireEvent.press(await row('Sam Fictif', st.present));
    await waitFor(() => expect(screen.queryByText(labels.errors.NOT_ENROLLED)).toBeNull());
    expect(await draftStatuses()).toEqual([{ member_id: s.otherMemberId, status: 'absent' }]);
  });

  it('ABS-04 erreur inconnue du brouillon : « writeFailed », aucun nom dans le message', async () => {
    await open();
    // Seule transaction après l'ouverture : l'écriture du brouillon, en échec sans code.
    jest.spyOn(db, 'transaction').mockRejectedValue(new Error('Sam Fictif'));
    await fireEvent.press(await row('Sam Fictif', st.present));
    expect(await screen.findByText(labels.draft.writeFailed)).toBeTruthy();
    // Le texte de l'erreur (ici un nom) n'est jamais affiché.
    expect(screen.queryByText(/Sam Fictif./)).toBeNull();
  });

  it('EX-39 D11 appel sans créneau du groupe le jour d’une séance préparée : séance séparée, préparation intacte', async () => {
    await prepareMorning();
    jest.setSystemTime(at(21, 0));
    await open(`/appel?groupe=${s.groupId}&date=${DATE}`);
    expect(await row('Sam Fictif', st.present)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    expect(await count(db, 'sessions', 'date = ? AND slot_id IS NULL', [DATE])).toBe(1);
    expect(await sessionStatesRepo(db, { date: DATE, time: '21:00' }).get(s.slotId, DATE)).toEqual({
      state: 'prepared',
      statuses: [
        { memberId: s.memberId, status: 'present' },
        { memberId: s.otherMemberId, status: 'excused' },
      ],
    });
  });

  it('EX-36 RM-05 autre séance sur le même écran (paramètres remplacés) : jamais la préparation de la précédente', async () => {
    await prepareMorning();
    await open();
    expect(await row('Sam Fictif', st.excused)).toBeTruthy();
    await act(() => router.setParams({ date: '2026-11-11' }));
    expect(await screen.findByText('Mer. 11/11/2026 · 20:00 · Gymnase')).toBeTruthy();
    expect(await row('Sam Fictif', st.present)).toBeTruthy();
    expect(screen.getByText(t.counter.excused(0))).toBeTruthy();
  });

  it('EX-36 D10 au-delà de 7 jours, état pas encore lu : jamais « ne se prépare pas » avant « annulée »', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await sessionStatesRepo(db, { date: '2026-11-11', time: '18:00' }).cancel(
      s.slotId,
      '2026-12-02',
    );
    let release = () => {};
    const held = new Promise<void>((done) => {
      release = done;
    });
    const query = db.query.bind(db);
    const spy = jest
      .spyOn(db, 'query')
      .mockImplementation(async (sql: string, params?: readonly SqlValue[]) => {
        if (sql.startsWith('SELECT state FROM sessions')) await held;
        return query(sql, params);
      });
    await open(`/appel?creneau=${s.slotId}&date=2026-12-02`);
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('SELECT state FROM sessions'),
        expect.anything(),
      ),
    );
    // Créneau, saisons et groupes lus ; l'état, retenu, pas encore.
    await act(() => jest.advanceTimersByTimeAsync(50));
    expect(screen.queryByText(labels.errors.SESSION_NOT_PREPARABLE)).toBeNull();
    release();
    expect(await screen.findByText(labels.errors.SESSION_CANCELLED)).toBeTruthy();
    expect(screen.queryByText(labels.errors.SESSION_NOT_PREPARABLE)).toBeNull();
  });
});
