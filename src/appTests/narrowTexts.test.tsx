// Textes coupés au milieu d'un mot (ticket 076, NF-05, NF-06, décisions du porteur du 2026-12-02).
// (a) Libellé d'un onglet : toute la largeur de son onglet plus 4 dp de débord de chaque côté, une
// ligne, réduit en grande taille de texte jusqu'à 12 pt au plus petit (charte §4), jamais en
// dessous. `adjustsFontSizeToFit` n'est pas employé : avec React Native 0.88, `minimumFontScale`
// est ignoré et le texte descend jusqu'à 4 pt (vu sur l'émulateur). (b) Nom d'une pastille de la frise : 4 dp de débord sur la marge intérieure de 8 dp.
// Jest ne calcule pas la mise en page : on simule `useWindowDimensions` et on lit les props et les
// styles qui portent la correction. Que le mot tienne se vérifie sur l'émulateur (fiche 076).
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
/** Avance des glyphes en Plex Sans 600 12 pt, sans crénage (fiche 076, dp). */
const MEASURED = { [t.home]: 41.0, [t.stats]: 29.0, [t.history]: 58.2, [t.settings]: 65.1 };
const WINDOWS = [
  [320, 1],
  [320, 1.3],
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
    'NF-06 onglets à %i dp, texte à %f : une ligne, pleine largeur, jamais sous 12 pt',
    async (width, fontScale) => {
      await at(width, fontScale);
      const bar = await screen.findByLabelText(t.label);
      // Boîte du libellé : son onglet (un cinquième de la fenêtre) plus 4 dp de chaque côté. Le
      // libellé à 12 pt peut y déborder ; grandi, il reste dans son onglet (vu sur l'émulateur à
      // 1,3 : sinon « Historique » et « Paramètres » se touchent).
      const tabWidth = width / 5;
      const shown: Record<string, number> = {};
      for (const [name, measured] of Object.entries(MEASURED)) {
        const label = within(bar).getByText(name);
        expect(label.props.numberOfLines).toBe(1);
        expect(label.props.adjustsFontSizeToFit).toBeUndefined();
        // Jamais sous 12 pt (multiplicateur d'au moins 1).
        const multiplier = label.props.maxFontSizeMultiplier;
        expect(multiplier).toBeGreaterThanOrEqual(1);
        shown[name] = measured * Math.min(fontScale, multiplier);
        expect(shown[name]).toBeLessThanOrEqual(Math.max(tabWidth, measured));
        expect(shown[name]).toBeLessThanOrEqual(tabWidth + 2 * theme.spacing);
        const style = StyleSheet.flatten(label.props.style);
        expect(style.fontSize).toBe(theme.minTextSize);
        expect(style.marginHorizontal).toBe(-2 * theme.spacing);
        expect(style.textAlign).toBe('center');
        expect(style.alignSelf).toBe('stretch');
      }
      // Deux libellés voisins, centrés dans leurs onglets, ne se touchent pas.
      expect(((shown[t.history] ?? 0) + (shown[t.settings] ?? 0)) / 2).toBeLessThan(tabWidth);
      expect(((shown[t.home] ?? 0) + (shown[t.stats] ?? 0)) / 2).toBeLessThan(tabWidth);
      // Le lecteur d'écran lit toujours le nom complet ; cinq places de même largeur.
      for (const name of [t.home, t.stats, t.newRollCall, t.history, t.settings]) {
        const tab = within(bar).getByRole('button', { name });
        expect(StyleSheet.flatten(tab.props.style).flex).toBe(1);
      }
    },
  );

  it('NF-06 le libellé du rond « Nouvel appel » garde ses deux lignes entre les mots', async () => {
    await at(320, 1);
    const bar = await screen.findByLabelText(t.label);
    const label = within(bar).getByText(t.newRollCall);
    expect(label.props.numberOfLines).toBeUndefined();
    expect(StyleSheet.flatten(label.props.style).marginHorizontal).toBeUndefined();
  });

  it.each(WINDOWS)(
    'NF-06 pastille « Benjamins » à %i dp, texte à %f : le nom mord de 4 dp sur la marge',
    async (width, fontScale) => {
      await at(width, fontScale);
      const hidden = { includeHiddenElements: true };
      const names = await screen.findAllByText('Benjamins', hidden);
      const pillName = names.find((n) => n.props.numberOfLines === 2);
      expect(pillName).toBeTruthy();
      expect(StyleSheet.flatten(pillName?.props.style).marginHorizontal).toBe(-theme.spacing);
      // La pastille garde 92 dp × taille de texte et sa marge intérieure de 8 dp.
      const pill = screen.getAllByRole('button', { name: /, Benjamins, / })[0];
      const pillStyle = StyleSheet.flatten(pill?.props.style);
      expect(pillStyle.width).toBe(92 * fontScale);
      expect(pillStyle.padding).toBe(theme.spacing * 2);
    },
  );
});
