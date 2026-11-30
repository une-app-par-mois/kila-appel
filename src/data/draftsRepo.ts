// Brouillon d'appel (EX-14, ADR-006, zone sensible) : un seul à la fois (id = 1), né au premier
// changement, écrit à chaque appui, effacé à l'enregistrement (sessionRecord) ou à l'abandon.
// Seul ce dépôt le lit (contrôle de staticChecks) : jamais les statistiques ni l'historique.
// Requêtes paramétrées seulement ; aucun nom dans les erreurs (ABS-04).

import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';
import { DataError } from '@/data/errors';
import {
  type AttendanceStatus,
  InputError,
  isAttendanceStatus,
  isId,
  isTime,
  validateComment,
  validateDate,
} from '@/domain/validation';

/** L'appel auquel appartient le brouillon ; `startedAt` : ouverture de l'appel (HH:MM). */
export type DraftTarget = {
  slotId: number | null;
  groupId: number;
  date: string;
  startedAt: string;
};

/**
 * `groupId` : premier groupe utilisable du brouillon (actif, et lié au créneau pour un appel de
 * créneau) par nom puis identifiant, sinon le premier ; nul si ses groupes ont tous été supprimés
 * depuis (le brouillon reste, pour pouvoir l'abandonner). `groupName` : leurs noms joints, dans
 * le même ordre (ticket 051). `resumable` faux : saison plus active ; pour un créneau, plus aucun
 * de ses groupes actif ; sans créneau, son groupe archivé. Le brouillon ne peut plus qu'être
 * abandonné (revues des tickets 011 et 051).
 */
export type RollCallDraft = {
  slotId: number | null;
  groupId: number | null;
  groupName: string | null;
  date: string;
  startedAt: string;
  comment: string | null;
  statuses: Record<number, AttendanceStatus>;
  resumable: boolean;
};

type DraftRow = {
  slot_id: number | null;
  date: string;
  started_at: string;
  comment: string | null;
  season_active: number;
  slot_usable: number;
};
type DraftGroupRow = { id: number; name: string; usable: number };

/**
 * Même appel : même créneau et même date ; tous les groupes d'un créneau font un seul appel
 * (F-11, ticket 051). Sans créneau (EX-39) : même date et même groupe.
 */
export const sameCall = (
  draft: { slotId: number | null; groupId: number | null; date: string },
  target: { slotId: number | null; groupId: number; date: string },
) =>
  draft.slotId === target.slotId &&
  draft.date === target.date &&
  (target.slotId !== null || draft.groupId === target.groupId);

/** Sans créneau (EX-39) : le groupe choisi et sa saison. */
const freeGroup = async (tx: Db, groupId: number) => {
  const [group] = await tx.query<{ season_id: number }>(
    'SELECT season_id FROM groups WHERE id = ?',
    [groupId],
  );
  if (!group) throw new DataError('NOT_FOUND');
  return { seasonId: group.season_id, groupIds: [groupId] };
};

/**
 * Créneau (F-11, ticket 051) : tous ses groupes actifs de sa saison (RM-03 : un lien forgé vers
 * une autre saison est ignoré) ; celui de l'appel doit en être un.
 */
const slotGroups = async (tx: Db, target: DraftTarget) => {
  const rows = await tx.query<{ id: number; season_id: number }>(
    `SELECT g.id, s.season_id FROM slots s
     JOIN slot_groups sg ON sg.slot_id = s.id JOIN groups g ON g.id = sg.group_id
     WHERE s.id = ? AND g.archived_at IS NULL AND g.season_id = s.season_id ORDER BY g.id`,
    [target.slotId],
  );
  const seasonId = rows[0]?.season_id;
  if (seasonId === undefined || !rows.some((g) => g.id === target.groupId))
    throw new DataError('NOT_FOUND');
  return { seasonId, groupIds: rows.map((g) => g.id) };
};

// Lien d'un créneau à un groupe actif de sa saison (F-11, RM-03).
const ACTIVE_SLOT_GROUP = `SELECT 1 FROM slot_groups sg JOIN slots sl ON sl.id = sg.slot_id
  JOIN groups ga ON ga.id = sg.group_id
  WHERE ga.archived_at IS NULL AND ga.season_id = sl.season_id`;

