// Enregistrement d'un appel (EX-15, tickets 051 et 052a, zone sensible), sorti de sessionsRepo.
// Appel de créneau, hebdomadaire ou ponctuel (F-10, EX-33) : une séance commune aux groupes
// appelés, seuls crédités (F-11, EX-34, RM-03 ; décision du porteur du 2026-11-30). Appel sans
// créneau (EX-39) : un groupe. Une transaction ; requêtes paramétrées seulement (SEC-05) ; aucun
// nom dans les erreurs (ABS-04). Efface le brouillon de l'appel enregistré, jamais un autre (EX-14).
import type { Db } from '@/data/db';
import { current } from '@/data/enrollmentsRepo';
import { DataError } from '@/data/errors';
import { isSlotDate } from '@/domain/occurrences';
import {
  InputError,
  type RollCallInput,
  validateDate,
  validateRollCall,
} from '@/domain/validation';

type Bounds = { season_id: number; start_date: string; end_date: string };
type Call = ReturnType<typeof validateRollCall>;

// Paramètres numérotés des n groupes appelés, à partir de `?from` (SEC-05).
const inList = (n: number, from: number) =>
  Array.from({ length: n }, (_, i) => `?${i + from}`).join(', ');

// Groupe actif lié au créneau (?1), de sa saison : un lien forgé vers une autre saison n'est pas
// crédité (RM-03, 051).
const LINKED = `g.archived_at IS NULL AND EXISTS (SELECT 1 FROM slot_groups sg
  WHERE sg.slot_id = sl.id AND sg.group_id = g.id)`;

/**
 * Groupes appelables (052a, décision du porteur du 2026-11-30), parmi ceux reçus : de la saison
 * du créneau, et actifs liés au créneau, ou dans le brouillon de CET appel (même créneau, même
 * date, même saison), s'il peut encore être repris (un de ses groupes actif et lié, règle
 * `resumable` du brouillon, 051) : un groupe archivé ou retiré du créneau pendant l'appel reste
 * crédité.
 */
const callable = (n: number) => `SELECT g.id FROM groups g JOIN slots sl ON sl.id = ?1
  WHERE g.id IN (${inList(n, 3)}) AND g.season_id = sl.season_id AND ((${LINKED}) OR EXISTS (
    SELECT 1 FROM roll_call_drafts d JOIN roll_call_draft_groups dg ON dg.draft_id = d.id
    WHERE d.id = 1 AND d.slot_id = sl.id AND d.date = ?2 AND d.season_id = sl.season_id
      AND dg.group_id = g.id AND EXISTS (
        SELECT 1 FROM roll_call_draft_groups du JOIN groups gu ON gu.id = du.group_id
        JOIN slot_groups su ON su.slot_id = sl.id AND su.group_id = gu.id
        WHERE du.draft_id = d.id AND gu.archived_at IS NULL AND gu.season_id = sl.season_id)))`;

/** Au moins un groupe appelé est encore actif et lié au créneau (051, `resumable`). */
const linked = (n: number) => `SELECT g.id FROM groups g JOIN slots sl ON sl.id = ?1
  WHERE g.id IN (${inList(n, 2)}) AND g.season_id = sl.season_id AND ${LINKED} LIMIT 1`;

/** Groupes écrits et saison d'un appel de créneau ; contrôle de son jour et de son heure. */
const slotCall = async (tx: Db, call: Call & { slotId: number }, today: string) => {
  const [slot] = await tx.query<
    Bounds & { weekday: number | null; start_time: string; schedule_from: string }
  >(
    `SELECT sl.season_id, se.start_date, se.end_date, sl.weekday, sl.start_time, sl.schedule_from
     FROM slots sl JOIN seasons se ON se.id = sl.season_id
     WHERE sl.id = ? AND se.is_active = 1`,
    [call.slotId],
  );
  if (!slot) throw new DataError('NOT_FOUND');
  // F-11 RM-03 (052a) : chaque groupe appelé doit pouvoir l'être, sinon rien n'est écrit.
  const allowed = new Set(
    (
      await tx.query<{ id: number }>(callable(call.groupIds.length), [
        call.slotId,
        call.date,
        ...call.groupIds,
      ])
    ).map((g) => g.id),
  );
  if (!call.groupIds.every((id) => allowed.has(id))) throw new DataError('NOT_FOUND');
  if (!(await tx.query(linked(call.groupIds.length), [call.slotId, ...call.groupIds])).length)
    throw new DataError('NOT_FOUND');
  if (call.date < slot.start_date || call.date > slot.end_date)
    throw new InputError('DATE_OUTSIDE_SEASON');
  // EX-33 : les dates d'un ponctuel ne sont lues que pour lui.
  const dates =
    slot.weekday === null
      ? (
          await tx.query<{ date: string }>('SELECT date FROM slot_dates WHERE slot_id = ?', [
            call.slotId,
          ])
        ).map((d) => d.date)
      : undefined;
  const schedule = { weekday: slot.weekday, scheduleFrom: slot.schedule_from, dates };
  // EX-17 : une vraie séance du créneau : son jour, son heure, jamais future.
  if (call.startTime !== slot.start_time || !isSlotDate(schedule, call.date, today))
    throw new DataError('NOT_A_SLOT_SESSION');
  // RM-05 : une séance par créneau et par date, quel que soit son état.
  const [taken] = await tx.query<{ id: number }>(
    'SELECT id FROM sessions WHERE slot_id = ? AND date = ?',
    [call.slotId, call.date],
  );
  if (taken) throw new DataError('ALREADY_RECORDED');
  return { seasonId: slot.season_id, groupIds: call.groupIds };
};

