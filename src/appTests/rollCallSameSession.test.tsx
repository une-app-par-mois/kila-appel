// Refus quand l'appel en cours est celui de la même séance (ticket 065, EX-14, F-13, Q16) : textes
// de `labels.draft`, choisis par l'écran (aucun code d'erreur nouveau) ; appel bloqué et préparation
// commencée au 066e. Vraie base node:sqlite et jeu fictif : créneau du mercredi 17:30 au Gymnase,
// groupe Poussins, membre Alix Exemple.
import { act, renderHook } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import type { RollCallDraft } from '@/data/draftsRepo';
import { DataError } from '@/data/errors';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { useRollCallStatuses } from '@/hooks/useRollCallStatuses';
import type { RollCallTarget } from '@/hooks/useRollCallTarget';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, appel: RollCall };
const t = labels.rollCall;
const st = labels.statuses;
const d = labels.draft;
const DATE = '2026-11-18';
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });

describe('Appel en cours de la même séance (ticket 065)', () => {
  let db: Db;
  let s: Seeded;
  const openCall = () =>
    renderRouter(routes, { initialUrl: `/appel?creneau=${s.slotId}&date=${DATE}` });
  /** Brouillon (EX-14) d'un appel du créneau, écrit comme dans le jeu fictif. */
  const draftOf = async (date: string) => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, date, '17:30', `${date}T17:30:00`],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
  };
  const draftRows = () => db.query('SELECT id FROM roll_call_drafts');
  const recorded = () =>
    db.query("SELECT id FROM sessions WHERE date = ? AND state = 'recorded'", [DATE]);
  /** Groupe retiré du créneau : le brouillon de cet appel ne peut plus être repris (051). */
  const unlink = () => db.execute('DELETE FROM slot_groups WHERE slot_id = ?', [s.slotId]);
  /**
   * Brouillon de cette séance qui ne peut plus être repris : Aînés, lié au créneau puis archivé,
   * est son seul groupe. Poussins reste actif et lié (sinon NOT_FOUND passerait avant, 066e).
   */
  const stuckDraft = async () => {
    const { lastInsertRowId: aines } = await db.execute(
      "INSERT INTO groups (season_id, name, archived_at) VALUES (?, 'Aînés', '2026-11-18')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      aines,
    ]);
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, '16:50', '2026-11-18T16:50:00')",
      [s.seasonId, s.slotId, DATE],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      aines,
    ]);
  };
  /** Appel ouvert, un appui sur Alix : le brouillon de cet appel est écrit. */
  const startCall = async () => {
    await openCall();
    await fireEvent.press(await row('Alix Exemple', st.present));
    await waitFor(async () => expect(await draftRows()).toHaveLength(1));
  };

  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    mockDb = db;
    // Mercredi 18/11/2026 18:00, pendant la séance de 17:30.
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-14 F-13 préparer pendant l’appel de cette séance : son texte, rien de préparé', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 0));
    await openCall();
    const save = await screen.findByRole('button', { name: t.prepare.save });
    await draftOf(DATE);
    await fireEvent.press(save);
    expect(await screen.findByText(d.sameSession)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
    expect(await db.query("SELECT id FROM sessions WHERE state = 'prepared'")).toEqual([]);
  });

  it('EX-14 F-13 préparer quand le brouillon lu de cette séance ne peut plus être repris : « seulement abandonné »', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 0));
    await stuckDraft();
    await openCall();
    await fireEvent.press(await screen.findByRole('button', { name: t.prepare.save }));
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
    expect(screen.queryByText(d.sameSession)).toBeNull();
    expect(await db.query("SELECT id FROM sessions WHERE state = 'prepared'")).toEqual([]);
  });

  it('EX-14 appel bloqué par le brouillon de cette séance qui ne peut plus être repris : « seulement abandonné » (066e)', async () => {
    await stuckDraft();
    await openCall();
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
    expect(screen.queryByText(d.inProgress('Aînés', '18/11/2026'))).toBeNull();
    expect(screen.queryByRole('button', { name: d.resume })).toBeNull();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(await draftRows()).toHaveLength(1);
  });

  it('EX-36 EX-14 préparation dont la séance commence avant l’appui, brouillon de cette séance plus repris : « seulement abandonné » (066e)', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 29));
    await stuckDraft();
    await openCall();
    const save = await screen.findByRole('button', { name: t.prepare.save });
    jest.setSystemTime(new Date(2026, 10, 18, 17, 30));
    await fireEvent.press(save);
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
    expect(screen.queryByText(d.inProgress('Aînés', '18/11/2026'))).toBeNull();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
    expect(await draftRows()).toHaveLength(1);
  });

  /** Créneau B du mercredi, Poussins, à l'heure donnée (066e, revue). */
  const slotB = async (startTime: string) => {
    const { lastInsertRowId: b } = await db.execute(
      "INSERT INTO slots (season_id, weekday, start_time, duration_min, place, schedule_from) VALUES (?, 3, ?, 60, 'Stade', '2025-09-01')",
      [s.seasonId, startTime],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [b, s.groupId]);
    return b;
  };
  const otherStuck = d.inProgressUnresumable('Aînés', '18/11/2026');

  it('EX-14 appel bloqué par le brouillon d’un autre créneau qui ne peut plus être repris : sans « Reprenez-le » (066e)', async () => {
    await stuckDraft();
    const b = await slotB('16:00');
    await renderRouter(routes, { initialUrl: `/appel?creneau=${b}&date=${DATE}` });
    expect(await screen.findByText(otherStuck)).toBeTruthy();
    expect(screen.queryByText(d.inProgress('Aînés', '18/11/2026'))).toBeNull();
    expect(screen.queryByRole('button', { name: d.resume })).toBeNull();
  });

  it('EX-36 EX-14 préparation commencée, brouillon d’un autre créneau plus repris : sans « Reprenez-le » (066e)', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 18, 59));
    await stuckDraft();
    const b = await slotB('19:00');
    await renderRouter(routes, { initialUrl: `/appel?creneau=${b}&date=${DATE}` });
    const save = await screen.findByRole('button', { name: t.prepare.save });
    jest.setSystemTime(new Date(2026, 10, 18, 19, 0));
    await fireEvent.press(save);
    expect(await screen.findByText(otherStuck)).toBeTruthy();
    expect(screen.queryByText(d.inProgress('Aînés', '18/11/2026'))).toBeNull();
  });

  it('EX-14 enregistrer un appel dont le brouillon ne peut plus être repris : son texte, rien d’enregistré', async () => {
    await startCall();
    await unlink();
    await fireEvent.press(await screen.findByRole('button', { name: t.save }));
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
    expect(await recorded()).toEqual([]);
    expect(await draftRows()).toHaveLength(1);
  });

  it('EX-14 écriture refusée du brouillon de cette séance (plus repris) : son texte', async () => {
    await startCall();
    await unlink();
    await fireEvent.press(await row('Alix Exemple', st.absent));
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
  });

  it('EX-14 brouillon de cette séance lu à l’ouverture, plus repris ensuite : son texte', async () => {
    await draftOf(DATE);
    await openCall();
    const alix = await row('Alix Exemple', st.present);
    await unlink();
    await fireEvent.press(alix);
    expect(await screen.findByText(d.notRecordable)).toBeTruthy();
  });

  it('EX-14 écriture refusée par l’appel d’une autre séance : « Un autre appel est en cours. »', async () => {
    await openCall();
    const alix = await row('Alix Exemple', st.present);
    await draftOf('2026-11-11');
    await fireEvent.press(alix);
    expect(await screen.findByText(labels.errors.DRAFT_IN_PROGRESS)).toBeTruthy();
    expect(screen.queryByText(d.notRecordable)).toBeNull();
  });

  it('ABS-04 les textes sont fixes, sans nom, aux apostrophes typographiques', () => {
    for (const text of [d.sameSession, d.notRecordable, d.unresumableNoGroup, otherStuck]) {
      expect(text).not.toMatch(/Alix|Exemple|Poussins/);
      expect(text).not.toMatch(/'/);
    }
  });
});

