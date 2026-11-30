// Appel en cours vu par la restauration (ticket 014e, EX-14, ADR-006 ; décision du porteur du
// 2026-11-27) : son existence et le nom de ses groupes, rien d'autre (ni statuts, ni commentaire).
// Seul autre fichier que les dépôts à nommer les tables du brouillon (contrôle de staticChecks).
import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';

/** Appel en cours : `groupName` nul si tous ses groupes ont été supprimés depuis. */
export type DraftGroup = { groupName: string | null };

/**
 * Noms joints de tous les groupes de l'appel, triés par nom puis identifiant, comme sur l'écran
 * d'appel (ticket 051) ; null : aucun appel.
 */
export const draftGroupName = async (db: Db): Promise<DraftGroup | null> => {
  const rows = await db.query<{ group_name: string | null }>(
    `SELECT g.name AS group_name
     FROM roll_call_drafts d
     LEFT JOIN roll_call_draft_groups dg ON dg.draft_id = d.id
     LEFT JOIN groups g ON g.id = dg.group_id
     WHERE d.id = 1 ORDER BY g.name, g.id`,
  );
  if (rows.length === 0) return null;
  const names = rows.flatMap((r) => (r.group_name === null ? [] : [r.group_name]));
  return { groupName: names.length > 0 ? joinFr(names) : null };
};
