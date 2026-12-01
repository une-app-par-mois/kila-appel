// Dépôt des séances (EX-15, ADR-004). Une ligne peut être enregistrée, préparée, annulée ou non
// planifiée (F-13) : le dépôt ne lit que les séances enregistrées, sauf reminderSessions (relances,
// avec leur état), closedHistory et getClosed (séances fermées de l'historique, ticket 057).
// Requêtes paramétrées seulement. L'enregistrement d'un appel est dans sessionRecord (ticket 051).
import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';
import { DataError, expectChanged } from '@/data/errors';
import { recordSession } from '@/data/sessionRecord';
import { sortGroups } from '@/domain/attendance';
import { isIsoDate } from '@/domain/formats';
import type { ReminderSession, SessionState } from '@/domain/reminders';
import {
  type AttendanceStatus,
  isId,
  type MemberStatus,
  type RollCallInput,
  validateComment,
  validateDate,
  validateStatuses,
} from '@/domain/validation';

export type RollCall = RollCallInput;

/** EX-16 : filtres ; `null` = sans filtre (toutes les saisons, tous les groupes, toute date). */
export type HistoryFilter = {
  seasonId: number | null;
  groupId: number | null;
  from: string | null;
};

/**
 * EX-16 : ligne de l'historique ; `groupName` : noms joints de tous ses groupes (Q17, ticket 057),
 * `groupId` le plus petit identifiant ; `null` si tous ont été supprimés depuis (EX-02).
 */
export type HistorySession = {
  id: number;
  date: string;
  startTime: string;
  groupId: number | null;
  groupName: string | null;
  /** RM-01 : Présent + Retard. */
  present: number;
  /** Toutes les présences, Excusé compris (décision du 2026-11-27). */
  total: number;
};

export type SessionAttendance = {
  memberId: number;
  firstName: string;
  lastName: string;
  status: AttendanceStatus;
};

/** EX-18 : séance enregistrée et ses présences, membres archivés compris. */
export type SessionDetail = {
  id: number;
  seasonId: number;
  slotId: number | null;
  date: string;
  startTime: string;
  groupName: string | null;
  comment: string | null;
  attendances: SessionAttendance[];
};

export type ClosedState = 'cancelled' | 'unscheduled';

/** EX-38 : séance annulée ou non planifiée de l'historique ; groupes triés par nom (sortGroups). */
export type ClosedHistorySession = {
  id: number;
  date: string;
  startTime: string;
  state: ClosedState;
  groupIds: number[];
  groupName: string | null;
};

/** EX-38 : séance fermée ouverte depuis l'historique (« Rétablir la séance »). */
export type ClosedSessionView = {
  id: number;
  seasonId: number;
  slotId: number | null;
  date: string;
  state: ClosedState;
  groupName: string | null;
};

/** EX-18 : statuts corrigés (membres de la séance seulement) et commentaire. */
export type Correction = { statuses: MemberStatus[]; comment: string | null };

type Named = { id: number; name: string; active: boolean };

