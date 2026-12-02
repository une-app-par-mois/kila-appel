// Brouillon d'appel (EX-14, ADR-006, zone sensible) : un seul à la fois (id = 1), né au premier
// changement, écrit à chaque appui, effacé à l'enregistrement (sessionRecord) ou à l'abandon.
// Ce dépôt l'écrit ; sessionRecord lit aussi ses groupes et s'il peut être repris (ticket 052a) ;
// jamais les statistiques ni l'historique (contrôle EX-14 de staticChecks).
// Requêtes paramétrées seulement ; aucun nom dans les erreurs (ABS-04).

import type { Db } from '@/data/db';
import { checkCallDate, checkMemberCalled, checkSessionState } from '@/data/draftChecks';
import { DataError } from '@/data/errors';
import { isIsoDate } from '@/domain/formats';
import { slotSessionName } from '@/domain/sessionNames';
import {
  type AttendanceStatus,
  InputError,
  isAttendanceStatus,
  isId,
  isTime,
  ROLL_CALL_GROUPS_MAX,
  validateComment,
  validateDate,
} from '@/domain/validation';

/**
 * L'appel auquel appartient le brouillon ; `groupIds` : groupes appelés, fixés à l'ouverture de
 * l'appel (ticket 052b1) ; `startedAt` : ouverture de l'appel (HH:MM).
 */
export type DraftTarget = {
  slotId: number | null;
  groupIds: readonly number[];
  date: string;
  startedAt: string;
};

/**
 * `groups` : groupes appelés du brouillon par nom puis identifiant (ordre SQL binaire), archivés ou
 * retirés du créneau depuis compris ; vide si tous ont été supprimés (le brouillon reste, pour
 * pouvoir l'abandonner). `sessionName` : nom de l'appel (EX-09, Q17, 066c) : nom actuel de son
 * créneau, sinon ses groupes joints dans l'ordre des sections (sortGroups, qui peut différer de
 * celui de `groups` : « Élite » après « Zèbres » en binaire) ; `null` sans nom ni groupe.
 * `resumable` faux : saison plus active, ou plus aucun groupe du brouillon utilisable (actif, et
 * lié au créneau pour un appel de créneau) ; le brouillon ne peut plus qu'être abandonné, même si
 * un autre groupe du créneau est actif (ses statuts seraient perdus ; revues des tickets 011 et 051).
 */
export type RollCallDraft = {
  slotId: number | null;
  groups: { id: number; name: string }[];
  sessionName: string | null;
  date: string;
  startedAt: string;
  comment: string | null;
  statuses: Record<number, AttendanceStatus>;
  resumable: boolean;
};

type DraftRow = {
  slot_id: number | null;
  slot_name: string | null;
  date: string;
  started_at: string;
  comment: string | null;
  season_active: number;
};
type DraftGroupRow = { id: number; name: string; usable: number };

/**
 * Même appel : même créneau et même date ; tous les groupes d'un créneau font un seul appel
 * (F-11, ticket 051) ; les groupes reçus ne sont pas revérifiés : ceux du brouillon font foi (ticket
 * 052b1). Sans créneau (EX-39) : même date et même groupe. Un brouillon qui ne peut plus être repris n'est le
 * même appel que rien : il bloque (DRAFT_IN_PROGRESS) jusqu'à l'abandon.
 */
export const sameCall = (
  draft: { slotId: number | null; groups: { id: number }[]; date: string; resumable: boolean },
  target: { slotId: number | null; groupIds: readonly number[]; date: string },
) =>
  draft.resumable &&
  draft.slotId === target.slotId &&
  draft.date === target.date &&
  (target.slotId !== null || draft.groups[0]?.id === target.groupIds[0]);

/**
 * Groupes appelés reçus : 1 à 50 identifiants sans doublon ni case vide, un seul sans créneau
 * (EX-39) ; sinon NOT_FOUND. Longueur lue avant les cases : un tableau creux énorme n'est jamais
 * parcouru ; `Array.from` rend `undefined` pour une case vide (revue de sécurité du 052a).
 */
const calledIds = (target: DraftTarget): number[] => {
  const { groupIds } = target;
  const max = target.slotId === null ? 1 : ROLL_CALL_GROUPS_MAX;
  if (!Array.isArray(groupIds) || groupIds.length === 0 || groupIds.length > max)
    throw new DataError('NOT_FOUND');
  const ids: unknown[] = Array.from(groupIds);
  if (!ids.every((id) => typeof id === 'number' && isId(id)) || new Set(ids).size !== ids.length)
    throw new DataError('NOT_FOUND');
  return ids as number[];
};

type Group = { id: number; name: string };

/**
 * Saison active et groupes appelés (par nom puis identifiant), chacun actif (RM-03) : sans
 * créneau (EX-39), le groupe et sa saison ; créneau (F-11), chacun lié au créneau et de sa saison
 * (un lien forgé vers une autre saison est ignoré). Sinon NOT_FOUND.
 */
const calledGroups = async (tx: Db, slotId: number | null, ids: number[]) => {
  type Row = Group & { season_id: number };
  const rows =
    slotId === null
      ? await tx.query<Row>(
          `SELECT g.id, g.name, g.season_id FROM groups g
           JOIN seasons se ON se.id = g.season_id AND se.is_active = 1
           WHERE g.id = ? AND g.archived_at IS NULL`,
          [ids[0] ?? 0],
        )
      : await tx.query<Row>(
          `SELECT g.id, g.name, s.season_id FROM slots s
           JOIN seasons se ON se.id = s.season_id AND se.is_active = 1
           JOIN slot_groups sg ON sg.slot_id = s.id JOIN groups g ON g.id = sg.group_id
           WHERE s.id = ? AND g.archived_at IS NULL AND g.season_id = s.season_id
           ORDER BY g.name, g.id`,
          [slotId],
        );
  const seasonId = rows[0]?.season_id;
  if (seasonId === undefined || !ids.every((id) => rows.some((g) => g.id === id)))
    throw new DataError('NOT_FOUND');
  const groups = rows.filter((g) => ids.includes(g.id)).map(({ id, name }) => ({ id, name }));
  return { seasonId, groups };
};

