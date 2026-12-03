// Rangée de deux boutons de la maquette (gabarit `.duo`, ticket 091a, NF-05, NF-06) : le bouton
// secondaire au tiers, le principal aux deux tiers. Règle du porteur du 2026-12-03 (089, carte
// « Appel en cours ») : deux moitiés côte à côte quand le plus long mot d'un bouton ne tient plus
// dans sa part ; l'un sous l'autre, le secondaire d'abord (ordre du lecteur d'écran inchangé),
// seulement quand ni les tiers ni les moitiés ne tiennent (`useStackedRow`, ticket 074, appelé sur
// les tiers puis sur les moitiés ; revue du 091a). Marges fixes : celles que l'écran donne
// (`fixed` : retraits de l'écran, d'une carte…), l'écart entre les boutons et les marges latérales
// de la zone sûre (`SafeAreaView` de `Screen`), lues dans le contexte : nulles sans fournisseur,
// pour que l'écran de récupération ne plante jamais (revue du 091a). Les marges de la zone sûre
// sont retirées de la fenêtre avant le plafond de la colonne de contenu (tablette, revue du 091b).
// Mots mesurés sur la police (`textWidth`), plus 3 dp comme au 089 ; `measure` : libellé mesuré à
// la place de `label`, sa forme la plus longue, pour garder la même forme quand le libellé change.
// La carte de la séance de l'accueil (`RollCallEntry`) garde sa règle à elle (074).
import { useContext } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { theme } from '@/config/theme';
import { type RowPart, useStackedRow } from '@/hooks/useStackedRow';
import { Button } from '@/ui/Button';
import { longestWordWidth } from '@/ui/textWidth';

export type DuoVariant = 'primary' | 'secondary' | 'destructive' | 'destructiveSecondary';

/** Taille du texte et bordures (gauche et droite) de chaque bouton, comme `Button`. */
export const DUO_TEXT: Record<DuoVariant, { size: number; border: number }> = {
  primary: { size: 17, border: 0 },
  destructive: { size: 17, border: 0 },
  secondary: { size: 15, border: 3 },
  destructiveSecondary: { size: 15, border: 3 },
};

/** Retraits de `Screen` à gauche et à droite : une rangée posée hors de toute carte. */
export const SCREEN_SIDES = theme.materials.retraitContenu + theme.materials.retraitDroit;

const ROW_GAP = theme.spacing * 2.5;
const PADDING = theme.spacing * 6;
const MARGIN = 3;
const NO_INSETS = { left: 0, right: 0 };

type Side = {
  label: string;
  onPress: () => void;
  variant?: DuoVariant;
  disabled?: boolean;
  /** Forme la plus longue du libellé, mesurée à sa place (« Inscrire 2 membres »). */
  measure?: string;
};

type Props = {
  /** Largeur que la rangée n'a pas, hors écart et zone sûre (dp). */
  fixed: number;
  secondary: Side;
  primary: Side;
  /** Espace au-dessus de la rangée (dp). */
  marginTop?: number;
  testID?: string;
};

const part = (side: Side, fallback: DuoVariant, flex: number): RowPart => {
  const { size, border } = DUO_TEXT[side.variant ?? fallback];
  return {
    flex,
    chrome: PADDING + border,
    word: longestWordWidth(side.measure ?? side.label, size) + MARGIN,
  };
};

export const DuoRow = ({
  fixed,
  secondary,
  primary,
  marginTop = theme.spacing * 3,
  testID,
}: Props) => {
  const insets = useContext(SafeAreaInsetsContext) ?? NO_INSETS;
  const window = useWindowDimensions().width;
  // `useStackedRow` plafonne la fenêtre, puis retire `fixed` : la part des marges de la zone sûre
  // qui dépasse ce plafond seulement est comptée, soit min(fenêtre − marges, colonne).
  const sides = insets.left + insets.right;
  const column = theme.maxContentWidth;
  const width = fixed + ROW_GAP + Math.min(window, column) - Math.min(window - sides, column);
  const thirdsTooNarrow = useStackedRow(width, [
    part(secondary, 'secondary', 1),
    part(primary, 'primary', 2),
  ]);
  const halvesTooNarrow = useStackedRow(width, [
    part(secondary, 'secondary', 1),
    part(primary, 'primary', 1),
  ]);
  const halves = thirdsTooNarrow && !halvesTooNarrow;
  const stacked = thirdsTooNarrow && halvesTooNarrow;
  return (
    <View testID={testID} style={[styles.row, { marginTop }, stacked && styles.stacked]}>
      <Button
        label={secondary.label}
        variant={secondary.variant ?? 'secondary'}
        flex={stacked ? undefined : 1}
        disabled={secondary.disabled}
        onPress={secondary.onPress}
      />
      <Button
        label={primary.label}
        variant={primary.variant ?? 'primary'}
        flex={stacked ? undefined : halves ? 1 : 2}
        disabled={primary.disabled}
        onPress={primary.onPress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: ROW_GAP },
  stacked: { flexDirection: 'column' },
});
