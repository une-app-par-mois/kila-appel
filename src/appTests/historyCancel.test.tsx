// Historique : « Annuler » sur un appel manquant (ticket 057b, EX-38, Q5, EX-14), sur une vraie base
// node:sqlite et le jeu fictif : créneau du mercredi 17:30, groupe Poussins, séance du 25/11
// enregistrée. Horloge figée au vendredi 27/11/2026 10:00 : appels manquants des 18/11, 11/11, 04/11.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import SessionDetail from '@/app/seances/[id]';
import CancelSession from '@/app/seances/annuler';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: RootStack,
  ...tabRoutes,
  appel: RollCall,
  'seances/[id]': SessionDetail,
  'seances/annuler': CancelSession,
};
const h = labels.history;
const home = labels.home;
const cancelOf = (day: number) => home.cancelRow('Poussins', 'Mercredi', day, 'nov.', '17:30');
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const open = () => renderRouter(routes, { initialUrl: '/historique' });

describe('Historique : « Annuler » sur un appel manquant (ticket 057b)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  /** Appel en cours du créneau Poussins à cette date. */
  const startDraft = async (slotId: number | null, date: string) => {
    await db.execute(
      'INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)',
      [s.seasonId, slotId, date, '17:30', `${date}T17:31`],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
  };

  it('EX-38 Q5 NF-06 « Annuler » sur chaque appel manquant, lu avec groupe, date et heure', async () => {
    await open();
    expect(await button(cancelOf(18))).toBeTruthy();
    expect(screen.getByRole('button', { name: cancelOf(11) })).toBeTruthy();
    expect(screen.getByRole('button', { name: cancelOf(4) })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Annuler, / })).toHaveLength(3);
    expect(screen.getAllByText(home.cancel)).toHaveLength(3);
  });

  it('EX-38 l’appui sur « Annuler » ouvre « Que s’est-il passé ? » pour ce créneau et cette date', async () => {
    const router = await open();
    await fireEvent.press(await button(cancelOf(11)));
    expect(router.getPathname()).toBe('/seances/annuler');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-11',
    });
    expect(await screen.findByRole('header', { name: labels.cancelSession.title })).toBeTruthy();
  });

  it('EX-17 l’appui sur le reste de la ligne ouvre toujours l’appel', async () => {
    const router = await open();
    await fireEvent.press(await button(/^Appel manquant · Poussins, Mer\. 11\/11/));
    expect(router.getPathname()).toBe('/appel');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-11',
    });
  });

  it('EX-14 appel en cours de cette séance : pas de « Annuler » sur sa ligne, les autres oui', async () => {
    await startDraft(s.slotId, '2026-11-11');
    await open();
    expect(await button(cancelOf(18))).toBeTruthy();
    expect(screen.getByRole('button', { name: cancelOf(4) })).toBeTruthy();
    expect(screen.queryByRole('button', { name: cancelOf(11) })).toBeNull();
  });

  it('EX-14 appel en cours sans créneau : ne cache aucun « Annuler »', async () => {
    await startDraft(null, '2026-11-11');
    await open();
    expect(await button(cancelOf(11))).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Annuler, / })).toHaveLength(3);
  });

  it('maquette pas de chevron sur une ligne d’appel manquant ; la séance enregistrée garde le sien', async () => {
    await open();
    expect(await button(cancelOf(18))).toBeTruthy();
    expect(screen.queryAllByTestId('history-row-chevron')).toHaveLength(1);
  });

  it('maquette accueil : pas de chevron sur les lignes d’appel manquant', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(await button(cancelOf(18))).toBeTruthy();
    expect(screen.getAllByTestId('missing-call').length).toBeGreaterThan(0);
    expect(screen.queryAllByTestId('missing-call-chevron')).toHaveLength(0);
  });

  it('EX-38 après l’annulation, retour à l’historique et ligne « Annulée · Poussins »', async () => {
    const router = await open();
    await fireEvent.press(await button(cancelOf(18)));
    await fireEvent.press(await button(labels.cancelSession.cancelled));
    expect(
      await button(
        labels.rowAccessibility(h.closedRow(h.closedStates.cancelled, 'Poussins'), 'Mer. 18/11'),
      ),
    ).toBeTruthy();
    expect(router.getPathname()).toBe('/historique');
    expect(screen.queryByRole('button', { name: cancelOf(18) })).toBeNull();
  });
});