export const draftsRepo = (db: Db) => {
  const read = async (tx: Db): Promise<RollCallDraft | null> => {
    const [row] = await tx.query<DraftRow>(
      `SELECT d.slot_id, d.date, d.started_at, d.comment,
         EXISTS (SELECT 1 FROM seasons se WHERE se.id = d.season_id AND se.is_active = 1)
           AS season_active,
         EXISTS (${ACTIVE_SLOT_GROUP} AND sg.slot_id = d.slot_id) AS slot_usable
       FROM roll_call_drafts d WHERE d.id = 1`,
    );
    if (!row) return null;
    // Groupes du brouillon : ceux écrits à sa création ; `usable` : actif, et lié au créneau.
    const groups = await tx.query<DraftGroupRow>(
      `SELECT g.id, g.name, (g.archived_at IS NULL AND (d.slot_id IS NULL OR EXISTS (
           ${ACTIVE_SLOT_GROUP} AND sg.slot_id = d.slot_id AND sg.group_id = g.id
         ))) AS usable
       FROM roll_call_drafts d
       JOIN roll_call_draft_groups dg ON dg.draft_id = d.id
       JOIN groups g ON g.id = dg.group_id
       WHERE d.id = 1 ORDER BY g.name, g.id`,
    );
    const statuses: Record<number, AttendanceStatus> = {};
    for (const { member_id, status } of await tx.query<{ member_id: number; status: string }>(
      'SELECT member_id, status FROM roll_call_draft_statuses WHERE draft_id = 1',
    )) {
      if (isAttendanceStatus(status)) statuses[member_id] = status;
    }
    return {
      slotId: row.slot_id,
      // Premier groupe utilisable par nom puis identifiant, comme l'appel manquant (EX-17).
      groupId: (groups.find((g) => g.usable === 1) ?? groups[0])?.id ?? null,
      groupName: groups.length > 0 ? joinFr(groups.map((g) => g.name)) : null,
      date: row.date,
      startedAt: row.started_at,
      comment: row.comment,
      statuses,
      // Même règle que sameCall : un créneau se reprend tant qu'un de ses groupes est actif ;
      // sans créneau, tant que son groupe l'est.
      resumable:
        row.season_active === 1 &&
        (row.slot_id !== null ? row.slot_usable === 1 : groups.some((g) => g.usable === 1)),
    };
  };

  /** Le brouillon de cet appel, créé s'il n'existe pas ; celui d'un autre appel est refusé. */
  const ensure = async (tx: Db, target: DraftTarget, now: string) => {
    validateDate(target.date);
    if (!isTime(target.startedAt)) throw new InputError('TIME_INVALID');
    if (!isId(target.groupId) || (target.slotId !== null && !isId(target.slotId)))
      throw new DataError('NOT_FOUND');
    const existing = await read(tx);
    if (existing) {
      if (!sameCall(existing, target)) throw new DataError('DRAFT_IN_PROGRESS');
      await tx.execute('UPDATE roll_call_drafts SET updated_at = ? WHERE id = 1', [now]);
      return;
    }
    const { seasonId, groupIds } =
      target.slotId === null ? await freeGroup(tx, target.groupId) : await slotGroups(tx, target);
    await tx.execute(
      `INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?)`,
      [seasonId, target.slotId, target.date, target.startedAt, now],
    );
    for (const groupId of groupIds)
      await tx.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
        groupId,
      ]);
  };

  return {
    get: (): Promise<RollCallDraft | null> => read(db),

    /** EX-14 : statut d'un membre, écrit aussitôt (le brouillon naît au premier changement). */
    setStatus: async (
      target: DraftTarget,
      memberId: number,
      status: AttendanceStatus,
      now: string,
    ): Promise<void> => {
      if (!isId(memberId) || !isAttendanceStatus(status)) throw new InputError('STATUS_INVALID');
      await db.transaction(async (tx) => {
        await ensure(tx, target, now);
        await tx.execute(
          `INSERT INTO roll_call_draft_statuses (draft_id, member_id, status) VALUES (1, ?, ?)
           ON CONFLICT (draft_id, member_id) DO UPDATE SET status = excluded.status`,
          [memberId, status],
        );
      });
    },

    /** EX-13 EX-14 : commentaire de la séance, écrit aussitôt (nettoyé, 500 caractères au plus). */
    setComment: async (target: DraftTarget, text: string, now: string): Promise<void> => {
      const comment = validateComment(text);
      await db.transaction(async (tx) => {
        // Un commentaire vide ne fait pas naître de brouillon (revue du ticket 011).
        if (comment === null && !(await read(tx))) return;
        await ensure(tx, target, now);
        await tx.execute('UPDATE roll_call_drafts SET comment = ? WHERE id = 1', [comment]);
      });
    },

    /** EX-14 : abandon confirmé ; groupes et statuts partent avec lui (ABS-05). */
    discard: async (): Promise<void> => {
      await db.execute('DELETE FROM roll_call_drafts WHERE id = 1');
    },
  };
};