// F-11, Q17 : groupes restants de chaque séance (EX-02), par nom puis identifiant (sortGroups) ;
// identifiants passés en JSON à `json_each` (une seule valeur, SEC-05).
export const withGroups = async <R extends { id: number }>(db: Db, rows: R[]) => {
  const found = await db.query<{ sessionId: number; id: number; name: string; on: number }>(
    `SELECT sg.session_id AS sessionId, g.id, g.name, g.archived_at IS NULL AS "on"
     FROM session_groups sg JOIN groups g ON g.id = sg.group_id
     WHERE sg.session_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(rows.map((r) => r.id))],
  );
  const bySession = new Map<number, Named[]>();
  for (const g of found) {
    const group = { id: g.id, name: g.name, active: g.on === 1 };
    bySession.set(g.sessionId, [...(bySession.get(g.sessionId) ?? []), group]);
  }
  return rows.map((row) => ({ row, groups: sortGroups(bySession.get(row.id) ?? []) }));
};
const joined = (groups: Named[]) => (groups.length > 0 ? joinFr(groups.map((g) => g.name)) : null);
/** Séance fermée : ses groupes actifs, comme « Que s'est-il passé ? » (056), sinon tous. */
export const closedName = (groups: Named[]) =>
  joined(groups.some((g) => g.active) ? groups.filter((g) => g.active) : groups);

/** EX-16 : filtres de l'historique (?1 saison, ?2 groupe, ?3 date de début), sur la séance `s`. */
const FILTERS = `(?1 IS NULL OR s.season_id = ?1) AND (?3 IS NULL OR s.date >= ?3)
  AND (?2 IS NULL OR EXISTS (SELECT 1 FROM session_groups sg
                             WHERE sg.session_id = s.id AND sg.group_id = ?2))`;
const ORDER = 'ORDER BY s.date DESC, s.start_time DESC, s.id DESC';
const CLOSED = "s.state IN ('cancelled', 'unscheduled')";
const CLOSED_UNTIL = `SELECT s.id, s.date, s.start_time AS startTime, s.state
  FROM sessions s WHERE ${CLOSED} AND s.date <= ?4`;
const checkFilter = ({ seasonId, groupId, from }: HistoryFilter) => {
  checkId(seasonId);
  checkId(groupId);
  if (from !== null) validateDate(from);
};
const collator = new Intl.Collator('fr', { sensitivity: 'base' });
const checkId = (id: number | null) => {
  if (id !== null && !isId(id)) throw new DataError('NOT_FOUND');
};

/** `today` : jour de l'appareil ; une séance de créneau n'est jamais future (décision du 2026-11-27). */
export const sessionsRepo = (db: Db, today: string) => ({
  /**
   * EX-15 : enregistre l'appel et rend l'identifiant de sa séance (sessionRecord, ticket 051).
   * `time` : heure de l'appareil, lue avec `today` (F-13 Q3, 054c : jamais avant l'heure de début).
   */
  record: (input: RollCall, time: string): Promise<number> =>
    recordSession(db, { date: today, time }, input),

  /** EX-39 : un appel du groupe est déjà enregistré ce jour-là, avec ou sans créneau. */
  isGroupRecorded: async (groupId: number, date: string): Promise<boolean> =>
    (
      await db.query<{ id: number }>(
        `SELECT s.id FROM sessions s JOIN session_groups sg ON sg.session_id = s.id
         WHERE sg.group_id = ? AND s.date = ? AND s.state = 'recorded'`,
        [groupId, date],
      )
    ).length > 0,

  /**
   * RM-05, EX-36, EX-38 : état de la séance du créneau à cette date, `null` sans séance. L'écran
   * d'appel refuse dès l'ouverture une séance enregistrée, annulée ou non planifiée ; une séance
   * préparée s'ouvre pour être reprise (054b, 054b4). État sûr : CHECK de `sessions.state`.
   */
  sessionState: async (slotId: number, date: string): Promise<SessionState | null> =>
    (
      await db.query<{ state: SessionState }>(
        'SELECT state FROM sessions WHERE slot_id = ? AND date = ?',
        [slotId, date],
      )
    )[0]?.state ?? null,

  /**
   * EX-28, EX-36, EX-38 : séances des créneaux de la saison avec leur état, futures comprises ;
   * `plannedReminders` en déduit les relances dues. Sans les appels sans créneau (EX-39).
   */
  reminderSessions: async (seasonId: number): Promise<ReminderSession[]> =>
    db.query<ReminderSession>(
      `SELECT slot_id AS slotId, date, state FROM sessions
       WHERE season_id = ? AND slot_id IS NOT NULL ORDER BY date`,
      [seasonId],
    ),

  /** EX-16 : séances enregistrées (seulement), la plus récente en haut (date puis heure). */
  history: async (filter: HistoryFilter): Promise<HistorySession[]> => {
    checkFilter(filter);
    const rows = await db.query<Omit<HistorySession, 'groupId' | 'groupName'>>(
      `SELECT s.id, s.date, s.start_time AS startTime,
         (SELECT COUNT(*) FROM attendances a
          WHERE a.session_id = s.id AND a.status IN ('present', 'late')) AS present,
         (SELECT COUNT(*) FROM attendances a WHERE a.session_id = s.id) AS total
       FROM sessions s WHERE s.state = 'recorded' AND ${FILTERS} ${ORDER}`,
      [filter.seasonId, filter.groupId, filter.from],
    );
    return (await withGroups(db, rows)).map(({ row, groups }) => ({
      ...row,
      groupId: groups.length > 0 ? Math.min(...groups.map((g) => g.id)) : null,
      groupName: joined(groups),
    }));
  },

  /**
   * EX-38, EX-16 (ticket 057) : séances annulées ou non planifiées jusqu'à aujourd'hui compris (la
   * frise montre les suivantes, 060), mêmes filtres que `history` ; une séance préparée n'y est
   * jamais (EX-36). État sûr : CHECK de `sessions.state`.
   */
  closedHistory: async (filter: HistoryFilter): Promise<ClosedHistorySession[]> => {
    checkFilter(filter);
    const rows = await db.query<Omit<ClosedHistorySession, 'groupIds' | 'groupName'>>(
      `${CLOSED_UNTIL} AND ${FILTERS} ${ORDER}`,
      [filter.seasonId, filter.groupId, filter.from, today],
    );
    return (await withGroups(db, rows)).map(({ row, groups }) => ({
      ...row,
      groupIds: groups.map((g) => g.id),
      groupName: closedName(groups),
    }));
  },

  /** État vide de l'Historique (ticket 057) : une séance fermée jusqu'à aujourd'hui l'empêche. */
  hasClosed: async (): Promise<boolean> =>
    (await db.query<{ id: number }>(`${CLOSED_UNTIL} LIMIT 1`, [null, null, null, today])).length >
    0,

  /** EX-38 : séance annulée ou non planifiée ; `null` sinon (enregistrée, préparée, absente). */
  getClosed: async (id: number): Promise<ClosedSessionView | null> => {
    // Identifiant venu de l'adresse (`/seances/[id]`) : validé avant la requête.
    if (!isId(id)) return null;
    const [row] = await db.query<Omit<ClosedSessionView, 'groupName'>>(
      `SELECT s.id, s.season_id AS seasonId, s.slot_id AS slotId, s.date, s.state
       FROM sessions s WHERE s.id = ? AND ${CLOSED}`,
      [id],
    );
    const [found] = row ? await withGroups(db, [row]) : [];
    return found ? { ...found.row, groupName: closedName(found.groups) } : null;
  },

  /** État vide de l'Historique (P1) : aucun appel enregistré, toutes saisons confondues. */
  hasRecorded: async (): Promise<boolean> =>
    (await db.query<{ id: number }>("SELECT id FROM sessions WHERE state = 'recorded' LIMIT 1"))
      .length > 0,

  /** EX-21 : plus ancienne séance enregistrée (bandeau sans sauvegarde) ; null si aucune ou illisible. */
  firstRecordedDate: async (): Promise<string | null> => {
    const [row] = await db.query<{ date: string | null }>(
      "SELECT MIN(date) AS date FROM sessions WHERE state = 'recorded'",
    );
    return row?.date != null && isIsoDate(row.date) ? row.date : null;
  },

  /** EX-18 : détail d'une séance enregistrée ; `null` si elle n'existe pas (ou plus). */
  get: async (id: number): Promise<SessionDetail | null> => {
    // Identifiant venu de l'adresse (`/seances/[id]`) : validé avant la requête.
    if (!isId(id)) return null;
    const [row] = await db.query<Omit<SessionDetail, 'attendances' | 'groupName'>>(
      `SELECT s.id, s.season_id AS seasonId, s.slot_id AS slotId, s.date,
         s.start_time AS startTime, s.comment
       FROM sessions s WHERE s.id = ? AND s.state = 'recorded'`,
      [id],
    );
    if (!row) return null;
    const [{ groups } = { groups: [] }] = await withGroups(db, [row]);
    const attendances = await db.query<SessionAttendance>(
      `SELECT a.member_id AS memberId, m.first_name AS firstName, m.last_name AS lastName,
         a.status
       FROM attendances a JOIN members m ON m.id = a.member_id
       WHERE a.session_id = ? ORDER BY a.member_id`,
      [id],
    );
    attendances.sort(
      (a, b) =>
        collator.compare(a.lastName, b.lastName) || collator.compare(a.firstName, b.firstName),
    );
    return { ...row, groupName: joined(groups), attendances };
  },

  /**
   * EX-18 : corrige statuts et commentaire, d'un bloc. Seuls les membres de la séance (sans ajout) ;
   * permis même saison inactive ou groupe archivé (décision du 2026-11-27).
   */
  correct: async (id: number, input: Correction): Promise<void> => {
    const statuses = validateStatuses(input.statuses);
    const comment = validateComment(input.comment);
    await db.transaction(async (tx) => {
      expectChanged(
        await tx.execute("UPDATE sessions SET comment = ? WHERE id = ? AND state = 'recorded'", [
          comment,
          id,
        ]),
      );
      for (const { memberId, status } of statuses) {
        expectChanged(
          await tx.execute(
            'UPDATE attendances SET status = ? WHERE session_id = ? AND member_id = ?',
            [status, id, memberId],
          ),
        );
      }
    });
  },

  /** EX-18, ABS-05, SEC-11 : suppression réelle ; groupe figé et présences partent en cascade. */
  remove: async (id: number): Promise<void> => {
    expectChanged(
      await db.execute("DELETE FROM sessions WHERE id = ? AND state = 'recorded'", [id]),
    );
  },
});
