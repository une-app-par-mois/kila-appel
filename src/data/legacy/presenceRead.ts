// Lecture d'une copie de base de l'ancienne version en lignes typées (EX-44, EX-45, ADR-010).
// Seule une copie est lue (110 et 116 la font) : l'ancienne base elle-même n'est jamais ouverte
// par SQLite, un journal resté là y serait rejoué. Rien n'est écrit : `query_only`.
// ABS-04, SEC-12 : le journal ne reçoit qu'un code et des comptes ; aucune valeur lue, aucun
// message de SQLite n'en sort, ni dans la cause du refus (EX-22 : refus étiqueté).

import { MAX_BACKUP_BYTES, type OpenDb } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { matchesPresenceSchema } from './presenceSchema';
import {
  isNullable,
  keyColumns,
  PRESENCE_TABLES,
  PRESENCE_VERSION,
  type PresenceRows,
  type TableSpec,
} from './presenceTypes';

/**
 * Causes d'un refus : `unreadable` (ne s'ouvre pas, fichier vide ou chiffré, `quick_check` en
 * échec), `version` (`user_version` différent de 8), `schema` (écart de schéma ou valeur mal typée),
 * `too_large` (base de plus de 50 Mo ou texte de plus de 64 Kio : un nouvel essai serait vain,
 * ticket 110a).
 */
export type LegacyRejectReason = 'unreadable' | 'version' | 'schema' | 'too_large';

export type PresenceRead =
  | { ok: true; rows: PresenceRows }
  | { ok: false; reason: LegacyRejectReason };

export const ORIGINAL_REFUSED = 'Lecture refusée : passer une copie de l’ancienne base';

/** Nom du fichier de l'ancienne version, jamais lu directement (ADR-010 point 4). */
const ORIGINAL_NAME = 'presence.db';

/** Plafond du fichier, le même que celui d'une sauvegarde (environ 50 Mo). */
export const MAX_LEGACY_BYTES = MAX_BACKUP_BYTES;

/** Plafond d'un texte, en octets UTF-8 : bien au-delà de tout nom, lieu ou commentaire. */
export const MAX_TEXT_BYTES = 64 * 1024;

/** Entier que JavaScript représente sans perte (au-delà, l'identifiant serait faussé). */
const MAX_SAFE = Number.MAX_SAFE_INTEGER;

class Rejected extends Error {
  constructor(readonly reason: LegacyRejectReason) {
    super(`Ancienne base refusée : ${reason}`);
  }
}

const reject = (reason: LegacyRejectReason): never => {
  throw new Rejected(reason);
};

// Les noms de tables et de colonnes viennent tous de PRESENCE_TABLES (constantes du code),
// jamais du fichier lu.
const quote = (name: string) => `"${name}"`;

/** Condition vraie pour une ligne dont chaque valeur a le type stocké attendu. */
const wellTyped = (table: TableSpec) =>
  table.columns
    .map((column) => {
      const c = quote(column[0]);
      const check =
        column[1] === 'INTEGER'
          ? `(typeof(${c}) = 'integer' AND ${c} BETWEEN ${-MAX_SAFE} AND ${MAX_SAFE})`
          : `typeof(${c}) = 'text'`;
      return isNullable(column) ? `(${c} IS NULL OR ${check})` : check;
    })
    .join(' AND ');

/** Condition vraie pour une ligne dont un texte dépasse MAX_TEXT_BYTES (lignes déjà bien typées). */
const tooLong = (table: TableSpec) =>
  table.columns
    .filter((column) => column[1] === 'TEXT')
    .map((column) => `coalesce(length(CAST(${quote(column[0])} AS BLOB)), 0) > ${MAX_TEXT_BYTES}`)
    .join(' OR ') || '0';

const countWhere = async (db: Db, name: string, condition: string) => {
  const [row] = await db.query<{ n: number }>(
    `SELECT count(*) AS n FROM ${name} WHERE ${condition}`,
  );
  return row?.n ?? 0;
};

