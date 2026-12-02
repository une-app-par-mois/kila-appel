// Appel en cours vu par la restauration (ticket 014e, EX-14, ADR-006 ; décision du porteur du
// 2026-11-27) : son existence et le nom de ses groupes, rien d'autre (ni statuts, ni commentaire).
// Seul autre fichier que les dépôts à nommer les tables du brouillon (contrôle de staticChecks).
import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';
import { sortGroups } from '@/domain/attendance';

/** Appel en cours : `groupName` nul si tous ses groupes ont été supprimés depuis. */
export type DraftGroup = { groupName: string | null };

/**
 * Noms joints de tous les groupes de l'appel, dans l'ordre de `sortGroups` comme la carte « Appel
 * en cours » (ticket 073) ; null : aucun appel.
 */
export const draftGroupName = async (db: Db): Promise<DraftGroup | null> => {
  const rows = await db.query<{ id: number | null; name: string | null }>(
    `SELECT g.id, g.name
     FROM roll_call_drafts d
     LEFT JOIN roll_call_draft_groups dg ON dg.draft_id = d.id
     LEFT JOIN groups g ON g.id = dg.group_id
     WHERE d.id = 1`,
  );
  if (rows.length === 0) return null;
  const groups = rows.flatMap(({ id, name }) =>
    id === null || name === null ? [] : [{ id, name }],
  );
  return { groupName: groups.length > 0 ? joinFr(sortGroups(groups).map((g) => g.name)) : null };
};
