// Dépôt des créneaux d'une saison, hebdomadaires (EX-07) ou ponctuels (F-10, EX-33, ticket 049b).
// Requêtes paramétrées seulement ; jamais de REPLACE INTO (il recréerait la ligne et viderait le
// créneau des séances, ARCHITECTURE §4.2). Modifier ou supprimer un créneau garde ses séances
// enregistrées (EX-07) ; supprimer vide leur créneau (ON DELETE SET NULL). Ses séances préparées,
// annulées ou non planifiées qui ne tombent plus sur lui sont effacées (ticket 058a, Q4, ABS-05 :
// slotSessions.ts). Les `slot_dates` d'un hebdomadaire (sauvegarde fabriquée, 048 D2) sont
// ignorées à la lecture, jamais écrites ni effacées ici (contrôle à la restauration : 059).
import type { Db } from '@/data/db';
import { DataError, expectChanged, expectFound } from '@/data/errors';
import {
  eraseSessions,
  fallsOn,
  rewriteKeptSessions,
  scheduleOf,
  slotSeason,
  staleSessions,
} from '@/data/slotSessions';
import type { SlotSchedule, Weekday } from '@/domain/occurrences';
import { type SlotInput, validateSlot } from '@/domain/slotRules';
import { InputError, validateDate } from '@/domain/validation';

type SlotCommon = {
  id: number;
  seasonId: number;
  startTime: string;
  durationMin: number;
  place: string | null;
  name: string | null;
  /** Date d'effet de l'horaire (EX-07, EX-08) ; date de création, inutilisée, pour un ponctuel. */
  scheduleFrom: string;
  groups: { id: number; name: string }[];
};

/** F-10 : se donne tel quel au calcul des séances (`SlotSchedule`, 048). Dates triées. */
export type Slot =
  | (SlotCommon & { weekday: Weekday; dates?: never })
  | (SlotCommon & { weekday: null; dates: string[] });

type SlotRow = {
  id: number;
  season_id: number;
  weekday: number | null;
  start_time: string;
  duration_min: number;
  place: string | null;
  name: string | null;
  schedule_from: string;
};

const SELECT = `SELECT id, season_id, weekday, start_time, duration_min, place, name, schedule_from
  FROM slots`;
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(', ');

/** Groupes des créneaux lus, triés par nom ; dates des ponctuels, triées. */
const withGroups = async (db: Db, rows: SlotRow[]): Promise<Slot[]> => {
  if (rows.length === 0) return [];
  const links = await db.query<{ slot_id: number; id: number; name: string }>(
    `SELECT sg.slot_id, g.id, g.name FROM slot_groups sg JOIN groups g ON g.id = sg.group_id
     WHERE sg.slot_id IN (${placeholders(rows.length)}) ORDER BY g.name, g.id`,
    rows.map((r) => r.id),
  );
  const oneOffIds = rows.filter((r) => r.weekday === null).map((r) => r.id);
  const dates =
    oneOffIds.length === 0
      ? []
      : await db.query<{ slot_id: number; date: string }>(
          `SELECT slot_id, date FROM slot_dates WHERE slot_id IN (${placeholders(oneOffIds.length)})
           ORDER BY date`,
          oneOffIds,
        );
  return rows.map((r): Slot => {
    const common: SlotCommon = {
      id: r.id,
      seasonId: r.season_id,
      startTime: r.start_time,
      durationMin: r.duration_min,
      place: r.place,
      name: r.name,
      scheduleFrom: r.schedule_from,
      groups: links.filter((l) => l.slot_id === r.id).map(({ id, name }) => ({ id, name })),
    };
    if (r.weekday === null)
      return {
        ...common,
        weekday: null,
        dates: dates.filter((d) => d.slot_id === r.id).map((d) => d.date),
      };
    const weekday = WEEKDAYS.find((d) => d === r.weekday);
    // La base refuse un autre jour (CHECK de la migration 1) : une erreur sans donnée (ABS-04).
    if (weekday === undefined) throw new Error(`slots.weekday invalide (créneau ${r.id})`);
    return { ...common, weekday };
  });
};

/** EX-07 : hebdomadaires par jour puis heure ; ponctuels ensuite, par première date puis heure. */
const byWeekThenDate = (a: Slot, b: Slot): number => {
  const key = (x: Slot) =>
    x.weekday === null ? `2 ${x.dates[0] ?? ''} ${x.startTime}` : `1 ${x.weekday} ${x.startTime}`;
  return key(a).localeCompare(key(b)) || a.id - b.id;
};

