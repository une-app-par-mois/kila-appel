// Marches du podium d'un groupe (F-14, EX-37, ticket 070) : rendu seul des marches du 069, sans
// rien recalculer ni journaliser (ABS-04). Maquette « Statistiques d'un groupe (podium) », `.podium`.
// - Ordre visuel 2, 1, 3, trois marches de même largeur. Le lecteur d'écran lit le podium d'un seul
//   bloc, rangs 1, 2, 3, noms complets, marches vides omises, puis la mention des ex æquo (NF-06) :
//   l'ordre de lecture ne dépend pas de la position à l'écran (changée après revue).
// - Toujours 3 marches ; une marche vide n'a pas de texte (Q8).
// - Un nom court par ligne, 3 au plus, puis « + N » ; aucun texte coupé (Q7, NF-05).
// - Hauteurs : contenu le plus haut (80 au moins), plus 40, 16 et 0 pour les marches 1, 2 et 3,
//   écarts de la maquette (120, 96, 80) ; la marche 1 reste la plus haute. Aucun appui (Q12).
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { PodiumStep } from '@/domain/podium';

const p = labels.stats.podium;

/** Maquette `.m3` : 80, hauteur de la marche la plus basse. */
const BASE_HEIGHT = 80;
/** Maquette `.m1`, `.m2`, `.m3` : 120, 96 et 80, soit 40, 16 et 0 au-dessus de la plus basse. */
const RISE = { 1: 40, 2: 16, 3: 0 } as const;
/** Ordre visuel des rangs (maquette). */
const VISUAL_ORDER = [2, 1, 3] as const;
/** Noms visibles par marche avant « + N » (Q7). */
const SHOWN_NAMES = 3;
/** Maquette `.marche` : rayon 8 en haut seulement. */
const STEP_RADIUS = 8;

const announce = (step: PodiumStep) =>
  p.step(step.rank, step.members.map((m) => m.fullName).join(', '), step.label);

type StepProps = {
  rank: number;
  step: PodiumStep | undefined;
  height: number;
  onContent: (height: number) => void;
};

const Step = ({ rank, step, height, onContent }: StepProps) => {
  const members = step?.members ?? [];
  const more = members.length - SHOWN_NAMES;
  return (
    <View
      testID={`podium-step-${rank}`}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.step, { height }]}
    >
      <View
        testID={`podium-content-${rank}`}
        onLayout={(e: LayoutChangeEvent) => onContent(e.nativeEvent.layout.height)}
        style={styles.content}
      >
        {step && members.length > 0 && (
          <>
            <Text style={styles.mono}>{String(rank)}</Text>
            {members.slice(0, SHOWN_NAMES).map((m) => (
              <Text key={m.memberId} style={styles.name}>
                {m.name}
              </Text>
            ))}
            {more > 0 && <Text style={styles.name}>{p.more(more)}</Text>}
            <Text style={styles.mono}>{step.label}</Text>
          </>
        )}
      </View>
    </View>
  );
};

export const Podium = ({ steps }: { steps: readonly PodiumStep[] }) => {
  const [contents, setContents] = useState<readonly number[]>([0, 0, 0]);
  const base = Math.max(BASE_HEIGHT, ...contents);
  const occupied = steps.filter((s) => s.members.length > 0);
  const tied = steps.some((s) => s.members.length > 1);
  const label = [...occupied.map(announce), ...(tied ? [p.tied] : [])].join(' ; ');
  const measure = (index: number) => (height: number) =>
    setContents((old) =>
      old[index] === height ? old : old.map((h, i) => (i === index ? height : h)),
    );
  return (
    <View testID="podium" accessible accessibilityLabel={label}>
      <View style={styles.row}>
        {VISUAL_ORDER.map((rank) => (
          <Step
            key={rank}
            rank={rank}
            step={steps[rank - 1]}
            height={base + RISE[rank]}
            onContent={measure(rank - 1)}
          />
        ))}
      </View>
      {tied && <Text style={styles.note}>{p.tied}</Text>}
    </View>
  );
};

const gap = theme.spacing * 1.5;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap },
  step: {
    flex: 1,
    backgroundColor: theme.colors.quadrillage,
    borderTopLeftRadius: STEP_RADIUS,
    borderTopRightRadius: STEP_RADIUS,
  },
  content: { alignItems: 'center', paddingVertical: gap, paddingHorizontal: theme.spacing / 2 },
  mono: { fontFamily: theme.fonts.digits, fontSize: 20, color: theme.colors.encre },
  name: {
    fontFamily: theme.fonts.text,
    fontSize: 13,
    color: theme.colors.texte,
    textAlign: 'center',
  },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
