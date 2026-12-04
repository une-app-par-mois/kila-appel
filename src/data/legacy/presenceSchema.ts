// Comparaison exacte du schéma de l'ancienne version (EX-44, EX-45) avec sa description
// (presenceTypes.ts). Elle passe par les PRAGMA, jamais par le texte SQL de `sqlite_schema` :
// colonnes, types, clés étrangères, index uniques et liste fermée des objets. Les index non
// uniques, les valeurs par défaut et les CHECK sont ignorés.

import type { Db } from '@/data/db';
import { KIND_PRAGMA, PRESENCE_TABLES, type TableSpec } from './presenceTypes';

const same = (a: unknown[], b: unknown[]) =>
  JSON.stringify(a.map((x) => JSON.stringify(x)).sort()) ===
  JSON.stringify(b.map((x) => JSON.stringify(x)).sort());

// Les noms passent toujours en paramètre des fonctions PRAGMA, jamais dans le texte SQL (SEC-05).
const actualColumns = (db: Db, table: string) =>
  db.query<{ name: string; type: string; notnull: number; pk: number; hidden: number }>(
    'SELECT name, upper(type) AS type, "notnull", pk, hidden FROM pragma_table_xinfo(?) ORDER BY cid',
    [table],
  );

const actualForeignKeys = (db: Db, table: string) =>
  db.query<Record<string, string>>(
    'SELECT "from", "table", "to", on_delete, on_update, "match" FROM pragma_foreign_key_list(?)',
    [table],
  );

// Une ligne par colonne d'index unique ; une colonne d'expression a un nom vide (refusée).
const actualUnique = async (db: Db, table: string) => {
  const rows = await db.query<{
    name: string;
    origin: string;
    partial: number;
    col: string | null;
  }>(
    `SELECT il.name, il.origin, il.partial, ii.name AS col
       FROM pragma_index_list(?) AS il, pragma_index_info(il.name) AS ii
      WHERE il."unique" = 1 ORDER BY il.name, ii.seqno`,
    [table],
  );
  const byIndex = new Map<string, { origin: string; partial: number; columns: unknown[] }>();
  for (const { name, origin, partial, col } of rows) {
    const entry = byIndex.get(name) ?? { origin, partial, columns: [] };
    entry.columns.push(col);
    byIndex.set(name, entry);
  }
  return [...byIndex.values()];
};

const tableMatches = async (db: Db, table: TableSpec) => {
  const expectedColumns = table.columns.map(([name, type, kind]) => ({
    name,
    type,
    notnull: KIND_PRAGMA[kind].notNull,
    pk: KIND_PRAGMA[kind].pk,
    hidden: 0,
  }));
  const columnsOk =
    JSON.stringify(await actualColumns(db, table.name)) === JSON.stringify(expectedColumns);
  const expectedFks = table.foreignKeys.map(([from, target, to, onDelete]) => ({
    from,
    table: target,
    to,
    on_delete: onDelete,
    on_update: 'NO ACTION',
    match: 'NONE',
  }));
  const expectedUnique = table.unique.map(([origin, columns]) => ({ origin, partial: 0, columns }));
  return (
    columnsOk &&
    same(await actualForeignKeys(db, table.name), expectedFks) &&
    same(await actualUnique(db, table.name), expectedUnique)
  );
};

/**
 * Statistiques internes de SQLite qu'un ANALYZE laisse : tolérées par leur nom exact, jamais lues
 * (changé après contradiction, ticket 108).
 */
const SQLITE_STATS = new Set(['sqlite_stat1', 'sqlite_stat4']);

/**
 * Liste fermée des objets : exactement les tables attendues (ni virtuelles ni en plus), des index
 * sur elles seulement, aucune vue ni aucun déclencheur.
 */
const objectsMatch = async (db: Db, tables: readonly TableSpec[]) => {
  const names = new Set(tables.map((t) => t.name));
  const objects = (
    await db.query<{ type: string; name: string; tbl_name: string; sql: string }>(
      'SELECT type, name, tbl_name, sql FROM sqlite_schema',
    )
  ).filter((o) => !(o.type === 'table' && SQLITE_STATS.has(o.name)));
  const found = objects.filter((o) => o.type === 'table');
  return (
    found.length === names.size &&
    found.every((o) => names.has(o.name) && /^CREATE TABLE /i.test(o.sql ?? '')) &&
    objects.every((o) => o.type === 'table' || (o.type === 'index' && names.has(o.tbl_name)))
  );
};

/** Vrai si la base ouverte a exactement le schéma attendu (ticket 108). */
export const matchesPresenceSchema = async (
  db: Db,
  tables: readonly TableSpec[] = PRESENCE_TABLES,
): Promise<boolean> => {
  if (!(await objectsMatch(db, tables))) return false;
  for (const table of tables) {
    if (!(await tableMatches(db, table))) return false;
  }
  return true;
};
