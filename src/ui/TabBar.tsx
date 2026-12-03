// Barre d'onglets (maquette) : Accueil, Stats, « Nouvel appel » en rond au centre, Historique,
// Paramètres. Cinq places de même largeur (décision du porteur du 2026-11-27) : Stats (ticket 024)
// occupe la place gardée, le rond ne bouge pas.
// Le rond n'est pas un onglet : il ouvre l'appel par-dessus (`useNewRollCallRoute`).
// Libellés (ticket 076, NF-06, décisions du porteur du 2026-12-02) : la boîte de l'onglet plus 4 dp
// de débord du côté d'un voisin ; « Accueil » et « Paramètres » ne débordent pas vers le bord de
// l'écran. Les quatre onglets tiennent sur une ligne ; « Nouvel appel » prend le même débord sans
// limite de lignes (une ligne à 390 dp comme la maquette, deux entre ses mots plus étroit). Le
// débord ne prend aucun appui (`pointerEvents`). Jamais sous 12 pt (charte §4), même avec un texte
// réduit. En grande taille de texte, un libellé d'onglet grandit tant qu'il reste dans son onglet,
// sans la place que ses voisins peuvent prendre en débordant ; le multiplicateur est calculé sur le
// mot mesuré (`adjustsFontSizeToFit` ignore `minimumFontScale` avec React Native 0.88 et descend à
// 4 pt).
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { useLocalNow } from '@/hooks/useLocalNow';
import { useNewRollCallRoute } from '@/hooks/useRollCall';
import { Icon } from '@/ui/Icon';

const t = labels.tabs;
/**
 * `word` : avance des glyphes du libellé en Plex Sans 600 12 pt (« Accueil » 41,0, « Stats » 29,0,
 * « Historique » 58,2, « Paramètres » 65,1 dp), plus 3 dp pour l'arrondi du rendu (comme le 074).
 * À mesurer de nouveau si un libellé change (test « largeurs mesurées » de `narrowTexts.test.tsx`).
 */
export const TABS = {
  index: { label: t.home, icon: 'home', word: 44 },
  stats: { label: t.stats, icon: 'stats', word: 32 },
  historique: { label: t.history, icon: 'list', word: 62 },
  parametres: { label: t.settings, icon: 'settings', word: 69 },
} as const;

const s = theme.spacing;
type Side = 'left' | 'middle' | 'right';
/** Marges du libellé : -4 dp annulent la marge intérieure, -8 dp débordent de 4 dp sur le voisin. */
const BOX: Record<Side, object> = {
  left: { marginLeft: -s, marginRight: -2 * s },
  middle: { marginHorizontal: -2 * s },
  right: { marginLeft: -2 * s, marginRight: -s },
};
/**
 * Place d'un libellé grandi : son onglet, moins les 4 dp qu'un voisin peut prendre de chaque côté ;
 * au bord, sa boîte décalée de 2 dp vers son voisin lui retire encore 4 dp.
 */
const GROWTH: Record<Side, number> = { left: 3 * s, middle: 2 * s, right: 3 * s };

export const TabBar = ({ state, navigateToTab, insets }: BottomTabBarProps) => {
  const router = useRouter();
  // Même horloge que l'accueil : le rond ouvre la séance affichée sous « Maintenant ».
  const route = useNewRollCallRoute(useLocalNow());
  const { width, fontScale } = useWindowDimensions();
  /** Largeur d'un onglet : un cinquième de la barre. */
  const tabWidth = width / 5;
  /** Texte réduit par le système : la taille de départ compense, le rendu reste à 12 pt. */
  const floor = { fontSize: theme.minTextSize / Math.min(1, fontScale) };

  const tab = (index: number, side: Side) => {
    const r = state.routes[index];
    const spec = r && TABS[r.name as keyof typeof TABS];
    if (!r || !spec) return null;
    const active = state.index === index;
    return (
      <Pressable
        key={r.key}
        accessibilityRole="button"
        accessibilityLabel={spec.label}
        accessibilityState={{ selected: active }}
        onPress={() => navigateToTab(r.key)}
        style={styles.tab}
      >
        <Icon name={spec.icon} active={active} />
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={Math.max(1, (tabWidth - GROWTH[side]) / spec.word)}
          pointerEvents="none"
          style={[styles.label, floor, BOX[side], active && styles.active]}
        >
          {spec.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      accessibilityLabel={t.label}
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, theme.spacing) }]}
    >
      {tab(0, 'left')}
      {tab(1, 'middle')}
      {/* Identifiant des parcours Maestro (ticket 086) : la carte de l'accueil a aussi ce bouton. */}
      <Pressable
        testID="tab-new-roll-call"
        accessibilityRole="button"
        accessibilityLabel={t.newRollCall}
        disabled={route === null}
        onPress={() => route && router.push(route)}
        style={styles.tab}
      >
        <View style={styles.round}>
          <Icon name="check" color={theme.colors.blanc} size={28} />
        </View>
        <Text pointerEvents="none" style={[styles.label, floor, BOX.middle]}>
          {t.newRollCall}
        </Text>
      </Pressable>
      {tab(2, 'middle')}
      {tab(3, 'right')}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingTop: theme.spacing,
    backgroundColor: theme.colors.blanc,
    borderTopWidth: 1,
    borderTopColor: theme.colors.quadrillage,
  },
  tab: {
    flex: 1,
    minWidth: theme.minTouchTarget,
    minHeight: theme.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing,
  },
  label: {
    fontFamily: theme.fonts.textSemi,
    fontSize: theme.minTextSize,
    color: theme.colors.texteSecondaire,
    marginTop: 2,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  active: { color: theme.colors.encre },
  round: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginTop: -28,
    backgroundColor: theme.colors.encre,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
