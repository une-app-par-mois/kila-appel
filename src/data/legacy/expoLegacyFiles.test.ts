/**
 * @jest-environment node
 */
// Ticket 110b, EX-44, ABS-01, ABS-04, ABS-05 : adaptateur expo de la reprise (zone sensible).
// expo-file-system et expo-sqlite sont imités sur node:fs et node:sqlite (ADR-008) : on teste
// l'adaptateur, pas les modules natifs. Bases `presence` fictives (SEC-13).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { dumpKila, legacyDir, stopper } from '@/__fixtures__/legacyFiles';
import { openExpoDb } from '@/data/expoDb';
import {
  expoLegacyFiles,
  expoLegacyOpener,
  expoUpgradePresence,
  LEGACY_NAMES,
} from './expoLegacyFiles';
import { APP, causeOf } from './presenceUpgradeFiles';

let mockDir: unknown = null;
const mockOpened: string[] = [];
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
// Dossier des bases lu à chaque appel (getter : une copie figerait sa valeur au chargement).
jest.mock('expo-sqlite', () =>
  Object.defineProperty(
    require('@/__fixtures__/expoModules').fakeSqlite((name: string) => mockOpened.push(name)),
    'defaultDatabaseDirectory',
    { get: () => mockDir },
  ),
);
// jest.setup.js imite la reprise pour les tests qui montent le layout : ici, la vraie.
jest.unmock('@/data/legacy/expoLegacyFiles');

type Method = (this: object, ...args: never[]) => unknown;
type FakeFs = {
  File: { prototype: Record<'move' | 'copy' | 'delete' | 'digest' | 'write', Method> };
  Paths: { availableDiskSpace: number };
};
const fs = jest.requireMock('expo-file-system') as FakeFs;
const sqlite = jest.requireMock('expo-sqlite') as { openDatabaseAsync: Method };
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const errorOf = (promise: Promise<unknown>) => promise.catch((e: Error) => e);
const OPENABLE = ['presence-lecture.db', 'kila-import.db', 'kila.db'];
const REFUSED = 'Chemin de fichier refusé';
let env: ReturnType<typeof legacyDir>;
let files: ReturnType<typeof expoLegacyFiles>;
let other: string;

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  mockOpened.length = 0;
  fs.Paths.availableDiskSpace = 1024 * 1024 * 1024;
  files = expoLegacyFiles(env.dir, env.settingsPath);
  other = join(dirname(env.dir), 'autre');
  mkdirSync(other);
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

