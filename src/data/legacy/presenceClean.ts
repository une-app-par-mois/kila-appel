// Nettoyage des valeurs de l'ancienne version avant les validateurs de Ki&La (ticket 109, EX-44,
// Q3 a). Trois corrections comptées, sans nom ni valeur (ABS-04, maquette 105b) : caractère
// invisible retiré (par caractère), date de naissance invalide vidée, fin d'inscription ramenée à
// son début. Une date d'archivage ou de fin illisible refuse la reprise (décidé par le porteur le
// 2026-12-04). Le reste est refusé avec une raison étiquetée ; références vérifiées en mémoire.
// Fonctions pures, sans base.
import { isIsoDate, toIsoDate } from '@/domain/formats';
import { hasInvisible } from '@/domain/invisibleText';
import { parsePhone } from '@/domain/phone';
import {
  InputError,
  type InputErrorCode,
  isId,
  isTime,
  optionalVisible,
} from '@/domain/validation';
import type { PresenceRows } from './presenceTypes';

/**
 * Raisons d'un refus : texte trop long (rien n'est tronqué), texte obligatoire vide, date ou heure
 * obligatoire hors RM-04, référence rompue, téléphone non français, règle de Ki&La non tenue,
 * vérification finale en échec ou valeur inconnue.
 */
export type RefusalReason =
  | 'too_long'
  | 'required'
  | 'date'
  | 'reference'
  | 'phone'
  | 'rule'
  | 'verification';

/** Corrections faites, par sorte (les trois de la maquette 105b). */
export type Corrections = { date: number; fin: number; invisible: number };

/** Refus porté par une exception : seule la raison en sort, jamais la valeur (ABS-04). */
export class Refused extends Error {
  constructor(readonly reason: RefusalReason) {
    super(`Reprise refusée : ${reason}`);
  }
}

export const refuse = (reason: RefusalReason): never => {
  throw new Refused(reason);
};

export const ensure = (ok: boolean, reason: RefusalReason) => {
  if (!ok) refuse(reason);
};

const REASONS: Partial<Record<InputErrorCode, RefusalReason>> = {
  NAME_REQUIRED: 'required',
  // Après le retrait des invisibles, seul un texte sans caractère visible reste refusé.
  NAME_INVALID_CHAR: 'required',
  NAME_TOO_LONG: 'too_long',
  COMMENT_TOO_LONG: 'too_long',
  DATE_INVALID: 'date',
  END_BEFORE_START: 'date',
  PHONE_INVALID: 'phone',
};

/** Exécute un validateur de Ki&La ; son code d'erreur devient une raison de refus. */
export const validated = <T>(validate: () => T): T => {
  try {
    return validate();
  } catch (error) {
    if (error instanceof InputError) return refuse(REASONS[error.code] ?? 'rule');
    throw error;
  }
};

/**
 * Texte sans caractère invisible ni de contrôle (liste de SEC-06), chaque retrait compté. Les
 * blancs autour (tabulation, saut de ligne) sont retirés d'abord, sans être comptés (revue).
 */
export const stripInvisible = (text: string, tally: Corrections): string => {
  const chars = [...text.trim()];
  const kept = chars.filter((c) => !hasInvisible(c));
  tally.invisible += chars.length - kept.length;
  return kept.join('');
};

/**
 * Lieu ou nom de créneau : invisibles retirés ; vide ou fait d'espaces, NULL sans correction ;
 * sans caractère visible (marques combinantes seules), refusé (`rule`).
 */
export const optionalLabel = (text: string | null, tally: Corrections): string | null => {
  if (text === null) return null;
  const cleaned = stripInvisible(text, tally);
  try {
    return optionalVisible(cleaned);
  } catch {
    return refuse('rule');
  }
};

/** EX-05 : téléphone français ramené à 10 chiffres (espaces, points, +33), sinon refusé. */
export const phone = (text: string, tally: Corrections): string => {
  // Les blancs, partout dans le numéro, ne sont pas des corrections (revue de sécurité).
  const parsed = parsePhone(stripInvisible(text.replace(/\s/g, ''), tally));
  return parsed ?? refuse('phone');
};

/** RM-04 : date obligatoire, sinon refus. */
export const requiredDate = (value: string): string => (isIsoDate(value) ? value : refuse('date'));

