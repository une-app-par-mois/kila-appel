// Annuler une séance d'un jour à venir depuis la préparation (ticket 062, EX-38, EX-36, NF-06),
// sur node:sqlite et le jeu fictif : créneau du mercredi 17:30, groupe Poussins, membres Alix
// Exemple et Sam Fictif. Horloge simulée au mercredi 11/11/2026 18:00 : la séance du 18/11 est
// à venir (J+7, dernière pastille de la frise).
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import CancelSession from '@/app/seances/annuler';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: RootStack,
  ...tabRoutes,
  appel: RollCall,
  'seances/annuler': CancelSession,
  'seances/[id]': () => null,
};
const t = labels.rollCall;
const p = t.prepare;
const c = labels.cancelSession;
const st = labels.strip.states;
const DATE = '2026-11-18';
const button = (name: string) => screen.findByRole('button', { name });
const row = (name: string, status: string) => button(t.row(name, status));
/** Pastille du mercredi 18 novembre à 17:30, Poussins. */
const pill = (state: string) =>
  labels.strip.pill('Mercredi', 18, 'novembre', '17:30', 'Poussins', state);

describe('Annuler une séance à venir depuis la préparation (ticket 062)', () => {
  let db: Db;
  let s: Seeded;
  const repo = () => sessionStatesRepo(db, { date: '2026-11-11', time: '18:00' });
  const stateOf = async () =>
    (
      await db.query<{ state: string }>(
        'SELECT state FROM sessions WHERE slot_id = ? AND date = ?',
        [s.slotId, DATE],
      )
    )[0]?.state ?? null;
  /** Accueil, puis la préparation par-dessus (comme depuis la pastille « À venir »). */
  const openPreparation = async (date = DATE) => {
    const router = await renderRouter(routes, { initialUrl: '/' });
    await act(async () => appRouter.push(`/appel?creneau=${s.slotId}&date=${date}`));
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
    return router;
  };
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 11, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-38 NF-06 séance à venir : « Annuler la séance », secondaire, 44 pt, ouvre « Que s’est-il passé ? » avec créneau et date', async () => {
    const router = await openPreparation();
    const cancel = screen.getByRole('button', { name: p.cancel });
    expect(StyleSheet.flatten(cancel.props.style).minHeight).toBeGreaterThanOrEqual(
      theme.minTouchTarget,
    );
    await fireEvent.press(cancel);
    expect(router.getPathname()).toBe('/seances/annuler');
    expect(router.getSearchParams()).toMatchObject({ creneau: String(s.slotId), date: DATE });
    expect(await screen.findByRole('header', { name: c.title })).toBeTruthy();
    expect(screen.getByText(c.subtitle('Poussins', 'Mer.', '18/11/2026', '17:30'))).toBeTruthy();
  });

  it('EX-38 « La séance a été annulée » : retour à l’accueil, pastille « Annulée »', async () => {
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await button(pill(st.cancelled))).toBeTruthy();
    expect(await stateOf()).toBe('cancelled');
    // Un seul accueil dans la pile : le retour du système ne rouvre pas un second accueil.
    expect(appRouter.canGoBack()).toBe(false);
  });

  it('EX-36 EX-38 « Enregistrer la préparation » : retour à l’accueil, un seul accueil dans la pile', async () => {
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.save }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf()).toBe('prepared');
    expect(appRouter.canGoBack()).toBe(false);
  });

  it('EX-38 double appui sur « Annuler la séance » : un seul écran « Que s’est-il passé ? »', async () => {
    const router = await openPreparation();
    const cancel = screen.getByRole('button', { name: p.cancel });
    await act(async () => {
      fireEvent.press(cancel);
      fireEvent.press(cancel);
    });
    await fireEvent.press(await button(c.keep));
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await row('Alix Exemple', p.expected)).toBeTruthy();
  });

  it('EX-38 « La séance n’était pas prévue » : retour à l’accueil, pastille « Non planifiée »', async () => {
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.unscheduled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await button(pill(st.unscheduled))).toBeTruthy();
    expect(await stateOf()).toBe('unscheduled');
  });

  it('EX-38 « Garder la séance » : retour à la préparation, statuts non enregistrés gardés, rien d’écrit', async () => {
    const router = await openPreparation();
    await fireEvent.press(await row('Sam Fictif', p.expected));
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.keep));
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await row('Sam Fictif', labels.statuses.excused)).toBeTruthy();
    expect(await stateOf()).toBeNull();
    // Séance relue ouverte : les deux boutons reviennent, l'écran n'est jamais bloqué.
    const enabled = (name: string) =>
      expect(screen.getByRole('button', { name }).props.accessibilityState.disabled).toBe(false);
    await waitFor(() => enabled(p.cancel));
    enabled(p.save);
  });

  it('EX-38 EX-36 préparation annulée, rétablie puis rouverte : elle revient intacte', async () => {
    await repo().prepare(s.slotId, DATE, [{ memberId: s.otherMemberId, status: 'excused' }]);
    const router = await openPreparation();
    expect(await row('Sam Fictif', labels.statuses.excused)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    await repo().restore(s.slotId, DATE);
    await act(async () => notifyDataChanged());
    expect(await button(pill(st.prepared))).toBeTruthy();
    await act(async () => appRouter.push(`/appel?creneau=${s.slotId}&date=${DATE}`));
    expect(await row('Sam Fictif', labels.statuses.excused)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.row('Alix Exemple', p.expected) })).toBeTruthy();
  });

  it('EX-38 EX-14 brouillon d’un autre appel : bouton affiché, l’annulation passe', async () => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, '2026-11-11', '17:40', '2026-11-11T17:40:00'],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf()).toBe('cancelled');
  });

  /**
   * Séance préparée, puis lectures de ses présences (table `attendances`, identifiant de la séance
   * en paramètre) en échec une fois armées : la liste de l'appel reste lisible.
   */
  const failingAttendances = async () => {
    await repo().prepare(s.slotId, DATE, [{ memberId: s.otherMemberId, status: 'excused' }]);
    const rows = await db.query<{ id: number }>(
      'SELECT id FROM sessions WHERE slot_id = ? AND date = ?',
      [s.slotId, DATE],
    );
    const id = rows[0]?.id ?? 0;
    expect(id).toBeGreaterThan(0);
    const armed = { on: false };
    mockDb = {
      ...db,
      query: async (sql, params) => {
        if (armed.on && /\battendances\b/.test(sql) && params?.includes(id))
          throw new Error('lecture');
        return db.query(sql, params);
      },
    };
    return armed;
  };

  it('EX-38 relecture de la séance en échec : erreur affichée, « Annuler la séance » caché', async () => {
    const armed = await failingAttendances();
    await openPreparation();
    armed.on = true;
    await act(async () => notifyDataChanged());
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: p.cancel })).toBeNull();
  });

  it('EX-38 relecture en échec après « La séance a été annulée » : retour à l’accueil, pas d’écran mort', async () => {
    const armed = await failingAttendances();
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    armed.on = true;
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf()).toBe('cancelled');
  });

  it('EX-38 Q3 séance du jour avant l’heure : même bouton, l’annulation passe', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 17, 0));
    const router = await openPreparation();
    await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
    await fireEvent.press(await button(c.cancelled));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await stateOf()).toBe('cancelled');
  });
});