describe('ABS-05 liste blanche des fichiers de la reprise (ticket 110b)', () => {
  // Leurres posés sur le disque, puis chemins qui ne peuvent pas l'être (`..`, relatif, sous-dossier).
  const decoys = () => [
    join(other, 'kila.db'),
    env.at('kila.db.x'),
    env.at('Presence.db'),
    env.at('autre.db-journal'),
    env.at('reprise-a-terminer-journal'),
  ];
  const traps = () => [
    ...decoys(),
    `${env.dir}/../SQLite/kila.db`,
    env.at('sous/kila.db'),
    'kila.db',
  ];
  const ops = (path: string, ok: string) => [
    files.exists(path),
    files.size(path),
    files.read(path),
    files.write(path, '{}'),
    files.copy(path, ok),
    files.copy(ok, path),
    files.move(path, ok),
    files.move(ok, path),
    files.digest(path),
    files.remove(path),
  ];

  it('refuse un autre dossier, `..`, un nom proche ou étranger, opération par opération', async () => {
    for (const decoy of decoys()) writeFileSync(decoy, 'leurre fictif');
    for (const trap of traps()) {
      for (const call of ops(trap, env.at('kila.db'))) await expect(call).rejects.toThrow(REFUSED);
    }
    for (const decoy of decoys()) expect(readFileSync(decoy, 'utf8')).toBe('leurre fictif');
    expect(existsSync(env.at('kila.db'))).toBe(false);
    expect(env.list()).toHaveLength(5);
  });

  it('accepte chaque nom de la liste, et ceux-là seulement (comparaison exacte)', async () => {
    const bases = ['presence.db', 'presence-illisible.db', 'presence-secours.db'];
    const more = ['presence-lecture.db', 'kila-import.db', 'kila.db'];
    const SUFFIXES = ['', '-journal', '-wal', '-shm'];
    const expected = [...bases, ...more].flatMap((n) => SUFFIXES.map((x) => n + x));
    const tmp = SUFFIXES.map((x) => `presence-secours.db${x}.tmp`);
    expected.push('reprise-a-terminer', 'reprise-a-terminer.tmp', 'promotion-en-cours', ...tmp);
    expect([...LEGACY_NAMES].sort()).toEqual(expected.sort());
    for (const name of LEGACY_NAMES)
      await expect(files.exists(env.at(name))).resolves.toBe(name === 'presence.db');
  });

  it('le fichier des réglages se lit, mais ne s’écrit, ne se copie ni ne s’efface', async () => {
    const before = readFileSync(env.settingsPath);
    await expect(files.exists(env.settingsPath)).resolves.toBe(true);
    await expect(files.size(env.settingsPath)).resolves.toBe(before.length);
    await expect(files.read(env.settingsPath)).resolves.toEqual(new Uint8Array(before));
    await expect(files.write(env.settingsPath, '{}')).rejects.toThrow(REFUSED);
    await expect(files.remove(env.settingsPath)).rejects.toThrow(REFUSED);
    await expect(files.copy(env.settingsPath, env.at('kila.db'))).rejects.toThrow(REFUSED);
    await expect(files.digest(env.settingsPath)).rejects.toThrow(REFUSED);
    expect(readFileSync(env.settingsPath)).toEqual(before);
    // Fichier absent : un code sans chemin, pour confirmer le chemin au 113.
    expect(log).not.toHaveBeenCalled();
    const absent = join(other, 'jvp.preferences');
    await expect(expoLegacyFiles(env.dir, absent).exists(absent)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([['LEGACY_SETTINGS_ABSENT']]);
  });
});

describe('Contrat de LegacyFiles sur expo-file-system (ticket 110b)', () => {
  it('size lève sur un fichier absent (le module rend 0)', async () => {
    await expect(files.size(env.at('kila.db'))).rejects.toThrow();
    await expect(files.size(env.at('presence.db'))).resolves.toBeGreaterThan(0);
  });

  it('move et copy n’écrasent jamais : cible existante intacte, `overwrite: false`', async () => {
    const move = jest.spyOn(fs.File.prototype, 'move');
    const copy = jest.spyOn(fs.File.prototype, 'copy');
    writeFileSync(env.at('kila.db'), 'base fictive');
    const sha = env.sha('presence.db');
    await expect(files.move(env.at('presence.db'), env.at('kila.db'))).rejects.toThrow();
    await expect(files.copy(env.at('presence.db'), env.at('kila.db'))).rejects.toThrow();
    expect([move.mock.calls, copy.mock.calls]).toEqual([[], []]);
    expect(readFileSync(env.at('kila.db'), 'utf8')).toBe('base fictive');
    expect(env.sha('presence.db')).toBe(sha);
    await files.move(env.at('kila.db'), env.at('kila-import.db'));
    await files.copy(env.at('kila-import.db'), env.at('kila.db'));
    expect(move.mock.calls[0]?.[1]).toEqual({ overwrite: false });
    expect(copy.mock.calls[0]?.[1]).toEqual({ overwrite: false });
    expect(env.list()).toEqual(['kila-import.db', 'kila.db', 'presence.db']);
  });

  it('digest : SHA-256 en 64 caractères hexadécimaux minuscules', async () => {
    const digest = await files.digest(env.at('presence.db'));
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(env.sha('presence.db'));
    jest.spyOn(fs.File.prototype, 'digest').mockResolvedValueOnce('AB'.repeat(32) as never);
    await expect(files.digest(env.at('presence.db'))).rejects.toThrow();
  });

  it('remove ne lève pas sur un fichier absent ; write puis read rendent le texte', async () => {
    await expect(files.remove(env.at('kila.db'))).resolves.toBeUndefined();
    const marker = env.at('reprise-a-terminer.tmp');
    await files.write(marker, '{"a":1}');
    expect(new TextDecoder().decode(await files.read(marker))).toBe('{"a":1}');
  });

  it('copie sur disque plein : code ENOSPC, cause `space`, sans chemin (ABS-04)', async () => {
    jest.spyOn(fs.File.prototype, 'copy').mockImplementation(() => {
      throw new Error(`ENOSPC: no space left on device, copyfile '${env.at('presence.db')}'`);
    });
    const error = await errorOf(files.copy(env.at('presence.db'), env.at('presence-lecture.db')));
    expect(error).toMatchObject({ code: 'ENOSPC' });
    expect(causeOf(error)).toBe('space');
    expect(String((error as Error).message)).not.toContain('/');
    const coded = Object.assign(new Error('x'), { code: 'ENOSPC' });
    jest.spyOn(fs.File.prototype, 'write').mockRejectedValueOnce(coded as never);
    const written = errorOf(files.write(env.at('reprise-a-terminer.tmp'), '{}'));
    expect(await written).toMatchObject({ code: 'ENOSPC' });
  });

  it('les erreurs natives sont remplacées par des erreurs sans chemin (ABS-04)', async () => {
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error(`Unable to delete ${env.at('presence.db')} (Dupont)`);
    });
    const error = await errorOf(files.remove(env.at('presence.db')));
    expect(error).toBeInstanceOf(Error);
    expect(String((error as Error).message)).not.toMatch(/\/|Dupont|presence/);
    expect(causeOf(error)).toBe('invalid');
  });

  it('place libre : Paths.availableDiskSpace, refusée si ce n’est pas un nombre positif', async () => {
    fs.Paths.availableDiskSpace = 12345;
    await expect(files.freeSpace()).resolves.toBe(12345);
    for (const free of [Number.NaN, -1]) {
      fs.Paths.availableDiskSpace = free;
      await expect(files.freeSpace()).rejects.toThrow();
    }
  });
});

