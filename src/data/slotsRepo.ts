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
  expectInSeason,
  fallsOn,
  rewriteKeptSessions,
  sameSet,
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

/**
 * EX-34 : chaque groupe, vérifié avant tout écrit, est de la saison et non archivé, sauf s'il est
 * déjà lié au créneau ; le premier refusé arrête tout (`NOT_FOUND`).
 */
const expectGroups = async (
  tx: Db,
  seasonId: number,
  groupIds: number[],
  linked: number[] = [],
) => {
  for (const groupId of groupIds) {
    const [group] = await tx.query<{ archived_at: string | null }>(
      'SELECT archived_at FROM groups WHERE id = ? AND season_id = ?',
      [groupId, seasonId],
    );
    if (!group || (group.archived_at !== null && !linked.includes(groupId)))
      throw new DataError('NOT_FOUND');
  }
};

/** EX-34 : lie le créneau à chacun des groupes. */
const linkGroups = async (tx: Db, slotId: number, groupIds: number[]) => {
  const link = 'INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)';
  for (const groupId of groupIds) await tx.execute(link, [slotId, groupId]);
};

/** EX-33 : écrit les dates d'un ponctuel (jamais d'un hebdomadaire). */
const writeDates = async (tx: Db, slotId: number, dates: readonly string[]) => {
  for (const date of dates)
    await tx.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [slotId, date]);
};

/**
 * EX-14 : l'appel en cours sur ce créneau doit rester enregistrable : sa date tombe sur le nouvel
 * horaire et, si les groupes changent (`groupIds` non vide), l'un des siens reste lié, actif et de
 * la saison (règle de DRAFT_OF_CALL, sessionRecord.ts). Sinon `DRAFT_IN_PROGRESS`, rien d'écrit.
 */
const expectDraftKept = async (tx: Db, id: number, schedule: SlotSchedule, groupIds: number[]) => {
  const kept = `EXISTS (SELECT 1 FROM roll_call_draft_groups dg
    JOIN groups g ON g.id = dg.group_id JOIN slots sl ON sl.id = d.slot_id
    WHERE dg.draft_id = d.id AND g.archived_at IS NULL AND g.season_id = sl.season_id
      AND g.id IN (${placeholders(groupIds.length)}))`;
  const [draft] = await tx.query<{ date: string; kept: number }>(
    `SELECT d.date, ${groupIds.length === 0 ? '1' : kept} AS kept
     FROM roll_call_drafts d WHERE d.id = 1 AND d.slot_id = ?`,
    [...groupIds, id],
  );
  if (draft && (draft.kept !== 1 || !fallsOn(schedule, await slotSeason(tx, id), draft.date)))
    throw new DataError('DRAFT_IN_PROGRESS');
};

/** Contrôles et effets d'une modification, sans rien écrire (`update` et `updateImpact`, 058a). */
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
  const regrouped = !sameSet(linked, s.groupIds);
  const { schedule, scheduleFrom, retimed } = scheduleOf(id, s, current, regrouped, today);
  await expectDraftKept(tx, id, schedule, regrouped ? s.groupIds : []);
  const rewrite = retimed || regrouped;
  const stale = await staleSessions(tx, id, schedule, rewrite ? today : null);
  return { regrouped, rewrite, scheduleFrom, stale };
};

/** EX-07, 058a : ce que la suppression d'un créneau effacera, pour la confirmation. */
export type Impact = { rollCallDraft: boolean; sessions: number };

/** Ce que la suppression effacera : l'appel interrompu et les séances non enregistrées. */
const removal = async (q: Db, id: number) => {
  const [row] = await q.query<{ drafts: number }>(
    `SELECT (SELECT COUNT(*) FROM roll_call_drafts WHERE slot_id = ?1) AS drafts
     FROM slots WHERE id = ?1`,
    [id],
  );
  return { rollCallDraft: expectFound(row).drafts > 0, stale: await staleSessions(q, id, null) };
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
   * EX-07, EX-33, Q6 : horaire (scheduleOf), dates d'un ponctuel remplacées en entier, type fixe.
   * 058a : séances non enregistrées hors du créneau effacées (ABS-05), celles d'aujourd'hui ou
   * après réécrites si l'heure ou les groupes changent ; refus si l'appel en cours ne pouvait plus
   * s'enregistrer (EX-14). `expected` (nombre annoncé) différent : rien d'écrit, nouveau nombre rendu.
   */
  update: async (
    id: number,
    input: SlotInput,
    today: string,
    expected?: number,
  ): Promise<{ sessions: number } | null> => {
    const s = validateSlot(input);
    validateDate(today);
    return db.transaction(async (tx) => {
      const p = await plan(tx, id, s, today);
      if (expected !== undefined && p.stale.length !== expected)
        return { sessions: p.stale.length };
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
      if (p.rewrite) await rewriteKeptSessions(tx, id, s.startTime, today);
      return null;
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

  /** EX-07, ticket 058a : ce que la suppression effacera en plus du créneau, pour la confirmation. */
  deletionImpact: async (id: number): Promise<Impact> => {
    const { rollCallDraft, stale } = await removal(db, id);
    return { rollCallDraft, sessions: stale.length };
  },

  /**
   * EX-07, ABS-05 : les séances enregistrées restent, sans créneau ; ses séances non enregistrées
   * (statuts compris, 058a), ses dates et un appel interrompu sur ce créneau sont effacés, d'un
   * bloc. `expected` : impact annoncé ; s'il diffère (séances ou appel), rien d'écrit, nouvel
   * impact rendu.
   */
  remove: async (id: number, expected?: Impact): Promise<Impact | null> =>
    db.transaction(async (tx) => {
      const { rollCallDraft, stale } = await removal(tx, id);
      const impact = { rollCallDraft, sessions: stale.length };
      const same =
        expected?.sessions === impact.sessions && expected.rollCallDraft === rollCallDraft;
      if (expected && !same) return impact;
      await eraseSessions(tx, id, stale);
      expectChanged(await tx.execute('DELETE FROM slots WHERE id = ?', [id]));
      return null;
    }),
});
