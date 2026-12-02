// Nom d'une séance (Q17, EX-09, ticket 066a), comme l'écran d'appel : nom du créneau s'il en a un,
// sinon ses groupes joints (F-11). Règle pure (072c) : la lecture en base (`withGroups`, `SLOT_NAME`)
// reste dans `src/data/sessionNames.ts`. N'importe ni React ni `data` (CONV-10).
import { joinFr } from '@/config/libelles/outils';
import { sortGroups } from '@/domain/attendance';

export type Named = { id: number; name: string; active: boolean };

/** Groupes joints (« Aînés et Poussins ») ; `null` s'il n'en reste aucun (« Groupe supprimé »). */
export const joined = (groups: Named[]) =>
  groups.length > 0 ? joinFr(groups.map((g) => g.name)) : null;

/** Séance fermée : ses groupes actifs, comme « Que s'est-il passé ? » (056), sinon tous. */
export const closedName = (groups: Named[]) =>
  joined(groups.some((g) => g.active) ? groups.filter((g) => g.active) : groups);

/**
 * EX-09, Q17 (décision du porteur du 2026-12-02) : nom du créneau s'il n'est pas vide, même si ses
 * groupes sont archivés ou supprimés ; sinon les groupes joints, actifs seulement pour une séance
 * fermée (`closed`). Créneau renommé : son nom actuel ; supprimé : les groupes.
 */
export const sessionName = ({
  slotName,
  groups,
  closed,
}: {
  slotName: string | null;
  groups: Named[];
  closed: boolean;
}): string | null => {
  const name = slotName?.trim();
  if (name) return name;
  return closed ? closedName(groups) : joined(groups);
};

/**
 * Séance d'un créneau encore ouverte (carte « Maintenant », appel manquant, « Que s'est-il passé ? »,
 * frise, brouillon, 066b) : nom du créneau, sinon ses groupes actifs `groups` joints dans l'ordre de
 * l'appel (052c).
 */
export const slotSessionName = (slotName: string | null, groups: { id: number; name: string }[]) =>
  sessionName({
    slotName,
    groups: sortGroups(groups).map((g) => ({ ...g, active: true })),
    closed: false,
  }) ?? '';
