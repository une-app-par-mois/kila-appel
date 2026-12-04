// Conversion des lignes de l'ancienne version dans une base Ki&La vide (ticket 109, EX-44, EX-45,
// ADR-010 point 4.3 ; zone sensible : données de mineurs, SEC-06, RM-04). Ce module ne connaît pas
// les fichiers : il reçoit une base ouverte et migrée (110 et 116 choisissent les chemins). Tout est
// écrit et vérifié dans une seule transaction : un seul échec annule tout, la base reste vide.
// SEC-05 : insertions paramétrées ; les noms de tables et de colonnes sont des constantes du code.
// ABS-04 : le journal et le résultat ne portent que des comptes et une raison étiquetée.
import { checkRows } from '@/data/backupRows';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { LATEST_VERSION } from '@/data/migrations';
import { type Corrections, type RefusalReason, Refused, refuse } from './presenceClean';
import { KILA_COLUMNS, type KilaRows, type KilaTable, mapPresence } from './presenceMap';
import type { PresenceSettings } from './presenceSettings';
import type { PresenceRows } from './presenceTypes';

export type ConvertCounts = Record<KilaTable, number>;

export type PresenceConverted =
  | {
      ok: true;
      counts: ConvertCounts;
      corrections: Corrections;
      /** Réglages du 108b : valeurs remplacées, fichier illisible (défauts appliqués). */
      settings: { corrections: number; unreadable: boolean };
    }
  | { ok: false; reason: RefusalReason };

/** Erreur de l'appelant : la cible doit être une base Ki&La vide, à la dernière version. */
export const NOT_EMPTY_TARGET = 'Conversion refusée : base cible non vide ou pas à jour';

const TABLES = Object.keys(KILA_COLUMNS) as KilaTable[];

/** Lignes lues attendues dans chaque table de Ki&La (les réglages en ont toujours 4). */
const SOURCE: Record<Exclude<KilaTable, 'settings'>, keyof PresenceRows> = {
  seasons: 'seasons',
  members: 'members',
  emergency_contacts: 'emergencyContacts',
  groups: 'groups',
  enrollments: 'enrollments',
  slots: 'slots',
  slot_dates: 'slotDates',
  slot_groups: 'slotGroups',
  sessions: 'sessions',
  session_groups: 'sessionGroups',
  attendances: 'attendances',
  alert_acks: 'alertAcks',
};
const SETTINGS_ROWS = 4;

const IDENTIFIER = /^[a-z][a-z0-9_]*$/;

/** Version de la cible égale à LATEST_VERSION et aucune ligne dans aucune table. */
const ensureEmptyTarget = async (tx: Db) => {
  const [version] = await tx.query<{ user_version: number }>('PRAGMA user_version');
  if (version?.user_version !== LATEST_VERSION) throw new Error(NOT_EMPTY_TARGET);
  const tables = await tx.query<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  );
  for (const { name } of tables) {
    // Nom lu dans le schéma de l'appli, contrôlé avant d'entrer dans le SQL.
    if (!IDENTIFIER.test(name)) throw new Error(NOT_EMPTY_TARGET);
    const used = await tx.query(`SELECT 1 AS used FROM ${name} LIMIT 1`);
    if (used.length > 0) throw new Error(NOT_EMPTY_TARGET);
  }
};

// Codes primaires de SQLite (sqlite3.h), pour le journal ; un code étendu garde le primaire dans
// son octet de poids faible (266 = SQLITE_IOERR_READ).
const CONSTRAINT = 19;
const SQLITE_NAMES: Readonly<Record<number, string>> = {
  1: 'ERROR',
  5: 'BUSY',
  6: 'LOCKED',
  7: 'NOMEM',
  8: 'READONLY',
  10: 'IOERR',
  11: 'CORRUPT',
  13: 'FULL',
  14: 'CANTOPEN',
  26: 'NOTADB',
};

/** Code primaire d'une erreur de SQLite : `errcode` (node:sqlite) ou « Error code N » (expo). */
export const sqliteCode = (error: unknown): number | undefined => {
  if (typeof error !== 'object' || error === null) return undefined;
  const { errcode, message } = error as { errcode?: unknown; message?: unknown };
  if (typeof errcode === 'number') return errcode & 0xff;
  const code = typeof message === 'string' ? /Error code (\d+)/.exec(message)?.[1] : undefined;
  return code === undefined ? undefined : Number(code) & 0xff;
};

