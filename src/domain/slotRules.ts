// Règles d'un créneau hebdomadaire (EX-07, EX-34), sorties de validation.ts au ticket 049.
// Une erreur porte un code, jamais la saisie (ABS-04).
import { InputError, isId, isTime, optionalVisible } from '@/domain/validation';

/** EX-07, EX-34 : créneau hebdomadaire ; un groupe au moins ; lieu et nom facultatifs. */
export type SlotInput = {
  weekday: number; // 1 = lundi … 7 = dimanche
  startTime: string; // HH:MM
  durationMin: number;
  place: string | null;
  name: string | null;
  /** Groupes appelés ensemble (F-11) ; l'ordre est sans effet. */
  groupIds: number[];
};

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
 * EX-34 (ticket 049, avant l'écran à plusieurs groupes du 050) : l'écran montre un seul groupe,
 * le premier du créneau. S'il n'a pas changé, tous les groupes du créneau sont gardés (changer le
 * lieu ou le nom ne retire aucun groupe) ; sinon le groupe choisi seul ; aucun choix : aucun.
 */
export const keptGroupIds = (chosen: number | null, current: number[]): number[] => {
  if (chosen === null) return [];
  return current[0] === chosen ? [...current] : [chosen];
};

/**
 * EX-07 : jour 1 à 7, heure HH:MM, durée de 1 min à 24 h ; EX-34 : un groupe au moins, sans
 * doublon ; lieu et nom vides → aucun ; SEC-06 (ticket 044c) : lieu et nom sans caractère invisible.
 */
export const validateSlot = (input: SlotInput): SlotInput => {
  if (!Number.isInteger(input.weekday) || input.weekday < 1 || input.weekday > 7)
    throw new InputError('WEEKDAY_INVALID');
  if (!isTime(input.startTime)) throw new InputError('TIME_INVALID');
  if (!Number.isInteger(input.durationMin) || input.durationMin < 1 || input.durationMin > 1440)
    throw new InputError('DURATION_INVALID');
  const groupIds = validateGroupIds(input.groupIds);
  return {
    weekday: input.weekday,
    startTime: input.startTime,
    durationMin: input.durationMin,
    place: optionalVisible(input.place),
    name: optionalVisible(input.name),
    groupIds,
  };
};
