// Lecture du nom d'une séance (Q17, EX-09, tickets 066a et 066b) : nom actuel du créneau et groupes
// restants. La règle du nom (`sessionName`, `slotSessionName`) est dans `src/domain/sessionNames.ts`
// (072c). Requête paramétrée seulement (SEC-05).
import type { Db } from '@/data/db';
import { sortGroups } from '@/domain/attendance';
import type { Named } from '@/domain/sessionNames';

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
