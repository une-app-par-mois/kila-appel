// Rangée de deux boutons qui ne tient plus (ticket 074, NF-05, NF-06) : vrai quand la largeur utile
// (fenêtre, limitée à la colonne de contenu de la charte §6) divisée par la taille de texte du
// système passe sous `minWidth`. Un texte réduit sous 1 ne repousse pas le seuil, comme la frise.
import { useWindowDimensions } from 'react-native';
import { theme } from '@/config/theme';

export const useStackedRow = (minWidth: number): boolean => {
  const { width, fontScale } = useWindowDimensions();
  return Math.min(width, theme.maxContentWidth) / Math.max(1, fontScale) < minWidth;
};
