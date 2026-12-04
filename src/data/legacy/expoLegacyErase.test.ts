/**
 * @jest-environment node
 */
// Ticket 111e, EX-23, ABS-04, ABS-05, SEC-11 : effacement des fichiers de l'ancienne version par
// l'adaptateur expo (zone sensible). expo-file-system et expo-sqlite sont imités sur node:fs
// (ADR-008). Liste blanche sans `kila.db`, second dossier limité aux deux fichiers MMKV, erreurs
// sans chemin, leurres intacts (SHA-256). Fichiers fictifs (SEC-13).
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { sha256 } from '@/__fixtures__/presenceDb';
import {
  ERASABLE,
  expoEraseFiles,
  expoEraseLegacy,
  expoLegacyFilesPresent,
} from './expoLegacyErase';
import { LEGACY_NAMES } from './expoLegacyFiles';

let mockDir: unknown = null;
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
// Dossier des bases lu à chaque appel (getter : une copie figerait sa valeur au chargement).
jest.mock('expo-sqlite', () =>
  Object.defineProperty(
    require('@/__fixtures__/expoModules').fakeSqlite(() => undefined),
    'defaultDatabaseDirectory',
    { get: () => mockDir },
  ),
);
jest.unmock('@/data/legacy/expoLegacyFiles');

type Method = (this: object, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'delete', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const REFUSED = 'Chemin de fichier refusé';
const errorOf = (promise: Promise<unknown>) => promise.catch((e: Error) => e);
let env: ReturnType<typeof legacyDir>;
let mmkv: string;
let crc: string;
let files: ReturnType<typeof expoEraseFiles>;

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  mmkv = dirname(env.settingsPath);
  crc = `${env.settingsPath}.crc`;
  files = expoEraseFiles(env.dir, env.settingsPath);
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

/** Leurres posés sur le disque : `kila.db` et ses annexes, noms proches, autres dossiers. */
const decoys = () => {
  const other = join(dirname(env.dir), 'autre');
  mkdirSync(other);
  const paths = [
    env.at('kila.db'),
    env.at('kila.db-journal'),
    env.at('kila.db-wal'),
    env.at('kila.db-shm'),
    env.at('Presence.db'),
    env.at('jvp.preferences'),
    join(mmkv, 'jvp.preferences.bak'),
    join(mmkv, 'autre'),
    join(other, 'presence.db'),
    join(other, 'jvp.preferences'),
  ];
  for (const path of paths) writeFileSync(path, 'leurre fictif');
  return new Map(paths.map((path) => [path, sha256(path)]));
};

describe('ABS-05 liste blanche de Tout effacer (ticket 111e)', () => {
  it('ERASABLE : les noms de la reprise sans kila.db ni ses annexes', () => {
    const app = ['kila.db', 'kila.db-journal', 'kila.db-wal', 'kila.db-shm'];
    expect([...ERASABLE].sort()).toEqual([...LEGACY_NAMES].filter((n) => !app.includes(n)).sort());
  });

  it('l’adaptateur ne sait que tester et effacer', () => {
    expect(Object.keys(files).sort()).toEqual(['exists', 'remove']);
  });

  it('refuse kila.db, les leurres, `..` et un autre dossier ; tout reste intact', async () => {
    const kept = decoys();
    const traps = [...kept.keys(), `${env.dir}/../SQLite/presence.db`, `${mmkv}/../mmkv/x`, 'x'];
    for (const trap of traps) {
      await expect(files.exists(trap)).rejects.toThrow(REFUSED);
      await expect(files.remove(trap)).rejects.toThrow(REFUSED);
    }
    for (const [path, digest] of kept) expect(sha256(path)).toBe(digest);
  });

  it('accepte chaque nom effaçable, et les deux fichiers MMKV seulement', async () => {
    writeFileSync(crc, 'crc fictif');
    for (const name of ERASABLE) await files.remove(env.at(name));
    await files.remove(crc);
    await expect(files.exists(env.settingsPath)).resolves.toBe(true);
    await files.remove(env.settingsPath);
    expect(existsSync(env.settingsPath) || existsSync(crc)).toBe(false);
    expect(env.list()).toEqual([]);
  });

  it('erreur du module natif : remplacée, sans chemin ni nom (ABS-04)', async () => {
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error(`Unable to delete ${env.at('presence.db')} (Dupont)`);
    });
    const error = await errorOf(files.remove(env.at('presence.db')));
    expect(String(error)).not.toMatch(/\/|presence|Dupont/);
    expect(env.list()).toEqual(['presence.db']);
  });
});

