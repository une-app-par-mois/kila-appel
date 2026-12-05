// Reprise des données de l'ancienne version sur node:fs (ticket 110a) : ce que fera l'adaptateur
// expo du 110b. Dossier temporaire, bases `presence` et fichier MMKV fictifs (SEC-13), échecs et
// arrêts brutaux injectés. Données fictives seulement.

import { createHash } from 'node:crypto';
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { tempDir } from '@/__fixtures__/backupFiles';
import { PRESENCE_SETTINGS_FILE } from '@/__fixtures__/mmkvFiles';
import { buildPresenceDb, samplePresence, sha256 } from '@/__fixtures__/presenceDb';
import type { Db } from '@/data/db';
import { type ByteReader, startsWith } from '@/data/legacy/legacySameStart';
import { KILA_COLUMNS } from '@/data/legacy/presenceMap';
import type { PresenceRows } from '@/data/legacy/presenceTypes';
import type { LegacyFiles } from '@/data/legacy/presenceUpgradeFiles';
import { openNodeDb } from '@/data/nodeDb';

export type FileOp =
  | 'exists'
  | 'size'
  | 'read'
  | 'write'
  | 'copy'
  | 'move'
  | 'remove'
  | 'digest'
  | 'sameStart';

/** Lecteur par blocs sur node:fs (111q), comme `FileHandle` d'expo : la position avance. */
export const nodeReader = (path: string): ByteReader => {
  const fd = openSync(path, 'r');
  let offset = 0;
  return {
    size: statSync(path).size,
    read: async (length) => {
      const buffer = new Uint8Array(length);
      const read = readSync(fd, buffer, 0, length, offset);
      offset += read;
      return buffer.subarray(0, read);
    },
    close: () => closeSync(fd),
  };
};

/**
 * Appelé avant chaque opération : peut lever (échec), ou rendre une promesse jamais tenue (appli
 * tuée : la suite n'a jamais lieu).
 */
export type Intercept = (op: FileOp, name: string, to?: string) => undefined | Promise<never>;

/** Arrêt brutal simulé : la reprise attend pour toujours, rien d'autre ne s'exécute. */
export const killed = (): Promise<never> => new Promise<never>(() => undefined);

/** Arrêt attendu par le test : `stop` arrête la reprise, `reached` est tenu quand c'est fait. */
export const stopper = () => {
  let hit: () => void = () => undefined;
  const reached = new Promise<void>((resolve) => {
    hit = resolve;
  });
  const stop = (): Promise<never> => {
    hit();
    return killed();
  };
  return { reached, stop };
};

/** Intercepte la première opération `op` sur `name` (vers `to`, si donné). */
export const at =
  (op: FileOp, name: string, act: () => Promise<never>, to?: string): Intercept =>
  (o, n, t) => {
    if (o === op && n === name && (to === undefined || t === to)) return act();
    return undefined;
  };

export const fail = (): Promise<never> => {
  throw new Error('échec injecté');
};

type NodeFilesOptions = {
  /** Place libre rendue (défaut : 1 Go). */
  freeSpace?: number;
  intercept?: Intercept;
  /** Taille rendue à la place de la vraie, par nom de fichier (base de plus de 50 Mo…). */
  sizeOf?: (name: string) => number | undefined;
};

const base = (path: string) => path.split('/').pop() ?? path;

