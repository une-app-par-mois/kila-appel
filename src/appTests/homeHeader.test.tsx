// En-tête et ordre de l'accueil (ticket 080, maquettes Accueil, Accueil complet et Accueil avec un
// appel interrompu, décisions du porteur du 2026-12-03) : la date à gauche et le bouton « Urgence »
// à droite sur la même ligne (EX-06, NF-06) ; puis la carte de la séance (ou « Appel en cours »),
// la frise sous « Séances » (EX-35), les appels manquants, les alertes et le bandeau de sauvegarde.
// Jeu fictif : Poussins le mercredi 17:30 (90 min) ; horloge au mercredi 18/11/2026 18:00.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import type { LocalNow } from '@/domain/occurrences';
import { RollCallEntry } from '@/ui/RollCallEntry';
import { SessionStrip } from '@/ui/SessionStrip';

let mockDb: Db | null = null;
let mockWindow = { width: 411, height: 800, scale: 1, fontScale: 1 };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  urgence: () => null,
};
const h = labels.home;
const TITLE = 'Mercredi 18 nov.';
const open = () => renderRouter(routes, { initialUrl: '/' });
const urgent = () => screen.findByRole('button', { name: labels.emergency.entry });

// Carte seule, à une heure que le test change (ticket 081, revue : heure invalide au rendu).
let setEntryNow: (now: LocalNow) => void = () => {};
const entryErrors: (string | undefined)[] = [];
const Entry = () => {
  const [now, set] = useState<LocalNow>({ date: '2026-11-18', time: '18:00' });
  setEntryNow = set;
  return (
    <RollCallEntry
      now={now}
      onError={(m) => {
        entryErrors.push(m);
      }}
    />
  );
};

/** Positions des textes dans le rendu, dans l'ordre de lecture ; -1 si absent. */
const positions = (texts: string[]) => {
  const tree = JSON.stringify(screen.toJSON());
  return texts.map((t) => tree.indexOf(JSON.stringify(t)));
};
const expectInOrder = (texts: string[]) => {
  const found = positions(texts);
  expect(found.every((p) => p >= 0)).toBe(true);
  expect([...found].sort((a, b) => a - b)).toEqual(found);
};

