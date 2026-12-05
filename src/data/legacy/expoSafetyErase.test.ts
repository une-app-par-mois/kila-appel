/**
 * @jest-environment node
 */
// Ticket 111k, ADR-010 point 8, ABS-04, ABS-05 : effacement de la copie de secours et de
// `jvp.preferences` par l'adaptateur dédié (zone sensible). expo-file-system et expo-sqlite sont
// imités sur node:fs (ADR-008). L'adaptateur ne peut effacer ni `kila.db`, ni `presence.db`, ni
// `presence-illisible.db` ; leurres intacts (SHA-256) ; erreurs sans chemin. Fichiers fictifs.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { sha256 } from '@/__fixtures__/presenceDb';
import { expoEraseSafetyCopy, expoSafetyEraseFiles, SAFETY_REMOVABLE } from './expoSafetyErase';

let mockDir: unknown = null;
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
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
const SAFETY_FILES = [
  'presence-secours.db',
  ...['-journal', '-wal', '-shm'].map((x) => `presence-secours.db${x}`),
];
const errorOf = (promise: Promise<unknown>) => promise.catch((e: Error) => e);
let env: ReturnType<typeof legacyDir>;
let crc: string;
let files: ReturnType<typeof expoSafetyEraseFiles>;

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  crc = `${env.settingsPath}.crc`;
  writeFileSync(crc, 'crc fictif');
  files = expoSafetyEraseFiles(env.dir, env.settingsPath);
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

/** Bases jamais effaçables ici, et leurres : noms proches, autre dossier. */
const protectedFiles = () => {
  const other = join(dirname(env.dir), 'autre');
  mkdirSync(other);
  const paths = [
    env.at('kila.db'),
    env.at('kila.db-wal'),
    env.at('presence.db-journal'),
    env.at('presence.db-wal'),
    env.at('presence.db-shm'),
    env.at('presence-illisible.db'),
    env.at('presence-illisible.db-journal'),
    env.at('presence-illisible.db-wal'),
    env.at('presence-illisible.db-shm'),
    env.at('Presence-secours.db'),
    env.at('presence-secours.db.bak'),
    env.at('jvp.preferences'),
    join(other, 'presence-secours.db'),
  ];
  for (const path of paths) writeFileSync(path, 'leurre fictif');
  const all = [env.at('presence.db'), ...paths];
  return new Map(all.map((path) => [path, sha256(path)]));
};
/**
 * Copie de secours avec toutes ses annexes ; l'ancienne base présente reçoit les mêmes annexes, car
 * la copie est faite octet pour octet, annexes comprises (110a). Sinon, avec la marque « promotion
 * en cours » (111r), ce serait une promotion coupée, dont la copie n'est pas effacée (111q).
 */
const putSafetyCopy = () => {
  for (const name of SAFETY_REMOVABLE) writeFileSync(env.at(name), 'copie fictive');
  for (const source of ['presence-illisible.db', 'presence.db']) {
    if (!existsSync(env.at(source))) continue;
    for (const x of ['-journal', '-wal', '-shm'])
      writeFileSync(env.at(source + x), 'annexe fictive');
    return;
  }
};

describe('ADR-010 point 8 liste blanche de la copie de secours (ticket 111k)', () => {
  it('effaçables : la copie de secours, ses annexes et leurs `.tmp`, rien d’autre', () => {
    const tmp = SAFETY_FILES.map((name) => `${name}.tmp`);
    expect([...SAFETY_REMOVABLE].sort()).toEqual([...SAFETY_FILES, ...tmp].sort());
    expect(Object.keys(files).sort()).toEqual(['exists', 'read', 'remove']);
  });

  it('111r : la marque « promotion en cours » se teste et se lit, jamais ne s’efface', async () => {
    const mark = env.at('promotion-en-cours');
    writeFileSync(mark, 'presence.db');
    await expect(files.exists(mark)).resolves.toBe(true);
    expect(new TextDecoder().decode(await files.read(mark))).toBe('presence.db');
    await expect(files.remove(mark)).rejects.toThrow(REFUSED);
    expect(readFileSync(mark, 'utf8')).toBe('presence.db');
    for (const other of [env.at('presence.db'), env.settingsPath, env.at('presence-secours.db')]) {
      await expect(files.read(other)).rejects.toThrow(REFUSED);
    }
  });

  it('refuse d’effacer kila.db, presence.db, presence-illisible.db et les leurres', async () => {
    const kept = protectedFiles();
    const traps = [...kept.keys(), env.at('reprise-a-terminer'), `${env.dir}/../SQLite/x`, 'x'];
    for (const trap of traps) await expect(files.remove(trap)).rejects.toThrow(REFUSED);
    for (const [path, digest] of kept) expect(sha256(path)).toBe(digest);
  });

  it('peut tester le témoin, presence.db et presence-illisible.db, pas kila.db', async () => {
    await expect(files.exists(env.at('presence.db'))).resolves.toBe(true);
    await expect(files.exists(env.at('presence-illisible.db'))).resolves.toBe(false);
    await expect(files.exists(env.at('reprise-a-terminer'))).resolves.toBe(false);
    await expect(files.exists(env.at('kila.db'))).rejects.toThrow(REFUSED);
  });

  it('erreur du module natif : remplacée, sans chemin ni nom (ABS-04)', async () => {
    putSafetyCopy();
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error(`Unable to delete ${env.at('presence-secours.db')} (Dupont)`);
    });
    const error = await errorOf(files.remove(env.at('presence-secours.db')));
    expect(String(error)).not.toMatch(/\/|presence|Dupont/);
  });
});

