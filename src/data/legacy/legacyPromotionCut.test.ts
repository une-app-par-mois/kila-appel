/**
 * @jest-environment node
 */
// Ticket 111q, EX-44, ABS-05 (zone sensible ; décisions du porteur du 2026-12-05) : promotion
// coupée dans le repli « copie puis effacement » de `File.move` (copie de la base faite, en tout ou
// en partie, source pas effacée, annexes déjà renommées). Au démarrage, la base de la copie, doublon,
// est effacée seulement si ses octets sont le début de la source (garde-fou de Q1), puis la
// promotion interrompue du 111m est terminée ; pendant la séance, la copie n'est pas effacée et
// « Reprendre » est refusé. La source n'est jamais effacée. Vrais fichiers sur node:fs (expo imité).
// 111r : les préparations posent la marque « promotion en cours », comme `promoteToSafety`.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { expoLegacyFiles, expoUpgradePresence } from './expoLegacyFiles';
import { expoPromoteToSafety, expoPromotionUnfinished } from './expoLegacyRestore';
import { expoEraseSafetyCopy } from './expoSafetyErase';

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
  File: { prototype: Record<'move' | 'delete' | 'open', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const REPAIRED = ['LEGACY_PROMOTION_REPAIRED'];
const MARK = 'promotion-en-cours';
/** Marque « promotion en cours » de `source`, posée par `promoteToSafety` avant tout renommage (111r). */
const mark = (source: string) => writeFileSync(env.at(MARK), source);
let env: ReturnType<typeof legacyDir>;
let files: ReturnType<typeof expoLegacyFiles>;

const withWal = (name: string) => {
  freezeWriting(env.at(name), 'wal', [
    'CREATE TABLE fictive (x)',
    'INSERT INTO fictive VALUES (1)',
  ]);
  return { base: env.sha(name), wal: env.sha(`${name}-wal`) };
};
const asAside = async () => {
  const before = withWal('presence.db');
  for (const x of ['-wal', '']) await files.move(env.at(`presence.db${x}`), env.at(`${ASIDE}${x}`));
  return before;
};
/**
 * Arrêt brutal dans le repli « copie puis effacement » de la base : annexes déjà renommées, base
 * copiée en partie (`partial`) ou en entier, source pas effacée.
 */
const cut = async (source: string, partial: boolean) => {
  mark(source);
  await files.move(env.at(`${source}-wal`), env.at(`${SAFETY}-wal`));
  if (partial) writeFileSync(env.at(SAFETY), startOf(source));
  else copyFileSync(env.at(source), env.at(SAFETY));
};
/** Début (moitié) de la base `name` : ce que laisse une copie coupée en route. */
const startOf = (name: string) => {
  const bytes = readFileSync(env.at(name));
  return bytes.subarray(0, Math.floor(bytes.length / 2));
};
/**
 * Opération native `method` qui échoue pour le fichier `name` (cible d'un déplacement, fichier
 * effacé) ; `partialOf` : le début de ce fichier reste sous ce nom, comme le repli coupé pendant la
 * copie.
 */
const failOn = (method: 'move' | 'delete', name: string, partialOf?: string) => {
  const original = fs.File.prototype[method];
  const fails = (uri: string) => {
    if (!uri.endsWith(`/${name}`)) return false;
    if (partialOf !== undefined) writeFileSync(env.at(name), startOf(partialOf));
    return true;
  };
  const panne = () => new Error(`panne fictive ${env.dir}`);
  if (method === 'delete') {
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      if (fails(this.uri)) throw panne();
      return original.apply(this, []);
    });
    return;
  }
  jest.spyOn(fs.File.prototype, 'move').mockImplementation(async function (
    this: { uri: string },
    ...args: never[]
  ) {
    if (fails((args as unknown as [{ uri: string }])[0].uri)) throw panne();
    return original.apply(this, args);
  });
};
/** Rien n'a bougé : mêmes fichiers, mêmes empreintes, aucun code de réparation. */
const untouched = async (act: () => Promise<unknown>) => {
  const names = env.list();
  const shas = names.map((name) => env.sha(name));
  await act();
  expect(env.list()).toEqual(names);
  expect(env.list().map((name) => env.sha(name))).toEqual(shas);
  expect(log.mock.calls).not.toContainEqual(REPAIRED);
};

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