const readTable = async (db: Db, table: TableSpec) => {
  const name = quote(table.name);
  if ((await countWhere(db, name, `NOT (${wellTyped(table)})`)) > 0) reject('schema');
  if ((await countWhere(db, name, tooLong(table))) > 0) reject('too_large');
  const fields = table.columns.map((c) => `${quote(c[0])} AS ${quote(c[3])}`).join(', ');
  const order = keyColumns(table).map(quote).join(', ');
  return db.query(`SELECT ${fields} FROM ${name} ORDER BY ${order}`);
};

/** Taille déclarée par la base elle-même (pages × taille d'une page), sans lire ses lignes. */
const declaredBytes = async (db: Db) => {
  const [pages] = await db.query<{ page_count: number }>('PRAGMA page_count');
  const [size] = await db.query<{ page_size: number }>('PRAGMA page_size');
  return (pages?.page_count ?? 0) * (size?.page_size ?? 0);
};

// Les trois réglages d'abord : rien n'est écrit, aucune fonction du schéma n'est approuvée, aucun
// CHECK du fichier n'est évalué (quick_check les évaluerait sinon). Puis la version avant le
// schéma, le schéma et la taille avant quick_check, quick_check avant toute lecture de ligne.
const inspect = async (db: Db): Promise<PresenceRows> => {
  await db.query('PRAGMA query_only = ON');
  await db.query('PRAGMA trusted_schema = OFF');
  await db.query('PRAGMA ignore_check_constraints = ON');
  const [row] = await db.query<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version === 0) {
    const [objects] = await db.query<{ n: number }>('SELECT count(*) AS n FROM sqlite_schema');
    // Fichier vide ou base sans rien : ce n'est pas une base de l'ancienne version.
    if ((objects?.n ?? 0) === 0) reject('unreadable');
  }
  if (version !== PRESENCE_VERSION) reject('version');
  if (!(await matchesPresenceSchema(db))) reject('schema');
  if ((await declaredBytes(db)) > MAX_LEGACY_BYTES) reject('too_large');
  const check = await db.query<{ quick_check: string }>('PRAGMA quick_check');
  if (check.length !== 1 || check[0]?.quick_check !== 'ok') reject('unreadable');
  const rows: Record<string, unknown[]> = {};
  for (const table of PRESENCE_TABLES) rows[table.alias] = await readTable(db, table);
  return rows as PresenceRows;
};

/** Nom de fichier final, en minuscules, sans `?…`, `#…` ni `/` de fin. */
const isOriginal = (path: string) =>
  path
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .split('/')
    .pop()
    ?.toLowerCase() === ORIGINAL_NAME;

const counts = (rows: PresenceRows) =>
  Object.fromEntries(Object.entries(rows).map(([alias, list]) => [`${alias}Count`, list.length]));

/**
 * Lit la copie `path` par `openCopy` (qui l'ouvre telle quelle, sans migration ; l'appelant
 * l'efface ensuite avec ses fichiers annexes). Rend les lignes de chaque table, ou une cause.
 */
export const readPresence = async (openCopy: OpenDb, path: string): Promise<PresenceRead> => {
  // Erreur de l'appelant, levée avant tout : l'ancienne base ne se lit que par sa copie. La liste
  // blanche du dossier des copies vient avec le 110.
  if (isOriginal(path)) throw new Error(ORIGINAL_REFUSED);
  try {
    let db: Db;
    try {
      db = await openCopy(path);
    } catch {
      return reject('unreadable');
    }
    try {
      const rows = await inspect(db);
      log('LEGACY_DB_READ', { version: PRESENCE_VERSION, ...counts(rows) });
      return { ok: true, rows };
    } finally {
      // Une fermeture qui échoue ne change ni le résultat ni la cause d'un refus.
      await db.close().catch(() => undefined);
    }
  } catch (error) {
    // Toute autre erreur de SQLite (fichier chiffré, malformé, page manquante) : illisible.
    const reason = error instanceof Rejected ? error.reason : 'unreadable';
    log(`LEGACY_DB_REJECTED_${reason.toUpperCase()}`);
    return { ok: false, reason };
  }
};
