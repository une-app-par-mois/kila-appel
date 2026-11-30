// États d'une séance de créneau (F-13, ticket 054a, zone sensible) : préparer (EX-36), annuler
// ou non planifier, rétablir (EX-38). Règles du domaine (sessionStates.ts) relues dans la
// transaction, sur l'état en base ; requêtes paramétrées seulement (SEC-05) ; codes seuls dans les
// erreurs (ABS-04). Une séance non enregistrée garde `group_count` NULL (043d) : seul
// sessionRecord.ts l'écrit (staticChecksSessions). Les déclencheurs de la migration 3 (053)
// refusent aussi en base tout changement d'une séance enregistrée.
import type { Db } from '@/data/db';
import { current } from '@/data/enrollmentsRepo';
import { DataError, expectChanged } from '@/data/errors';
import {
  type IsoDate,
  type LocalNow,
  type Occurrence,
  type SessionState,
  type SlotSchedule,
  slotDates,
} from '@/domain/occurrences';
import { isSessionState } from '@/domain/reminders';
import { canCancel, canPrepare, canRestore } from '@/domain/sessionStates';
import {
  InputError,
  isId,
  type MemberStatus,
  validateDate,
  validateStatuses,
} from '@/domain/validation';

/** État d'une séance (null : aucune ligne) et statuts de sa préparation. */
export type SessionStateView = { state: SessionState | null; statuses: MemberStatus[] };

/** EX-36 : une préparation ne porte que Présent (affiché « Attendu ») et Excusé. */
const PREPARED_STATUSES: readonly string[] = ['present', 'excused'];
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

type SlotRow = {
  season_id: number;
  start_date: string;
  end_date: string;
  weekday: number | null;
  start_time: string;
  schedule_from: string;
};
type Target = Occurrence & { seasonId: number; groupIds: number[] };
type Existing = { id: number; state: SessionState; startTime: string };
type Row = { id: number; state: string; start_time: string; group_count: number | null };

/** Refus propre à l'état de la séance, avant la règle du domaine. */
const refuseState = (state: SessionState | null) => {
  if (state === 'recorded') throw new DataError('ALREADY_RECORDED');
  if (state === 'cancelled') throw new DataError('SESSION_CANCELLED');
  if (state === 'unscheduled') throw new DataError('SESSION_UNSCHEDULED');
};

/**
 * Séance du créneau à cette date : créneau de la saison active (sinon NOT_FOUND), au moins un
 * groupe actif de sa saison (sinon NOT_FOUND), date dans la saison (DATE_OUTSIDE_SEASON) et du
 * créneau, dates futures comprises (slotDates ; sinon NOT_A_SLOT_SESSION).
 */
const target = async (tx: Db, slotId: number, date: IsoDate): Promise<Target> => {
  const [slot] = await tx.query<SlotRow>(
    `SELECT sl.season_id, se.start_date, se.end_date, sl.weekday, sl.start_time, sl.schedule_from
     FROM slots sl JOIN seasons se ON se.id = sl.season_id
     WHERE sl.id = ? AND se.is_active = 1`,
    [slotId],
  );
  if (!slot) throw new DataError('NOT_FOUND');
  // F-11, RM-03 : groupes actifs du créneau et de sa saison (un lien forgé n'est pas compté).
  const groupIds = (
    await tx.query<{ id: number }>(
      `SELECT g.id FROM slot_groups sg JOIN slots sl ON sl.id = sg.slot_id
       JOIN groups g ON g.id = sg.group_id
       WHERE sg.slot_id = ? AND g.archived_at IS NULL AND g.season_id = sl.season_id
       ORDER BY g.id`,
      [slotId],
    )
  ).map((g) => g.id);
  if (groupIds.length === 0) throw new DataError('NOT_FOUND');
  if (date < slot.start_date || date > slot.end_date) throw new InputError('DATE_OUTSIDE_SEASON');
  const season = { startDate: slot.start_date, endDate: slot.end_date };
  // La durée n'entre pas dans le calcul des dates (slotDates).
  const base = { id: slotId, startTime: slot.start_time, durationMin: 0 };
  let schedule: SlotSchedule | null;
  if (slot.weekday === null) {
    // EX-33 : les dates d'un ponctuel ne sont lues que pour lui.
    const own = await tx.query<{ date: string }>('SELECT date FROM slot_dates WHERE slot_id = ?', [
      slotId,
    ]);
    schedule = {
      ...base,
      scheduleFrom: slot.schedule_from,
      weekday: null,
      dates: own.map((d) => d.date),
    };
  } else {
    const weekday = WEEKDAYS.find((d) => d === slot.weekday);
    schedule =
      weekday === undefined ? null : { ...base, scheduleFrom: slot.schedule_from, weekday };
  }
  // EX-36 : dates futures comprises (isSlotDate s'arrête à aujourd'hui).
  if (!schedule || !slotDates(schedule, season, date, date).includes(date))
    throw new DataError('NOT_A_SLOT_SESSION');
  return { slotId, date, startTime: slot.start_time, seasonId: slot.season_id, groupIds };
};

