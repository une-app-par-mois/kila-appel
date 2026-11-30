// Contrôles du brouillon d'appel (ticket 054b3, EX-14, RM-03, RM-05, SEC-10, zone sensible) : à
// sa naissance, la date de l'appel et l'état de la séance ; à chaque statut, l'inscription du
// membre. Lectures seules, dans la transaction de l'écriture ; requêtes paramétrées (SEC-05) ;
// codes seuls dans les erreurs (ABS-04). L'écran fait les mêmes contrôles avant (useRollCallTarget) :
// ceux-ci gardent la base d'une cible forgée ou périmée.
import type { Db } from '@/data/db';
import { current } from '@/data/enrollmentsRepo';
import { DataError, expectFound } from '@/data/errors';
import { type IsoDate, isSlotDate } from '@/domain/occurrences';
import { isSessionState } from '@/domain/reminders';
import { InputError } from '@/domain/validation';

type Slot = { weekday: number | null; schedule_from: string };

/**
 * Date de l'appel, dans la saison du brouillon (DATE_OUTSIDE_SEASON). Créneau (EX-17) : une de
 * ses dates, du jour ou passée (isSlotDate ; sinon NOT_A_SLOT_SESSION) ; les dates d'un ponctuel
 * ne sont lues que pour lui (EX-33). Sans créneau (EX-39) : jamais future (DATE_IN_FUTURE).
 */
export const checkCallDate = async (
  tx: Db,
  target: { slotId: number | null; date: IsoDate },
  seasonId: number,
  today: IsoDate,
): Promise<void> => {
  // Saison et créneau viennent d'être lus dans la même transaction (calledGroups).
  const [found] = await tx.query<{ start_date: string; end_date: string }>(
    'SELECT start_date, end_date FROM seasons WHERE id = ?',
    [seasonId],
  );
  const season = expectFound(found);
  if (target.date < season.start_date || target.date > season.end_date)
    throw new InputError('DATE_OUTSIDE_SEASON');
  if (target.slotId === null) {
    if (target.date > today) throw new InputError('DATE_IN_FUTURE');
    return;
  }
  // Horaire du créneau, lu ici comme dans sessionRecord et sessionStatesRepo (mise en commun à
  // reporter, fiche 054b3).
  const [row] = await tx.query<Slot>('SELECT weekday, schedule_from FROM slots WHERE id = ?', [
    target.slotId,
  ]);
  const slot = expectFound(row);
  const dates =
    slot.weekday === null
      ? (
          await tx.query<{ date: string }>('SELECT date FROM slot_dates WHERE slot_id = ?', [
            target.slotId,
          ])
        ).map((d) => d.date)
      : undefined;
  const schedule = { weekday: slot.weekday, scheduleFrom: slot.schedule_from, dates };
  if (!isSlotDate(schedule, target.date, today)) throw new DataError('NOT_A_SLOT_SESSION');
};

/**
 * RM-05, EX-36, EX-38 : état de la séance du créneau à cette date (appel de créneau seulement),
 * même ordre que sessionOf (sessionRecord, 054b). Aucune ligne ou séance préparée : accepté (une
 * préparée se reprend) ; enregistrée, annulée ou non planifiée : refusée avec son code. SEC-10 :
 * état inconnu, ou séance non enregistrée avec un group_count (043d) ou d'une autre saison que le
 * créneau : copie modifiée (NOT_FOUND).
 */
export const checkSessionState = async (
  tx: Db,
  slotId: number,
  date: IsoDate,
  seasonId: number,
): Promise<void> => {
  const [row] = await tx.query<{ state: string; group_count: number | null; season_id: number }>(
    'SELECT state, group_count, season_id FROM sessions WHERE slot_id = ? AND date = ?',
    [slotId, date],
  );
  if (!row) return;
  if (!isSessionState(row.state)) throw new DataError('NOT_FOUND');
  if (row.state === 'recorded') throw new DataError('ALREADY_RECORDED');
  if (row.group_count !== null || row.season_id !== seasonId) throw new DataError('NOT_FOUND');
  if (row.state === 'cancelled') throw new DataError('SESSION_CANCELLED');
  if (row.state === 'unscheduled') throw new DataError('SESSION_UNSCHEDULED');
};

/**
 * RM-03 : le membre est inscrit, à la date de l'appel, à l'un des groupes du brouillon (archivés
 * depuis compris) et n'est pas archivé ; sinon NOT_ENROLLED (membre inconnu compris). Liste de
 * groupes vide refusée avant la requête : protection contre un `IN ()`, erreur de syntaxe SQL
 * (inatteignable depuis setStatus, dont le brouillon a au moins un groupe). Même règle que
 * sessionRecord et sessionStatesRepo, pour un membre (mise en commun à reporter, fiche 054b3).
 */
export const checkMemberCalled = async (
  tx: Db,
  date: IsoDate,
  groupIds: readonly number[],
  memberId: number,
): Promise<void> => {
  if (groupIds.length === 0) throw new DataError('NOT_ENROLLED');
  const groups = groupIds.map((_, i) => `?${i + 3}`).join(', ');
  const [row] = await tx.query<{ found: number }>(
    `SELECT 1 AS found FROM enrollments e JOIN members m ON m.id = e.member_id
     WHERE e.member_id = ?2 AND m.archived_at IS NULL AND ${current(1)}
       AND e.group_id IN (${groups})
     LIMIT 1`,
    [date, memberId, ...groupIds],
  );
  if (!row) throw new DataError('NOT_ENROLLED');
};