// Choix du texte d'une écriture refusée (useRollCallStatuses), sans base : écritures simulées.
describe('Écriture du brouillon refusée : quel brouillon (ticket 065, revue)', () => {
  const POUSSINS = { id: 1, name: 'Poussins' };
  const targetOf = (slotId: number) =>
    ({
      slotId,
      group: POUSSINS,
      groups: [POUSSINS],
      date: DATE,
      startedAt: '17:30',
    }) as unknown as RollCallTarget;
  const ownDraft: RollCallDraft = {
    slotId: 7,
    groups: [POUSSINS],
    sessionName: 'Poussins',
    date: DATE,
    startedAt: '17:30',
    comment: null,
    statuses: {},
    resumable: true,
  };
  const refused = () => Promise.reject(new DataError('DRAFT_IN_PROGRESS'));
  type Props = { slotId: number; draft: RollCallDraft | null; readId: number; failed: boolean };
  const mount = (setStatus: jest.Mock, initial: Props) =>
    renderHook(
      (p: Props) =>
        useRollCallStatuses({
          draft: {
            setStatus,
            setComment: jest.fn(),
            draft: p.draft,
            readId: p.readId,
            loadFailed: p.failed,
          },
          target: targetOf(p.slotId),
          targetKey: `${p.slotId}||${DATE}`,
          calledIds: [POUSSINS.id],
          draftWritten: () => undefined,
        }),
      { initialProps: initial },
    );

  it('EX-14 lecture du brouillon en échec : brouillon inconnu, « Un autre appel est en cours. »', async () => {
    const setStatus = jest.fn(refused);
    const props = { slotId: 7, draft: ownDraft, readId: 1, failed: false };
    const { result, rerender } = await mount(setStatus, props);
    await act(async () => result.current.setStatus(1, 'absent'));
    await waitFor(() => expect(result.current.formError).toBe(d.notRecordable));
    await rerender({ ...props, failed: true });
    await act(async () => result.current.setStatus(1, 'late'));
    await waitFor(() => expect(result.current.formError).toBe(labels.errors.DRAFT_IN_PROGRESS));
  });

  it('EX-14 écriture réussie : lecture retenue à la mise en file, pas à la réponse', async () => {
    let done: (groups: { id: number; name: string }[]) => void = () => undefined;
    const setStatus = jest
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (done = resolve)))
      .mockImplementation(refused);
    const props = { slotId: 7, draft: null, readId: 1, failed: false };
    const { result, rerender } = await mount(setStatus, props);
    await act(async () => result.current.setStatus(1, 'absent'));
    // Relecture (vide) pendant l'écriture : un abandon a pu avoir lieu, le brouillon est inconnu.
    await rerender({ ...props, readId: 2 });
    await act(async () => done([POUSSINS]));
    await act(async () => result.current.setStatus(1, 'late'));
    await waitFor(() => expect(result.current.formError).toBe(labels.errors.DRAFT_IN_PROGRESS));
  });

  it('EX-14 refus qui ne vient pas de cet appel : l’écriture réussie retenue est oubliée', async () => {
    const setStatus = jest
      .fn()
      .mockImplementationOnce(() => Promise.resolve([POUSSINS]))
      .mockImplementation(refused);
    const props = { slotId: 7, draft: null, readId: 1, failed: false };
    const { result, rerender } = await mount(setStatus, props);
    await act(async () => result.current.setStatus(1, 'absent'));
    await rerender({ ...props, slotId: 8 });
    await act(async () => result.current.setStatus(1, 'late'));
    await waitFor(() => expect(result.current.formError).toBe(labels.errors.DRAFT_IN_PROGRESS));
    await rerender(props);
    await act(async () => result.current.setStatus(1, 'excused'));
    await waitFor(() => expect(setStatus).toHaveBeenCalledTimes(3));
    await act(async () => undefined);
    expect(result.current.formError).toBe(labels.errors.DRAFT_IN_PROGRESS);
  });
});
