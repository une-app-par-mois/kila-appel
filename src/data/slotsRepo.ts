// Dépôt des créneaux hebdomadaires d'une saison (EX-07). Requêtes paramétrées seulement ; jamais
// de REPLACE INTO (il recréerait la ligne et viderait le créneau des séances, ARCHITECTURE §4.2).
// Modifier ou supprimer un créneau ne touche à aucune séance : elles gardent leur date, leur heure
// et leurs groupes ; supprimer vide leur créneau (ON DELETE SET NULL). Hors périmètre : ponctuels.
import type { Db } from '@/data/db';
import { DataError, expectChanged, expectFound } from '@/data/errors';
import { type SlotInput, validateSlot } from '@/domain/slotRules';
import { validateDate } from '@/domain/validation';

export type Slot = {
  id: number;
  seasonId: number;
  weekday: number;
  startTime: string;
  durationMin: number;
  place: string | null;
  name: string | null;
  /** Date d'effet de l'horaire (EX-07, EX-08). */
  scheduleFrom: string;
  groups: { id: number; name: string }[];
};

type SlotRow = {
  id: number;
  season_id: number;
  weekday: number;
  start_time: string;
  duration_min: number;
  place: string | null;
  name: string | null;
  schedule_from: string;
};

const SELECT = `SELECT id, season_id, weekday, start_time, duration_min, place, name, schedule_from
  FROM slots`;

/** Groupes des créneaux lus, triés par nom. */
const withGroups = async (db: Db, rows: SlotRow[]): Promise<Slot[]> => {
  if (rows.length === 0) return [];
  const links = await db.query<{ slot_id: number; id: number; name: string }>(
    `SELECT sg.slot_id, g.id, g.name FROM slot_groups sg JOIN groups g ON g.id = sg.group_id
     WHERE sg.slot_id IN (${rows.map(() => '?').join(', ')}) ORDER BY g.name, g.id`,
    rows.map((r) => r.id),
  );
  return rows.map((r) => ({
    id: r.id,
    seasonId: r.season_id,
    weekday: r.weekday,
    startTime: r.start_time,
    durationMin: r.duration_min,
    place: r.place,
    name: r.name,
    scheduleFrom: r.schedule_from,
    groups: links.filter((l) => l.slot_id === r.id).map(({ id, name }) => ({ id, name })),
  }));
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

/** EX-34 : lie le créneau à chacun des groupes. */
const linkGroups = async (tx: Db, slotId: number, groupIds: number[]) => {
  for (const groupId of groupIds)
    await tx.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      slotId,
      groupId,
    ]);
};

/** EX-34 : même ensemble de groupes, quel que soit l'ordre (les deux listes sont sans doublon). */
const sameGroups = (a: number[], b: number[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export const slotsRepo = (db: Db) => ({
  /** EX-07 : créneaux hebdomadaires de la saison, par jour puis par heure. */
  listBySeason: async (seasonId: number): Promise<Slot[]> =>
    withGroups(
      db,
      await db.query<SlotRow>(
        `${SELECT} WHERE season_id = ? AND weekday IS NOT NULL ORDER BY weekday, start_time, id`,
        [seasonId],
      ),
    ),

  get: async (id: number): Promise<Slot | null> => {
    const rows = await db.query<SlotRow>(`${SELECT} WHERE id = ? AND weekday IS NOT NULL`, [id]);
    return (await withGroups(db, rows))[0] ?? null;
  },

  /** EX-07, EX-34 : l'horaire prend effet le jour de la création (`today`, CONV-11). */
  create: async (seasonId: number, input: SlotInput, today: string): Promise<number> => {
    const s = validateSlot(input);
    validateDate(today);
    return db.transaction(async (tx) => {
      await expectGroups(tx, seasonId, s.groupIds);
      const { lastInsertRowId: id } = await tx.execute(
        `INSERT INTO slots (season_id, weekday, start_time, duration_min, place, name, schedule_from)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [seasonId, s.weekday, s.startTime, s.durationMin, s.place, s.name, today],
      );
      await linkGroups(tx, id, s.groupIds);
      return id;
    });
  },

  /**
   * EX-07 : un nouveau jour, une nouvelle heure ou un autre ensemble de groupes (EX-34, ticket 049)
   * prennent effet `today` (date d'effet avancée, jamais reculée : le passé n'est pas recalculé
   * avec le nouvel horaire, ticket 005). Un appel interrompu sur ce créneau est gardé tel quel
   * (décision du porteur du 2026-11-27).
   */
  update: async (id: number, input: SlotInput, today: string): Promise<void> => {
    const s = validateSlot(input);
    validateDate(today);
    await db.transaction(async (tx) => {
      const [current] = await tx.query<SlotRow>(`${SELECT} WHERE id = ? AND weekday IS NOT NULL`, [
        id,
      ]);
      if (!current) throw new DataError('NOT_FOUND');
      // Tous les groupes liés (F-11, EX-34) : un groupe archivé déjà lié peut rester.
      const linked = (
        await tx.query<{ group_id: number }>('SELECT group_id FROM slot_groups WHERE slot_id = ?', [
          id,
        ])
      ).map((r) => r.group_id);
      await expectGroups(tx, current.season_id, s.groupIds, linked);
      // Changer l'ensemble des groupes compte comme changer d'horaire (décision du porteur du
      // 2026-11-27, étendue au ticket 049) : les séances d'avant ne sont pas rattachées.
      const regrouped = !sameGroups(linked, s.groupIds);
      const moved =
        s.weekday !== current.weekday || s.startTime !== current.start_time || regrouped;
      const scheduleFrom = moved && today > current.schedule_from ? today : current.schedule_from;
      expectChanged(
        await tx.execute(
          `UPDATE slots SET weekday = ?, start_time = ?, duration_min = ?, place = ?, name = ?,
             schedule_from = ? WHERE id = ?`,
          [s.weekday, s.startTime, s.durationMin, s.place, s.name, scheduleFrom, id],
        ),
      );
      if (regrouped) {
        await tx.execute('DELETE FROM slot_groups WHERE slot_id = ?', [id]);
        await linkGroups(tx, id, s.groupIds);
      }
    });
  },

  /** EX-07 : ce que la suppression effacera en plus du créneau, pour la confirmation. */
  deletionImpact: async (id: number): Promise<{ rollCallDraft: boolean }> => {
    const [row] = await db.query<{ drafts: number }>(
      `SELECT (SELECT COUNT(*) FROM roll_call_drafts WHERE slot_id = ?1) AS drafts
       FROM slots WHERE id = ?1 AND weekday IS NOT NULL`,
      [id],
    );
    return { rollCallDraft: expectFound(row).drafts > 0 };
  },

  /** EX-07 : les séances restent, sans créneau ; un appel interrompu sur ce créneau est effacé. */
  remove: async (id: number): Promise<void> => {
    expectChanged(await db.execute('DELETE FROM slots WHERE id = ? AND weekday IS NOT NULL', [id]));
  },
});
