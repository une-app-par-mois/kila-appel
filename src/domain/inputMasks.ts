// Masques de saisie des dates et des heures (ticket 088, décision du porteur du 2026-12-03,
// NF-06). Fonctions pures, sans React (CONV-10) : elles mettent en forme, elles ne valident pas.
// La validation reste celle de `parseDisplayDate` (RM-04) et des règles du créneau.
//
// Chaque masque reçoit le texte affiché avant la saisie et le texte que le clavier propose :
// - seuls les chiffres comptent (lettres, espaces, séparateurs tapés ou collés sont ignorés) ;
// - le séparateur n'apparaît qu'à l'arrivée du chiffre suivant (« 12 » reste « 12 ») ;
// - effacer un séparateur efface aussi le chiffre qui le précède (sinon le séparateur reviendrait
//   aussitôt et l'effacement semblerait sans effet).

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/** Chiffres de la nouvelle saisie ; si seul un séparateur a disparu, le chiffre d'avant part aussi. */
const digitsAfterEdit = (previous: string, next: string): string => {
  const digits = onlyDigits(next);
  if (next.length >= previous.length || digits !== onlyDigits(previous)) return digits;
  let removedAt = 0;
  while (removedAt < next.length && previous[removedAt] === next[removedAt]) removedAt += 1;
  const before = onlyDigits(previous.slice(0, removedAt)).length;
  return before === 0 ? digits : digits.slice(0, before - 1) + digits.slice(before);
};

/** Chiffres découpés selon les tailles des groupes, joints par le séparateur. */
const group = (digits: string, sizes: readonly number[], separator: string): string => {
  const parts: string[] = [];
  let start = 0;
  for (const size of sizes) {
    if (start >= digits.length) break;
    parts.push(digits.slice(start, start + size));
    start += size;
  }
  return parts.join(separator);
};

const DATE_GROUPS = [2, 2, 4] as const;
const TIME_GROUPS = [2, 2] as const;

/** Longueur affichée d'une date complète (« JJ/MM/AAAA »). */
export const DATE_MASK_LENGTH = 10;
/** Longueur affichée d'une heure complète (« HH:MM »). */
export const TIME_MASK_LENGTH = 5;

/** Date tapée → « JJ/MM/AAAA » partiel, 8 chiffres au plus. */
export const maskDate = (previous: string, next: string): string =>
  group(digitsAfterEdit(previous, next).slice(0, 8), DATE_GROUPS, '/');

/** Heure tapée → « HH:MM » partiel, 4 chiffres au plus ; « 9 » devient « 09 » (aucune heure 3x). */
export const maskTime = (previous: string, next: string): string => {
  const digits = digitsAfterEdit(previous, next);
  const padded = /^[3-9]/.test(digits) ? `0${digits}` : digits;
  return group(padded.slice(0, 4), TIME_GROUPS, ':');
};