describe('Accueil : en-tête et ordre (ticket 080)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    mockWindow = { width: 411, height: 800, scale: 1, fontScale: 1 };
    jest.useFakeTimers({
      advanceTimers: true,
      now: new Date(2026, 10, 18, 18, 0),
    });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-06 NF-06 « Urgence » : lu comme la recherche du contact d’urgence, ouvre /urgence', async () => {
    const router = await open();
    const button = await urgent();
    expect(screen.getByText(h.emergency)).toBeTruthy();
    expect(StyleSheet.flatten(button.props.style).minHeight).toBe(theme.minTouchTarget);
    await fireEvent.press(button);
    expect(router.getPathname()).toBe('/urgence');
  });

  // Ticket 092 (décision du porteur du 2026-12-03, WCAG 2.5.3) : le nom lu commence par le mot
  // affiché, pour que la commande vocale « Appuyer sur Urgence » trouve le bouton.
  it('NF-06 092 « Urgence » : le libellé lu commence par le texte affiché', async () => {
    await open();
    const button = await urgent();
    expect(button.props.accessibilityLabel).toBe('Urgence : rechercher le contact d’un membre');
    expect(button.props.accessibilityLabel.startsWith(h.emergency)).toBe(true);
  });

  it('EX-06 pendant le chargement : « Urgence » déjà dans l’en-tête (la page ne saute pas)', async () => {
    // Lectures qui n'aboutissent jamais : l'accueil reste sur son en-tête de chargement.
    mockDb = { ...db, query: () => new Promise(() => {}) };
    await open();
    expect(await urgent()).toBeTruthy();
    expect(screen.queryByText(labels.alerts.section)).toBeNull();
  });

  it('EX-06 la ligne de recherche pleine largeur n’existe plus : le texte n’est plus affiché', async () => {
    await open();
    await urgent();
    expect(screen.queryByText(labels.emergency.entry)).toBeNull();
  });

  it('CONV-16 « Urgence » : cadre et texte en couleur Marge (jeton), sans icône', async () => {
    await open();
    const button = await urgent();
    expect(StyleSheet.flatten(button.props.style).borderColor).toBe(theme.colors.marge);
    expect(StyleSheet.flatten(screen.getByText(h.emergency).props.style).color).toBe(
      theme.colors.marge,
    );
  });

  it('EX-06 la date et « Urgence » sur la même ligne, la date d’abord', async () => {
    await open();
    await urgent();
    const header = screen.getByTestId('screen-header');
    expect(StyleSheet.flatten(header.props.style).flexDirection).toBe('row');
    expectInOrder([TITLE, h.emergency]);
  });

  it('EX-09 EX-35 EX-17 EX-25 EX-21 ordre : carte de la séance, « Séances », frise, manquants, alertes, bandeau', async () => {
    // Dernière sauvegarde il y a 34 jours : le bandeau s'affiche (EX-21).
    await db.execute("INSERT INTO settings (key, value) VALUES ('last_backup_at', '2026-10-15')");
    await open();
    await screen.findByText(labels.alerts.section);
    await screen.findByText(h.backupBanner(34));
    expectInOrder([
      TITLE,
      h.emergency,
      h.moments.live,
      labels.strip.title,
      h.missing,
      labels.alerts.section,
      h.backupBanner(34),
    ]);
  });

  it('EX-14 EX-35 appel en cours : sa carte en premier, avant « Séances »', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-18', '17:45', '2026-11-18T17:46')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    await open();
    await screen.findByText(labels.draft.title);
    await screen.findByText(labels.strip.title);
    expectInOrder([TITLE, labels.draft.title, labels.strip.title, h.missing]);
  });

  it('EX-35 aucun créneau : « Séances » au-dessus de la carte vide de la frise', async () => {
    await db.execute('DELETE FROM slots');
    await open();
    await screen.findByText(labels.strip.empty);
    expectInOrder([labels.strip.title, labels.strip.empty]);
  });

  it('EX-35 frise illisible : ni frise ni « Séances »', async () => {
    mockDb = {
      ...db,
      query: async (sql, params) => {
        if (sql.includes('s.date >= ? AND s.date <= ?')) throw new Error('lecture');
        return db.query(sql, params);
      },
    };
    await open();
    await screen.findByText(labels.common.loadFailed);
    expect(screen.queryByText(labels.strip.title)).toBeNull();
  });

  // NF-05 NF-06 : Jest ne mesure pas le texte ; seuls les réglages qui permettent à la date de passer
  // à la ligne et au bouton de garder sa largeur sont lus. Le rendu réel se vérifie sur l'émulateur.
  it.each([
    [320, 1],
    [411, 2],
  ])(
    'NF-05 NF-06 à %i dp, texte à %f : réglages de mise en page (date flex 1 sans limite de lignes, bouton non rétréci, une ligne)',
    async (width, fontScale) => {
      mockWindow = { width, height: 800, scale: 1, fontScale };
      await open();
      const button = await urgent();
      const title = StyleSheet.flatten(screen.getByRole('header', { name: TITLE }).props.style);
      expect(title.flex).toBe(1);
      expect(screen.getByRole('header', { name: TITLE }).props.numberOfLines).toBeUndefined();
      expect(StyleSheet.flatten(button.props.style).flexShrink).toBe(0);
      expect(screen.getByText(h.emergency).props.numberOfLines).toBe(1);
    },
  );

  // Ticket 081 (revue) : le moment de la carte vient du hook, avec l'heure qui a lu la séance.
  it('EX-09 pendant la relecture d’une nouvelle minute : le titre de la séance lue, puis le nouveau', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 18, 59, 50));
    await open();
    expect(await screen.findByText(h.moments.live)).toBeTruthy();
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    // Même base (les lectures en cours restent montées), lectures retenues jusqu'à `release`.
    const query = db.query.bind(db);
    db.query = (...a: Parameters<Db['query']>) => gate.then(() => query(...a)) as never;
    await act(async () => jest.advanceTimersByTime(15_000));
    expect(screen.getByText(h.moments.live)).toBeTruthy();
    expect(screen.queryByText(h.moments.ended)).toBeNull();
    await act(async () => release());
    expect(await screen.findByText(h.moments.ended)).toBeTruthy();
  });

  it('EX-09 RM-04 heure invalide : le message d’échec de lecture, sans planter', async () => {
    entryErrors.length = 0;
    await renderRouter({ _layout: routes._layout, index: Entry }, { initialUrl: '/' });
    expect(await screen.findByText(h.moments.live)).toBeTruthy();
    await act(async () => setEntryNow({ date: '2026-11-18', time: '25:00' }));
    await waitFor(() => expect(entryErrors.at(-1)).toBe(labels.common.loadFailed));
  });
});

describe('Frise : titre « Séances » (ticket 080, EX-35)', () => {
  const render = (strip: Parameters<typeof SessionStrip>[0]['strip']) =>
    renderRouter(
      { index: () => <SessionStrip strip={strip} today="2026-11-18" /> },
      { initialUrl: '/' },
    );

  it('EX-35 sans saison active : ni frise ni « Séances »', async () => {
    await render({ date: '2026-11-18', empty: 'noSeason', items: [] });
    expect(screen.queryByText(labels.strip.title)).toBeNull();
  });

  it('EX-35 aucune pastille dans la période : ni frise ni « Séances »', async () => {
    await render({ date: '2026-11-18', empty: null, items: [] });
    expect(screen.queryByText(labels.strip.title)).toBeNull();
  });

  it('EX-35 « Séances » est un titre de section (lecteur d’écran)', async () => {
    await render({ date: '2026-11-18', empty: 'noSlot', items: [] });
    expect(await screen.findByRole('header', { name: labels.strip.title })).toBeTruthy();
  });
});
