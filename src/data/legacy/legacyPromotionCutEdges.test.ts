/**
 * @jest-environment node
 */
// Ticket 111q, ABS-05 (revue de sécurité et contradicteur ; décisions du porteur du 2026-12-05) :
// cas limites de la promotion coupée. Mise de côté de la copie refusée pendant une promotion
// coupée ; deux anciennes bases, réparation comparée à `presence-illisible.db` ; lecture par
// blocs de l'adaptateur expo au-delà du premier bloc. Vrais fichiers sur node:fs (expo imité).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { expoLegacyFiles, expoSetAsideSafety, expoUpgradePresence } from './expoLegacyFiles';
import { expoPromotionUnfinished } from './expoLegacyRestore';
import { BLOCK } from './legacySameStart';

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

const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
let env: ReturnType<typeof legacyDir>;
let files: ReturnType<typeof expoLegacyFiles>;

const withWal = (name: string) => {
  freezeWriting(env.at(name), 'wal', [
    'CREATE TABLE fictive (x)',
    'INSERT INTO fictive VALUES (1)',
  ]);
  return { base: env.sha(name), wal: env.sha(`${name}-wal`) };
};
/**
 * Arrêt après la copie complète de la base, avant l'effacement de la source (repli coupé) ; la
 * marque « promotion en cours » posée avant, comme `promoteToSafety` (111r).
 */
const cut = async (source: string) => {
  writeFileSync(env.at('promotion-en-cours'), source);
  await files.move(env.at(`${source}-wal`), env.at(`${SAFETY}-wal`));
  copyFileSync(env.at(source), env.at(SAFETY));
};
const snapshot = () => env.list().map((name) => [name, env.sha(name)]);

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  files = expoLegacyFiles(env.dir, env.settingsPath);
  writeFileSync(env.at('kila.db'), 'kila fictive');
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

describe('ABS-05 mise de côté de la copie pendant une promotion coupée (111q)', () => {
  it('source presence.db, sans presence-illisible.db : `failed`, rien ne bouge', async () => {
    withWal('presence.db');
    await cut('presence.db');
    const before = snapshot();
    await expect(expoSetAsideSafety()).resolves.toBe('failed');
    expect(snapshot()).toEqual(before);
  });

  it('copie de secours seule : la mise de côté reste possible', async () => {
    copyFileSync(env.at('presence.db'), env.at(SAFETY));
    writeFileSync(env.at(`${SAFETY}-wal`), 'annexe fictive');
    await files.remove(env.at('presence.db'));
    await expect(expoSetAsideSafety()).resolves.toBe('done');
    expect(env.list()).toEqual(['kila.db', ASIDE, `${ASIDE}-wal`]);
  });
});

describe('ABS-05 deux anciennes bases, promotion coupée depuis presence-illisible.db (111q)', () => {
  it('comparée à presence-illisible.db, réparée ; presence.db intacte', async () => {
    const aside = withWal('presence.db');
    for (const x of ['-wal', '']) await files.move(env.at(`presence.db${x}`), env.at(ASIDE + x));
    writeFileSync(env.at('presence.db'), readFileSync(env.at(ASIDE)).subarray(0, 4096));
    const other = env.sha('presence.db');
    await cut(ASIDE);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`, 'presence.db']);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([aside.base, aside.wal]);
    expect(env.sha('presence.db')).toBe(other);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_REPAIRED']);
    // Ensuite, presence.db sans annexe forme le motif par les noms, mais la marque est retirée
    // (111r) : rien ne bloque, et le filet du démarrage ne touche à rien, car la copie promue n'est
    // pas le début de presence.db (avant le 111r : état bloqué, constat 1 de la seconde revue).
    expect(env.list()).not.toContain('promotion-en-cours');
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
    const after = snapshot();
    await expoUpgradePresence();
    expect(snapshot()).toEqual(after);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_CUT_MISMATCH']);
  });
});

describe('ABS-05 `sameStart` de l’adaptateur expo, sur plusieurs blocs (111q)', () => {
  const SIZE = 200 * 1024;
  const content = () => Uint8Array.from({ length: SIZE }, (_, i) => (i * 31 + (i >> 8)) % 256);

  it('identiques sur 200 Kio : vrai ; un octet différent après 64 Kio : faux', async () => {
    const source = content();
    writeFileSync(env.at('presence.db'), source);
    writeFileSync(env.at(SAFETY), source);
    await expect(files.sameStart(env.at(SAFETY), env.at('presence.db'))).resolves.toBe(true);
    const copy = source.slice();
    copy[BLOCK + 10] = (copy[BLOCK + 10] ?? 0) ^ 0xff;
    writeFileSync(env.at(SAFETY), copy);
    await expect(files.sameStart(env.at(SAFETY), env.at('presence.db'))).resolves.toBe(false);
  });

  it('début exact de 150 Kio : vrai', async () => {
    const source = content();
    writeFileSync(env.at('presence.db'), source);
    writeFileSync(env.at(SAFETY), source.subarray(0, 150 * 1024));
    await expect(files.sameStart(env.at(SAFETY), env.at('presence.db'))).resolves.toBe(true);
  });

  it('nom hors de la liste blanche : refus sans chemin', async () => {
    const error = await files
      .sameStart(env.at('autre.db'), env.at('presence.db'))
      .catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).not.toContain(env.dir);
  });
});