/** Le groupe est de la saison ; non archivé, sauf s'il est déjà lié au créneau. */
const expectGroup = async (tx: Db, seasonId: number, groupId: number, linked: number[]) => {
  const [group] = await tx.query<{ archived_at: string | null }>(
    'SELECT archived_at FROM groups WHERE id = ? AND season_id = ?',
    [groupId, seasonId],
  );
  if (!group || (group.archived_at !== null && !linked.includes(groupId)))
    throw new DataError('NOT_FOUND');
};

/** EX-34 : chaque groupe vérifié avant tout écrit ; le premier refusé arrête tout (`NOT_FOUND`). */
const expectGroups = async (
  tx: Db,
  seasonId: number,
  groupIds: number[],
  linked: number[] = [],
) => {
  for (const groupId of groupIds) await expectGroup(tx, seasonId, groupId, linked);
};

/** EX-33 : les dates d'un ponctuel sont dans la saison du créneau, bornes comprises. */
const expectInSeason = async (tx: Db, seasonId: number, dates: readonly string[]) => {
  const [season] = await tx.query<{ start_date: string; end_date: string }>(
    'SELECT start_date, end_date FROM seasons WHERE id = ?',
    [seasonId],
  );
  if (!season) throw new DataError('NOT_FOUND');
  if (dates.some((d) => d < season.start_date || d > season.end_date))
    throw new InputError('DATE_OUTSIDE_SEASON');
};

/** EX-34 : lie le créneau à chacun des groupes. */
const linkGroups = async (tx: Db, slotId: number, groupIds: number[]) => {
  for (const groupId of groupIds)
    await tx.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      slotId,
      groupId,
    ]);
};

/** EX-33 : écrit les dates d'un ponctuel (jamais d'un hebdomadaire). */
const writeDates = async (tx: Db, slotId: number, dates: readonly string[]) => {
  for (const date of dates)
    await tx.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [slotId, date]);
};

/** Même ensemble d'identifiants ou de dates, quel que soit l'ordre (listes sans doublon). */
const sameSet = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

/** EX-14 : l'appel en cours sur ce créneau doit encore tomber sur le nouvel horaire. */
const expectDraftKept = async (tx: Db, id: number, schedule: SlotSchedule) => {
  const [draft] = await tx.query<{ date: string }>(
    'SELECT date FROM roll_call_drafts WHERE id = 1 AND slot_id = ?',
    [id],
  );
  if (draft && !fallsOn(schedule, await slotSeason(tx, id), draft.date))
    throw new DataError('DRAFT_IN_PROGRESS');
};

/**
 * Contrôles d'une modification et ce qu'elle changera, sans rien écrire : relu dans la transaction
 * de `update` comme de `updateImpact` (ticket 058a).
 */
const plan = async (tx: Db, id: number, s: SlotInput, today: string) => {
  const [current] = await tx.query<SlotRow>(`${SELECT} WHERE id = ?`, [id]);
  if (!current) throw new DataError('NOT_FOUND');
  if ((current.weekday === null) !== (s.weekday === null))
    throw new InputError('SLOT_KIND_CHANGED');
  if (s.weekday === null) await expectInSeason(tx, current.season_id, s.dates);
  // Tous les groupes liés (F-11, EX-34) : un groupe archivé déjà lié peut rester.
  const linked = (
    await tx.query<{ group_id: number }>('SELECT group_id FROM slot_groups WHERE slot_id = ?', [id])
  ).map((r) => r.group_id);
  await expectGroups(tx, current.season_id, s.groupIds, linked);
  // Changer l'ensemble des groupes compte comme changer d'horaire (décision du porteur du
  // 2026-11-27, étendue au ticket 049) : les séances d'avant ne sont pas rattachées.
  const regrouped = !sameSet(linked, s.groupIds);
  const moved =
    s.weekday !== null &&
    (s.weekday !== current.weekday || s.startTime !== current.start_time || regrouped);
  const scheduleFrom = moved && today > current.schedule_from ? today : current.schedule_from;
  const schedule = scheduleOf(id, s, scheduleFrom);
  await expectDraftKept(tx, id, schedule);
  return { regrouped, scheduleFrom, stale: await staleSessions(tx, id, schedule) };
};