/** RM-04 : heure obligatoire HH:MM, sinon refus. */
export const requiredTime = (value: string): string => (isTime(value) ? value : refuse('date'));

/** EX-03, RM-04 : date de naissance ; invalide ou après `today`, vidée et comptée. */
export const birthDate = (value: string | null, tally: Corrections, today: string) => {
  if (value === null || (isIsoDate(value) && value <= today)) return value;
  tally.date += 1;
  return null;
};

/** RM-04 : date facultative (fin d'inscription) ; invalide, refus (porteur, 2026-12-04). */
export const optionalDate = (value: string | null): string | null =>
  value === null ? null : requiredDate(value);

// Horodatage ISO 8601 (`toISOString`, avec fuseau) ou format de SQLite `AAAA-MM-JJ HH:MM:SS`, sans
// fuseau, lu en UTC comme le fait SQLite (changé après contradiction) ; ou date seule.
const ISO_STAMP =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;
const SQLITE_STAMP = /^(\d{4}-\d{2}-\d{2}) (([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,3})?)$/;

/** Horodatage → date locale de l'appareil (AAAA-MM-JJ), ou null s'il est illisible. */
export const localDate = (stamp: string): string | null => {
  if (isIsoDate(stamp)) return stamp;
  const sqlite = SQLITE_STAMP.exec(stamp);
  const day = sqlite?.[1] ?? ISO_STAMP.exec(stamp)?.[1];
  // Le moteur JavaScript accepterait un 30 février en passant au mois suivant.
  if (day === undefined || !isIsoDate(day)) return null;
  const local = toIsoDate(new Date(sqlite ? `${day}T${sqlite[2]}Z` : stamp));
  return isIsoDate(local) ? local : null;
};

/** Horodatage obligatoire ramené à sa date locale, sinon refus. */
export const requiredStamp = (stamp: string): string => localDate(stamp) ?? refuse('date');

/** Horodatage facultatif (archivage) ramené à sa date locale ; illisible, refus (porteur). */
export const optionalStamp = (stamp: string | null): string | null =>
  stamp === null ? null : requiredStamp(stamp);

/** Valeur traduite par une table fixe ; inconnue (y compris `constructor`…), refus. */
export const translate = <T extends string>(table: Readonly<Record<string, T>>, key: string): T =>
  Object.hasOwn(table, key) ? (table[key] as T) : refuse('verification');

const ids = (list: readonly { id: number }[]) => new Set(list.map((row) => row.id));
const refersTo = (set: ReadonlySet<number>, id: number | null) =>
  ensure(id === null || set.has(id), 'reference');

/** Références vérifiées en mémoire, avant toute écriture (refus `reference`, SEC-11). */
export const checkReferences = (r: PresenceRows) => {
  // Identifiants `id` et `…Id` : entiers de 1 ou plus, comme dans Ki&La (revue de sécurité).
  for (const list of Object.values(r) as readonly Record<string, unknown>[][]) {
    for (const row of list) {
      for (const [field, value] of Object.entries(row)) {
        const isKey = field === 'id' || field.endsWith('Id');
        if (isKey) ensure(value === null || (typeof value === 'number' && isId(value)), 'rule');
      }
    }
  }
  const seasons = ids(r.seasons);
  const members = ids(r.members);
  const groups = ids(r.groups);
  const slots = ids(r.slots);
  const sessions = ids(r.sessions);
  for (const g of r.groups) refersTo(seasons, g.seasonId);
  for (const e of r.enrollments) {
    refersTo(members, e.memberId);
    refersTo(groups, e.groupId);
  }
  for (const s of r.slots) refersTo(seasons, s.seasonId);
  for (const sg of r.slotGroups) {
    refersTo(slots, sg.slotId);
    refersTo(groups, sg.groupId);
  }
  for (const d of r.slotDates) refersTo(slots, d.slotId);
  for (const s of r.sessions) {
    refersTo(seasons, s.seasonId);
    refersTo(slots, s.slotId);
  }
  for (const sg of r.sessionGroups) {
    refersTo(sessions, sg.sessionId);
    refersTo(groups, sg.groupId);
  }
  for (const a of r.attendances) {
    refersTo(sessions, a.sessionId);
    refersTo(members, a.memberId);
  }
  for (const a of r.alertAcks) refersTo(members, a.memberId);
  for (const c of r.emergencyContacts) refersTo(members, c.memberId);
};
