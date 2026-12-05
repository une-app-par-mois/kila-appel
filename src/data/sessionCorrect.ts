// Correction d'une séance enregistrée (EX-18), sortie de sessionsRepo (ticket 111o, 300 lignes).
// Requêtes paramétrées seulement (SEC-05) ; codes seuls dans les erreurs (ABS-04).
import type { Db } from '@/data/db';
import { expectChanged } from '@/data/errors';
import { type MemberStatus, validateComment, validateStatuses } from '@/domain/validation';

/** EX-18 : statuts corrigés (membres de la séance seulement) et commentaire. */
export type Correction = { statuses: MemberStatus[]; comment: string | null };

/**
 * ABS-05 (111o) : `statusChanged` : un statut au moins diffère de l'ancien, lu dans la même
 * transaction ; le commentaire seul n'en change aucun. Décide l'effacement de la copie de secours.
 */
export type CorrectionOutcome = { statusChanged: boolean };

/**
 * EX-18 : corrige statuts et commentaire, d'un bloc. Seuls les membres de la séance (sans ajout) ;
 * permis même saison inactive ou groupe archivé (décision du 2026-11-27).
 */
export const correctSession = async (
  db: Db,
  id: number,
  input: Correction,
): Promise<CorrectionOutcome> => {
  const statuses = validateStatuses(input.statuses);
  const comment = validateComment(input.comment);
  return db.transaction(async (tx) => {
    expectChanged(
      await tx.execute("UPDATE sessions SET comment = ? WHERE id = ? AND state = 'recorded'", [
        comment,
        id,
      ]),
    );
    // Lecture ajoutée (111o) : statuts avant la correction ; les gardes ci-dessous sont inchangées.
    const before = new Map(
      (
        await tx.query<MemberStatus>(
          'SELECT member_id AS memberId, status FROM attendances WHERE session_id = ?',
          [id],
        )
      ).map((a) => [a.memberId, a.status]),
    );
    for (const { memberId, status } of statuses) {
      expectChanged(
        await tx.execute(
          'UPDATE attendances SET status = ? WHERE session_id = ? AND member_id = ?',
          [status, id, memberId],
        ),
      );
    }
    return { statusChanged: statuses.some((x) => before.get(x.memberId) !== x.status) };
  });
};
