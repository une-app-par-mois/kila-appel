// Largeur du plus long mot d'un libellé de bouton (ticket 091a, NF-06), même méthode qu'aux 074 et
// 089 : avance des glyphes d'IBM Plex Sans SemiBold (`assets/fonts/IBMPlexSans-SmBld.ttf`, table
// `hmtx`, 1000 unités par cadratin), sans crénage. Un mot ne se coupe qu'aux espaces ordinaires :
// l'espace insécable lie ses voisins. Limite : un trait d'union ou une barre oblique comptent dans
// le mot (« demi-journée », « 1/2 »), alors que le système peut couper après eux ; la mesure est
// donc plus large que nécessaire, jamais plus étroite. Un signe absent de la table compte un
// cadratin entier, plus large que tout glyphe de la police : la rangée s'élargit trop tôt plutôt
// que de couper un mot.

/** Avance (millièmes de cadratin) et signes qui la partagent. */
const ADVANCES: [number, string][] = [
  [118, ' '],
  [236, ' '],
  [260, "'"],
  [276, 'ijîï'],
  [292, '’'],
  [294, 'l'],
  [298, '.,'],
  [309, '!'],
  [318, ';:'],
  [337, '()'],
  [350, 'f'],
  [374, 't'],
  [393, 'r'],
  [402, '-'],
  [423, 'IÎÏ'],
  [437, '/'],
  [493, '?'],
  [499, 's'],
  [502, 'z'],
  [513, 'cç'],
  [521, 'L'],
  [524, 'vyÿ'],
  [544, 'x'],
  [545, 'gJ«»'],
  [558, 'eéèêë'],
  [559, 'aàâä'],
  [562, 'k'],
  [563, 'oôö'],
  [577, 'F'],
  [580, 'T'],
  [588, 'hnuùûü'],
  [599, 'Z'],
  [600, '0123456789bdpqEÉÈÊË+'],
  [611, 'S'],
  [632, 'YŸ'],
  [638, 'V'],
  [641, 'P'],
  [642, 'CÇ'],
  [655, 'X'],
  [663, 'B'],
  [664, 'R'],
  [672, 'AÀÂÄ'],
  [678, 'K'],
  [689, 'D'],
  [690, 'UÙÛÜ'],
  [712, 'GOQÔÖ'],
  [713, '&'],
  [719, 'HN'],
  [816, 'M'],
  [819, 'w'],
  [864, 'æ'],
  [868, '…'],
  [888, 'm'],
  [910, 'œ'],
  [949, 'W'],
  [950, 'Æ'],
  [960, '%'],
  [994, 'Œ'],
];

const EM = 1000;
const advance = new Map(ADVANCES.flatMap(([a, signs]) => [...signs].map((s) => [s, a] as const)));

/** Largeur (dp) du plus long mot de `label` en `fontSize` points, à la taille de texte 1. */
export const longestWordWidth = (label: string, fontSize: number): number =>
  Math.max(
    0,
    ...label
      .split(/[ \t\n]+/)
      .map((word) => [...word].reduce((sum, s) => sum + (advance.get(s) ?? EM), 0)),
  ) *
  (fontSize / EM);