const NOW_FORM = /^(.{10})T(\d\d:\d\d)$/;

/** Date du jour de `now`, instant de l'appareil (AAAA-MM-JJTHH:MM) ; sinon DATE_INVALID (054b3). */
const todayOf = (now: string): string => {
  const [, date = '', time = ''] = (typeof now === 'string' && NOW_FORM.exec(now)) || [];
  if (!isIsoDate(date) || !isTime(time)) throw new InputError('DATE_INVALID');
  return date;
};

// Lien d'un créneau à un groupe actif de sa saison (F-11, RM-03).
const ACTIVE_SLOT_GROUP = `SELECT 1 FROM slot_groups sg JOIN slots sl ON sl.id = sg.slot_id
  JOIN groups ga ON ga.id = sg.group_id
  WHERE ga.archived_at IS NULL AND ga.season_id = sl.season_id`;

export const draftsRepo = (db: Db) => {
  const read = async (tx: Db): Promise<RollCallDraft | null> => {
    const [row] = await tx.query<DraftRow>(
      `SELECT d.slot_id, d.date, d.started_at, d.comment,
         (SELECT sl.name FROM slots sl WHERE sl.id = d.slot_id) AS slot_name,
         EXISTS (SELECT 1 FROM seasons se WHERE se.id = d.season_id AND se.is_active = 1)
           AS season_active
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
      groups: groups.map(({ id, name }) => ({ id, name })),
      sessionName: slotSessionName(row.slot_name, groups) || null,
      date: row.date,
      startedAt: row.started_at,
      comment: row.comment,
      statuses,
      resumable: row.season_active === 1 && groups.some((g) => g.usable === 1),
    };
  };

  /**
   * Le brouillon de cet appel, créé s'il n'existe pas, avec exactement ses groupes appelés ; celui
   * d'un autre appel est refusé. Rend les groupes du brouillon : l'écran les reprend aussitôt, le
   * brouillon en base est la seule source (ticket 052b1). À sa naissance seulement (054b3) : date
   * de l'appel (draftChecks.checkCallDate) et, pour un créneau, état de la séance (RM-05).
   */
  const ensure = async (tx: Db, target: DraftTarget, now: string): Promise<Group[]> => {
    const today = todayOf(now);
    validateDate(target.date);
    if (!isTime(target.startedAt)) throw new InputError('TIME_INVALID');
    if (target.slotId !== null && !isId(target.slotId)) throw new DataError('NOT_FOUND');
    const ids = calledIds(target);
    const existing = await read(tx);
    if (existing) {
      if (!sameCall(existing, target)) throw new DataError('DRAFT_IN_PROGRESS');
      await tx.execute('UPDATE roll_call_drafts SET updated_at = ? WHERE id = 1', [now]);
      return existing.groups;
    }
    const { seasonId, groups } = await calledGroups(tx, target.slotId, ids);
    await checkCallDate(tx, target, seasonId, today);
    if (target.slotId !== null) await checkSessionState(tx, target.slotId, target.date, seasonId);
    await tx.execute(
      `INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?)`,
      [seasonId, target.slotId, target.date, target.startedAt, now],
    );
    for (const groupId of ids)
      await tx.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
        groupId,
      ]);
    return groups;
  };

  return {
    get: (): Promise<RollCallDraft | null> => read(db),

    /**
     * EX-14 : statut d'un membre, écrit aussitôt (le brouillon naît au premier changement) ; rend
     * les groupes du brouillon. RM-03 (054b3) : le membre est inscrit à la date à l'un d'eux.
     */
    setStatus: async (
      target: DraftTarget,
      memberId: number,
      status: AttendanceStatus,
      now: string,
    ): Promise<Group[]> => {
      if (!isId(memberId) || !isAttendanceStatus(status)) throw new InputError('STATUS_INVALID');
      return db.transaction(async (tx) => {
        const groups = await ensure(tx, target, now);
        await checkMemberCalled(
          tx,
          target.date,
          groups.map((g) => g.id),
          memberId,
        );
        await tx.execute(
          `INSERT INTO roll_call_draft_statuses (draft_id, member_id, status) VALUES (1, ?, ?)
           ON CONFLICT (draft_id, member_id) DO UPDATE SET status = excluded.status`,
          [memberId, status],
        );
        return groups;
      });
    },

    /**
     * EX-13 EX-14 : commentaire de la séance, écrit aussitôt (nettoyé, 500 caractères au plus) ;
     * rend les groupes du brouillon, `null` si aucun brouillon n'existe ni ne naît.
     */
    setComment: async (target: DraftTarget, text: string, now: string): Promise<Group[] | null> => {
      const comment = validateComment(text);
      return db.transaction(async (tx) => {
        // Un commentaire vide ne fait pas naître de brouillon (revue du ticket 011).
        if (comment === null && !(await read(tx))) return null;
        const groups = await ensure(tx, target, now);
        await tx.execute('UPDATE roll_call_drafts SET comment = ? WHERE id = 1', [comment]);
        return groups;
      });
    },

    /** EX-14 : abandon confirmé ; groupes et statuts partent avec lui (ABS-05). */
    discard: async (): Promise<void> => {
      await db.execute('DELETE FROM roll_call_drafts WHERE id = 1');
    },
  };
};