/** RM-05 : la seule séance du créneau à cette date, quel que soit son état. */
const existing = async (tx: Db, slotId: number, date: IsoDate): Promise<Existing | null> => {
  const [row] = await tx.query<Row>(
    'SELECT id, state, start_time, group_count FROM sessions WHERE slot_id = ? AND date = ?',
    [slotId, date],
  );
  if (!row) return null;
  // SEC-10 : état inconnu, ou séance non enregistrée avec un group_count (043d : NULL hors
  // `recorded`) : copie modifiée, jamais traitée comme modifiable (sauvegarde contrôlée au 059).
  if (!isSessionState(row.state) || (row.state !== 'recorded' && row.group_count !== null))
    throw new DataError('NOT_FOUND');
  return { id: row.id, state: row.state, startTime: row.start_time };
};

/**
 * RM-03 : chaque membre est inscrit, à la date, à l'un des groupes actifs du créneau ; membres
 * archivés refusés. Même règle que sessionRecord.ts, mise en commun au 054b.
 */
const checkEnrolled = async (tx: Db, date: IsoDate, groupIds: number[], ids: number[]) => {
  if (ids.length === 0) return;
  const groups = groupIds.map((_, i) => `?${i + 2}`).join(', ');
  const members = ids.map((_, i) => `?${i + 2 + groupIds.length}`).join(', ');
  const [row] = await tx.query<{ n: number }>(
    `SELECT COUNT(DISTINCT e.member_id) AS n FROM enrollments e
     JOIN members m ON m.id = e.member_id
     WHERE e.group_id IN (${groups}) AND m.archived_at IS NULL AND ${current(1)}
       AND e.member_id IN (${members})`,
    [date, ...groupIds, ...ids],
  );
  if (row?.n !== ids.length) throw new DataError('NOT_ENROLLED');
};

/** Ligne de la séance dans cet état : créée, ou état changé ; groupes = groupes actifs. */
const writeState = async (
  tx: Db,
  t: Target,
  found: Existing | null,
  state: SessionState,
): Promise<number> => {
  let id: number;
  if (found) {
    id = found.id;
    // Garde d'état dans le SQL : l'état lu doit être encore celui de la ligne (jamais `recorded`).
    // Une seule heure de début : celle du créneau à l'écriture (la saison ne change pas).
    expectChanged(
      await tx.execute(
        `UPDATE sessions SET state = ?1, start_time = ?4
         WHERE id = ?2 AND state = ?3 AND state <> 'recorded'`,
        [state, id, found.state, t.startTime],
      ),
    );
    await tx.execute('DELETE FROM session_groups WHERE session_id = ?', [id]);
  } else {
    ({ lastInsertRowId: id } = await tx.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [t.seasonId, t.slotId, t.date, t.startTime, state],
    ));
  }
  for (const groupId of t.groupIds)
    await tx.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      groupId,
    ]);
  return id;
};

/** EX-14 : un appel est en cours pour ce créneau à cette date (lecture seule du brouillon). */
const draftBusy = async (tx: Db, slotId: number, date: IsoDate) => {
  const [row] = await tx.query<{ busy: number }>(
    `SELECT EXISTS (SELECT 1 FROM roll_call_drafts
       WHERE id = 1 AND slot_id = ? AND date = ?) AS busy`,
    [slotId, date],
  );
  if (row?.busy === 1) throw new DataError('DRAFT_IN_PROGRESS');
};

/**
 * Présence `a` gardée : membre non archivé, inscrit à la date ?1 à un groupe actif du créneau ?3
 * et de sa saison (RM-03). Même périmètre pour `get` et `restore`.
 */
const kept = (a: string) => `EXISTS (SELECT 1 FROM members m
    WHERE m.id = ${a}.member_id AND m.archived_at IS NULL) AND EXISTS (
  SELECT 1 FROM enrollments e JOIN groups g ON g.id = e.group_id
  JOIN slot_groups sg ON sg.group_id = g.id JOIN slots sl ON sl.id = sg.slot_id
  WHERE e.member_id = ${a}.member_id AND sg.slot_id = ?3 AND g.archived_at IS NULL
    AND g.season_id = sl.season_id AND ${current(1)})`;
const CLOSED = "state IN ('cancelled', 'unscheduled')";

const checkKey = (slotId: number, date: string) => {
  if (!isId(slotId)) throw new DataError('NOT_FOUND');
  validateDate(date);
};

