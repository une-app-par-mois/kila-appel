/**
 * @jest-environment node
 */
// EX-44, EX-45, EX-22 : lecture d'une copie de base de l'ancienne version en lignes typées, refus
// étiquetés sans message technique ; ABS-04 : aucune valeur lue dans les journaux.
import { existsSync } from 'node:fs';
import { openNode, tempDir } from '@/__fixtures__/backupFiles';
import {
  buildPresenceDb,
  damageLastPage,
  largePresence,
  NO_ROWS,
  samplePresence,
  sha256,
  truncateFile,
  writeEmptyFile,
  writeRandomBytes,
} from '@/__fixtures__/presenceDb';
import type { Db } from '@/data/db';
import { readPresence } from './presenceRead';

const CONSOLE = ['log', 'info', 'warn', 'error', 'debug'] as const;
let dir: ReturnType<typeof tempDir>;
let consoles: jest.SpyInstance[];
let n = 0;

beforeEach(() => {
  dir = tempDir();
  consoles = CONSOLE.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
});
afterEach(() => {
  for (const spy of consoles) spy.mockRestore();
  dir.remove();
});

const newPath = () => dir.path(`presence-lecture-${++n}.db`);
const build = (options: Parameters<typeof buildPresenceDb>[1] = {}) => {
  const path = newPath();
  buildPresenceDb(path, options);
  return path;
};
/** Tout ce qui a été écrit dans la console, en un texte. */
const printed = () =>
  consoles.flatMap((spy) => spy.mock.calls.map((args) => JSON.stringify(args))).join('\n');