const insertAll = async (tx: Db, rows: KilaRows) => {
  for (const table of TABLES) {
    const columns = KILA_COLUMNS[table];
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
    for (const row of rows[table]) {
      await tx.execute(
        sql,
        columns.map((c) => row[c] ?? null),
      );
    }
  }
};

const expected = (table: KilaTable, source: PresenceRows) =>
  table === 'settings' ? SETTINGS_ROWS : source[SOURCE[table]].length;

/**
 * Vérification finale, dans la transaction : comptes par table égaux aux lignes lues, aucune clé
 * étrangère rompue, intégrité du fichier, mêmes contrôles qu'une sauvegarde (la base convertie
 * doit pouvoir être exportée). Un échec : refus `verification`.
 */
const verify = async (tx: Db, source: PresenceRows, today: string): Promise<ConvertCounts> => {
  const counts = {} as ConvertCounts;
  for (const table of TABLES) {
    const [row] = await tx.query<{ n: number }>(`SELECT count(*) AS n FROM ${table}`);
    counts[table] = row?.n ?? 0;
    if (counts[table] !== expected(table, source)) refuse('verification');
  }
  if ((await tx.query('PRAGMA foreign_key_check')).length > 0) refuse('verification');
  const integrity = await tx.query<{ integrity_check: string }>('PRAGMA integrity_check');
  if (integrity.length !== 1 || integrity[0]?.integrity_check !== 'ok') refuse('verification');
  if ((await checkRows(tx, today)) !== null) refuse('verification');
  return counts;
};

const camel = (table: string) => table.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

const logConverted = (counts: ConvertCounts, corrections: Corrections, settings: number) => {
  const details: Record<string, number> = {};
  for (const table of TABLES) details[`${camel(table)}Count`] = counts[table];
  details.dateCorrectionCount = corrections.date;
  details.finCorrectionCount = corrections.fin;
  details.invisibleCorrectionCount = corrections.invisible;
  details.settingsCorrectionCount = settings;
  log('LEGACY_CONVERTED', details);
};

/**
 * Convertit les lignes lues (108) et les réglages (108b) dans `target`, base Ki&La migrée et vide
 * (sinon NOT_EMPTY_TARGET est levée, rien n'est écrit). `today` (AAAA-MM-JJ) : jour de la reprise.
 * Rend les comptes et les corrections, ou une raison ; un refus laisse la base vide.
 */
export const convertPresence = async (
  target: Db,
  source: PresenceRows,
  settings: PresenceSettings,
  { today }: { today: string },
): Promise<PresenceConverted> => {
  try {
    // SEC-11 : hors transaction (sans effet dedans) ; chaque insertion vérifie ses références.
    await target.execute('PRAGMA foreign_keys = ON');
    const { counts, corrections } = await target.transaction(async (tx) => {
      // Dans la transaction : rien ne s'écrit entre le contrôle et les insertions (revue).
      await ensureEmptyTarget(tx);
      const mapped = mapPresence(source, settings, { today });
      if (!mapped.ok) return refuse(mapped.reason);
      await insertAll(tx, mapped.rows);
      return { counts: await verify(tx, source, today), corrections: mapped.corrections };
    });
    logConverted(counts, corrections, settings.corrections);
    return {
      ok: true,
      counts,
      corrections,
      settings: { corrections: settings.corrections, unreadable: settings.unreadable },
    };
  } catch (error) {
    // Refus, ou contrainte de la base : vérification en échec, sans message (ABS-04).
    if (error instanceof Refused || sqliteCode(error) === CONSTRAINT) {
      const reason = error instanceof Refused ? error.reason : 'verification';
      log(`LEGACY_CONVERT_REJECTED_${reason.toUpperCase()}`);
      return { ok: false, reason };
    }
    // Toute autre erreur (disque plein, erreur du programme) remonte après l'annulation : le 110
    // choisit l'écran. Le journal ne reçoit que le code de SQLite (changé après contradiction).
    const name = SQLITE_NAMES[sqliteCode(error) ?? -1];
    log(name === undefined ? 'LEGACY_CONVERT_FAILED' : `LEGACY_CONVERT_FAILED_SQLITE_${name}`);
    throw error;
  }
};
