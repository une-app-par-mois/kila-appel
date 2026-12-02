// Historique : séances annulées et non planifiées, « Rétablir la séance », groupes joints (ticket
// 057, EX-16, EX-38), sur une vraie base node:sqlite et le jeu fictif : créneau du mercredi 17:30,
// groupe Poussins, séance du 25/11 enregistrée. Horloge figée au vendredi 27/11/2026 10:00.
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import SessionDetail from '@/app/seances/[id]';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import type { RollCallDraft } from '@/data/draftsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
/** Lecture du brouillon par l'écran, remplacée quand elle est donnée (066d). */
let mockGet: ((read: () => Promise<RollCallDraft | null>) => Promise<RollCallDraft | null>) | null;
jest.mock('@/data/draftsRepo', () => {
  const actual = jest.requireActual('@/data/draftsRepo');
  return {
    ...actual,
    draftsRepo: (db: Db) => {
      const repo = actual.draftsRepo(db);
      return { ...repo, get: () => (mockGet ? mockGet(repo.get) : repo.get()) };
    },
  };
});

const routes = {
  _layout: RootStack,
  ...tabRoutes,
  appel: RollCall,
  'seances/[id]': SessionDetail,
};
const h = labels.history;
const c = labels.closedSession;
const closedRow = (state: 'cancelled' | 'unscheduled', name: string, day: string) =>
  labels.rowAccessibility(h.closedRow(h.closedStates[state], name), day);
const missing = (group: string, day: string) =>
  labels.rowAccessibility(h.missingRow(group), h.missingWhen(day, '17:30'));
/** Libellé de la zone d'appui d'une ligne (« Annuler » d'un appel manquant en est à part, 057b). */
const rowLabel = (row: Parameters<typeof within>[0]) =>
  row.props.accessibilityLabel ?? within(row).getAllByRole('button')[0]?.props.accessibilityLabel;
const shownRows = () => screen.queryAllByTestId('history-row').map(rowLabel);
const rows = async () => (await screen.findAllByTestId('history-row')).map(rowLabel);
const restoreButton = () => screen.queryByRole('button', { name: c.restore });

