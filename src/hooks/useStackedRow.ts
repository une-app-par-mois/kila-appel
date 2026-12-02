// Rangée de boutons qui ne tient plus (ticket 074, NF-05, NF-06) : vrai quand le plus long mot d'un
// bouton ne tient plus dans sa part. Mesuré sur l'émulateur : la rangée (Yoga, `flex`) retire
// d'abord les marges fixes (écran, carte, écart, marges intérieures et bordures des boutons), puis
// partage le reste selon les `flex`. Seul le texte grandit avec la taille de texte du système ; un
// texte réduit sous 1 ne repousse pas le seuil, comme la frise. La largeur utile est celle de la
// fenêtre, limitée à la colonne de contenu (charte §6).
import { useWindowDimensions } from 'react-native';
import { theme } from '@/config/theme';

/** Un bouton : sa part (`flex`), ses marges intérieures et bordures, son plus long mot (dp, texte 1). */
export type RowPart = { flex: number; chrome: number; word: number };

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** `fixed` : largeur que la rangée n'a pas (marges de l'écran et de la carte, écart). */
export const useStackedRow = (fixed: number, parts: RowPart[]): boolean => {
  const { width, fontScale } = useWindowDimensions();
  const free = Math.min(width, theme.maxContentWidth) - fixed - sum(parts.map((p) => p.chrome));
  const flex = sum(parts.map((p) => p.flex));
  const scale = Math.max(1, fontScale);
  return parts.some((p) => (free * p.flex) / flex < p.word * scale);
};
