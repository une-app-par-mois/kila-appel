// Validation des saisies avant la base (CLAUDE.md : toute entrée est validée). Les contraintes
// de la base restent le dernier rempart. Une erreur porte un code, jamais la saisie (ABS-04).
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
// SEC-06 (décisions du porteur du 2026-11-28) : refusés dans un nom, les caractères de contrôle
// (C0, DEL, C1), les séparateurs de ligne et de paragraphe, les caractères de sens d'affichage
// (dont U+061C, U+200E, U+200F), l'espace sans largeur U+200B, U+FEFF, et les demi-caractères
// (surrogates) isolés, que `[...name]` rend seuls. Liste élargie (ticket 044b) aux invisibles et
// remplissages qui trompent l'affichage : U+00AD, U+034F, U+115F, U+1160, U+180E, U+2060 à U+2064,
// U+3164, U+FFA0, U+FFF9 à U+FFFB et les étiquettes U+E0000 à U+E007F (drapeaux faits de tags
// compris). U+200D et U+FE0F (émojis composés) restent acceptés.
const isInvisible = (char: string) => {
  const c = char.codePointAt(0) ?? 0;
  return (
    c <= 0x1f ||
    (c >= 0x7f && c <= 0x9f) ||
    c === 0x2028 ||
    c === 0x2029 ||
    (c >= 0x202a && c <= 0x202e) ||
    (c >= 0x2066 && c <= 0x2069) ||
    c === 0x061c ||
    c === 0x200b ||
    c === 0x200e ||
    c === 0x200f ||
    c === 0xfeff ||
    (c >= 0xd800 && c <= 0xdfff) ||
    c === 0x00ad ||
    c === 0x034f ||
    c === 0x115f ||
    c === 0x1160 ||
    c === 0x180e ||
    (c >= 0x2060 && c <= 0x2064) ||
    c === 0x3164 ||
    c === 0xffa0 ||
    (c >= 0xfff9 && c <= 0xfffb) ||
    (c >= 0xe0000 && c <= 0xe007f)
  );
};

/** SEC-06 (ticket 044e) : vrai si un caractère du texte est refusé dans un nom (même liste). */
export const hasInvisible = (text: string): boolean => [...text].some(isInvisible);

/** SEC-06 (tickets 044, 044c) : texte non vide après trim(), sans caractère invisible. */
const visibleName = (text: string): string => {
  const name = validateName(text);
  if (hasInvisible(name)) throw new InputError('NAME_INVALID_CHAR');
  return name;
};

/** SEC-06 : nom non vide, 100 points de code au plus, sans caractère invisible, après trim(). */
export const validateMemberName = (text: string): string => {
  const name = validateName(text);
  const chars = [...name];
  if (chars.length > MEMBER_NAME_MAX) throw new InputError('NAME_TOO_LONG');
  if (chars.some(isInvisible)) throw new InputError('NAME_INVALID_CHAR');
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

/** EX-07 : créneau hebdomadaire ; un groupe (lot 1) ; lieu et nom facultatifs. */
export type SlotInput = {
  weekday: number; // 1 = lundi … 7 = dimanche
  startTime: string; // HH:MM
  durationMin: number;
  place: string | null;
  name: string | null;
  groupId: number;
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** RM-04 : heure HH:MM de 00:00 à 23:59. */
export const isTime = (text: string) => HHMM.test(text);
const optional = (text: string | null) =>
  text === null || text.trim() === '' ? null : text.trim();
/** SEC-06 (ticket 044c) : comme `optional`, et refuse un caractère invisible. */
const optionalVisible = (text: string | null) => {
  const value = optional(text);
  if (value !== null && hasInvisible(value)) throw new InputError('NAME_INVALID_CHAR');
  return value;
};

/**
 * EX-07 : jour 1 à 7, heure HH:MM, durée de 1 min à 24 h, un groupe ; lieu et nom vides → aucun ;
 * SEC-06 (ticket 044c) : lieu et nom sans caractère invisible.
 */
export const validateSlot = (input: SlotInput): SlotInput => {
  if (!Number.isInteger(input.weekday) || input.weekday < 1 || input.weekday > 7)
    throw new InputError('WEEKDAY_INVALID');
  if (!HHMM.test(input.startTime)) throw new InputError('TIME_INVALID');
  if (!Number.isInteger(input.durationMin) || input.durationMin < 1 || input.durationMin > 1440)
    throw new InputError('DURATION_INVALID');
  if (!Number.isInteger(input.groupId) || input.groupId < 1) throw new InputError('GROUP_REQUIRED');
  return {
    weekday: input.weekday,
    startTime: input.startTime,
    durationMin: input.durationMin,
    place: optionalVisible(input.place),
    name: optionalVisible(input.name),
    groupId: input.groupId,
  };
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

/** EX-15 : un appel à enregistrer ; `slotId` nul : appel sans créneau (EX-39). */
export type RollCallInput = {
  slotId: number | null;
  groupId: number;
  date: string;
  startTime: string;
  statuses: MemberStatus[];
  comment: string | null;
};

/** EX-15 : date RM-04, heure HH:MM, un groupe, statuts connus sans membre en double, commentaire borné. */
export const validateRollCall = (input: RollCallInput): RollCallInput => {
  validateDate(input.date);
  if (!HHMM.test(input.startTime)) throw new InputError('TIME_INVALID');
  if (!isId(input.groupId)) throw new InputError('GROUP_REQUIRED');
  if (input.slotId !== null && !isId(input.slotId)) throw new InputError('SLOT_INVALID');
  const statuses = validateStatuses(input.statuses);
  const comment = validateComment(input.comment);
  return {
    slotId: input.slotId,
    groupId: input.groupId,
    date: input.date,
    startTime: input.startTime,
    statuses,
    comment,
  };
};
