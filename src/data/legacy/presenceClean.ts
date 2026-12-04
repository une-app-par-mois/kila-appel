// Nettoyage des valeurs de l'ancienne version avant les validateurs de Ki&La (ticket 109, EX-44,
// Q3 a). Trois corrections comptées, sans nom ni valeur (ABS-04, maquette 105b) : caractère
// invisible retiré (par caractère), date facultative invalide vidée, fin d'inscription ramenée à son
// début. Le reste est refusé avec une raison étiquetée ; références vérifiées en mémoire.
// Fonctions pures, sans base.
import { isIsoDate, toIsoDate } from '@/domain/formats';
import { hasInvisible } from '@/domain/invisibleText';
import { parsePhone } from '@/domain/phone';
import { InputError, type InputErrorCode, isTime, optionalVisible } from '@/domain/validation';
import type { PresenceRows } from './presenceTypes';

/**
 * Raisons d'un refus : texte trop long (rien n'est tronqué), texte obligatoire vide, date ou heure
 * obligatoire hors RM-04, référence rompue, téléphone non français, règle de Ki&La non tenue,
 * vérification finale en échec ou valeur inconnue.
 */
export type RefusalReason =
  | 'trop_long'
  | 'obligatoire'
  | 'date'
  | 'reference'
  | 'telephone'
  | 'regle'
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
  NAME_REQUIRED: 'obligatoire',
  // Après le retrait des invisibles, seul un texte sans caractère visible reste refusé.
  NAME_INVALID_CHAR: 'obligatoire',
  NAME_TOO_LONG: 'trop_long',
  COMMENT_TOO_LONG: 'trop_long',
  DATE_INVALID: 'date',
  END_BEFORE_START: 'date',
  PHONE_INVALID: 'telephone',
};

/** Exécute un validateur de Ki&La ; son code d'erreur devient une raison de refus. */
export const validated = <T>(validate: () => T): T => {
  try {
    return validate();
  } catch (error) {
    if (error instanceof InputError) return refuse(REASONS[error.code] ?? 'regle');
    throw error;
  }
};

/** Texte sans caractère invisible ni de contrôle (liste de SEC-06), chaque retrait compté. */
export const stripInvisible = (text: string, tally: Corrections): string => {
  const chars = [...text];
  const kept = chars.filter((c) => !hasInvisible(c));
  tally.invisible += chars.length - kept.length;
  return kept.join('');
};

/**
 * Lieu ou nom de créneau : invisibles retirés ; vide ou fait d'espaces, NULL sans correction ;
 * sans caractère visible (marques combinantes seules), refusé (`regle`).
 */
export const optionalLabel = (text: string | null, tally: Corrections): string | null => {
  if (text === null) return null;
  const cleaned = stripInvisible(text, tally);
  try {
    return optionalVisible(cleaned);
  } catch {
    return refuse('regle');
  }
};

/** EX-05 : téléphone français ramené à 10 chiffres (espaces, points, +33), sinon refusé. */
export const phone = (text: string, tally: Corrections): string => {
  const parsed = parsePhone(stripInvisible(text, tally));
  return parsed ?? refuse('telephone');
};

/** RM-04 : date obligatoire, sinon refus. */
export const requiredDate = (value: string): string => (isIsoDate(value) ? value : refuse('date'));

/** RM-04 : heure obligatoire HH:MM, sinon refus. */
export const requiredTime = (value: string): string => (isTime(value) ? value : refuse('date'));

/** RM-04 : date facultative ; invalide (ou après `latest`), vidée et comptée. */
export const optionalDate = (
  value: string | null,
  tally: Corrections,
  latest?: string,
): string | null => {
  if (value === null) return null;
  if (isIsoDate(value) && (latest === undefined || value <= latest)) return value;
  tally.date += 1;
  return null;
};

// Horodatage ISO 8601 de l'ancienne version (`toISOString`), ou date seule.
const STAMP =
  /^(\d{4}-\d{2}-\d{2})(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d))?$/;

/** Horodatage → date locale de l'appareil (AAAA-MM-JJ), ou null s'il est illisible. */
export const localDate = (stamp: string): string | null => {
  const match = STAMP.exec(stamp);
  // Le moteur JavaScript accepterait un 30 février en passant au mois suivant.
  if (match === null || !isIsoDate(match[1] ?? '')) return null;
  if (match[2] === undefined) return stamp;
  const local = toIsoDate(new Date(stamp));
  return isIsoDate(local) ? local : null;
};

/** Horodatage obligatoire ramené à sa date locale, sinon refus. */
export const requiredStamp = (stamp: string): string => localDate(stamp) ?? refuse('date');

/** Horodatage facultatif ramené à sa date locale ; illisible, vidé et compté. */
export const optionalStamp = (stamp: string | null, tally: Corrections): string | null => {
  if (stamp === null) return null;
  const date = localDate(stamp);
  if (date === null) tally.date += 1;
  return date;
};

/** Valeur traduite par une table fixe ; inconnue (y compris `constructor`…), refus. */
export const translate = <T extends string>(table: Readonly<Record<string, T>>, key: string): T =>
  Object.hasOwn(table, key) ? (table[key] as T) : refuse('verification');

const ids = (list: readonly { id: number }[]) => new Set(list.map((row) => row.id));
const refersTo = (set: ReadonlySet<number>, id: number | null) =>
  ensure(id === null || set.has(id), 'reference');

/** Références vérifiées en mémoire, avant toute écriture (refus `reference`, SEC-11). */
export const checkReferences = (r: PresenceRows) => {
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
