/**
 * @jest-environment node
 */
// Ticket 111b, EX-22, ABS-04, ABS-05 : mise de côté de l'ancienne base par l'adaptateur expo
// (zone sensible). expo-file-system et expo-sqlite sont imités sur node:fs et node:sqlite
// (ADR-008). Liste blanche de noms fixes, sans écrasement, erreurs sans chemin. Bases fictives.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import {
  expoLegacyFiles,
  expoLegacyPresent,
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from './expoLegacyFiles';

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
// jest.setup.js imite la reprise pour les tests qui montent le layout : ici, la vraie.
jest.unmock('@/data/legacy/expoLegacyFiles');

type Method = (this: object, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'move', Method> };
  Paths: { availableDiskSpace: number };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const REFUSED = 'Chemin de fichier refusé';
const ASIDE = 'presence-illisible.db';
let env: ReturnType<typeof legacyDir>;
let files: ReturnType<typeof expoLegacyFiles>;
let other: string;

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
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

const withWal = () => {
  freezeWriting(env.at('presence.db'), 'wal', [
    'CREATE TABLE fictive (x)',
    'INSERT INTO fictive VALUES (1)',
  ]);
  return { base: env.sha('presence.db'), wal: env.sha('presence.db-wal') };
};

describe('ABS-05 liste blanche de la mise de côté (ticket 111b)', () => {
  // Noms proches de la base mise de côté, posés sur le disque : jamais renommés ni écrasés.
  const decoys = () => [
    join(other, ASIDE),
    env.at(`${ASIDE}.x`),
    env.at('Presence-illisible.db'),
    env.at(`${ASIDE}.tmp`),
    env.at(`${ASIDE}-wal.tmp`),
    env.at('presence-illisible.db-journal-x'),
  ];

  it('refuse un nom proche ou un autre dossier, dans les deux sens du renommage', async () => {
    for (const decoy of decoys()) writeFileSync(decoy, 'leurre fictif');
    const before = env.sha('presence.db');
    for (const decoy of decoys()) {
      await expect(files.move(env.at('presence.db'), decoy)).rejects.toThrow(REFUSED);
      await expect(files.move(decoy, env.at(ASIDE))).rejects.toThrow(REFUSED);
      await expect(files.exists(decoy)).rejects.toThrow(REFUSED);
    }
    for (const decoy of decoys()) expect(readFileSync(decoy, 'utf8')).toBe('leurre fictif');
    expect(env.sha('presence.db')).toBe(before);
    expect(existsSync(env.at(ASIDE))).toBe(false);
  });

  it('les leurres ne comptent pas comme une base déjà mise de côté', async () => {
    for (const decoy of decoys()) writeFileSync(decoy, 'leurre fictif');
    await expect(expoSetAsideLegacy()).resolves.toBe('done');
    for (const decoy of decoys()) expect(readFileSync(decoy, 'utf8')).toBe('leurre fictif');
  });
});

describe('EX-22 « Commencer sans » par l’adaptateur expo (ticket 111b)', () => {
  it('ancienne base et annexes renommées, SHA-256 identique ; import et témoin effacés ; kila.db intacte', async () => {
    const before = withWal();
    for (const name of ['kila-import.db', 'kila-import.db-wal', 'reprise-a-terminer']) {
      writeFileSync(env.at(name), 'fictif');
    }
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await expect(expoSetAsideLegacy()).resolves.toBe('done');
    expect(env.list()).toEqual(['kila.db', ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
    expect(readFileSync(env.at('kila.db'), 'utf8')).toBe('kila fictive');
  });

  it('base déjà mise de côté : jamais écrasée (`kept`)', async () => {
    const before = withWal();
    writeFileSync(env.at(ASIDE), 'mise de côté fictive');
    await expect(expoSetAsideLegacy()).resolves.toBe('kept');
    expect(readFileSync(env.at(ASIDE), 'utf8')).toBe('mise de côté fictive');
    expect(env.sha('presence.db')).toBe(before.base);
  });

  it('copie de secours mise de côté (base abîmée après la reprise)', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    writeFileSync(env.at('presence-secours.db'), 'secours fictif');
    await expect(expoSetAsideSafety()).resolves.toBe('done');
    expect(env.list()).toEqual([ASIDE]);
    expect(readFileSync(env.at(ASIDE), 'utf8')).toBe('secours fictif');
  });

  it('renommage natif en échec : erreur sans chemin (ABS-04), ancienne base intacte', async () => {
    const before = env.sha('presence.db');
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error(`échec sur ${env.at('presence.db')}`);
    });
    const error = await expoSetAsideLegacy().catch((e: Error) => e);
    expect(String((error as Error).message)).not.toContain(env.dir);
    expect(env.sha('presence.db')).toBe(before);
  });

  it('dossier des bases inconnu : refus sans chemin, présence fausse', async () => {
    mockDir = undefined;
    await expect(expoSetAsideLegacy()).rejects.toThrow('Dossier des bases inconnu');
    await expect(expoSetAsideSafety()).rejects.toThrow('Dossier des bases inconnu');
    await expect(expoLegacyPresent()).resolves.toBe(false);
  });

  it('présence de l’ancienne base : vraie avec presence.db, fausse sans', async () => {
    await expect(expoLegacyPresent()).resolves.toBe(true);
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    writeFileSync(env.at(ASIDE), 'mise de côté fictive');
    await expect(expoLegacyPresent()).resolves.toBe(false);
  });
});

describe('EX-22 renommage interrompu terminé avant la reprise (ticket 111b)', () => {
  it('annexe déjà renommée, base restée : terminé, puis aucune reprise (`none`)', async () => {
    const before = withWal();
    await files.move(env.at('presence.db-wal'), env.at(`${ASIDE}-wal`));
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'none' });
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(log.mock.calls).toContainEqual(['LEGACY_SET_ASIDE_FINISHED']);
  });

  it('fin impossible : `failed`/`invalid`, un code, rien d’autre de touché', async () => {
    withWal();
    await files.move(env.at('presence.db-wal'), env.at(`${ASIDE}-wal`));
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'failed', cause: 'invalid' });
    expect(log.mock.calls).toEqual([['LEGACY_SET_ASIDE_FINISH_FAILED']]);
    expect(env.list()).toEqual([`${ASIDE}-wal`, 'presence.db']);
  });
});