describe('ABS-05 promotion coupée dans le repli « copie puis effacement » (111q)', () => {
  it.each([
    ['presence.db', false],
    ['presence.db', true],
    [ASIDE, false],
    [ASIDE, true],
  ])('source %s, copie partielle %s : réparée au démarrage', async (source, partial) => {
    const before = source === ASIDE ? await asAside() : withWal('presence.db');
    await cut(source, partial);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    expect(log.mock.calls).toContainEqual(REPAIRED);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_FINISHED']);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('arrêt avant la copie de la base : promotion interrompue du 111m, terminée', async () => {
    const before = withWal('presence.db');
    mark('presence.db');
    await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
    await expoUpgradePresence();
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISHED']);
  });

  it('arrêt pendant le repli d’une annexe : doublon de l’annexe effacé, la source fait foi', async () => {
    const before = withWal('presence.db');
    mark('presence.db');
    copyFileSync(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
  });

  it.each(['move', 'delete'] as const)(
    'convergence en deux démarrages (premier coupé par un %s en échec)',
    async (method) => {
      const before = withWal('presence.db');
      await cut('presence.db', false);
      failOn(method, SAFETY);
      // Décision du porteur du 2026-12-05 : l'appli s'ouvre, l'état reste bloqué.
      const first = await expoUpgradePresence();
      expect(first).not.toEqual({ status: 'failed', cause: 'invalid' });
      expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISH_FAILED']);
      expect([env.sha('presence.db'), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
      await expect(expoPromotionUnfinished()).resolves.toBe(true);
      jest.restoreAllMocks();
      await expoUpgradePresence();
      expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
      expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    },
  );
});

describe('ABS-05 motif pendant la séance : `undoPromotion` en échec (111q)', () => {
  it('copie non effacée (`skipped`) et « Reprendre » refusé ; réparé au démarrage', async () => {
    const before = withWal('presence.db');
    failOn('move', SAFETY, 'presence.db');
    failOn('delete', SAFETY);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    // 111r : `undoPromotion` en échec, la marque reste.
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`, 'presence.db', MARK]);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
    expect(log.mock.calls).toContainEqual(['LEGACY_SAFETY_PROMOTION_UNFINISHED']);
    expect(env.sha(`${SAFETY}-wal`)).toBe(before.wal);
    jest.restoreAllMocks();
    await expoUpgradePresence();
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
  });
});

describe('ABS-05 aucun effet sur les états légitimes (111q)', () => {
  it('cas `kept` avec une copie de secours du 110a (annexes identiques)', async () => {
    withWal('presence.db');
    for (const x of ['', '-wal']) copyFileSync(env.at(`presence.db${x}`), env.at(`${SAFETY}${x}`));
    await untouched(expoUpgradePresence);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('« Commencer sans » avec une copie de secours', async () => {
    await asAside();
    for (const x of ['', '-wal']) copyFileSync(env.at(`${ASIDE}${x}`), env.at(`${SAFETY}${x}`));
    await untouched(expoUpgradePresence);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('deux anciennes bases après une promotion depuis presence-illisible.db', async () => {
    await asAside();
    withWal('presence.db');
    await expoPromoteToSafety(ASIDE);
    await untouched(expoUpgradePresence);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('copie sans annexe à côté de la source : pas le motif', async () => {
    copyFileSync(env.at('presence.db'), env.at(SAFETY));
    await untouched(expoUpgradePresence);
    withWal('presence.db');
    await untouched(expoUpgradePresence);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('copie avec une annexe que la source a aussi : pas le motif', async () => {
    withWal('presence.db');
    copyFileSync(env.at('presence.db'), env.at(SAFETY));
    writeFileSync(env.at(`${SAFETY}-wal`), 'annexe fictive');
    await untouched(expoUpgradePresence);
  });
});

describe('ABS-05 garde-fou : la copie est le début de la source (Q1, porteur, 2026-12-05)', () => {
  const MISMATCH = ['LEGACY_PROMOTION_CUT_MISMATCH'];
  /**
   * Promotion réussie depuis presence-illisible.db (avec son -wal) ; presence.db sans annexe. 111r :
   * marque posée pour presence.db, pour vérifier le garde-fou avec la marque (sans marque, rien ne
   * bloque : `legacyPromotionMark.test.ts`).
   */
  const twoBases = async (other: Uint8Array | string) => {
    await asAside();
    writeFileSync(env.at('presence.db'), other);
    await expoPromoteToSafety(ASIDE);
    mark('presence.db');
  };
  /** Rien n'est effacé, l'état reste bloqué (effacement de la copie et « Reprendre » refusés). */
  const blocked = async (act: () => Promise<unknown>) => {
    await untouched(act);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
  };

  it('faux positif à deux bases, même longueur, contenu différent : rien effacé, un code', async () => {
    const bytes = readFileSync(env.at('presence.db'));
    bytes[bytes.length - 1] = (bytes[bytes.length - 1] ?? 0) ^ 0xff;
    await twoBases(bytes);
    await blocked(async () => {
      await expect(expoUpgradePresence()).resolves.not.toEqual({
        status: 'failed',
        cause: 'invalid',
      });
    });
    expect(log.mock.calls).toContainEqual(MISMATCH);
  });

  it('copie plus longue que la source : rien effacé, un code', async () => {
    await twoBases('autre base fictive');
    await blocked(expoUpgradePresence);
    expect(log.mock.calls).toContainEqual(MISMATCH);
  });

  it('lecture qui lève : rien effacé, la reprise continue, un code sans chemin', async () => {
    withWal('presence.db');
    await cut('presence.db', true);
    jest.spyOn(fs.File.prototype, 'open').mockImplementation(() => {
      throw new Error(`panne fictive ${env.dir}`);
    });
    await blocked(async () => {
      const result = await expoUpgradePresence();
      expect(result).not.toEqual({ status: 'failed', cause: 'invalid' });
    });
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_CUT_READ_FAILED']);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_CUT_MISMATCH']);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_FINISH_FAILED']);
    expect(JSON.stringify(log.mock.calls)).not.toContain(env.dir);
  });
});