/** Saison d'un appel sans créneau (EX-39) : groupe actif de la saison active, jamais futur. */
const freeCall = async (tx: Db, call: Call, today: string) => {
  const [group] = await tx.query<Bounds>(
    `SELECT g.season_id, s.start_date, s.end_date FROM groups g
     JOIN seasons s ON s.id = g.season_id
     WHERE g.id = ? AND g.archived_at IS NULL AND s.is_active = 1`,
    [call.groupIds[0]],
  );
  if (!group) throw new DataError('NOT_FOUND');
  if (call.date < group.start_date || call.date > group.end_date)
    throw new InputError('DATE_OUTSIDE_SEASON');
  if (call.date > today) throw new InputError('DATE_IN_FUTURE');
  return { seasonId: group.season_id, groupIds: call.groupIds };
};

/**
 * RM-03 : chaque membre de la liste est inscrit, à la date, à l'un des groupes appelés (un membre
 * de deux groupes n'a qu'une présence, Q13) ; membres archivés refusés. Une requête.
 */
const checkEnrolled = async (tx: Db, call: Call, groupIds: number[]) => {
  const ids = call.statuses.map((x) => x.memberId);
  if (ids.length === 0) return;
  const groups = groupIds.map((_, i) => `?${i + 2}`).join(', ');
  const members = ids.map((_, i) => `?${i + 2 + groupIds.length}`).join(', ');
  const [row] = await tx.query<{ n: number }>(
    `SELECT COUNT(DISTINCT e.member_id) AS n FROM enrollments e
     JOIN members m ON m.id = e.member_id
     WHERE e.group_id IN (${groups}) AND m.archived_at IS NULL AND ${current(1)}
       AND e.member_id IN (${members})`,
    [call.date, ...groupIds, ...ids],
  );
  if (row?.n !== ids.length) throw new DataError('NOT_ENROLLED');
};

/**
 * EX-15 : enregistre la séance, ses groupes figés et une présence par membre, d'un bloc ; rend son
 * identifiant. `today` : jour de l'appareil (une séance n'est jamais future).
 */
export const recordSession = async (
  db: Db,
  today: string,
  input: RollCallInput,
): Promise<number> => {
  const call = validateRollCall(input);
  validateDate(today);
  return db.transaction(async (tx) => {
    const { slotId } = call;
    const { seasonId, groupIds } =
      slotId === null
        ? await freeCall(tx, call, today)
        : await slotCall(tx, { ...call, slotId }, today);
    await checkEnrolled(tx, call, groupIds);
    const { lastInsertRowId: id } = await tx.execute(
      `INSERT INTO sessions (season_id, slot_id, date, start_time, state, comment)
       VALUES (?, ?, ?, ?, 'recorded', ?)`,
      [seasonId, slotId, call.date, call.startTime, call.comment],
    );
    for (const groupId of groupIds)
      await tx.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
        id,
        groupId,
      ]);
    // RM-03 (043, 043d) : nombre de groupes écrits, figé ici et jamais changé ensuite (F-11).
    await tx.execute(
      `UPDATE sessions SET group_count =
         (SELECT count(*) FROM session_groups WHERE session_id = ?1) WHERE id = ?1`,
      [id],
    );
    for (const { memberId, status } of call.statuses)
      await tx.execute('INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, ?)', [
        id,
        memberId,
        status,
      ]);
    // EX-14 : le brouillon de cet appel disparaît dans la même écriture, jamais un autre. Appel de
    // créneau : même créneau et même date ; sans créneau : même date et même groupe.
    if (slotId !== null)
      await tx.execute('DELETE FROM roll_call_drafts WHERE id = 1 AND slot_id = ? AND date = ?', [
        slotId,
        call.date,
      ]);
    else
      await tx.execute(
        `DELETE FROM roll_call_drafts WHERE id = 1 AND slot_id IS NULL AND date = ?
           AND EXISTS (SELECT 1 FROM roll_call_draft_groups WHERE draft_id = 1 AND group_id = ?)`,
        [call.date, call.groupIds[0]],
      );
    return id;
  });
};
