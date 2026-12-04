/**
 * @jest-environment node
 */
// EX-44, EX-45 : reconnaissance exacte du schéma 8 de l'ancienne version, par les PRAGMA.
// Bases fictives produites à l'exécution (SEC-13), à partir de la description du schéma.
import { tempDir } from '@/__fixtures__/backupFiles';
import { buildPresenceDb, createTableSql, tablesWith } from '@/__fixtures__/presenceDb';
import { openNodeDb } from '@/data/nodeDb';
import { matchesPresenceSchema } from './presenceSchema';
import { type ColumnSpec, PRESENCE_TABLES, type TableSpec } from './presenceTypes';

let dir: ReturnType<typeof tempDir>;
let n = 0;
beforeEach(() => {
  dir = tempDir();
});
afterEach(() => dir.remove());

const check = async (options: Parameters<typeof buildPresenceDb>[1] = {}) => {
  const path = dir.path(`presence-${++n}.db`);
  buildPresenceDb(path, options);
  const db = openNodeDb(path);
  try {
    return await matchesPresenceSchema(db);
  } finally {
    await db.close();
  }
};

const columns = (t: TableSpec, change: (c: readonly ColumnSpec[]) => ColumnSpec[]) => ({
  ...t,
  columns: change(t.columns),
});

describe('EX-44 schéma 8 de l’ancienne version', () => {
  it('EX-44 reconnaît la base fictive en version 8 et ses 12 tables', async () => {
    expect(PRESENCE_TABLES).toHaveLength(12);
    await expect(check()).resolves.toBe(true);
  });

  it('EX-44 ignore un index non unique en plus (les index ordinaires ne comptent pas)', async () => {
    await expect(check({ extraSql: ['CREATE INDEX idx_libre ON seance (date)'] })).resolves.toBe(
      true,
    );
  });

  it('EX-44 refuse une colonne en plus', async () => {
    await expect(check({ extraSql: ['ALTER TABLE membre ADD COLUMN email TEXT'] })).resolves.toBe(
      false,
    );
  });

  it('EX-44 refuse une colonne en moins', async () => {
    await expect(check({ extraSql: ['ALTER TABLE membre DROP COLUMN archive_le'] })).resolves.toBe(
      false,
    );
  });

  it('EX-44 refuse une colonne d’un autre type', async () => {
    const tables = tablesWith('creneau', (t) =>
      columns(t, (cs) =>
        cs.map((c) => (c[0] === 'duree_min' ? ['duree_min', 'TEXT', 'notNull', 'x'] : c)),
      ),
    );
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse une colonne devenue facultative', async () => {
    const tables = tablesWith('membre', (t) =>
      columns(t, (cs) => cs.map((c) => (c[0] === 'nom' ? ['nom', 'TEXT', 'null', 'x'] : c))),
    );
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse une colonne calculée, même de nom et de type attendus', async () => {
    const membre = PRESENCE_TABLES.find((t) => t.name === 'membre');
    const sql = createTableSql(membre as TableSpec).replace(
      '"nom" TEXT NOT NULL',
      '"nom" TEXT NOT NULL GENERATED ALWAYS AS (\'x\') VIRTUAL',
    );
    await expect(check({ replace: { membre: sql } })).resolves.toBe(false);
  });

  it('EX-44 refuse une table manquante', async () => {
    const tables = PRESENCE_TABLES.filter((t) => t.name !== 'creneau_date');
    await expect(check({ tables })).resolves.toBe(false);
  });

  it.each([
    ['une table', 'CREATE TABLE note (id INTEGER PRIMARY KEY)'],
    ['une vue', 'CREATE VIEW v AS SELECT id FROM membre'],
    ['un déclencheur', 'CREATE TRIGGER t AFTER INSERT ON membre BEGIN DELETE FROM presence; END'],
    ['un index unique', 'CREATE UNIQUE INDEX u_nom ON membre (nom, prenom)'],
  ])('EX-44 refuse %s en plus', async (_what, sql) => {
    await expect(check({ extraSql: [sql] })).resolves.toBe(false);
  });

  it('EX-44 refuse un index unique manquant', async () => {
    const tables = tablesWith('inscription', (t) => ({ ...t, unique: [] }));
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse un index unique sur d’autres colonnes', async () => {
    const tables = tablesWith('presence', (t) => ({
      ...t,
      unique: [['u', ['membre_id', 'seance_id']]],
    }));
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse une clé étrangère différente', async () => {
    const tables = tablesWith('seance', (t) => ({
      ...t,
      foreignKeys: t.foreignKeys.map((fk) =>
        fk[0] === 'creneau_id' ? [fk[0], fk[1], fk[2], 'CASCADE'] : fk,
      ),
    }));
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse une clé étrangère manquante', async () => {
    const tables = tablesWith('presence', (t) => ({ ...t, foreignKeys: t.foreignKeys.slice(1) }));
    await expect(check({ tables })).resolves.toBe(false);
  });

  it('EX-44 refuse une table virtuelle fts5 à la place d’une table (tables annexes en plus)', async () => {
    const replace = {
      creneau_date: 'CREATE VIRTUAL TABLE creneau_date USING fts5(creneau_id, date)',
    };
    await expect(check({ replace })).resolves.toBe(false);
  });

  it('EX-44 refuse une table déclarée autrement que par CREATE TABLE, colonnes conformes', async () => {
    // Seul le texte de sqlite_schema diffère (table virtuelle sans table annexe) : toutes les
    // autres comparaisons passent, c'est le contrôle du texte qui refuse.
    const path = dir.path(`presence-${++n}.db`);
    buildPresenceDb(path);
    const db = openNodeDb(path);
    const forged: typeof db = {
      ...db,
      query: (async (sql: string, params?: readonly (string | number | null)[]) => {
        const rows = await db.query<{ name: string; sql: string }>(sql, params);
        if (!sql.includes('FROM sqlite_schema')) return rows;
        return rows.map((r) =>
          r.name === 'creneau_date'
            ? { ...r, sql: 'CREATE VIRTUAL TABLE creneau_date USING m' }
            : r,
        );
      }) as typeof db.query,
    };
    try {
      await expect(matchesPresenceSchema(forged)).resolves.toBe(false);
    } finally {
      await db.close();
    }
  });

  it('EX-44 tolère sqlite_stat1 et sqlite_stat4 d’un ANALYZE, et aucune autre table', async () => {
    await expect(check({ extraSql: ['ANALYZE'] })).resolves.toBe(true);
  });
});
