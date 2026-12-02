// Nom d'une séance (Q17, EX-09, ticket 066a), comme l'écran d'appel : nom du créneau s'il en a un,
// sinon ses groupes joints (F-11). Lu par l'historique, le détail, « Rétablir la séance » et la
// frise. Requête paramétrée seulement (SEC-05).
import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';
import { sortGroups } from '@/domain/attendance';

export type Named = { id: number; name: string; active: boolean };

/** Nom actuel du créneau de la séance `s` (EX-09, 066a) ; `null` sans créneau ou supprimé. */
export const SLOT_NAME = '(SELECT sl.name FROM slots sl WHERE sl.id = s.slot_id) AS slotName';

/** Ligne de séance lue avec le nom actuel de son créneau (`null` : sans créneau ou supprimé). */
export type SlotNamed = { id: number; slotName: string | null };

/**
 * F-11, Q17 : groupes restants de chaque séance (EX-02), par nom puis identifiant (sortGroups), et le
 * nom de son créneau, retiré de la ligne rendue ; identifiants passés en JSON à `json_each` (SEC-05).
 */
export const withGroups = async <R extends SlotNamed>(db: Db, rows: R[]) => {
  const found = await db.query<{ sessionId: number; id: number; name: string; on: number }>(
    `SELECT sg.session_id AS sessionId, g.id, g.name, g.archived_at IS NULL AS "on"
     FROM session_groups sg JOIN groups g ON g.id = sg.group_id
     WHERE sg.session_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(rows.map((r) => r.id))],
  );
  const bySession = new Map<number, Named[]>();
  for (const g of found) {
    const group = { id: g.id, name: g.name, active: g.on === 1 };
    bySession.set(g.sessionId, [...(bySession.get(g.sessionId) ?? []), group]);
  }
  return rows.map(({ slotName, ...row }) => ({
    row,
    slotName,
    groups: sortGroups(bySession.get(row.id) ?? []),
  }));
};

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