describe('Ouverture des copies (ticket 110b, report du 108)', () => {
  it('refuse une copie absente (expo-sqlite créerait un fichier vide) et l’ancienne base', async () => {
    const open = expoLegacyOpener(env.dir);
    await expect(open(env.at('presence-lecture.db'))).rejects.toThrow();
    await expect(open(env.at('kila.db'))).rejects.toThrow();
    await expect(open(join(other, 'kila-import.db'))).rejects.toThrow(REFUSED);
    expect(mockOpened).toEqual([]);
    expect(env.list()).toEqual(['presence.db']);
    const db = await open(env.at('kila-import.db'));
    await db.close();
    expect(mockOpened).toEqual(['kila-import.db']);
  });

  it('n’ouvre aucune autre base de la liste : ancienne, illisible, secours, annexes, témoin', async () => {
    const open = expoLegacyOpener(env.dir);
    const others = [...LEGACY_NAMES].filter((name) => !OPENABLE.includes(name));
    expect(others).toEqual(expect.arrayContaining(['presence.db', 'presence-illisible.db']));
    for (const name of others) await expect(open(env.at(name))).rejects.toThrow(REFUSED);
    expect(mockOpened).toEqual([]);
  });

  it('ouverture sur disque plein : « Error code 13 » gardé (cause `space`), sans chemin', async () => {
    const native = `Error code 13: database or disk is full (${env.at('kila-import.db')})`;
    jest.spyOn(sqlite, 'openDatabaseAsync').mockRejectedValueOnce(new Error(native) as never);
    const error = await errorOf(expoLegacyOpener(env.dir)(env.at('kila-import.db')));
    expect(causeOf(error)).toBe('space');
    expect(String((error as Error).message)).not.toMatch(/\/|kila-import/);
  });

  it('APP (110a) et la base ouverte par l’appli (expoDb.ts) sont le même fichier', async () => {
    const db = await openExpoDb();
    await db.close();
    expect(mockOpened).toEqual([APP]);
  });
});

describe('EX-44 reprise au démarrage par l’adaptateur (ticket 110b)', () => {
  it('reprise complète : kila.db installée, presence.db effacée, ni elle ni la copie de secours ouvertes', async () => {
    mockDir = `${env.dir}/`;
    const result = await expoUpgradePresence();
    expect(result).toMatchObject({ status: 'done', summary: { settings: { unreadable: false } } });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
    // Réglage du fichier MMKV fictif (5 ; défaut 3) : lu au bon chemin, à côté de SQLite/.
    const { settings } = await dumpKila(env.at('kila.db'));
    expect(settings).toContainEqual({ key: 'alert_threshold', value: '5' });
    expect(mockOpened).not.toContain('presence.db');
    expect(mockOpened).not.toContain('presence-secours.db');
  });

  it('reprise interrompue au déplacement, puis reprise au lancement suivant : `resumed`', async () => {
    const { reached, stop } = stopper();
    const move = fs.File.prototype.move;
    const spy = jest.spyOn(fs.File.prototype, 'move').mockImplementation(function (
      this: object,
      to,
    ) {
      return (to as { uri: string }).uri.endsWith('/kila.db') ? stop() : move.call(this, to);
    });
    void expoUpgradePresence();
    await reached;
    expect(env.list()).toContain('reprise-a-terminer');
    expect(existsSync(env.at('kila.db'))).toBe(false);
    spy.mockRestore();
    await expect(expoUpgradePresence()).resolves.toMatchObject({ status: 'resumed' });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
  });

  it('disque plein pendant une copie : `failed`/`space`, presence.db intacte', async () => {
    const sha = env.sha('presence.db');
    jest.spyOn(fs.File.prototype, 'copy').mockImplementation(() => {
      throw new Error('No space left on device');
    });
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'failed', cause: 'space' });
    expect(env.sha('presence.db')).toBe(sha);
    expect(existsSync(env.at('kila.db'))).toBe(false);
  });

  it.each([null, undefined, '', 'SQLite', '/a/../SQLite'])(
    'dossier des bases inconnu ou invalide (%p) : `failed`/`invalid`, rien n’est ouvert',
    async (dir) => {
      mockDir = dir;
      await expect(expoUpgradePresence()).resolves.toEqual({ status: 'failed', cause: 'invalid' });
      expect(mockOpened).toEqual([]);
      expect(env.list()).toEqual(['presence.db']);
    },
  );

  it('sans ancienne base : `none`, rien n’est créé', async () => {
    mockDir = join(other, 'SQLite');
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'none' });
    expect(existsSync(join(other, 'SQLite'))).toBe(false);
    expect(mockOpened).toEqual([]);
  });
});
