/**
 * @jest-environment node
 */
// Ticket 111f, EX-44, ABS-04, ABS-05 : fichiers laissés par la 1.1.3 à la racine du cache (zone
// sensible). expo-file-system est imité sur node:fs (ADR-008) : on teste l'adaptateur, pas le
// module natif. Noms et contenus fictifs (SEC-13).
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expoClearLegacyCache } from './expoLegacyFiles';
import { isLegacyCacheName } from './legacyCache';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());

type Method = (this: { uri: string }) => void;
type FakeFs = { File: { prototype: { delete: Method } }; Paths: { cache: { uri: string } } };
const fs = jest.requireMock('expo-file-system') as FakeFs;
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const cacheRoot = () => decodeURIComponent(fs.Paths.cache.uri.replace(/^file:\/\//, ''));
const at = (name: string) => join(cacheRoot(), name);
const sha = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const errorOf = (promise: Promise<unknown>) => promise.catch((e: Error) => e);

/**
 * Noms exacts écrits par l'ancienne version à la racine du cache (1.1.3 au commit 33e19ac, 1.0.0
 * à l'étiquette v1.0.0 ; ADR-010, point 12).
 */
const BACKUP = 'kila-20261204-0930.jvpresence';
const CSV = 'Présences du 01-09-2026 au 30-06-2027 - Tous les groupes.csv';
const REPORT = 'Rapport de présence du 01-07-2026 au 30-09-2026.pdf';
const LEGACY = [
  BACKUP,
  'kila-20261204-0930.jvpresence-journal',
  'kila-20270101-0000.jvpresence-wal',
  'kila-20270101-0000.jvpresence-shm',
  'restauration-1764840000000.jvpresence',
  'restauration-1764840000000.jvpresence-journal',
  CSV,
  'Présences du 01-09-2026 au 30-06-2027 - U11 filles (mercredi).csv',
  'Feuille de présence du 01-09-2026 au 30-06-2027 - Tous les groupes.pdf',
  'Feuille de présence du 05-01-2027 au 05-01-2027 - Baby-gym.pdf',
  REPORT,
  // Sans groupe (nom de groupe vide dans la 1.1.3).
  'Présences du 01-09-2026 au 30-06-2027.csv',
  'Feuille de présence du 01-09-2026 au 30-06-2027.pdf',
  // Caractère de contrôle dans le nom du groupe : la 1.1.3 le garde (contradicteur).
  'Présences du 01-09-2026 au 30-06-2027 - U11\u001Afilles.csv',
  'Feuille de présence du 01-09-2026 au 30-06-2027 - U11\u001Afilles.pdf',
  // Export CSV de la 1.0.0 : `presences-AAAAMMJJ.csv`.
  'presences-20260905.csv',
];

/** Leurres : proches des motifs, jamais effacés. */
const DECOY = 'kila-2026124-0930.jvpresence';
const DECOYS = [
  DECOY,
  'kila-20261204-0930.jvpresence.bak',
  'kila-20261204-0930.csv',
  'xkila-20261204-0930.jvpresence',
  'kila-20261204-0930.jvpresence-journal-x',
  'kila.db',
  'restauration-123.jvpresence',
  'restauration-1764840000000.db',
  'Présences.csv',
  'Présences du 01-09-2026 au 30-06-2027 - U11.pdf',
  'présences du 01-09-2026 au 30-06-2027 - U11.csv',
  'Rapport de présence du 01-07-2026 au 30-09-2026 - U11.pdf',
  'Feuille de présence du 1-9-2026 au 30-06-2027.pdf',
  'Mes présences du 01-09-2026 au 30-06-2027 - U11.csv',
  'Rapport de présence du 01-07-2026 au 30-09-2026.pdf.tmp',
  // Caractères que la 1.1.3 remplace : jamais dans un nom de groupe.
  'Présences du 01-09-2026 au 30-06-2027 - U11?.csv',
  'Feuille de présence du 01-09-2026 au 30-06-2027 - U11:A.pdf',
  'Présences du 01-09-2026 au 30-06-2027 - .csv',
  'presences-2026095.csv',
  'presences-20260905.pdf',
  'Presences-20260905.csv',
  'presences-20260905.csv.bak',
  'presences-20260905-0930.csv',
];

/** Sous-dossiers de Ki&La, jamais touchés, même avec un nom du motif à l'intérieur. */
const KILA_DIRS = ['sauvegardes', 'exports', 'Print', 'DocumentPicker', 'restauration'];

const write = (path: string, text: string) => writeFileSync(path, text);

beforeEach(() => {
  mkdirSync(cacheRoot(), { recursive: true });
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  rmSync(cacheRoot(), { recursive: true, force: true });
});

describe('111f motifs exacts des fichiers de la 1.1.3', () => {
  it.each(LEGACY)('reconnu : %s', (name) => {
    expect(isLegacyCacheName(name)).toBe(true);
  });

  it.each(DECOYS)('leurre refusé : %s', (name) => {
    expect(isLegacyCacheName(name)).toBe(false);
  });

  it('nom en forme décomposée (NFD) reconnu, comme en forme composée', () => {
    expect(isLegacyCacheName(CSV.normalize('NFD'))).toBe(true);
  });

  it('ancré : rien avant, rien après, pas de retour à la ligne', () => {
    expect(isLegacyCacheName(`a/${BACKUP}`)).toBe(false);
    expect(isLegacyCacheName(`${BACKUP}\n`)).toBe(false);
    expect(isLegacyCacheName(`${REPORT}\nx.pdf`)).toBe(false);
    expect(isLegacyCacheName('Présences du 01-09-2026 au 30-06-2027 - a/b.csv')).toBe(false);
  });
});

describe('111f ABS-05 effacement à la racine du cache', () => {
  it('efface les fichiers du motif ; leurres et sous-dossiers de Ki&La intacts (SHA-256)', async () => {
    for (const name of LEGACY) write(at(name), `fictif ${name}`);
    for (const name of DECOYS) write(at(name), `leurre ${name}`);
    const kept: string[] = DECOYS.map(at);
    for (const dir of KILA_DIRS) {
      mkdirSync(at(dir));
      for (const name of [BACKUP, CSV, REPORT]) {
        write(join(at(dir), name), `copie de Ki&La ${dir}`);
        kept.push(join(at(dir), name));
      }
    }
    const before = kept.map(sha);

    await expoClearLegacyCache();

    for (const name of LEGACY) expect(existsSync(at(name))).toBe(false);
    expect(kept.map(sha)).toEqual(before);
    expect(log.mock.calls).toEqual([['LEGACY_CACHE_CLEARED']]);
  });

  it('rien à effacer : aucun journal', async () => {
    write(at(DECOY), 'leurre');
    await expoClearLegacyCache();
    expect(existsSync(at(DECOY))).toBe(true);
    expect(log).not.toHaveBeenCalled();
  });

  it('un dossier qui porte un nom du motif n’est jamais effacé, ni son contenu', async () => {
    mkdirSync(at(BACKUP));
    write(join(at(BACKUP), REPORT), 'dans un dossier');
    await expoClearLegacyCache();
    expect(readFileSync(join(at(BACKUP), REPORT), 'utf8')).toBe('dans un dossier');
    expect(log).not.toHaveBeenCalled();
  });

  it('un lien vers un dossier, nommé comme le motif, n’est pas effacé ; sa cible non plus', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'kila-111f-'));
    write(join(outside, REPORT), 'cible');
    symlinkSync(outside, at(CSV));
    await expoClearLegacyCache();
    expect(existsSync(at(CSV))).toBe(true);
    expect(readFileSync(join(outside, REPORT), 'utf8')).toBe('cible');
    rmSync(outside, { recursive: true, force: true });
  });

  it('un lien vers un fichier : seul le lien disparaît, la cible reste (SHA-256, décision Q1)', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'kila-111f-'));
    const target = join(outside, BACKUP);
    write(target, 'cible hors du cache');
    const before = sha(target);
    symlinkSync(target, at(BACKUP));
    await expoClearLegacyCache();
    expect(readdirSync(cacheRoot())).not.toContain(BACKUP);
    expect(sha(target)).toBe(before);
    rmSync(outside, { recursive: true, force: true });
  });

  it('un lien cassé, nommé comme le motif, n’est pas effacé (entrée qui n’existe pas)', async () => {
    symlinkSync(join(cacheRoot(), 'absent'), at(BACKUP));
    await expoClearLegacyCache();
    expect(readdirSync(cacheRoot())).toContain(BACKUP);
    expect(log).not.toHaveBeenCalled();
  });

  it('échec partiel : les autres fichiers sont effacés, puis rejet sans chemin', async () => {
    for (const name of LEGACY) write(at(name), 'fictif');
    const original = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      if (this.uri.endsWith(encodeURIComponent(BACKUP))) {
        throw new Error(`Impossible d'effacer ${at(BACKUP)}`);
      }
      original.call(this);
    });
    const error = await errorOf(expoClearLegacyCache());
    expect(error).toBeInstanceOf(Error);
    expect(existsSync(at(BACKUP))).toBe(true);
    for (const name of LEGACY.filter((n) => n !== BACKUP)) expect(existsSync(at(name))).toBe(false);
    // ABS-04 : ni chemin ni nom de fichier, dans l'erreur comme au journal.
    expect((error as Error).message).not.toMatch(/\/|jvpresence|kila-/);
    expect(log.mock.calls).toEqual([['LEGACY_CACHE_CLEAR_FAILED']]);
  });

  it('racine absente (liste vide pour le module natif) : rejet sans chemin, code seul', async () => {
    rmSync(cacheRoot(), { recursive: true, force: true });
    const error = await errorOf(expoClearLegacyCache());
    expect((error as Error).message).not.toMatch(/\//);
    expect(log.mock.calls).toEqual([['LEGACY_CACHE_CLEAR_FAILED']]);
  });
});