describe('EX-23 expoEraseLegacy (ticket 111e)', () => {
  it('efface tous les fichiers hérités ; kila.db et les leurres intacts (SHA-256)', async () => {
    for (const name of ERASABLE) writeFileSync(env.at(name), 'fictif');
    writeFileSync(crc, 'crc fictif');
    const kept = decoys();
    await expect(expoEraseLegacy()).resolves.toEqual({ erased: true });
    expect(env.list()).toEqual(
      [
        'Presence.db',
        'jvp.preferences',
        ...['', '-journal', '-shm', '-wal'].map((x) => `kila.db${x}`),
      ].sort(),
    );
    expect(existsSync(env.settingsPath) || existsSync(crc)).toBe(false);
    for (const [path, digest] of kept) expect(sha256(path)).toBe(digest);
    expect(log).not.toHaveBeenCalled();
  });

  it.each([null, undefined, 'relatif/SQLite', 42])(
    'dossier des bases inconnu (%p) : rejet sans chemin, rien d’effacé',
    async (dir) => {
      mockDir = dir;
      const error = await errorOf(expoEraseLegacy());
      expect(error).toMatchObject({ step: 0, erased: false });
      expect(String(error)).not.toMatch(/\//);
      expect(env.list()).toEqual(['presence.db']);
      expect(existsSync(env.settingsPath)).toBe(true);
    },
  );

  it('échec d’un effacement : rejet sans chemin, ancienne base intacte, aucun journal', async () => {
    writeFileSync(env.at('reprise-a-terminer'), 'témoin fictif');
    const base = env.sha('presence.db');
    const real = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      if (this.uri.endsWith('reprise-a-terminer')) throw new Error(`EACCES ${env.dir}`);
      return real.call(this);
    });
    const error = await errorOf(expoEraseLegacy());
    expect(error).toMatchObject({ step: 2 });
    expect(String(error)).not.toMatch(/\//);
    expect(env.sha('presence.db')).toBe(base);
    expect(existsSync(env.settingsPath)).toBe(true);
    expect(log).not.toHaveBeenCalled();
  });

  it('jvp.preferences absent au moment de l’effacement : un code sans chemin (113)', async () => {
    rmSync(env.settingsPath, { recursive: true, force: true });
    await expect(expoEraseLegacy()).resolves.toEqual({ erased: true });
    expect(log.mock.calls).toEqual([['LEGACY_ERASE_SETTINGS_ABSENT']]);
  });
});

describe('EX-23 fichiers hérités présents, pour la phrase de Tout effacer (ticket 111e)', () => {
  const clear = () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    rmSync(env.settingsPath, { recursive: true, force: true });
  };

  it('ancienne base présente : vrai', async () => {
    await expect(expoLegacyFilesPresent()).resolves.toBe(true);
  });

  it('aucun fichier hérité, seulement kila.db et des leurres : faux', async () => {
    clear();
    decoys();
    await expect(expoLegacyFilesPresent()).resolves.toBe(false);
  });

  it.each([...ERASABLE, 'jvp.preferences', 'jvp.preferences.crc'])(
    '%s seul : vrai',
    async (name) => {
      clear();
      writeFileSync(name.startsWith('jvp.') ? join(mmkv, name) : env.at(name), 'fictif');
      await expect(expoLegacyFilesPresent()).resolves.toBe(true);
    },
  );

  it('dossier des bases inconnu : rejet sans chemin', async () => {
    mockDir = null;
    const error = await errorOf(expoLegacyFilesPresent());
    expect(String(error)).not.toMatch(/\//);
  });
});