/** Adaptateur de fichiers sur node:fs ; `move` refuse d'écraser, comme celui d'expo. */
export const nodeLegacyFiles = (options: NodeFilesOptions = {}): LegacyFiles => {
  const before = async (op: FileOp, path: string, to?: string) => {
    await options.intercept?.(op, base(path), to === undefined ? undefined : base(to));
  };
  return {
    exists: async (path) => {
      await before('exists', path);
      return existsSync(path);
    },
    size: async (path) => {
      await before('size', path);
      return options.sizeOf?.(base(path)) ?? statSync(path).size;
    },
    read: async (path) => {
      await before('read', path);
      return new Uint8Array(readFileSync(path));
    },
    write: async (path, text) => {
      await before('write', path);
      writeFileSync(path, text);
    },
    copy: async (from, to) => {
      await before('copy', from, to);
      copyFileSync(from, to);
    },
    move: async (from, to) => {
      await before('move', from, to);
      if (existsSync(to)) throw new Error('Destination déjà présente');
      // Copie puis effacement : le repli non atomique de la bibliothèque (Android 7).
      copyFileSync(from, to);
      rmSync(from, { recursive: true, force: true });
    },
    remove: async (path) => {
      await before('remove', path);
      rmSync(path, { recursive: true, force: true });
    },
    digest: async (path) => {
      await before('digest', path);
      return createHash('sha256').update(readFileSync(path)).digest('hex');
    },
    sameStart: async (copy, source) => {
      await before('sameStart', copy, source);
      return startsWith(nodeReader, copy, source);
    },
    freeSpace: async () => options.freeSpace ?? 1024 * 1024 * 1024,
  };
};

export const TODAY = '2026-06-15';

/** Dossier des bases (`SQLite/`) et dossier MMKV, avec une base `presence` fictive. */
export const legacyDir = (rows: Partial<PresenceRows> = samplePresence()) => {
  const tmp = tempDir();
  const dir = tmp.path('SQLite');
  const mmkv = tmp.path('mmkv');
  mkdirSync(dir);
  mkdirSync(mmkv);
  const settingsPath = join(mmkv, 'jvp.preferences');
  writeFileSync(settingsPath, PRESENCE_SETTINGS_FILE());
  buildPresenceDb(join(dir, 'presence.db'), { rows });
  return {
    dir,
    settingsPath,
    at: (name: string) => join(dir, name),
    /** Noms des fichiers du dossier des bases, triés. */
    list: () => readdirSync(dir).sort(),
    sha: (name: string) => sha256(join(dir, name)),
    remove: tmp.remove,
  };
};

/**
 * Fige une base au milieu d'une écriture (arrêt brutal) : `journal`, transaction ouverte, cache
 * vidé sur le disque, l'ancien état dans le `-journal` ; `wal`, écriture validée restée dans le
 * `-wal`.
 */
export const freezeWriting = (path: string, mode: 'journal' | 'wal', sql: readonly string[]) => {
  const annex = `${path}-${mode}`;
  const live = new DatabaseSync(path);
  live.exec(mode === 'wal' ? 'PRAGMA journal_mode = WAL' : 'PRAGMA cache_size = 1');
  if (mode === 'journal') live.exec('BEGIN');
  for (const statement of sql) live.exec(statement);
  const saved = [readFileSync(path), readFileSync(annex)] as const;
  if (mode === 'journal') live.exec('ROLLBACK');
  live.close();
  writeFileSync(path, saved[0]);
  writeFileSync(annex, saved[1]);
};

/** Témoin réel de `dir`, un champ changé (texte JSON à réécrire). */
export const changedMarker = (dir: string, change: Record<string, unknown>) =>
  JSON.stringify({
    ...JSON.parse(readFileSync(join(dir, 'reprise-a-terminer'), 'utf8')),
    ...change,
  });

/** Ouvreur node:sqlite qui note chaque chemin ouvert ; `wrap` peut piéger une base ouverte. */
export const recordingOpener = (
  opened: string[],
  wrap: (name: string, db: Db) => Db | Promise<Db> = (_n, db) => db,
) => {
  const open = async (path: string): Promise<Db> => {
    opened.push(base(path));
    return wrap(base(path), openNodeDb(path));
  };
  return open;
};

/** Toutes les lignes de Ki&La de `path`, table par table, triées. */
export const dumpKila = async (path: string) => {
  const db = openNodeDb(path);
  try {
    const out: Record<string, unknown[]> = {};
    for (const [table, columns] of Object.entries(KILA_COLUMNS)) {
      out[table] = await db.query(`SELECT * FROM ${table} ORDER BY ${columns.join(', ')}`);
    }
    return out;
  } finally {
    await db.close();
  }
};
