// Onglets et accueil (ticket 012, EX-06, EX-09, EX-14, EX-17), sur une vraie base node:sqlite et le
// jeu fictif : créneau du mercredi 17:30–19:00 au Gymnase, groupe Poussins, deux membres, séance
// du 25/11 enregistrée. Horloge figée au mercredi 18/11/2026 18:00, pendant la séance.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import FreeRollCall from '@/app/appel-libre';
import Emergency from '@/app/urgence';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'appel-libre': FreeRollCall,
  urgence: Emergency,
  'seances/[id]': () => null,
};
const open = (initialUrl = '/') => renderRouter(routes, { initialUrl });
const h = labels.home;
const tab = labels.tabs;
const button = (name: string | RegExp) => screen.findByRole('button', { name });

describe('Onglets et accueil (ticket 012)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-09 accueil : date du jour, séance du moment, « Faire l’appel » l’ouvre', async () => {
    const router = await open();
    expect(await screen.findByRole('header', { name: 'Mercredi 18 nov.' })).toBeTruthy();
    expect(screen.getByText(h.moments.live)).toBeTruthy();
    expect(await screen.findByText(h.session('17:30', '19:00', 'Gymnase', 2))).toBeTruthy();
    await fireEvent.press(await button(h.start));
    expect(router.getPathname()).toBe('/appel');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-18',
    });
  });

  it('EX-09 EX-18 séance du moment enregistrée : « Appel enregistré », « Voir la séance » l’ouvre', async () => {
    jest.setSystemTime(new Date(2026, 10, 25, 18, 0));
    const [recorded] = await db.query<{ id: number }>(
      "SELECT id FROM sessions WHERE slot_id = ? AND date = '2026-11-25'",
      [s.slotId],
    );
    const router = await open();
    expect(await screen.findAllByText(h.moments.recorded)).toHaveLength(1);
    expect(screen.queryByText(h.now)).toBeNull();
    expect(screen.queryByRole('button', { name: h.start })).toBeNull();
    expect(screen.queryByRole('button', { name: h.cancel })).toBeNull();
    // Ticket 081b : toujours au moins un bouton ; il ouvre le détail de cette séance-là.
    await fireEvent.press(await button(h.viewSession));
    expect(router.getPathname()).toBe(`/seances/${recorded?.id}`);
  });

  it('EX-09 EX-39 sans séance à proposer : « Nouvel appel » dans la carte, comme l’onglet', async () => {
    await db.execute("UPDATE slots SET schedule_from = '2026-12-01'");
    const router = await open();
    expect(await screen.findByText(labels.rollCall.noSession)).toBeTruthy();
    expect(screen.getByText(h.now)).toBeTruthy();
    const card = within(screen.getByTestId('now-actions'));
    await fireEvent.press(card.getByRole('button', { name: tab.newRollCall }));
    expect(router.getPathname()).toBe('/appel-libre');
  });

  // Ticket 081 : titre selon le moment, aux bornes (fin = début + durée), et les boutons.
  it.each([
    ['18/11 17:29', h.moments.later, h.prepare, 18, 17, 29],
    ['18/11 17:30', h.moments.live, h.start, 18, 17, 30],
    ['18/11 18:59', h.moments.live, h.start, 18, 18, 59],
    ['18/11 19:00', h.moments.ended, h.start, 18, 19, 0],
    ['19/11 10:00', h.endedOn('Mercredi 18 nov.'), h.start, 19, 10, 0],
  ])(
    'EX-09 EX-36 EX-38 carte le %s : « %s », « Annuler » et « %s »',
    async (_, title, action, day, hh, mm) => {
      jest.setSystemTime(new Date(2026, 10, day, hh, mm));
      const router = await open();
      expect(await screen.findByText(title)).toBeTruthy();
      expect(screen.queryByText(h.now)).toBeNull();
      // « Annuler » ouvre « Que s'est-il passé ? » (cancelSession.test.tsx).
      expect(await button(h.cancel)).toBeTruthy();
      await fireEvent.press(await button(action));
      expect(router.getPathname()).toBe('/appel');
      expect(router.getSearchParams()).toMatchObject({
        creneau: String(s.slotId),
        date: '2026-11-18',
      });
    },
  );

  it('EX-38 Q5 appel manquant : « Annuler » sur la ligne, nommant la séance', async () => {
    await open();
    expect(await button(h.cancelRow('Poussins', 'Mercredi', 11, 'nov.', '17:30'))).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Annuler, Poussins/ })).toHaveLength(5);
  });

  it('NF-06 deux séances du même groupe le même jour : « Annuler » de ligne nommé avec l’heure', async () => {
    const later = (
      await db.execute(
        "INSERT INTO slots (season_id, weekday, start_time, duration_min, place, schedule_from) VALUES (?, 3, '19:30', 60, 'Salle', '2026-11-11')",
        [s.seasonId],
      )
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      later,
      s.groupId,
    ]);
    await open();
    expect(await button(h.cancelRow('Poussins', 'Mercredi', 11, 'nov.', '17:30'))).toBeTruthy();
    expect(await button(h.cancelRow('Poussins', 'Mercredi', 11, 'nov.', '19:30'))).toBeTruthy();
  });

  it('EX-14 appel manquant dont l’appel est en cours : pas de « Annuler » sur sa ligne', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-11', '17:30', '2026-11-18T17:31')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    await open();
    expect(await screen.findByText(labels.draft.title)).toBeTruthy();
    expect(await button(h.cancelRow('Poussins', 'Mercredi', 14, 'oct.', '17:30'))).toBeTruthy();
    expect(
      screen.queryByRole('button', {
        name: h.cancelRow('Poussins', 'Mercredi', 11, 'nov.', '17:30'),
      }),
    ).toBeNull();
  });

  it('EX-17 appels manquants : les 5 plus récents, puis « et N autres » ; un appui ouvre l’appel', async () => {
    const router = await open();
    expect(await screen.findByText(h.missing)).toBeTruthy();
    // Mercredis du 02/09 au 11/11 sans séance : 11 ; le 18/11 est en cours, pas manquant.
    const rows = await screen.findAllByTestId('missing-call');
    expect(rows).toHaveLength(5);
    expect(screen.getByText(h.missingRow('Mercredi', 11, 'nov.', '17:30'))).toBeTruthy();
    expect(screen.getByText(h.missingRow('Mercredi', 14, 'oct.', '17:30'))).toBeTruthy();
    expect(screen.queryByText(h.missingRow('Mercredi', 7, 'oct.', '17:30'))).toBeNull();
    expect(screen.getByText(h.more(6))).toBeTruthy();
    // L'appui sur la ligne, hors de « Annuler » (ticket 056), ouvre l'appel.
    await fireEvent.press(await button(/^Poussins, Mercredi 11 nov\./));
    expect(router.getPathname()).toBe('/appel');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-11',
    });
  });

  it('EX-09 EX-17 séance du moment finie sans appel : sous « Terminée », pas en double dans les manquants', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 19, 30));
    await open();
    expect(await screen.findByText(h.start)).toBeTruthy();
    expect(await screen.findAllByTestId('missing-call')).toHaveLength(5);
    expect(screen.queryByText(h.missingRow('Mercredi', 18, 'nov.', '17:30'))).toBeNull();
    expect(screen.getByText(h.missingRow('Mercredi', 11, 'nov.', '17:30'))).toBeTruthy();
    expect(screen.getByText(h.more(6))).toBeTruthy();
  });

  it('EX-09 EX-17 Q17 créneau commun nommé : son nom sur la carte de la séance et les appels manquants', async () => {
    const elders = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      elders,
    ]);
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await open();
    expect(
      await button(h.cancelRow('Stage de Noël', 'Mercredi', 11, 'nov.', '17:30')),
    ).toBeTruthy();
    // La carte de la séance et les cinq appels manquants affichés.
    expect(screen.getAllByText('Stage de Noël')).toHaveLength(6);
    expect(screen.queryByText('Aînés et Poussins')).toBeNull();
  });

  it('F-11 Q17 créneau commun sans nom : ses groupes actifs joints, dans l’ordre de l’appel', async () => {
    const elders = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      elders,
    ]);
    await open();
    expect(
      await button(h.cancelRow('Aînés et Poussins', 'Mercredi', 11, 'nov.', '17:30')),
    ).toBeTruthy();
    expect(screen.getAllByText('Aînés et Poussins')).toHaveLength(6);
  });

  it('EX-17 sans appel manquant : pas de section', async () => {
    await db.execute("UPDATE slots SET schedule_from = '2026-11-18'");
    await open();
    expect(await screen.findByText(h.moments.live)).toBeTruthy();
    expect(screen.queryByText(h.missing)).toBeNull();
  });

  it('EX-06 la recherche d’un contact d’urgence s’ouvre depuis l’accueil', async () => {
    const router = await open();
    await fireEvent.press(await button(labels.emergency.entry));
    expect(router.getPathname()).toBe('/urgence');
  });

  it('EX-09 EX-16 EX-27 onglets : Accueil, Stats, Nouvel appel au centre, Historique, Paramètres', async () => {
    const router = await open();
    expect(await button(tab.home)).toBeTruthy();
    const bar = screen.getByLabelText(tab.label);
    expect(
      within(bar)
        .getAllByRole('button')
        .map((b) => b.props.accessibilityLabel),
    ).toEqual([tab.home, tab.stats, tab.newRollCall, tab.history, tab.settings]);
    // Cinq places (décision du porteur du 2026-11-27) : Stats (ticket 024) à la place gardée, le
    // rond au centre.
    const places = bar.children.filter((c) => typeof c !== 'string');
    expect(places).toHaveLength(5);
    expect(within(places[2] as never).getByText(tab.newRollCall)).toBeTruthy();
    // Identifiant visé par les parcours Maestro (ticket 086) : la carte de l'accueil sans séance a
    // aussi un bouton « Nouvel appel » (ticket 081b).
    expect(within(bar).getByTestId('tab-new-roll-call').props.accessibilityLabel).toBe(
      tab.newRollCall,
    );
    await fireEvent.press(screen.getByRole('button', { name: tab.stats }));
    expect(router.getPathname()).toBe('/stats');
    await fireEvent.press(screen.getByRole('button', { name: tab.history }));
    expect(router.getPathname()).toBe('/historique');
    await fireEvent.press(screen.getByRole('button', { name: tab.settings }));
    expect(router.getPathname()).toBe('/parametres');
    expect(await screen.findByText(labels.settings.organisation)).toBeTruthy();
    expect(screen.queryByRole('button', { name: labels.emergency.entry })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: tab.home }));
    expect(router.getPathname()).toBe('/');
  });

  it('EX-09 « Nouvel appel » ouvre la séance proposée', async () => {
    const router = await open();
    await screen.findByText(h.start);
    await fireEvent.press(await button(tab.newRollCall));
    expect(router.getPathname()).toBe('/appel');
    expect(router.getSearchParams()).toMatchObject({
      creneau: String(s.slotId),
      date: '2026-11-18',
    });
  });

  it('EX-39 « Nouvel appel » sans séance à faire : l’appel sans créneau', async () => {
    jest.setSystemTime(new Date(2026, 10, 25, 18, 0));
    const router = await open();
    await screen.findByText(h.moments.recorded);
    await fireEvent.press(await button(tab.newRollCall));
    expect(router.getPathname()).toBe('/appel-libre');
  });

  it('EX-14 « Nouvel appel » reprend l’appel en cours ; la carte remplace celle de la séance', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, NULL, '2026-11-17', '18:00', '2026-11-17T18:01')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await open();
    expect(await screen.findByText(labels.draft.title)).toBeTruthy();
    expect(screen.queryByText(h.now)).toBeNull();
    await fireEvent.press(await button(tab.newRollCall));
    expect(router.getPathname()).toBe('/appel');
    expect(router.getSearchParams()).toMatchObject({
      groupe: String(s.groupId),
      date: '2026-11-17',
    });
  });
});
