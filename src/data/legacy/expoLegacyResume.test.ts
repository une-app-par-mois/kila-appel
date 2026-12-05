/**
 * @jest-environment node
 */
// Ticket 111m, EX-44, EX-22, ABS-04, ABS-05 : copie de l'ancienne base vers le dossier de la
// restauration pour « Reprendre les anciennes données » (zone sensible). expo-file-system et
// expo-sqlite sont imités sur node:fs (ADR-008). Source limitée aux anciennes bases, cible enfant
// direct de `cache/restauration`, jamais d'écrasement, tailles comparées, erreurs sans chemin ;
// la source n'est jamais ouverte (SHA-256 identique). Bases fictives.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { sha256 } from '@/__fixtures__/presenceDb';
import { expoStorage, uriToPath } from '@/data/expoFiles';
import { expoCopyForResume } from './expoLegacyFiles';
import { expoResumeSource } from './expoLegacyRestore';
import type { LegacySource } from './presenceUpgradeFiles';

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

type Method = (this: { uri: string }, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'copy', Method> & { size: number } };
  Paths: { availableDiskSpace: number; cache: { uri: string } };
};
const ASIDE = 'presence-illisible.db';
const MB = 1024 * 1024;
const REFUSED = 'Chemin de fichier refusé';
let env: ReturnType<typeof legacyDir>;
let target: string;

const errorOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (e: Error & { reason?: string }) => e,
  );
/** Erreur sans aucun chemin (ABS-04). */
const noPath = (error: Error | null) => {
  expect(error).not.toBeNull();
  expect(String(error?.message)).not.toContain(env.dir);
  expect(String(error?.message)).not.toContain(target);
};
const withWal = (name: string) => {
  freezeWriting(env.at(name), 'wal', [
    'CREATE TABLE fictive (x)',
    'INSERT INTO fictive VALUES (1)',
  ]);
};

beforeEach(async () => {
  env = legacyDir();
  mockDir = env.dir;
  fs.Paths.availableDiskSpace = 1024 * MB;
  target = await expoStorage('restauration').newDir();
});
afterEach(() => {
  jest.restoreAllMocks();
  env.remove();
});