export const slotsRepo = (db: Db) => ({
  /** EX-07, EX-33 : créneaux de la saison, hebdomadaires d'abord (`byWeekThenDate`). */
  listBySeason: async (seasonId: number): Promise<Slot[]> =>
    (
      await withGroups(db, await db.query<SlotRow>(`${SELECT} WHERE season_id = ?`, [seasonId]))
    ).sort(byWeekThenDate),

  get: async (id: number): Promise<Slot | null> => {
    const rows = await db.query<SlotRow>(`${SELECT} WHERE id = ?`, [id]);
    return (await withGroups(db, rows))[0] ?? null;
  },

  /**
   * EX-07, EX-34 : l'horaire prend effet le jour de la création (`today`, CONV-11). EX-33 : les
   * dates d'un ponctuel sont dans la saison ; passées, elles sont acceptées (elles réclameront
   * un appel). `schedule_from` (NOT NULL) vaut aussi la date de création pour un ponctuel.
   */
  create: async (seasonId: number, input: SlotInput, today: string): Promise<number> => {
    const s = validateSlot(input);
    validateDate(today);
    return db.transaction(async (tx) => {
      if (s.weekday === null) await expectInSeason(tx, seasonId, s.dates);
      await expectGroups(tx, seasonId, s.groupIds);
      const { lastInsertRowId: id } = await tx.execute(
        `INSERT INTO slots (season_id, weekday, start_time, duration_min, place, name, schedule_from)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [seasonId, s.weekday, s.startTime, s.durationMin, s.place, s.name, today],
      );
      await linkGroups(tx, id, s.groupIds);
      if (s.weekday === null) await writeDates(tx, id, s.dates);
      return id;
    });
  },

  /**
   * EX-07 : un nouveau jour, une nouvelle heure ou un autre ensemble de groupes (EX-34, ticket 049)
   * prennent effet `today` (date d'effet avancée, jamais reculée : le passé n'est pas recalculé
   * avec le nouvel horaire, ticket 005). Q6 : le type ne change pas (`SLOT_KIND_CHANGED`). EX-33 :
   * les dates d'un ponctuel sont remplacées en entier si elles changent, sa date d'effet jamais
   * avancée. Ticket 058a : les séances non enregistrées qui ne tombent plus sur le créneau sont
   * effacées (ABS-05), les autres prennent son heure et ses groupes. Refusée (`DRAFT_IN_PROGRESS`)
   * si l'appel en cours sur ce créneau ne pouvait plus s'enregistrer (EX-14) ; sinon il est gardé.
   */
  update: async (id: number, input: SlotInput, today: string): Promise<void> => {
    const s = validateSlot(input);
    validateDate(today);
    await db.transaction(async (tx) => {
      const p = await plan(tx, id, s, today);
      expectChanged(
        await tx.execute(
          `UPDATE slots SET weekday = ?, start_time = ?, duration_min = ?, place = ?, name = ?,
             schedule_from = ? WHERE id = ?`,
          [s.weekday, s.startTime, s.durationMin, s.place, s.name, p.scheduleFrom, id],
        ),
      );
      if (p.regrouped) {
        await tx.execute('DELETE FROM slot_groups WHERE slot_id = ?', [id]);
        await linkGroups(tx, id, s.groupIds);
      }
      if (s.weekday === null) {
        const before = (
          await tx.query<{ date: string }>('SELECT date FROM slot_dates WHERE slot_id = ?', [id])
        ).map((r) => r.date);
        if (!sameSet(before, s.dates)) {
          await tx.execute('DELETE FROM slot_dates WHERE slot_id = ?', [id]);
          await writeDates(tx, id, s.dates);
        }
      }
      await eraseSessions(tx, id, p.stale);
      await rewriteKeptSessions(tx, id, s.startTime);
    });
  },

  /** Ticket 058a : nombre de séances que `update` effacerait, pour la confirmation ; mêmes refus. */
  updateImpact: async (id: number, input: SlotInput, today: string) => {
    const s = validateSlot(input);
    validateDate(today);
    return db.transaction(async (tx) => ({
      sessions: (await plan(tx, id, s, today)).stale.length,
    }));
  },

  /**
   * EX-07 : ce que la suppression effacera en plus du créneau, pour la confirmation : l'appel
   * interrompu sur ce créneau et le nombre de ses séances non enregistrées (ticket 058a).
   */
  deletionImpact: async (id: number): Promise<{ rollCallDraft: boolean; sessions: number }> => {
    const [row] = await db.query<{ drafts: number }>(
      `SELECT (SELECT COUNT(*) FROM roll_call_drafts WHERE slot_id = ?1) AS drafts
       FROM slots WHERE id = ?1`,
      [id],
    );
    const { drafts } = expectFound(row);
    return { rollCallDraft: drafts > 0, sessions: (await staleSessions(db, id, null)).length };
  },

  /**
   * EX-07, ABS-05 : les séances enregistrées restent, sans créneau ; ses séances non enregistrées
   * (statuts compris, ticket 058a), ses dates (ponctuel) et un appel interrompu sur ce créneau
   * sont effacés, d'un bloc.
   */
  remove: async (id: number): Promise<void> => {
    await db.transaction(async (tx) => {
      await eraseSessions(tx, id, await staleSessions(tx, id, null));
      expectChanged(await tx.execute('DELETE FROM slots WHERE id = ?', [id]));
    });
  },
});