describe('ADR-010 point 8 expoEraseSafetyCopy (ticket 111k)', () => {
  it('efface la copie de secours ; kila.db, presence.db et les leurres intacts (SHA-256)', async () => {
    putSafetyCopy();
    const kept = protectedFiles();
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    for (const name of SAFETY_REMOVABLE) expect(existsSync(env.at(name))).toBe(false);
    for (const [path, digest] of kept) expect(sha256(path)).toBe(digest);
    expect(log).not.toHaveBeenCalled();
  });

  it('jvp.preferences gardé tant que presence.db existe', async () => {
    putSafetyCopy();
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(existsSync(env.settingsPath) && existsSync(crc)).toBe(true);
  });

  it('jvp.preferences gardé tant que presence-illisible.db existe', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    writeFileSync(env.at('presence-illisible.db'), 'base fictive');
    putSafetyCopy();
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(existsSync(env.at('presence-illisible.db'))).toBe(true);
    expect(existsSync(env.settingsPath) && existsSync(crc)).toBe(true);
  });

  it('jvp.preferences et son .crc effacés sans ancienne base ; fichiers absents sans erreur', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(existsSync(env.settingsPath) || existsSync(crc)).toBe(false);
    expect(log).not.toHaveBeenCalled();
    // Contradicteur : rien n'existait, un code distinct (comme `counting()` de legacyErase).
    await expect(expoEraseSafetyCopy()).resolves.toBe('none');
    expect(log).not.toHaveBeenCalled();
  });

  it('seul un .crc des réglages existe : `erased`, le .crc compte', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    rmSync(env.settingsPath, { recursive: true, force: true });
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(existsSync(crc)).toBe(false);
  });

  it('jvp.preferences absent à l’étape 5 alors qu’il n’est pas gardé : un code sans chemin', async () => {
    putSafetyCopy();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    rmSync(env.settingsPath, { recursive: true, force: true });
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_SETTINGS_ABSENT']]);
  });

  it('jvp.preferences absent mais gardé (presence.db existe) : aucun code', async () => {
    putSafetyCopy();
    rmSync(env.settingsPath, { recursive: true, force: true });
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(log).not.toHaveBeenCalled();
  });

  it('M4 ordre : `.tmp` des annexes, `.tmp` de la base, annexes, base, puis réglages', async () => {
    putSafetyCopy();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    const order: string[] = [];
    const real = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      order.push(this.uri.slice(this.uri.lastIndexOf('/') + 1));
      return real.call(this);
    });
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    const annexes = ['-journal', '-wal', '-shm'].map((x) => `presence-secours.db${x}`);
    expect(order).toEqual([
      ...annexes.map((name) => `${name}.tmp`),
      'presence-secours.db.tmp',
      ...annexes,
      'presence-secours.db',
      'jvp.preferences.crc',
      'jvp.preferences',
    ]);
  });

  it('M15 échec sur un `.tmp` : étape 4, pas `skipped`, rien d’autre effacé', async () => {
    putSafetyCopy();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error(`EACCES ${env.dir}`);
    });
    const error = await errorOf(expoEraseSafetyCopy());
    expect(error).toMatchObject({ step: 4 });
    expect(String(error)).not.toMatch(/\//);
    expect(existsSync(env.at('presence-secours.db'))).toBe(true);
    expect(existsSync(env.settingsPath)).toBe(true);
  });

  it('témoin présent : `skipped`, rien n’est effacé, pas même les `.tmp`', async () => {
    putSafetyCopy();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    writeFileSync(env.at('reprise-a-terminer'), 'témoin fictif');
    const before = env.list();
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
    expect(env.list()).toEqual(before);
    expect(existsSync(env.settingsPath) && existsSync(crc)).toBe(true);
  });

  it('annexes avant la base, arrêt au premier échec (étape 4), sans chemin', async () => {
    putSafetyCopy();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    const order: string[] = [];
    const real = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      const name = this.uri.slice(this.uri.lastIndexOf('/') + 1);
      order.push(name);
      if (name === 'presence-secours.db-wal') throw new Error(`EACCES ${env.dir}`);
      return real.call(this);
    });
    const error = await errorOf(expoEraseSafetyCopy());
    expect(error).toMatchObject({ step: 4 });
    expect(String(error)).not.toMatch(/\//);
    expect(order.at(-1)).toBe('presence-secours.db-wal');
    expect(order.indexOf('presence-secours.db.tmp')).toBeGreaterThan(-1);
    expect(existsSync(env.at('presence-secours.db'))).toBe(true);
    expect(existsSync(env.settingsPath)).toBe(true);
  });

  it.each([null, 'relatif/SQLite'])(
    'dossier des bases inconnu (%p) : étape 0, rien d’effacé',
    async (dir) => {
      putSafetyCopy();
      mockDir = dir;
      const error = await errorOf(expoEraseSafetyCopy());
      expect(error).toMatchObject({ step: 0 });
      expect(String(error)).not.toMatch(/\//);
      expect(existsSync(env.at('presence-secours.db'))).toBe(true);
    },
  );
});