describe('EX-44 copie de l’ancienne base pour « Reprendre » (ticket 111m)', () => {
  it.each(['presence.db', ASIDE])(
    'copie %s et ses annexes octet pour octet en restauration.db, source intacte',
    async (source) => {
      if (source === ASIDE) rmSync(env.at('presence.db'), { recursive: true });
      if (source === ASIDE) withWal(ASIDE);
      else withWal('presence.db');
      const before = [sha256(env.at(source)), sha256(env.at(`${source}-wal`))];
      const copy = await expoCopyForResume(source as LegacySource, target);
      expect(copy).toBe(join(target, 'restauration.db'));
      expect(sha256(copy)).toBe(before[0]);
      expect(sha256(`${copy}-wal`)).toBe(before[1]);
      expect(existsSync(`${copy}-journal`)).toBe(false);
      expect([sha256(env.at(source)), sha256(env.at(`${source}-wal`))]).toEqual(before);
    },
  );

  it('refuse toute autre source que les anciennes bases (liste fermée)', async () => {
    for (const name of ['presence-secours.db', 'kila.db', '../SQLite/presence.db', 'x']) {
      writeFileSync(env.at('presence-secours.db'), 'copie fictive');
      const error = await errorOf(expoCopyForResume(name as LegacySource, target));
      expect(error?.message).toBe(REFUSED);
    }
    expect(existsSync(join(target, 'restauration.db'))).toBe(false);
  });

  it('refuse une cible qui n’est pas un enfant direct de cache/restauration', async () => {
    const root = uriToPath(`${fs.Paths.cache.uri}restauration`);
    const other = join(dirname(env.dir), 'autre');
    mkdirSync(other);
    mkdirSync(join(target, 'sous'));
    for (const dir of [root, other, join(target, 'sous'), `${target}/../${'x'}`, 'relatif']) {
      const error = await errorOf(expoCopyForResume('presence.db', dir));
      expect(error?.message).toBe(REFUSED);
    }
    expect(existsSync(join(other, 'restauration.db'))).toBe(false);
  });

  it('jamais d’écrasement : une copie déjà là fait échouer, elle reste intacte', async () => {
    writeFileSync(join(target, 'restauration.db'), 'copie fictive');
    const error = await errorOf(expoCopyForResume('presence.db', target));
    noPath(error);
    expect(readFileSync(join(target, 'restauration.db'), 'utf8')).toBe('copie fictive');
  });

  it('base vide : échec `invalid`, rien n’est copié', async () => {
    writeFileSync(env.at('presence.db'), '');
    const error = await errorOf(expoCopyForResume('presence.db', target));
    expect(error?.reason).toBe('invalid');
    expect(existsSync(join(target, 'restauration.db'))).toBe(false);
  });

  it('base de plus de 50 Mo : échec `too_large`, rien n’est copié', async () => {
    jest.spyOn(fs.File.prototype, 'size', 'get').mockReturnValue(50 * MB + 1);
    const error = await errorOf(expoCopyForResume('presence.db', target));
    expect(error?.reason).toBe('too_large');
    expect(existsSync(join(target, 'restauration.db'))).toBe(false);
  });

  it('place libre sous 2 × la taille (annexes comprises) + 10 Mo : échec `space`', async () => {
    withWal('presence.db');
    const total = statSync(env.at('presence.db')).size + statSync(env.at('presence.db-wal')).size;
    fs.Paths.availableDiskSpace = 2 * total + 10 * MB - 1;
    const error = await errorOf(expoCopyForResume('presence.db', target));
    expect(error?.reason).toBe('space');
    expect(existsSync(join(target, 'restauration.db'))).toBe(false);
    fs.Paths.availableDiskSpace = 2 * total + 10 * MB;
    await expect(expoCopyForResume('presence.db', target)).resolves.toContain('restauration.db');
  });

  it('copie tronquée (taille différente) : échec sans chemin', async () => {
    const original = fs.File.prototype.copy;
    jest.spyOn(fs.File.prototype, 'copy').mockImplementation(async function (
      this: { uri: string },
      ...args: never[]
    ) {
      await original.apply(this, args);
      const to = (args as unknown as [{ uri: string }])[0];
      writeFileSync(decodeURIComponent(to.uri.replace(/^file:\/\//, '')), 'tronquée');
    });
    noPath(await errorOf(expoCopyForResume('presence.db', target)));
  });

  it('copie native en échec : erreur sans chemin (ABS-04)', async () => {
    jest.spyOn(fs.File.prototype, 'copy').mockImplementation(() => {
      throw new Error(`échec sur ${env.at('presence.db')} vers ${target}`);
    });
    noPath(await errorOf(expoCopyForResume('presence.db', target)));
  });

  it('dossier des bases inconnu : refus sans chemin', async () => {
    mockDir = undefined;
    noPath(await errorOf(expoCopyForResume('presence.db', target)));
  });
});

describe('EX-22 source de « Reprendre » et ligne des Paramètres (ticket 111m)', () => {
  it('presence-illisible.db d’abord, même avec presence.db à côté', async () => {
    writeFileSync(env.at(ASIDE), 'mise de côté fictive');
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await expect(expoResumeSource()).resolves.toBe(ASIDE);
  });

  it('cas `kept` : presence.db à côté de kila.db', async () => {
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await expect(expoResumeSource()).resolves.toBe('presence.db');
  });

  it('presence.db sans kila.db, aucune ancienne base, ou dossier inconnu : rien', async () => {
    await expect(expoResumeSource()).resolves.toBeNull();
    rmSync(env.at('presence.db'), { recursive: true });
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await expect(expoResumeSource()).resolves.toBeNull();
    mockDir = undefined;
    await expect(expoResumeSource()).resolves.toBeNull();
  });
});
