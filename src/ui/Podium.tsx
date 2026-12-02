// Marches du podium d'un groupe (F-14, EX-37, ticket 070) : rendu seul des marches du 069, sans
// rien recalculer ni journaliser (ABS-04). Maquette « Statistiques d'un groupe (podium) », `.podium`.
// - Ordre visuel 2, 1, 3 ; ordre du lecteur d'écran 1, 2, 3 (NF-06) : les marches 1 et 2 sont dans
//   une rangée inversée, suivie de la marche 3.
// - Toujours 3 marches ; une marche vide n'a pas de texte et le lecteur d'écran l'ignore (Q8).
// - 3 noms au plus (2 lignes), puis « + N » sur sa ligne ; l'annonce lit tous les noms complets (Q7).
// - Hauteurs de la maquette en minimum, noms sur 2 lignes au plus (NF-05, Q11) ; aucun appui (Q12).
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { PODIUM_STEPS, type PodiumStep } from '@/domain/podium';

const p = labels.stats.podium;

/** Maquette `.m1`, `.m2`, `.m3` : 120, 96 et 80. */
const MIN_HEIGHTS = [120, 96, 80] as const;
/** Noms visibles par marche avant « + N » (Q7). */
const SHOWN_NAMES = 3;
/** Maquette `.marche` : rayon 8 en haut seulement. */
const STEP_RADIUS = 8;

const Step = ({ index, step }: { index: number; step: PodiumStep | undefined }) => {
  const style = [styles.step, { minHeight: MIN_HEIGHTS[index] }];
  if (!step || step.members.length === 0) {
    return (
      <View
        testID="podium-step"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={style}
      />
    );
  }
  const fullNames = step.members.map((m) => m.fullName).join(', ');
  const hidden = step.members.length - SHOWN_NAMES;
  return (
    <View
      testID="podium-step"
      accessible
      accessibilityLabel={p.step(step.rank, fullNames, step.label)}
      style={style}
    >
      <Text style={styles.rank}>{String(step.rank)}</Text>
      <Text style={styles.names} numberOfLines={2}>
        {step.members
          .slice(0, SHOWN_NAMES)
          .map((m) => m.name)
          .join(' · ')}
      </Text>
      {hidden > 0 && <Text style={styles.names}>{p.more(hidden)}</Text>}
      <Text style={styles.rate}>{step.label}</Text>
    </View>
  );
};

export const Podium = ({ steps }: { steps: readonly PodiumStep[] }) => {
  const at = (index: number) => <Step index={index} step={steps[index]} />;
  const tied = steps.some((step) => step.members.length > 1);
  return (
    <View>
      <View style={styles.podium}>
        <View testID="podium-pair" style={styles.pair}>
          {at(0)}
          {at(1)}
        </View>
        <View style={styles.single}>{at(PODIUM_STEPS - 1)}</View>
      </View>
      {tied && <Text style={styles.note}>{p.tied}</Text>}
    </View>
  );
};

const gap = theme.spacing * 1.5;
const styles = StyleSheet.create({
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap },
  pair: { flex: 2, flexDirection: 'row-reverse', alignItems: 'flex-end', gap },
  single: { flex: 1 },
  step: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.quadrillage,
    borderTopLeftRadius: STEP_RADIUS,
    borderTopRightRadius: STEP_RADIUS,
    paddingVertical: gap,
    paddingHorizontal: theme.spacing / 2,
  },
  rank: { fontFamily: theme.fonts.digits, fontSize: 20, color: theme.colors.encre },
  names: {
    fontFamily: theme.fonts.text,
    fontSize: 13,
    color: theme.colors.texte,
    textAlign: 'center',
  },
  rate: { fontFamily: theme.fonts.digits, fontSize: 13, color: theme.colors.texte },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
