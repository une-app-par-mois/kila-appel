// SEC-06 : caractères invisibles et texte sans caractère visible, règle commune des noms (domaine
// et écrans). Sorti de `validation.ts` sans changement (ticket 054b2) ; `validation.ts` le réexporte.
import { COMBINING_MARKS } from '@/domain/combiningMarks';

// SEC-06 : plages de points de code refusées dans un nom, écrites en nombres (pas de `\p{…}` : non
// vérifié sur Hermes). Tickets 044 et 044b (porteur, 2026-11-28) : contrôles C0, DEL et C1,
// séparateurs de ligne et de paragraphe, sens d'affichage, U+200B, U+FEFF, demi-caractères isolés
// (que `[...name]` rend seuls), U+FFF9 à U+FFFB. Ticket 044d (porteur, 2026-11-29) : tous les
// `Default_Ignorable_Code_Point` d'Unicode, plus U+2800 (braille vide), sauf U+200C (antiliant,
// écritures persane et indiennes), U+200D et U+FE0F (émojis composés), qui restent acceptés ;
// après la revue de sécurité (porteur, 2026-11-29) : U+13430 à U+1343F, U+16FE4 et U+1D159.
const INVISIBLE: readonly (readonly [number, number])[] = [
  [0x0000, 0x001f], // contrôles C0
  [0x007f, 0x009f], // DEL et contrôles C1
  [0x00ad, 0x00ad], // trait d'union conditionnel
  [0x034f, 0x034f], // graphème combinant invisible
  [0x061c, 0x061c], // marque de lettre arabe
  [0x115f, 0x1160], // remplissages hangul
  [0x17b4, 0x17b5], // voyelles khmères inhérentes
  [0x180b, 0x180f], // sélecteurs de variante et séparateur de voyelles mongols
  [0x200b, 0x200b], // espace sans largeur (U+200C et U+200D gardés)
  [0x200e, 0x200f], // marques de sens
  [0x2028, 0x202e], // séparateurs de ligne et de paragraphe, plongements et forçages de sens
  [0x2060, 0x206f], // gluon, opérateurs invisibles, isolats, formats obsolètes
  [0x2800, 0x2800], // braille vide
  [0x3164, 0x3164], // remplissage hangul
  [0xd800, 0xdfff], // demi-caractères isolés
  [0xfe00, 0xfe0e], // sélecteurs de variante (U+FE0F gardé)
  [0xfeff, 0xfeff], // BOM, espace insécable sans largeur
  [0xffa0, 0xffa0], // remplissage hangul demi-chasse
  [0xfff0, 0xfffb], // non attribués, ancres d'annotation
  [0x13430, 0x1343f], // contrôles de format hiéroglyphiques
  [0x16fe4, 0x16fe4], // remplissage khitan
  [0x1bca0, 0x1bca3], // formats sténographiques
  [0x1d159, 0x1d159], // tête de note nulle
  [0x1d173, 0x1d17a], // formats musicaux
  [0xe0000, 0xe0fff], // étiquettes, sélecteurs de variante supplémentaires, réservés
];
const isInvisible = (char: string) => {
  const c = char.codePointAt(0) ?? 0;
  return INVISIBLE.some(([low, high]) => c >= low && c <= high);
};

/** SEC-06 (ticket 044e) : vrai si un caractère du texte est refusé dans un nom (même liste). */
export const hasInvisible = (text: string): boolean => [...text].some(isInvisible);

/** Acceptés mais sans rien d'affiché seuls : antiliant, liant sans chasse, forme émoji. */
const ACCEPTED_INVISIBLE = [0x200c, 0x200d, 0xfe0f];
/** Marque combinante (`\p{M}`, table de `combiningMarks.ts`) : affichée sur une lettre seulement. */
const isCombiningMark = (c: number) => {
  for (let i = 0; i < COMBINING_MARKS.length; i += 2)
    if (c >= (COMBINING_MARKS[i] ?? 0) && c <= (COMBINING_MARKS[i + 1] ?? -1)) return true;
  return false;
};
const isVisible = (char: string) => {
  const c = char.codePointAt(0) ?? 0;
  return (
    !isInvisible(char) && !ACCEPTED_INVISIBLE.includes(c) && !isCombiningMark(c) && !/\s/.test(char)
  );
};

/**
 * SEC-06 (ticket 044d, porteur, 2026-11-29) : vrai si le texte a au moins un caractère visible, ni
 * refusé, ni U+200C, U+200D ou U+FE0F, ni une marque combinante (porteur, 2026-11-29, après la
 * revue de sécurité), ni un espace : « é » décomposé est visible, U+0301 seul ne l'est pas.
 */
export const hasVisible = (text: string): boolean => [...text].some(isVisible);

/**
 * SEC-06 (tickets 044d, 044h) : vrai si le texte a un caractère invisible ou aucun caractère
 * visible. Règle commune du domaine et des écrans (contrôle local, aperçu de l'import).
 */
export const isHiddenText = (text: string): boolean => hasInvisible(text) || !hasVisible(text);
