// Textes coupés au milieu d'un mot (ticket 076, NF-05, NF-06, décisions du porteur du 2026-12-02).
// (a) Libellé d'un onglet : la boîte de son onglet plus 4 dp de débord du côté d'un voisin (jamais
// vers le bord de l'écran), une ligne ; en grande taille de texte, il grandit sans toucher ses
// voisins ; jamais sous 12 pt, même avec un texte réduit (charte §4). « Nouvel appel » prend le même
// débord, sans limite de lignes : une ligne à 390 dp (maquette), deux lignes entre ses mots plus
// étroit. `adjustsFontSizeToFit` n'est pas employé : avec React Native 0.88, `minimumFontScale` est
// ignoré et le texte descend jusqu'à 4 pt (vu sur l'émulateur). (b) Nom d'une pastille de la frise :
// 8 dp de débord à droite seulement, aligné à gauche sur la date et l'état (maquette).
// Jest ne calcule pas la mise en page : on simule `useWindowDimensions`, on lit les props et les
// styles, et on refait la géométrie de la barre avec les mots mesurés sur la police. Que le mot
// tienne vraiment se vérifie sur l'émulateur (fiche 076).
// Jeu fictif : groupe renommé « Benjamins », horloge au mercredi 18/11/2026 18:00.
import { Stack } from 'expo-router';
import { renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { seed } from '@/__fixtures__/seed';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { TABS } from '@/ui/TabBar';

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
const t = labels.tabs;
const s = theme.spacing;
/** Avance des glyphes en Plex Sans 600 12 pt, sans crénage, dans l'ordre de la barre (dp). */
const BAR = [
  { name: t.home, measured: 40.97 },
  { name: t.stats, measured: 29.0 },
  { name: t.newRollCall, measured: 73.12, lines: [39.0, 31.3] },
  { name: t.history, measured: 58.15 },
  { name: t.settings, measured: 65.06 },
];
const WINDOWS = [
  [320, 1],
  [320, 1.3],
  [320, 0.85],
  [360, 1],
  [360, 1.09],
  [390, 1],
  [411, 1],
  [411, 2],
] as const;

describe('Textes coupés sur un écran étroit (ticket 076)', () => {
  let db: Db;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    await db.execute("UPDATE groups SET name = 'Benjamins'");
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

  it.each(WINDOWS)(
    'NF-06 onglets à %i dp, texte à %f : une ligne, jamais sous 12 pt, voisins sans contact',
    async (width, fontScale) => {
      await at(width, fontScale);
      const bar = await screen.findByLabelText(t.label);
      const tabWidth = width / 5;
      const spans = BAR.map(({ name, measured, lines }, i) => {
        const label = within(bar).getByText(name);
        // Le débord ne prend aucun appui : les zones de toucher restent celles des onglets.
        expect(label.props.pointerEvents).toBe('none');
        const tab = within(bar).getByRole('button', { name });
        expect(StyleSheet.flatten(tab.props.style).flex).toBe(1);
        const style = StyleSheet.flatten(label.props.style);
        expect(style.textAlign).toBe('center');
        expect(style.alignSelf).toBe('stretch');
        // Taille rendue : la taille du style, grandie par le texte du système jusqu'au plafond.
        const multiplier = label.props.maxFontSizeMultiplier ?? Number.POSITIVE_INFINITY;
        const size = style.fontSize * Math.min(fontScale, multiplier);
        expect(size).toBeGreaterThanOrEqual(theme.minTextSize - 1e-9);
        // Boîte : l'onglet, sans sa marge intérieure de 4 dp, élargi par les marges négatives.
        const left = i * tabWidth + s + (style.marginLeft ?? style.marginHorizontal ?? 0);
        const right = (i + 1) * tabWidth - s - (style.marginRight ?? style.marginHorizontal ?? 0);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
        const k = size / theme.minTextSize;
        let wide = measured * k;
        if (lines) {
          expect(label.props.numberOfLines).toBeUndefined();
          if (wide > right - left) wide = Math.max(...lines) * k;
        } else {
          expect(label.props.numberOfLines).toBe(1);
        }
        expect(wide).toBeLessThanOrEqual(right - left);
        const center = (left + right) / 2;
        return [center - wide / 2, center + wide / 2] as const;
      });
      for (let i = 1; i < spans.length; i += 1) {
        expect((spans[i]?.[0] ?? 0) - (spans[i - 1]?.[1] ?? 0)).toBeGreaterThan(0);
      }
    },
  );

  it('NF-06 marges : 4 dp de débord du côté d’un voisin, aucun vers le bord de l’écran', async () => {
    await at(320, 1);
    const bar = await screen.findByLabelText(t.label);
    const margins = BAR.map(({ name }) => {
      const style = StyleSheet.flatten(within(bar).getByText(name).props.style);
      return [
        style.marginLeft ?? style.marginHorizontal,
        style.marginRight ?? style.marginHorizontal,
      ];
    });
    expect(margins).toEqual([
      [-s, -2 * s],
      [-2 * s, -2 * s],
      [-2 * s, -2 * s],
      [-2 * s, -2 * s],
      [-2 * s, -s],
    ]);
  });

  it('NF-06 « Nouvel appel » : une ligne à 360 et 390 dp (maquette), deux lignes à 320', () => {
    const box = (width: number) => width / 5 + 2 * s;
    expect(BAR[2]?.measured).toBeLessThan(box(390));
    expect(BAR[2]?.measured).toBeLessThan(box(360));
    expect(BAR[2]?.measured).toBeGreaterThan(box(320));
  });

  it('largeurs mesurées liées aux libellés : un libellé changé doit être mesuré de nouveau', () => {
    expect(Object.values(TABS).map((tab) => [tab.label, tab.word])).toEqual([
      ['Accueil', 44],
      ['Stats', 32],
      ['Historique', 62],
      ['Paramètres', 69],
    ]);
    for (const tab of Object.values(TABS)) {
      const measured = BAR.find((b) => b.name === tab.label)?.measured ?? Number.NaN;
      expect(tab.word).toBeGreaterThanOrEqual(measured + 3);
    }
  });

  it.each(WINDOWS)(
    'NF-06 pastille « Benjamins » à %i dp, texte à %f : le nom mord de 8 dp à droite',
    async (width, fontScale) => {
      await at(width, fontScale);
      const hidden = { includeHiddenElements: true };
      const names = await screen.findAllByText('Benjamins', hidden);
      const pillName = names.find((n) => n.props.numberOfLines === 2);
      expect(pillName).toBeTruthy();
      // Débord à droite seulement : le bord gauche du nom reste celui de la date (maquette).
      const nameStyle = StyleSheet.flatten(pillName?.props.style);
      expect(nameStyle.marginRight).toBe(-2 * s);
      expect(nameStyle.marginLeft ?? nameStyle.marginHorizontal ?? 0).toBe(0);
      const date = screen.getAllByText(/^Mer\. \d+$/, hidden)[0];
      const dateStyle = StyleSheet.flatten(date?.props.style);
      expect(dateStyle.marginLeft ?? dateStyle.marginHorizontal ?? 0).toBe(0);
      // La pastille garde 92 dp × taille de texte et sa marge intérieure de 8 dp.
      const pill = screen.getAllByRole('button', { name: /, Benjamins, / })[0];
      const pillStyle = StyleSheet.flatten(pill?.props.style);
      expect(pillStyle.width).toBe(92 * Math.max(1, fontScale));
      expect(pillStyle.padding).toBe(theme.spacing * 2);
    },
  );
});
