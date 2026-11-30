// Validation des saisies avant la base (CLAUDE.md : toute entrée est validée). Les contraintes
// de la base restent le dernier rempart. Une erreur porte un code, jamais la saisie (ABS-04).
import { COMBINING_MARKS } from '@/domain/combiningMarks';
import { isIsoDate } from '@/domain/formats';
import { parsePhone } from '@/domain/phone';

export type InputErrorCode =
  | 'NAME_REQUIRED'
  | 'NAME_TOO_LONG'
  | 'NAME_INVALID_CHAR'
  | 'DATE_INVALID'
  | 'DATE_IN_FUTURE'
  | 'END_BEFORE_START'
  | 'DATE_OUTSIDE_SEASON'
  | 'PHONE_INVALID'
  | 'WEEKDAY_INVALID'
  | 'TIME_INVALID'
  | 'DURATION_INVALID'
  | 'GROUP_REQUIRED'
  | 'GROUP_DUPLICATE'
  | 'TOO_MANY_GROUPS'
  | 'DATES_REQUIRED'
  | 'DATE_DUPLICATE'
  | 'TOO_MANY_DATES'
  | 'SLOT_KIND_CHANGED'
  | 'STATUS_INVALID'
  | 'SLOT_INVALID'
  | 'COMMENT_TOO_LONG';

export class InputError extends Error {
  constructor(readonly code: InputErrorCode) {
    super(`Saisie invalide : ${code}`);
    this.name = 'InputError';
  }
}

/** Nom sans espaces autour ; vide refusé. */
export const validateName = (name: string): string => {
  const trimmed = name.trim();
  if (trimmed === '') throw new InputError('NAME_REQUIRED');
  return trimmed;
};

/** Date stockée AAAA-MM-JJ (RM-04). */
export const validateDate = (date: string): string => {
  if (!isIsoDate(date)) throw new InputError('DATE_INVALID');
  return date;
};

export type SeasonInput = { name: string; startDate: string; endDate: string };

/** EX-01, SEC-06 : nom non vide et visible (044c), dates RM-04, fin le jour du début ou après. */
export const validateSeason = (input: SeasonInput): SeasonInput => {
  const name = visibleName(input.name);
  const startDate = validateDate(input.startDate);
  const endDate = validateDate(input.endDate);
  if (endDate < startDate) throw new InputError('END_BEFORE_START');
  return { name, startDate, endDate };
};

/** EX-03, ABS-03 : nom, prénom et date de naissance facultative ; aucun autre champ. */
export type MemberInput = { firstName: string; lastName: string; birthDate: string | null };

/** SEC-06 : nom et prénom d'un membre, 100 caractères au plus (décision du porteur du 2026-11-28). */
export const MEMBER_NAME_MAX = 100;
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

/** SEC-06 : un texte caché (`isHiddenText`) est refusé. */
const ensureVisible = (name: string) => {
  if (isHiddenText(name)) throw new InputError('NAME_INVALID_CHAR');
};

/** SEC-06 (tickets 044, 044c, 044d) : texte non vide après trim(), visible, sans invisible. */
const visibleName = (text: string): string => {
  const name = validateName(text);
  ensureVisible(name);
  return name;
};

/** SEC-06 : nom non vide, 100 points de code au plus, visible, sans invisible, après trim(). */
export const validateMemberName = (text: string): string => {
  const name = validateName(text);
  if ([...name].length > MEMBER_NAME_MAX) throw new InputError('NAME_TOO_LONG');
  ensureVisible(name);
  return name;
};

/**
 * SEC-06 (ticket 044) : nom de groupe non vide après trim(), sans caractère invisible (même liste
 * que les noms de membre) ; pas de longueur maximale. Même règle à la saisie et à la restauration.
 */
export const validateGroupName = (text: string): string => visibleName(text);

/**
 * EX-03, SEC-06 : nom et prénom non vides, bornés, sans caractère invisible ; date de naissance
 * facultative, RM-04, pas après `today`. Même règle à la saisie, à l'import et à la restauration.
 */
export const validateMember = (input: MemberInput, today: string): MemberInput => {
  const firstName = validateMemberName(input.firstName);
  const lastName = validateMemberName(input.lastName);
  if (input.birthDate === null) return { firstName, lastName, birthDate: null };
  const birthDate = validateDate(input.birthDate);
  if (birthDate > today) throw new InputError('DATE_IN_FUTURE');
  return { firstName, lastName, birthDate };
};

/** EX-05, ABS-03 : qui est-ce (« Sa mère ») et téléphone ; aucun autre champ. */
export type ContactInput = { label: string; phone: string };

/**
 * EX-05 : nom non vide, sans caractère invisible (SEC-06, ticket 044c) ; téléphone français, rendu
 * sur 10 chiffres (décision du 2026-11-26).
 */
