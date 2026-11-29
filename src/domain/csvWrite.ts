// Écriture d'un CSV pour un tableur (F-08, EX-31). Zone sensible : données qui sortent de
// l'appareil. Format d'Excel français : séparateur « ; », UTF-8 avec BOM, fins de ligne CRLF.
// SEC-07 (décision du porteur du 2026-11-28) : toute cellule, en-tête compris, est neutralisée
// par « ' » (voir `neutralize`). Limite : un réenregistrement du fichier par Excel retire la
// protection.

/** BOM UTF-8 : Excel français ouvre le fichier sans perdre les accents. */
export const BOM = '\uFEFF';

const SEPARATOR = ';';
const EOL = '\r\n';

// SEC-07 (ticket 044e) : classe commune aux deux expressions, ignorée avant le caractère visible.
// Union de l'ancienne classe (espaces, insécable compris ; largeur nulle, marques de sens, BOM,
// isolats), de toute la liste SEC-06 de `validation.ts` (contrôles C0, DEL et C1 `\p{Cc}`,
// demi-caractères isolés `\p{Cs}`, U+2028, U+2029, U+00AD, U+034F, U+115F, U+1160, U+180E,
// U+2060 à U+2064, U+3164, U+FFA0, U+FFF9 à U+FFFB, étiquettes U+E0000 à U+E007F) et, plus large
// (décision du porteur du 2026-11-28), des formats `\p{Cf}` (U+0600, U+1D173…) et des caractères
// ignorables par défaut `\p{Default_Ignorable_Code_Point}` (U+17B4, sélecteurs de variante U+FE00
// et U+E0100, qui sont des Mn). Ticket 044d (porteur, 2026-11-29) : U+2800 (braille vide), U+16FE4
// et U+1D159, ajoutés à la liste SEC-06 (les autres ajouts y sont déjà par `\p{Cf}` ou
// `\p{Default_Ignorable_Code_Point}`). On neutralise toujours ; rien n'est refusé ni retiré.
// Drapeau `u` pour les étiquettes et les propriétés. Expressions construites par `RegExp`, pas
// écrites en littéral : Babel récrit un littéral `u` pour Jest en expression sans drapeau, qui
// manque un demi-caractère isolé placé après un séparateur ; Jest exécute ainsi l’expression
// telle quelle, comme le moteur Hermes de l’appli (non vérifié sur le téléphone).
const SKIPPED = String.raw`[\s\p{Cc}\p{Cs}\p{Cf}\p{Default_Ignorable_Code_Point}\u00AD\u034F\u061C\u115F\u1160\u180E\u200B-\u200F\u2028-\u202E\u2060-\u2064\u2066-\u2069\u2800\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\u{16FE4}\u{1D159}\u{E0000}-\u{E007F}]`;

/**
 * SEC-07 : la cellule commence par une tabulation ou un CR, ou son premier caractère visible est
 * `=`, `+`, `-` ou `@`.
 */
const FORMULA_START = new RegExp(String.raw`^(?:[\t\r]|${SKIPPED}*[=+\-@])`, 'u');

/**
 * SEC-07 : caractère de formule après une virgule, un point-virgule ou une tabulation. Une
 * tabulation n'est pas sautée après un séparateur : elle en est un elle-même, et le résultat est le
 * même ; sinon une suite de tabulations prendrait un temps quadratique.
 */
const AFTER_SEPARATOR = new RegExp(String.raw`([,;\t](?:(?!\t)${SKIPPED})*)(?=[=+\-@])`, 'gu');

/** Cellule à mettre entre guillemets (RFC 4180, et tout séparateur qu'un tableur pourrait lire). */
const NEEDS_QUOTES = /[;,"\t\r\n]/;

/**
 * SEC-07 : « ' » inséré devant chaque caractère de formule placé après un séparateur, puis en tête
 * si la cellule ouvre une formule ; le reste est intact (« Marie-Ève », « O'Brien »).
 */
export const neutralize = (cell: string): string => {
  const inner = cell.replace(AFTER_SEPARATOR, "$1'");
  return FORMULA_START.test(inner) ? `'${inner}` : inner;
};

/** SEC-07 puis RFC 4180 : neutralisée d'abord, entre guillemets ensuite, « " » doublé. */
const field = (cell: string): string => {
  const safe = neutralize(cell);
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const line = (cells: readonly string[]): string => cells.map(field).join(SEPARATOR) + EOL;

/**
 * EX-31 : texte du fichier, BOM puis en-tête puis lignes, CRLF après chacune. Toute cellule passe
 * par SEC-07, en-tête compris (décision du porteur du 2026-11-28).
 */
export const toCsv = (header: readonly string[], rows: readonly (readonly string[])[]): string =>
  BOM + line(header) + rows.map(line).join('');
