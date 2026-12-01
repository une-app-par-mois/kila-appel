// Contrôles communs de l'appel (sessionRecord), de la préparation (sessionStatesRepo) et du
// brouillon (draftChecks), mis en commun au ticket 054b2 (zone sensible) : inscription (RM-03),
// état de la séance (RM-05, EX-36, EX-38, SEC-10), créneau de la saison active, dates d'un
// ponctuel. Lectures seules, dans la transaction de l'appelant ; requêtes paramétrées (SEC-05) ;
// codes seuls dans les erreurs (ABS-04).
import type { Db } from '@/data/db';
import { current } from '@/data/enrollmentsRepo';
import { DataError } from '@/data/errors';
import type { IsoDate, SessionState } from '@/domain/occurrences';
import { isSessionState } from '@/domain/reminders';

/** Créneau de la saison active, avec les dates de sa saison et son horaire. */
export type ActiveSlot = {
  season_id: number;
  start_date: string;
  end_date: string;
  weekday: number | null;
  start_time: string;
  schedule_from: string;
};

/**
 * RM-03 : chaque membre est inscrit, à la date, à l'un des groupes donnés (un membre de deux
 * groupes compte une fois, Q13) ; membres archivés ou inconnus refusés (NOT_ENROLLED). Liste de
 * membres vide : acceptée sans requête ; liste de groupes vide : NOT_ENROLLED avant la requête
 * (protection contre un `IN ()`, erreur de syntaxe SQL). Une requête ; les identifiants sont
 * distincts (validateStatuses), un doublon serait refusé.
 */
export const checkEnrolled = async (
  tx: Db,
  date: IsoDate,
  groupIds: readonly number[],
  memberIds: readonly number[],
): Promise<void> => {
  if (memberIds.length === 0) return;
  if (groupIds.length === 0) throw new DataError('NOT_ENROLLED');
  const groups = groupIds.map((_, i) => `?${i + 2}`).join(', ');
  const members = memberIds.map((_, i) => `?${i + 2 + groupIds.length}`).join(', ');
  const [row] = await tx.query<{ n: number }>(
    `SELECT COUNT(DISTINCT e.member_id) AS n FROM enrollments e
     JOIN members m ON m.id = e.member_id
     WHERE e.group_id IN (${groups}) AND m.archived_at IS NULL AND ${current(1)}
       AND e.member_id IN (${members})`,
    [date, ...groupIds, ...memberIds],
  );
  if (row?.n !== memberIds.length) throw new DataError('NOT_ENROLLED');
};

/** EX-38 : refus propre à l'état de la séance ; aucune séance ou séance préparée : accepté. */
export const refuseState = (state: SessionState | null): void => {
  if (state === 'recorded') throw new DataError('ALREADY_RECORDED');
  if (state === 'cancelled') throw new DataError('SESSION_CANCELLED');
  if (state === 'unscheduled') throw new DataError('SESSION_UNSCHEDULED');
};

/**
 * RM-05, EX-36, EX-38 (054b) : la seule séance du créneau à cette date, pour un appel ou son
 * brouillon. Aucune : null ; préparée : son identifiant (elle se reprend) ; enregistrée, annulée ou
 * non planifiée : refus avec son code (refuseState). SEC-10 : état inconnu, ou séance non
 * enregistrée avec un group_count (043d) ou d'une autre saison que `seasonId` : copie modifiée,
 * jamais reprise (NOT_FOUND). Ordre : état inconnu, enregistrée, copie modifiée, puis état.
 */
export const sessionToResume = async (
  tx: Db,
  slotId: number,
  date: IsoDate,
  seasonId: number,
): Promise<number | null> => {
  const [row] = await tx.query<{
    id: number;
    state: string;
    group_count: number | null;
    season_id: number;
  }>('SELECT id, state, group_count, season_id FROM sessions WHERE slot_id = ? AND date = ?', [
    slotId,
    date,
  ]);
  if (!row) return null;
  if (!isSessionState(row.state)) throw new DataError('NOT_FOUND');
  if (row.state === 'recorded') throw new DataError('ALREADY_RECORDED');
  if (row.group_count !== null || row.season_id !== seasonId) throw new DataError('NOT_FOUND');
  refuseState(row.state);
  return row.id;
};

/** Créneau d'une saison active (sinon NOT_FOUND), avec les dates de sa saison et son horaire. */
export const activeSlot = async (tx: Db, slotId: number): Promise<ActiveSlot> => {
  const [slot] = await tx.query<ActiveSlot>(
    `SELECT sl.season_id, se.start_date, se.end_date, sl.weekday, sl.start_time, sl.schedule_from
     FROM slots sl JOIN seasons se ON se.id = sl.season_id
     WHERE sl.id = ? AND se.is_active = 1`,
    [slotId],
  );
  if (!slot) throw new DataError('NOT_FOUND');
  return slot;
};

/** EX-33 : dates d'un créneau ponctuel (à ne lire que pour lui). */
export const oneOffDates = async (tx: Db, slotId: number): Promise<string[]> =>
  (await tx.query<{ date: string }>('SELECT date FROM slot_dates WHERE slot_id = ?', [slotId])).map(
    (d) => d.date,
  );
