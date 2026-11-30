// Règles d'un créneau, hebdomadaire (EX-07, EX-34) ou ponctuel (F-10, EX-33), sorties de
// validation.ts au ticket 049. Une erreur porte un code, jamais la saisie (ABS-04).
import { InputError, isId, isTime, optionalVisible, validateDate } from '@/domain/validation';

type SlotFields = {
  startTime: string; // HH:MM
  durationMin: number;
  place: string | null;
  name: string | null;
  /** Groupes appelés ensemble (F-11) ; l'ordre est sans effet. */
  groupIds: number[];
};

/**
 * EX-07, EX-34 : créneau hebdomadaire (un jour, aucune date) ; F-10, EX-33 (ticket 049b) :
 * ponctuel (`weekday` nul, ses dates). Le type se lit sur `weekday`, il n'a pas de champ à lui.
 */
export type SlotInput =
  | (SlotFields & { weekday: number; dates?: never }) // 1 = lundi … 7 = dimanche
  | (SlotFields & { weekday: null; dates: string[] });

/** Q14 (file du porteur) : au plus 60 dates pour un ponctuel (borne d'une saisie, SEC-06). */
export const SLOT_DATES_MAX = 60;

/**
 * EX-34 (ticket 049) : une liste d'identifiants valides, un au moins (sinon `GROUP_REQUIRED`),
 * sans doublon (`GROUP_DUPLICATE`). Pas de borne du nombre : la saison les limite déjà.
 */
const validateGroupIds = (groupIds: unknown): number[] => {
  if (!Array.isArray(groupIds) || groupIds.length === 0 || !groupIds.every(isId))
    throw new InputError('GROUP_REQUIRED');
  if (new Set(groupIds).size !== groupIds.length) throw new InputError('GROUP_DUPLICATE');
  return [...groupIds];
};

/**
 * EX-33 (ticket 049b) : une date au moins (`DATES_REQUIRED`), 60 au plus (`TOO_MANY_DATES`, vu
 * avant de lire les dates), chacune AAAA-MM-JJ (RM-04), sans doublon (`DATE_DUPLICATE`) ; triées.
 */
const validateDates = (dates: unknown): string[] => {
  if (!Array.isArray(dates) || dates.length === 0) throw new InputError('DATES_REQUIRED');
  if (dates.length > SLOT_DATES_MAX) throw new InputError('TOO_MANY_DATES');
  const valid = dates.map((d: unknown) => validateDate(typeof d === 'string' ? d : ''));
  if (new Set(valid).size !== valid.length) throw new InputError('DATE_DUPLICATE');
  return valid.sort();
};

/**
 * EX-34 (ticket 049, avant l'écran à plusieurs groupes du 050) : l'écran montre un seul groupe,
 * le premier du créneau. S'il n'a pas changé, tous les groupes du créneau sont gardés (changer le
 * lieu ou le nom ne retire aucun groupe) ; sinon le groupe choisi seul ; aucun choix : aucun.
 */
export const keptGroupIds = (chosen: number | null, current: number[]): number[] => {
  if (chosen === null) return [];
  return current[0] === chosen ? [...current] : [chosen];
};

/**
 * EX-07 : jour 1 à 7, ou aucun pour un ponctuel (EX-33 : ses dates, `validateDates`) ; heure
 * HH:MM, durée de 1 min à 24 h ; EX-34 : un groupe au moins, sans doublon ; lieu et nom vides →
 * aucun ; SEC-06 (ticket 044c) : lieu et nom sans caractère invisible. Les dates reçues avec un
 * hebdomadaire ne sont pas reprises.
 */
export const validateSlot = (input: SlotInput): SlotInput => {
  const oneOff = input.weekday === null;
  if (!oneOff && (!Number.isInteger(input.weekday) || input.weekday < 1 || input.weekday > 7))
    throw new InputError('WEEKDAY_INVALID');
  if (!isTime(input.startTime)) throw new InputError('TIME_INVALID');
  if (!Number.isInteger(input.durationMin) || input.durationMin < 1 || input.durationMin > 1440)
    throw new InputError('DURATION_INVALID');
  const groupIds = validateGroupIds(input.groupIds);
  const fields: SlotFields = {
    startTime: input.startTime,
    durationMin: input.durationMin,
    place: optionalVisible(input.place),
    name: optionalVisible(input.name),
    groupIds,
  };
  return input.weekday === null
    ? { weekday: null, ...fields, dates: validateDates(input.dates) }
    : { weekday: input.weekday, ...fields };
};