export const validateContact = (input: ContactInput): ContactInput => {
  const label = visibleName(input.label);
  const phone = parsePhone(input.phone);
  if (phone === null) throw new InputError('PHONE_INVALID');
  return { label, phone };
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** RM-04 : heure HH:MM de 00:00 à 23:59. */
export const isTime = (text: string) => HHMM.test(text);
const optional = (text: string | null) =>
  text === null || text.trim() === '' ? null : text.trim();
/**
 * SEC-06 (tickets 044c, 044d) : comme `optional`, et refuse un caractère invisible ou un texte
 * sans caractère visible (refusé, pas vidé : Q2, porteur, 2026-11-29). Lieu et nom d'un créneau
 * (`slotRules.ts`, ticket 049).
 */
export const optionalVisible = (text: string | null) => {
  const value = optional(text);
  if (value !== null) ensureVisible(value);
  return value;
};

/** EX-10 : statuts d'une présence enregistrée. */
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
const STATUSES: readonly string[] = ['present', 'absent', 'late', 'excused'];

/** EX-10 : statut de présence connu (brouillon et enregistrement). */
export const isAttendanceStatus = (status: string): status is AttendanceStatus =>
  STATUSES.includes(status);
/** EX-13 : 500 caractères au plus (décision du porteur du 2026-11-27). */
export const COMMENT_MAX = 500;

export const isId = (n: number) => Number.isInteger(n) && n >= 1;

/** EX-13 : commentaire nettoyé, vide → aucun ; 500 caractères vus au plus (un émoji compte pour un). */
export const validateComment = (text: string | null): string | null => {
  const comment = optional(text);
  if (comment !== null && [...comment].length > COMMENT_MAX)
    throw new InputError('COMMENT_TOO_LONG');
  return comment;
};

export type MemberStatus = { memberId: number; status: AttendanceStatus };

/** EX-10 : statuts connus, sans membre en double (appel EX-15, correction EX-18). */
export const validateStatuses = (statuses: MemberStatus[]): MemberStatus[] => {
  const seen = new Set<number>();
  for (const { memberId, status } of statuses) {
    if (!isId(memberId) || !STATUSES.includes(status) || seen.has(memberId))
      throw new InputError('STATUS_INVALID');
    seen.add(memberId);
  }
  return statuses.map(({ memberId, status }) => ({ memberId, status }));
};

/**
 * EX-15 : un appel à enregistrer ; `slotId` nul : appel sans créneau (EX-39). `groupIds` : les
 * groupes appelés, seuls crédités (ticket 052a, décision du porteur du 2026-11-30).
 */
export type RollCallInput = {
  slotId: number | null;
  groupIds: number[];
  date: string;
  startTime: string;
  statuses: MemberStatus[];
  comment: string | null;
};

/** F-11 (ticket 052a) : 50 groupes au plus, pour un appel comme pour un créneau (ticket 052b2). */
export const ROLL_CALL_GROUPS_MAX = 50;

/** Groupes appelés validés : un au moins. */
export type CalledGroups = [number, ...number[]];

/**
 * EX-15, EX-34 (ticket 052b2, « même borne partout ») : 1 à 50 identifiants valides (vide ou case
 * vide : `GROUP_REQUIRED` ; plus de 50 : `TOO_MANY_GROUPS`), sans doublon (`GROUP_DUPLICATE`). La
 * longueur est bornée avant `Array.from` : un tableau creux énorme n'est jamais matérialisé ;
 * `Array.from` rend `undefined` pour une case vide, que `every` sauterait (revue du 052a).
 */
export const validateGroupIds = (groupIds: unknown): CalledGroups => {
  if (!Array.isArray(groupIds) || groupIds.length === 0) throw new InputError('GROUP_REQUIRED');
  if (groupIds.length > ROLL_CALL_GROUPS_MAX) throw new InputError('TOO_MANY_GROUPS');
  const ids: unknown[] = Array.from(groupIds);
  if (!ids.every((id) => isId(id as number))) throw new InputError('GROUP_REQUIRED');
  if (new Set(ids).size !== ids.length) throw new InputError('GROUP_DUPLICATE');
  return ids as CalledGroups;
};

/**
 * EX-15 : groupes appelés (`validateGroupIds`) ; appel sans créneau (EX-39) : exactement un groupe
 * (l'écran n'en envoie qu'un : refus inatteignable depuis l'appli, garde-fou du dépôt).
 */
const validateCalledGroups = (groupIds: unknown, slotId: number | null): CalledGroups => {
  const ids = validateGroupIds(groupIds);
  if (slotId === null && ids.length !== 1) throw new InputError('GROUP_REQUIRED');
  return ids;
};

/** EX-15 : date RM-04, heure HH:MM, groupes appelés, statuts connus sans doublon, commentaire borné. */
export const validateRollCall = (
  input: RollCallInput,
): RollCallInput & { groupIds: CalledGroups } => {
  validateDate(input.date);
  if (!HHMM.test(input.startTime)) throw new InputError('TIME_INVALID');
  const groupIds = validateCalledGroups(input.groupIds, input.slotId);
  if (input.slotId !== null && !isId(input.slotId)) throw new InputError('SLOT_INVALID');
  const statuses = validateStatuses(input.statuses);
  const comment = validateComment(input.comment);
  return {
    slotId: input.slotId,
    groupIds,
    date: input.date,
    startTime: input.startTime,
    statuses,
    comment,
  };
};