describe('Historique : séances fermées et rétablir (ticket 057)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    mockGet = null;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  /** Séance fermée du créneau du jeu à cette date (comme l'écrit le 054a). */
  const close = async (date: string, state: string, seasonId = s.seasonId, slotId = s.slotId) => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', ?)",
      [seasonId, slotId, date, state],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
    return id;
  };
  const sessionAt = async (date: string) =>
    db.query<{ state: string }>('SELECT state FROM sessions WHERE slot_id = ? AND date = ?', [
      s.slotId,
      date,
    ]);

  it('EX-38 EX-16 NF-06 lignes « Annulée » et « Non planifiée » à leur date, écrites en gris', async () => {
    await close('2026-11-18', 'cancelled');
    await close('2026-11-11', 'unscheduled');
    // Séance à venir annulée : sur la frise (060), pas dans l'historique.
    await close('2026-12-02', 'cancelled');
    await renderRouter(routes, { initialUrl: '/historique' });
    expect(await rows()).toEqual([
      labels.rowAccessibility('Poussins', h.sessionWhen('Mer. 25/11', 2, 2)),
      closedRow('cancelled', 'Poussins', 'Mer. 18/11'),
      closedRow('unscheduled', 'Poussins', 'Mer. 11/11'),
      missing('Poussins', 'Mer. 04/11'),
    ]);
    const prefix = StyleSheet.flatten(screen.getByText(h.closedStates.cancelled).props.style);
    expect(prefix).toMatchObject({ color: theme.colors.texteSecondaire });
  });

  it('EX-38 rétablir depuis l’historique : retour à l’historique, la date redevient un appel manquant', async () => {
    await close('2026-11-18', 'cancelled');
    const router = await renderRouter(routes, { initialUrl: '/historique' });
    await fireEvent.press(
      await screen.findByRole('button', { name: closedRow('cancelled', 'Poussins', 'Mer. 18/11') }),
    );
    expect(await screen.findByRole('header', { name: 'Poussins' })).toBeTruthy();
    expect(screen.getByText(c.messages.cancelled)).toBeTruthy();
    expect(screen.getByText(h.closedStates.cancelled)).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    await waitFor(() => expect(router.getPathname()).toBe('/historique'));
    expect(await sessionAt('2026-11-18')).toEqual([]);
    await waitFor(() => expect(shownRows()).toContain(missing('Poussins', 'Mer. 18/11')));
    expect(screen.queryByText(labels.errors.NOT_FOUND)).toBeNull();
  });

  it('EX-38 séance non planifiée ouverte directement : rétablie, puis l’historique', async () => {
    const id = await close('2026-11-11', 'unscheduled');
    const router = await renderRouter(routes, { initialUrl: `/seances/${id}` });
    expect(await screen.findByText(c.messages.unscheduled)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: c.restore }));
    await waitFor(() => expect(router.getPathname()).toBe('/historique'));
    expect(await sessionAt('2026-11-11')).toEqual([]);
    expect(await screen.findByRole('header', { name: h.title })).toBeTruthy();
  });

  it('EX-38 rechargement fini avant la fin de l’écriture : retour, jamais « Cet élément n’existe plus. »', async () => {
    const id = await close('2026-11-11', 'unscheduled');
    const real = db;
    // Une autre modification recharge l'écran pendant que la réponse de l'écriture tarde.
    mockDb = new Proxy(real, {
      get: (target, key) =>
        key === 'transaction'
          ? async (fn: Parameters<Db['transaction']>[0]) => {
              const result = await target.transaction(fn);
              notifyDataChanged();
              await new Promise((resolve) => setTimeout(resolve, 200));
              return result;
            }
          : Reflect.get(target, key),
    });
    const router = await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    await waitFor(() => expect(router.getPathname()).toBe('/historique'));
    expect(screen.queryByText(labels.errors.NOT_FOUND)).toBeNull();
  });

  it('EX-38 saison inactive ou créneau supprimé : bouton « Rétablir » masqué', async () => {
    const [{ id: benjamins } = { id: 0 }] = await db.query<{ id: number }>(
      'SELECT id FROM groups WHERE season_id = ?',
      [s.otherSeasonId],
    );
    const { lastInsertRowId: old } = await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, NULL, '2026-03-04', '18:00', 'cancelled')",
      [s.otherSeasonId],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      old,
      benjamins,
    ]);
    await renderRouter(routes, { initialUrl: `/seances/${old}` });
    expect(await screen.findByRole('header', { name: 'Benjamins' })).toBeTruthy();
    expect(screen.getByText(c.messages.cancelled)).toBeTruthy();
    expect(restoreButton()).toBeNull();
  });

  it('EX-38 refus à l’appui : NOT_FOUND dit puis bouton retiré ; Q16 appel de cette séance en cours (065), bouton gardé', async () => {
    const id = await close('2026-11-18', 'cancelled');
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-18', '17:32', '2026-11-18T17:32:00')",
      [s.seasonId, s.slotId],
    );
    // Brouillon repris (son groupe est actif) : sinon le texte serait celui du 066d.
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?)', [s.groupId]);
    await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    expect(await screen.findByText(labels.draft.sameSession)).toBeTruthy();
    expect(screen.queryByText(labels.errors.DRAFT_IN_PROGRESS)).toBeNull();
    expect(restoreButton()).toBeTruthy();
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute('DELETE FROM slot_groups WHERE slot_id = ?', [s.slotId]);
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expect(restoreButton()).toBeNull();
    expect(await sessionAt('2026-11-18')).toEqual([{ state: 'cancelled' }]);
  });

  // Séance annulée du 18/11 ; brouillon du 18/11 au seul groupe Aînés, lié au créneau puis archivé :
  // plus repris (051) ; Poussins, actif, reste au créneau (sinon NOT_FOUND passerait avant).
  const elderDraft = async () => {
    const id = await close('2026-11-18', 'cancelled');
    const { lastInsertRowId: aines } = await db.execute(
      "INSERT INTO groups (season_id, name, archived_at) VALUES (?, 'Aînés', '2026-11-19')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups VALUES (?, ?)', [s.slotId, aines]);
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-18', '17:32', '2026-11-18T17:32:00')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?)', [aines]);
    await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
  };

  it('EX-14 F-13 Q16 (066d) brouillon de cette séance qui ne peut plus être repris : « seulement abandonné », bouton gardé, rien d’écrit', async () => {
    await elderDraft();
    expect(await screen.findByText(labels.draft.notRecordable)).toBeTruthy();
    expect(screen.queryByText(labels.draft.sameSession)).toBeNull();
    expect(restoreButton()).toBeEnabled();
    expect(await sessionAt('2026-11-18')).toEqual([{ state: 'cancelled' }]);
  });

  it('EX-14 Q16 (066d) brouillon lu d’une autre séance : repli sur « enregistrez-le ou abandonnez-le »', async () => {
    let read = false;
    mockGet = (get) =>
      get().then((d) => {
        read = true;
        return d && { ...d, date: '2026-11-11' };
      });
    await elderDraft();
    expect(await screen.findByText(labels.draft.sameSession)).toBeTruthy();
    await waitFor(() => expect(read).toBe(true));
    await act(async () => {});
    expect(screen.queryByText(labels.draft.notRecordable)).toBeNull();
    expect(await sessionAt('2026-11-18')).toEqual([{ state: 'cancelled' }]);
  });

  it('F-11 Q17 EX-16 report J4-2 : appel manquant d’un créneau commun sous le filtre de chacun de ses groupes ; groupes joints', async () => {
    const { lastInsertRowId: aines } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      aines,
    ]);
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      s.sessionId,
      aines,
    ]);
    await renderRouter(routes, { initialUrl: '/historique' });
    expect((await rows())[0]).toBe(
      labels.rowAccessibility('Aînés et Poussins', h.sessionWhen('Mer. 25/11', 2, 2)),
    );
    await fireEvent.press(screen.getByRole('button', { name: h.allGroups }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Aînés' }));
    expect(await rows()).toContain(missing('Aînés et Poussins', 'Mer. 18/11'));
    await fireEvent.press(screen.getByRole('button', { name: 'Aînés' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Poussins' }));
    expect(await rows()).toContain(missing('Aînés et Poussins', 'Mer. 18/11'));
  });

  it('EX-09 Q17 (066a) créneau nommé : son nom dans l’historique, le détail et « Rétablir la séance »', async () => {
    await close('2026-11-18', 'cancelled');
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await renderRouter(routes, { initialUrl: '/historique' });
    expect((await rows()).slice(0, 2)).toEqual([
      labels.rowAccessibility('Stage de Noël', h.sessionWhen('Mer. 25/11', 2, 2)),
      closedRow('cancelled', 'Stage de Noël', 'Mer. 18/11'),
    ]);
    await fireEvent.press(
      screen.getByRole('button', { name: closedRow('cancelled', 'Stage de Noël', 'Mer. 18/11') }),
    );
    expect(await screen.findByRole('header', { name: 'Stage de Noël' })).toBeTruthy();
    expect(screen.getByRole('button', { name: c.restore })).toBeTruthy();
  });

  it('EX-09 EX-18 Q17 (066a) détail d’une séance enregistrée d’un créneau nommé : son nom', async () => {
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await renderRouter(routes, { initialUrl: `/seances/${s.sessionId}` });
    expect(await screen.findByRole('header', { name: 'Stage de Noël' })).toBeTruthy();
  });

  it('P1 état vide masqué quand seule une séance fermée existe ; son groupe proposé au filtre', async () => {
    await db.execute('DELETE FROM sessions');
    await db.execute('UPDATE seasons SET is_active = 0');
    await close('2026-11-18', 'cancelled');
    await renderRouter(routes, { initialUrl: '/historique' });
    expect(await rows()).toEqual([closedRow('cancelled', 'Poussins', 'Mer. 18/11')]);
    expect(screen.queryByTestId('history-empty')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: h.allGroups }));
    const name = h.groupOfSeason('Poussins', 'Saison 2026-2027');
    expect(await screen.findByRole('button', { name })).toBeTruthy();
  });
});