describe('EX-44 lecture d’une copie de l’ancienne base', () => {
  it('EX-44 reconnaît une base fictive en version 8 et rend ses lignes table par table', async () => {
    const rows = samplePresence();
    const result = await readPresence(openNode, build({ rows }));
    expect(result).toEqual({ ok: true, rows });
  });

  it('EX-44 lit les lignes triées par clé, quel que soit l’ordre d’écriture', async () => {
    const rows = samplePresence();
    const reversed = { ...rows, members: [...rows.members].reverse() };
    const result = await readPresence(openNode, build({ rows: reversed }));
    expect(result.ok && result.rows.members.map((m) => m.id)).toEqual([1, 2, 3]);
  });

  it('EX-44 reconnaît une base vide en version 8 : zéro ligne', async () => {
    await expect(readPresence(openNode, build())).resolves.toEqual({ ok: true, rows: NO_ROWS });
  });

  it.each([
    [
      'tronqué',
      (p: string) => {
        buildPresenceDb(p, { rows: largePresence() });
        truncateFile(p);
      },
    ],
    ['d’octets aléatoires (base chiffrée)', (p: string) => writeRandomBytes(p)],
    ['vide', (p: string) => writeEmptyFile(p)],
  ])('EX-22 refuse un fichier %s : illisible', async (_what, make) => {
    const path = newPath();
    make(path);
    await expect(readPresence(openNode, path)).resolves.toEqual({
      ok: false,
      reason: 'unreadable',
    });
  });

  it('EX-22 refuse une page abîmée par quick_check, avant toute lecture de ligne', async () => {
    const path = build({ rows: largePresence() });
    damageLastPage(path);
    const queries: string[] = [];
    const spied = async (p: string): Promise<Db> => {
      const db = await openNode(p);
      const query: Db['query'] = (sql, params) => {
        queries.push(sql);
        return db.query(sql, params);
      };
      return { ...db, query };
    };
    await expect(readPresence(spied, path)).resolves.toEqual({ ok: false, reason: 'unreadable' });
    expect(queries).toContain('PRAGMA quick_check');
    expect(queries.filter((sql) => sql.includes('FROM "'))).toEqual([]);
  });

  it('EX-22 refuse une copie qui ne s’ouvre pas : illisible', async () => {
    const fail = async (): Promise<Db> => {
      throw new Error('ouverture impossible');
    };
    await expect(readPresence(fail, newPath())).resolves.toEqual({
      ok: false,
      reason: 'unreadable',
    });
  });

  it.each([7, 9, 0])('EX-44 refuse une base en version %i : version', async (version) => {
    const path = build({ rows: samplePresence(), version });
    await expect(readPresence(openNode, path)).resolves.toEqual({ ok: false, reason: 'version' });
  });

  it.each([
    ['une colonne en plus', 'ALTER TABLE membre ADD COLUMN email TEXT'],
    ['une colonne en moins', 'ALTER TABLE membre DROP COLUMN archive_le'],
    ['une table manquante', 'DROP TABLE creneau_date'],
  ])('EX-44 refuse %s : schéma', async (_what, sql) => {
    const path = build({ rows: samplePresence(), extraSql: [sql] });
    await expect(readPresence(openNode, path)).resolves.toEqual({ ok: false, reason: 'schema' });
  });

  it.each([
    ['un BLOB', "UPDATE membre SET nom = x'00ff' WHERE id = 1"],
    ['un texte dans une colonne INTEGER', "UPDATE creneau SET jour_semaine = 'mardi' WHERE id = 1"],
    ['un nombre décimal dans duree_min', 'UPDATE creneau SET duree_min = 90.5 WHERE id = 1'],
    ['un entier hors de portée sûre', 'UPDATE alerte_traitee SET serie = 9007199254740993'],
    ['un BLOB dans une colonne facultative', "UPDATE seance SET commentaire = x'01' WHERE id = 2"],
  ])('EX-44 refuse une valeur mal typée, %s : schéma', async (_what, sql) => {
    const path = build({ rows: samplePresence(), extraSql: [sql] });
    await expect(readPresence(openNode, path)).resolves.toEqual({ ok: false, reason: 'schema' });
  });

  it('ABS-04 n’écrit dans la console aucun nom ni aucune valeur lue, réussite comprise', async () => {
    const rows = samplePresence();
    await readPresence(openNode, build({ rows }));
    await readPresence(openNode, build({ rows, extraSql: ["UPDATE membre SET nom = x'00'"] }));
    await readPresence(openNode, build({ rows, version: 7 }));
    const path = newPath();
    writeRandomBytes(path);
    await readPresence(openNode, path);
    const text = printed();
    for (const value of [
      'Fictif',
      'Alix',
      'Basile',
      'Céleste',
      '0600000000',
      '2014-03-02',
      'Stage',
    ]) {
      expect(text).not.toContain(value);
    }
    expect(text).not.toMatch(/sqlite|not a database|malformed/i);
    for (const spy of consoles) {
      for (const args of spy.mock.calls) expect(String(args[1])).toMatch(/^LEGACY_DB_[A-Z_]+$/);
    }
  });

  it('EX-44 ne modifie pas la copie : même SHA-256, aucun fichier -journal', async () => {
    const path = build({ rows: samplePresence() });
    const before = sha256(path);
    await readPresence(openNode, path);
    expect(sha256(path)).toBe(before);
    expect(existsSync(`${path}-journal`)).toBe(false);
    expect(existsSync(`${path}-wal`)).toBe(false);
  });

  it('EX-44 ferme la copie dans tous les cas, refus compris', async () => {
    const closes: string[] = [];
    const tracked = async (path: string): Promise<Db> => {
      const db = await openNode(path);
      const close = () => {
        closes.push(path);
        return db.close();
      };
      return { ...db, close };
    };
    const good = build();
    const old = build({ version: 7 });
    const bad = build({ extraSql: ['ALTER TABLE membre ADD COLUMN email TEXT'] });
    for (const path of [good, old, bad]) await readPresence(tracked, path);
    expect(closes).toEqual([good, old, bad]);
  });

  it('EX-44 refuse d’ouvrir l’ancienne base elle-même : seule une copie est lue', async () => {
    await expect(readPresence(openNode, dir.path('presence.db'))).rejects.toThrow(
      'copie de l’ancienne base',
    );
  });
});
