/**
 * @jest-environment node
 */
// EX-44, EX-22 : garde-fous de la lecture d'une copie de l'ancienne base (revue de sécurité du
// ticket 108) : rien du fichier n'est évalué (CHECK), plafonds de taille, PRAGMA posés d'abord,
// garde du nom de l'original. Bases fictives produites à l'exécution (SEC-13).
import { openNode, tempDir } from '@/__fixtures__/backupFiles';
import { buildPresenceDb, createTableSql, samplePresence } from '@/__fixtures__/presenceDb';
import type { Db } from '@/data/db';
import { readPresence } from './presenceRead';
import { PRESENCE_TABLES, type TableSpec } from './presenceTypes';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

let dir: ReturnType<typeof tempDir>;
let n = 0;
beforeEach(() => {
  dir = tempDir();
});
afterEach(() => dir.remove());

const build = (options: Parameters<typeof buildPresenceDb>[1] = {}) => {
  const path = dir.path(`presence-lecture-${++n}.db`);
  buildPresenceDb(path, options);
  return path;
};

/** Ouvre la copie en notant chaque requête ; `answer` peut remplacer une réponse. */
const spying =
  (queries: string[], answer: (sql: string) => unknown[] | undefined = () => undefined) =>
  async (path: string): Promise<Db> => {
    const db = await openNode(path);
    const query = (async (sql: string, params?: readonly (string | number | null)[]) => {
      queries.push(sql);
      return answer(sql) ?? db.query(sql, params);
    }) as Db['query'];
    return { ...db, query };
  };

const SETTINGS = [
  'PRAGMA query_only = ON',
  'PRAGMA trusted_schema = OFF',
  'PRAGMA ignore_check_constraints = ON',
];

describe('EX-44 garde-fous de la lecture de l’ancienne base', () => {
  it('EX-44 n’évalue aucun CHECK du fichier, même à quick_check', async () => {
    const creneau = PRESENCE_TABLES.find((t) => t.name === 'creneau') as TableSpec;
    // abs(-2^63) lève « integer overflow » : le CHECK ne doit jamais être évalué.
    const sql = createTableSql(creneau).replace(
      '"duree_min" INTEGER NOT NULL',
      '"duree_min" INTEGER NOT NULL CHECK (abs(-9223372036854775807 - 1 + 0 * "duree_min") >= 0)',
    );
    const rows = samplePresence();
    const path = build({
      replace: { creneau: sql },
      rows: {
        ...rows,
        slots: [],
        slotGroups: [],
        slotDates: [],
        sessions: [],
        sessionGroups: [],
        attendances: [],
      },
      extraSql: [
        'PRAGMA ignore_check_constraints = ON',
        "INSERT INTO creneau (id, saison_id, heure_debut, duree_min, actif, cree_le) VALUES (1, 1, '10:00', 60, 1, 'x')",
      ],
    });
    const result = await readPresence(openNode, path);
    expect(result.ok && result.rows.slots.map((s) => s.id)).toEqual([1]);
  });

  it('EX-44 pose query_only, trusted_schema et ignore_check_constraints avant toute requête', async () => {
    const queries: string[] = [];
    await readPresence(spying(queries), build({ rows: samplePresence() }));
    expect([...queries.slice(0, 3)].sort()).toEqual([...SETTINGS].sort());
  });

  it('EX-22 refuse un fichier de plus de 50 Mo avant quick_check : too_large (110a)', async () => {
    const queries: string[] = [];
    const big = (sql: string) =>
      sql === 'PRAGMA page_count' ? [{ page_count: 20000 }] : undefined;
    const result = await readPresence(spying(queries, big), build({ rows: samplePresence() }));
    expect(result).toEqual({ ok: false, reason: 'too_large' });
    expect(queries).not.toContain('PRAGMA quick_check');
  });

  it('EX-44 refuse un texte de plus de 64 Kio : too_large (110a) ; 64 Kio tout juste passe', async () => {
    const rows = samplePresence();
    const withName = (lastName: string) => ({
      ...rows,
      members: rows.members.map((m) => (m.id === 1 ? { ...m, lastName } : m)),
    });
    // « é » : deux octets en UTF-8, la limite compte les octets.
    const limit = await readPresence(openNode, build({ rows: withName('é'.repeat(32768)) }));
    expect(limit.ok).toBe(true);
    const over = await readPresence(openNode, build({ rows: withName(`${'é'.repeat(32768)}x`) }));
    expect(over).toEqual({ ok: false, reason: 'too_large' });
  });

  it('EX-44 une valeur mal typée l’emporte sur un texte trop long : schéma', async () => {
    const rows = samplePresence();
    const path = build({
      rows,
      extraSql: [
        "UPDATE membre SET archive_le = x'00' WHERE id = 2",
        "UPDATE membre SET nom = printf('%.70000c', 'x') WHERE id = 1",
      ],
    });
    await expect(readPresence(openNode, path)).resolves.toEqual({ ok: false, reason: 'schema' });
  });

  it('EX-44 lit une base passée par ANALYZE (sqlite_stat1 toléré, jamais lu)', async () => {
    const queries: string[] = [];
    const path = build({ rows: samplePresence(), extraSql: ['ANALYZE'] });
    const result = await readPresence(spying(queries), path);
    expect(result.ok).toBe(true);
    expect(queries.filter((sql) => /sqlite_stat/.test(sql))).toEqual([]);
  });

  it.each([
    'presence.db',
    '/data/SQLite/presence.db',
    '/data/SQLite/Presence.db',
    '/data/SQLite/PRESENCE.DB',
    '/data/SQLite/presence.db/',
    '/data/SQLite/presence.db?x',
    '/data/SQLite/presence.db#x',
  ])('EX-44 refuse d’ouvrir l’ancienne base elle-même (%s)', async (path) => {
    const open = jest.fn(openNode);
    await expect(readPresence(open, path)).rejects.toThrow('copie de l’ancienne base');
    expect(open).not.toHaveBeenCalled();
  });
});
