/**
 * @jest-environment node
 */
// Ticket 111q, ABS-05 (risque signalé à la revue, fermé dans ce ticket) : une promotion inachevée
// (interrompue du 111m ou coupée) ne doit jamais rencontrer la reprise du 110a, qui pourrait
// effacer le `-wal` d'origine. « Repartir de zéro » est refusé (copie pas mise de côté, `kila.db`
// gardée) ; un démarrage sans `kila.db` rend `failed` sans rien toucher ; « Tout effacer » efface
// toutes les anciennes bases avant `kila.db`. Vrais fichiers sur node:fs (expo imité).
import { writeFileSync } from 'node:fs';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { shelterSafetyCopyLocked } from '@/hooks/startupUpgrade';
import { expoEraseLegacy } from './expoLegacyErase';
import { expoLegacyFiles, expoSetAsideSafety, expoUpgradePresence } from './expoLegacyFiles';
import { expoPromotionUnfinished } from './expoLegacyRestore';
import { LegacyEraseFailure } from './legacyErase';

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
  File: { prototype: Record<'move' | 'delete', Method> & { exists: boolean } };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const SAFETY = 'presence-secours.db';
const FAILED = { status: 'failed', cause: 'invalid' };
let env: ReturnType<typeof legacyDir>;
let files: ReturnType<typeof expoLegacyFiles>;

/**
 * Promotion interrompue du 111m : la marque « promotion en cours » posée (111r), le `-wal` porte
 * déjà le nom de la copie, la base pas encore.
 */
const interrupted = async () => {
  freezeWriting(env.at('presence.db'), 'wal', ['CREATE TABLE fictive (x)']);
  writeFileSync(env.at('promotion-en-cours'), 'presence.db');
  await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
};
/** Promotion coupée dont la copie n'est pas le début de la source (`MISMATCH`). */
const cutMismatch = async () => {
  await interrupted();
  writeFileSync(env.at(SAFETY), 'autre base fictive, plus longue que rien');
};
const snapshot = () => env.list().map((name) => [name, env.sha(name)]);
/** Échec de tout déplacement natif. */
const moveFails = () =>
  jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
    throw new Error(`panne fictive ${env.dir}`);
  });

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
  files = expoLegacyFiles(env.dir, env.settingsPath);
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

describe('ABS-05 « Repartir de zéro » pendant une promotion interrompue (111q)', () => {
  it('copie pas mise de côté (`failed`), rien ne bouge', async () => {
    writeFileSync(env.at('kila.db'), 'kila abîmée fictive');
    await interrupted();
    const before = snapshot();
    await expect(expoSetAsideSafety()).resolves.toBe('failed');
    await expect(shelterSafetyCopyLocked()).resolves.toBe('failed');
    expect(snapshot()).toEqual(before);
  });
});

describe('ABS-05 démarrage sans kila.db, promotion inachevée : pas de reprise du 110a (111q)', () => {
  it('fin de promotion en échec : `failed`, empreintes intactes, aucun fichier de reprise', async () => {
    await interrupted();
    const before = snapshot();
    moveFails();
    await expect(expoUpgradePresence()).resolves.toEqual(FAILED);
    expect(snapshot()).toEqual(before);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_UNFINISHED_NO_APP']);
  });

  it('copie qui n’est pas le début de la source : `failed`, rien ne bouge', async () => {
    await cutMismatch();
    const before = snapshot();
    await expect(expoUpgradePresence()).resolves.toEqual(FAILED);
    expect(snapshot()).toEqual(before);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_CUT_MISMATCH']);
  });

  it('kila.db présente : l’appli s’ouvre, l’état reste bloqué (décision du porteur)', async () => {
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await cutMismatch();
    const before = snapshot();
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'kept' });
    expect(snapshot()).toEqual(before);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
  });

  // Choix prudent (à relire) : présence illisible à la seconde vérification, pas de reprise, même
  // si kila.db existe.
  it('présence de kila.db illisible : `failed`, un code, rien ne bouge', async () => {
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await cutMismatch();
    const before = snapshot();
    const exists = Object.getOwnPropertyDescriptor(fs.File.prototype, 'exists')?.get;
    jest.spyOn(fs.File.prototype, 'exists', 'get').mockImplementation(function (this: {
      uri: string;
    }) {
      if (this.uri.endsWith('/kila.db')) throw new Error(`panne fictive ${env.dir}`);
      return exists?.call(this);
    });
    await expect(expoUpgradePresence()).resolves.toEqual(FAILED);
    expect(snapshot()).toEqual(before);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_UNFINISHED_NO_APP']);
  });
});

describe('ABS-05 « Tout effacer » ne laisse aucune promotion inachevée (111q)', () => {
  it('anciennes bases, copie et annexes effacées ; kila.db n’est pas touchée ici', async () => {
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await cutMismatch();
    await expoEraseLegacy();
    expect(env.list()).toEqual(['kila.db']);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('effacement d’une ancienne base en échec : lève avant la copie (kila.db gardée)', async () => {
    writeFileSync(env.at('kila.db'), 'kila fictive');
    await interrupted();
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    const error = await expoEraseLegacy().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LegacyEraseFailure);
    expect((error as LegacyEraseFailure).step).toBe(3);
  });
});
