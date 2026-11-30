// Séances non enregistrées d'un créneau modifié ou supprimé (ticket 058a, zone sensible ; décision
// du porteur du 2026-11-30, Q4). Une séance préparée, annulée ou non planifiée qui ne tombe plus
// sur le créneau est effacée, statuts et groupes compris (ABS-05, cascade) ; celles qui tombent
// encore prennent l'heure et les groupes actifs du créneau. Une séance enregistrée n'est jamais
// touchée (EX-07) : garde `state <> 'recorded'` dans chaque écriture, le déclencheur de la
// migration 3 ne couvrant pas une suppression. Requêtes paramétrées (SEC-05) ; aucune donnée dans
// les erreurs (ABS-04). Appelé dans la transaction de slotsRepo.update et slotsRepo.remove.
import type { Db } from '@/data/db';
import { DataError } from '@/data/errors';
import { type IsoDate, type Season, type SlotSchedule, slotDates } from '@/domain/occurrences';
import type { SlotInput } from '@/domain/slotRules';
import { InputError } from '@/domain/validation';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/** Même ensemble d'identifiants ou de dates, quel que soit l'ordre (listes sans doublon). */
export const sameSet = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

/**
 * Horaire du créneau après la modification (saisie validée par validateSlot). EX-07 : un nouveau
 * jour, une nouvelle heure ou d'autres groupes (décision du porteur du 2026-11-27, étendue au 049)
 * avancent la date d'effet d'un hebdomadaire à `today`, jamais en arrière (ticket 005).
 */
export const scheduleOf = (
  id: number,
  s: SlotInput,
  current: { weekday: number | null; start_time: string; schedule_from: string },
  regrouped: boolean,
  today: IsoDate,
) => {
  const retimed = s.startTime !== current.start_time;
  const moved = s.weekday !== null && (s.weekday !== current.weekday || retimed || regrouped);
  const scheduleFrom = moved && today > current.schedule_from ? today : current.schedule_from;
  const base = { id, startTime: s.startTime, durationMin: s.durationMin, scheduleFrom };
  if (s.weekday === null) {
    const schedule: SlotSchedule = { ...base, weekday: null, dates: s.dates };
    return { schedule, scheduleFrom, retimed };
  }
  const weekday = WEEKDAYS.find((d) => d === s.weekday);
  if (weekday === undefined) throw new InputError('WEEKDAY_INVALID'); // refusé avant (validateSlot)
  const schedule: SlotSchedule = { ...base, weekday };
  return { schedule, scheduleFrom, retimed };
};

/** EX-33 : les dates d'un ponctuel sont dans la saison du créneau, bornes comprises. */
export const expectInSeason = async (tx: Db, seasonId: number, dates: readonly string[]) => {
  const [season] = await tx.query<{ start_date: string; end_date: string }>(
    'SELECT start_date, end_date FROM seasons WHERE id = ?',
    [seasonId],
  );
  if (!season) throw new DataError('NOT_FOUND');
  if (dates.some((d) => d < season.start_date || d > season.end_date))
    throw new InputError('DATE_OUTSIDE_SEASON');
};

/** Bornes de la saison du créneau, active ou non (même règle pour une saison passée). */
export const slotSeason = async (tx: Db, slotId: number): Promise<Season> => {
  const [row] = await tx.query<{ start_date: string; end_date: string }>(
    `SELECT se.start_date, se.end_date FROM slots sl JOIN seasons se ON se.id = sl.season_id
     WHERE sl.id = ?`,
    [slotId],
  );
  if (!row) throw new DataError('NOT_FOUND');
  return { startDate: row.start_date, endDate: row.end_date };
};

/**
 * La date tombe sur l'horaire, dates futures comprises : même règle que sessionStatesRepo.target
 * (jour à partir de la date d'effet, ou dates du ponctuel, dans la saison).
 */
export const fallsOn = (schedule: SlotSchedule, season: Season, date: IsoDate): boolean =>
  slotDates(schedule, season, date, date).includes(date);

/**
 * Séances non enregistrées du créneau qui ne tombent plus sur `schedule` (null : créneau
 * supprimé, toutes). Seul calcul de ce qui sera effacé : la confirmation compte cette liste,
 * l'écriture efface cette liste (eraseSessions), dans sa propre transaction. `rewriteFrom` : jour
 * à partir duquel les séances gardées seront réécrites (null : aucune).
 */
export const staleSessions = async (
  tx: Db,
  slotId: number,
  schedule: SlotSchedule | null,
  rewriteFrom: IsoDate | null = null,
): Promise<number[]> => {
  const rows = await tx.query<{ id: number; date: string; group_count: number | null }>(
    `SELECT id, date, group_count FROM sessions WHERE slot_id = ? AND state <> 'recorded'
     ORDER BY date`,
    [slotId],
  );
  const season = schedule === null ? null : await slotSeason(tx, slotId);
  const stale = rows.filter((r) => !schedule || !season || !fallsOn(schedule, season, r.date));
  // SEC-10 (comme sessionStatesRepo.existing) : une séance non enregistrée qui porte un
  // group_count vient d'une copie modifiée ; l'opération qui l'effacerait ou la réécrirait est
  // refusée, rien n'est écrit. Une modification qui ne la touche pas passe.
  const touched = (r: (typeof rows)[number]) =>
    stale.includes(r) || (rewriteFrom !== null && r.date >= rewriteFrom);
  if (rows.some((r) => r.group_count !== null && touched(r))) throw new DataError('NOT_FOUND');
  return stale.map((r) => r.id);
};

/** ABS-05 : efface les séances (présences et groupes par cascade), jamais une enregistrée. */
export const eraseSessions = async (tx: Db, slotId: number, ids: readonly number[]) => {
  for (const id of ids)
    await tx.execute("DELETE FROM sessions WHERE id = ? AND slot_id = ? AND state <> 'recorded'", [
      id,
      slotId,
    ]);
};

/**
 * Séances non enregistrées gardées, datées d'aujourd'hui (?2) ou après : heure du créneau, groupes
 * actifs du créneau et de sa saison (comme sessionStatesRepo.writeState). Les passées restent
 * telles qu'écrites ; leurs statuts ne sont pas touchés ici. Appelé quand l'heure ou les groupes
 * changent.
 */
export const rewriteKeptSessions = async (
  tx: Db,
  slotId: number,
  startTime: string,
  today: IsoDate,
) => {
  const kept = "SELECT id FROM sessions WHERE slot_id = ?1 AND date >= ?2 AND state <> 'recorded'";
  await tx.execute(
    "UPDATE sessions SET start_time = ?3 WHERE slot_id = ?1 AND date >= ?2 AND state <> 'recorded'",
    [slotId, today, startTime],
  );
  await tx.execute(`DELETE FROM session_groups WHERE session_id IN (${kept})`, [slotId, today]);
  await tx.execute(
    `INSERT INTO session_groups (session_id, group_id)
     SELECT s.id, g.id FROM sessions s JOIN slots sl ON sl.id = s.slot_id
     JOIN slot_groups sg ON sg.slot_id = sl.id JOIN groups g ON g.id = sg.group_id
     WHERE s.id IN (${kept}) AND g.archived_at IS NULL AND g.season_id = sl.season_id`,
    [slotId, today],
  );
};
