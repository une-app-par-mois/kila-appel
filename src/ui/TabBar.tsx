// Barre d'onglets (maquette) : Accueil, Stats, « Nouvel appel » en rond au centre, Historique,
// Paramètres. Cinq places de même largeur (décision du porteur du 2026-11-27) : Stats (ticket 024)
// occupe la place gardée, le rond ne bouge pas.
// Le rond n'est pas un onglet : il ouvre l'appel par-dessus (`useNewRollCallRoute`).
// Libellé d'un onglet (ticket 076, NF-06, décision du porteur du 2026-12-02) : toute la largeur de
// son onglet plus 4 dp de chaque côté, sur une ligne. À 12 pt, il peut déborder de ces 4 dp ; en
// grande taille de texte, il grandit jusqu'à la largeur de son onglet, pour ne pas toucher son
// voisin, et jamais sous 12 pt (charte §4). Le multiplicateur est calculé sur le mot mesuré
// (`adjustsFontSizeToFit` ignore `minimumFontScale` avec React Native 0.88 et descend à 4 pt). Celui
// du rond garde ses deux lignes entre ses mots.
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
 */
const TABS = {
  index: { label: t.home, icon: 'home', word: 44 },
  stats: { label: t.stats, icon: 'stats', word: 32 },
  historique: { label: t.history, icon: 'list', word: 62 },
  parametres: { label: t.settings, icon: 'settings', word: 69 },
} as const;

export const TabBar = ({ state, navigateToTab, insets }: BottomTabBarProps) => {
  const router = useRouter();
  // Même horloge que l'accueil : le rond ouvre la séance affichée sous « Maintenant ».
  const route = useNewRollCallRoute(useLocalNow());
  /** Largeur d'un onglet : un cinquième de la barre. */
  const tabWidth = useWindowDimensions().width / 5;

  const tab = (index: number) => {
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
          maxFontSizeMultiplier={Math.max(1, tabWidth / spec.word)}
          style={[styles.label, styles.tabLabel, active && styles.active]}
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
      {tab(0)}
      {tab(1)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.newRollCall}
        disabled={route === null}
        onPress={() => route && router.push(route)}
        style={styles.tab}
      >
        <View style={styles.round}>
          <Icon name="check" color={theme.colors.blanc} size={28} />
        </View>
        <Text style={styles.label}>{t.newRollCall}</Text>
      </Pressable>
      {tab(2)}
      {tab(3)}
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
  },
  tabLabel: { alignSelf: 'stretch', marginHorizontal: -2 * theme.spacing, textAlign: 'center' },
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
