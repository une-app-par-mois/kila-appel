// Rangées de boutons de l'accueil sur un écran étroit (ticket 074, NF-05, NF-06, charte §7) : sous
// un seuil (largeur de la colonne divisée par la taille de texte), « Annuler » et « Faire l'appel »,
// ou « Abandonner » et « Reprendre l'appel », passent l'un sous l'autre en pleine largeur ; au-dessus,
// un tiers et deux tiers côte à côte, comme la maquette. Jest ne calcule pas la mise en page : on
// simule `useWindowDimensions` et on lit la direction de la rangée et les parts des boutons.
// Les parts un tiers, deux tiers (EX-38) étaient testées dans home.test.tsx avec la fenêtre par
// défaut de Jest (texte agrandi deux fois) : elles le sont ici, à 390 et 411 dp.
// Jeu fictif : créneau du mercredi 17:30 au Gymnase, groupe Poussins ; horloge au 18/11/2026 18:00.
import { Stack } from 'expo-router';
import { renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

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
};
const h = labels.home;
const d = labels.draft;

/** Direction de la rangée, puis libellé et part de chaque bouton, dans l'ordre de lecture. */
const layout = async (rowId: string) => {
  const row = await screen.findByTestId(rowId);
  const buttons = within(row).getAllByRole('button');
  return {
    direction: StyleSheet.flatten(row.props.style).flexDirection,
    labels: buttons.map((b) => within(b).getByText(/.+/).props.children),
    flex: buttons.map((b) => StyleSheet.flatten(b.props.style).flex),
  };
};

const expectStacked = async (rowId: string, first: string, second: string) =>
  expect(await layout(rowId)).toEqual({
    direction: 'column',
    labels: [first, second],
    flex: [undefined, undefined],
  });
const expectSideBySide = async (rowId: string, first: string, second: string) =>
  expect(await layout(rowId)).toEqual({
    direction: 'row',
    labels: [first, second],
    flex: [1, 2],
  });

describe('Accueil sur un écran étroit (ticket 074)', () => {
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

  const at = (width: number, fontScale: number) => {
    mockWindow = { width, height: 800, scale: 1, fontScale };
    return renderRouter(routes, { initialUrl: '/' });
  };
  const now = (stacked: boolean) =>
    (stacked ? expectStacked : expectSideBySide)('now-actions', h.cancel, h.start);

  it('NF-06 carte « Maintenant » à 320 dp, texte normal : boutons empilés, « Annuler » d’abord', async () => {
    await at(320, 1);
    await now(true);
  });

  it('EX-38 NF-05 carte « Maintenant » à 411 dp, texte normal : un tiers et deux tiers (maquette)', async () => {
    await at(411, 1);
    await now(false);
  });

  it('NF-05 carte « Maintenant » à 390 dp, texte normal : côte à côte (largeur de la maquette)', async () => {
    await at(390, 1);
    await now(false);
  });

  it('NF-06 carte « Maintenant » à 411 dp, texte agrandi deux fois : boutons empilés', async () => {
    await at(411, 2);
    await now(true);
  });

  it('NF-06 texte réduit sous 1 : le seuil reste celui du texte normal (320 dp empilés)', async () => {
    await at(320, 0.85);
    await now(true);
  });

  it('NF-05 tablette : la colonne de contenu limitée (charte §6) compte, pas la fenêtre', async () => {
    await at(1000, 2);
    await now(true);
  });

  describe('carte « Appel en cours »', () => {
    beforeEach(async () => {
      await db.execute(
        "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-18', '17:45', '2026-11-18T17:46')",
        [s.seasonId, s.slotId],
      );
      await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
        s.groupId,
      ]);
    });
    const draft = (stacked: boolean) =>
      (stacked ? expectStacked : expectSideBySide)('draft-actions', d.abandon, d.resume);

    it('NF-06 à 411 dp, texte normal : « Abandonner » ne tient pas dans un tiers, empilés', async () => {
      await at(411, 1);
      await draft(true);
    });

    it('NF-05 à 480 dp, texte normal : un tiers et deux tiers (maquette)', async () => {
      await at(480, 1);
      await draft(false);
    });
  });
});