/** `now` : date et heure locales de l'appareil (CONV-11), vérifiées par les règles du domaine. */
export const sessionStatesRepo = (db: Db, now: LocalNow) => {
  /** EX-38 : annuler ou non planifier ; une préparation garde ses statuts. */
  const close = async (slotId: number, date: string, state: 'cancelled' | 'unscheduled') => {
    checkKey(slotId, date);
    return db.transaction(async (tx) => {
      const t = await target(tx, slotId, date);
      const found = await existing(tx, slotId, date);
      refuseState(found?.state ?? null);
      if (!canCancel(t, found?.state ?? null, now)) throw new DataError('NOT_FOUND');
      // EX-14 (décision du porteur du 2026-11-30) : un appel en cours de cette séance n'est
      // jamais effacé ni contourné ; rien n'est écrit.
      await draftBusy(tx, slotId, date);
      await writeState(tx, t, found, state);
    });
  };

  return {
    /** État et statuts des membres encore inscrits (tous ceux d'une séance enregistrée, EX-18). */
    get: async (slotId: number, date: string): Promise<SessionStateView> => {
      checkKey(slotId, date);
      const found = await existing(db, slotId, date);
      if (!found) return { state: null, statuses: [] };
      const statuses = await db.query<MemberStatus>(
        `SELECT a.member_id AS memberId, a.status FROM attendances a
         WHERE a.session_id = ?2 AND (${kept('a')}
           OR EXISTS (SELECT 1 FROM sessions s WHERE s.id = ?2 AND s.state = 'recorded'))
         ORDER BY a.member_id`,
        [date, found.id, slotId],
      );
      return { state: found.state, statuses };
    },

    /**
     * EX-36 : prépare la séance, ou remplace ses statuts en entier (Q12) ; Présent et Excusé
     * seulement, liste vide admise. Refusée pendant l'appel de cette séance (EX-14) : sinon
     * l'appel en cours ne pourrait plus s'enregistrer.
     */
    prepare: async (slotId: number, date: string, input: MemberStatus[]): Promise<void> => {
      checkKey(slotId, date);
      const statuses = validateStatuses(input);
      if (statuses.some((x) => !PREPARED_STATUSES.includes(x.status)))
        throw new InputError('STATUS_INVALID');
      await db.transaction(async (tx) => {
        const t = await target(tx, slotId, date);
        const found = await existing(tx, slotId, date);
        refuseState(found?.state ?? null);
        if (!canPrepare(t, found?.state ?? null, now))
          throw new DataError('SESSION_NOT_PREPARABLE');
        const ids = statuses.map((x) => x.memberId);
        await checkEnrolled(tx, date, t.groupIds, ids);
        await draftBusy(tx, slotId, date);
        const id = await writeState(tx, t, found, 'prepared');
        await tx.execute(
          `DELETE FROM attendances WHERE session_id = ?1
             AND EXISTS (SELECT 1 FROM sessions WHERE id = ?1 AND state = 'prepared')`,
          [id],
        );
        for (const { memberId, status } of statuses)
          await tx.execute(
            'INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, ?)',
            [id, memberId, status],
          );
      });
    },

    cancel: (slotId: number, date: string): Promise<void> => close(slotId, date, 'cancelled'),
    unschedule: (slotId: number, date: string): Promise<void> => close(slotId, date, 'unscheduled'),

    /**
     * EX-38 : une séance annulée ou non planifiée, encore due (créneau, saison active, groupe
     * actif), redevient préparée si elle garde des statuts (membres encore inscrits, comme `get`) ;
     * les autres présences sont effacées (ABS-05). Sinon sa ligne est supprimée (cascade).
     */
    restore: async (slotId: number, date: string): Promise<void> => {
      checkKey(slotId, date);
      await db.transaction(async (tx) => {
        const found = await existing(tx, slotId, date);
        if (found?.state === 'recorded') throw new DataError('ALREADY_RECORDED');
        if (!found || !canRestore({ slotId, date, startTime: found.startTime }, found.state, now))
          throw new DataError('NOT_FOUND');
        // Revérifiée comme les autres écritures (target), jamais pendant l'appel (EX-14).
        const t = await target(tx, slotId, date);
        await draftBusy(tx, slotId, date);
        await tx.execute(
          `DELETE FROM attendances WHERE session_id = ?2 AND NOT (${kept('attendances')})
             AND EXISTS (SELECT 1 FROM sessions WHERE id = ?2 AND ${CLOSED})`,
          [date, found.id, slotId],
        );
        const [marks] = await tx.query<{ n: number }>(
          'SELECT COUNT(*) AS n FROM attendances WHERE session_id = ?',
          [found.id],
        );
        // Préparée à nouveau : état, heure et groupes réécrits (writeState, gardé dans le SQL).
        if ((marks?.n ?? 0) > 0) await writeState(tx, t, found, 'prepared');
        else
          expectChanged(
            await tx.execute(`DELETE FROM sessions WHERE id = ? AND ${CLOSED}`, [found.id]),
          );
      });
    },
  };
};
