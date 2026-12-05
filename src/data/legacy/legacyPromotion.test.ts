/**
 * @jest-environment node
 */
// Ticket 111m, EX-44, ABS-05 (zone sensible ; décisions du porteur du 2026-12-04 et du
// 2026-12-05) : après « Reprendre », l'ancienne base devient la copie de secours, annexes d'abord,
// base en dernier, sans écrasement. Promotion interrompue : défense complète (effacement bloqué,
// fin au démarrage, annexes remises en cas d'échec). Vrais fichiers sur node:fs (expo imité).
// 111r : les préparations d'une promotion interrompue posent la marque « promotion en cours ».
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  File: { prototype: Record<'move', Method> };
};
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
const asAside = async () => {
  const before = withWal('presence.db');
  for (const x of ['-wal', '']) await files.move(env.at(`presence.db${x}`), env.at(`${ASIDE}${x}`));
  return before;
};
/**
 * Déplacement natif qui échoue pour la cible `name` ; `partial` : comme le repli copie puis
 * effacement coupé pendant la copie, un fichier partiel reste sous ce nom.
 */
const failMoveTo = (name: string, partial = false) => {
  const original = fs.File.prototype.move;
  jest.spyOn(fs.File.prototype, 'move').mockImplementation(async function (
    this: { uri: string },
    ...args: never[]
  ) {
    const to = (args as unknown as [{ uri: string }])[0];
    if (to.uri.endsWith(`/${name}`)) {
      if (partial) writeFileSync(env.at(name), 'copie partielle fictive');
      throw new Error(`panne fictive ${env.dir}`);
    }
    return original.apply(this, args);
  });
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

describe('EX-44 l’ancienne base devient la copie de secours (ticket 111m)', () => {
  it('presence-illisible.db et son -wal renommés, SHA-256 identiques ; kila.db intacte', async () => {
    const before = await asAside();
    await expoPromoteToSafety(ASIDE);
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    expect(readFileSync(env.at('kila.db'), 'utf8')).toBe('kila fictive');
  });

  it('cas `kept` : presence.db devient la copie de secours', async () => {
    const before = withWal('presence.db');
    await expoPromoteToSafety('presence.db');
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect(env.sha(SAFETY)).toBe(before.base);
  });

  it('annexes d’abord, base en dernier', async () => {
    withWal('presence.db');
    const order: string[] = [];
    const original = fs.File.prototype.move;
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(async function (
      this: { uri: string },
      ...args: never[]
    ) {
      order.push(this.uri.split('/').pop() ?? '');
      return original.apply(this, args);
    });
    await expoPromoteToSafety('presence.db');
    expect(order).toEqual(['presence.db-wal', 'presence.db']);
  });

  it('jamais d’écrasement : une copie ou une annexe déjà là fait échouer, rien ne bouge', async () => {
    const before = withWal('presence.db');
    for (const name of [SAFETY, `${SAFETY}-shm`]) {
      writeFileSync(env.at(name), 'copie fictive');
      await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
      expect(readFileSync(env.at(name), 'utf8')).toBe('copie fictive');
      expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([
        before.base,
        before.wal,
      ]);
      rmSync(env.at(name), { recursive: true });
    }
  });

  it('base pas renommée : les annexes reprennent le nom de la source, erreur sans chemin', async () => {
    const before = withWal('presence.db');
    failMoveTo(SAFETY);
    const error = await expoPromoteToSafety('presence.db').catch((e: Error) => e);
    expect(String((error as Error).message)).not.toContain(env.dir);
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
  });
});

describe('ABS-05 promotion en échec pendant la séance (constats 2 et 5 de la revue, 111m)', () => {
  it('base coupée pendant sa copie : copie partielle effacée, la source retrouve son -wal', async () => {
    const before = withWal('presence.db');
    failMoveTo(SAFETY, true);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
  });

  it('M09 annexe coupée pendant sa copie : le doublon côté copie est effacé, la source fait foi', async () => {
    const before = withWal('presence.db');
    failMoveTo(`${SAFETY}-wal`, true);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect(env.sha('presence.db-wal')).toBe(before.wal);
  });
});

describe('ABS-05 promotion interrompue : défense complète (décision du porteur du 2026-12-05)', () => {
  /** Marque « promotion en cours », posée par `promoteToSafety` avant tout renommage (111r). */
  const mark = (source: string) => writeFileSync(env.at('promotion-en-cours'), source);
  /** Arrêt brutal après le renommage des annexes, avant celui de la base (marque posée). */
  const interrupted = async (source: string) => {
    mark(source);
    await files.move(env.at(`${source}-wal`), env.at(`${SAFETY}-wal`));
  };

  it('repérée : annexes de la copie sans leur base, à côté d’une ancienne base', async () => {
    withWal('presence.db');
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
    await interrupted('presence.db');
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
  });

  it('M36 annexes de la copie sans aucune ancienne base : pas une promotion interrompue', async () => {
    rmSync(env.at('presence.db'), { recursive: true });
    writeFileSync(env.at(`${SAFETY}-wal`), 'annexe fictive');
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('M11 deux anciennes bases : la promotion se termine depuis presence-illisible.db', async () => {
    const before = await asAside();
    writeFileSync(env.at('presence.db'), 'autre base fictive');
    await interrupted(ASIDE);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`, 'presence.db']);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    expect(readFileSync(env.at('presence.db'), 'utf8')).toBe('autre base fictive');
  });

  it('aucun effacement de la copie tant qu’elle n’est pas terminée (`skipped`)', async () => {
    const before = withWal('presence.db');
    await interrupted('presence.db');
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
    expect(env.sha(`${SAFETY}-wal`)).toBe(before.wal);
    expect(existsSync(env.settingsPath)).toBe(true);
    expect(log.mock.calls).toContainEqual(['LEGACY_SAFETY_PROMOTION_UNFINISHED']);
  });

  it.each(['presence.db', ASIDE])(
    'terminée au démarrage, avant la reprise (source %s)',
    async (source) => {
      const before = source === ASIDE ? await asAside() : withWal('presence.db');
      await interrupted(source);
      await expoUpgradePresence();
      expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
      expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
      expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISHED']);
      await expect(expoPromotionUnfinished()).resolves.toBe(false);
    },
  );

  it('annexe en double (déplacement coupé pendant sa copie) : celle de la source fait foi', async () => {
    const before = withWal('presence.db');
    mark('presence.db');
    writeFileSync(env.at(`${SAFETY}-wal`), 'copie partielle fictive');
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect(env.sha('presence.db-wal')).toBe(before.wal);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('restes d’une copie du 110a (annexes de la source intactes) : rien n’est renommé', async () => {
    const before = withWal('presence.db');
    for (const name of [`${SAFETY}-wal`, `${SAFETY}.tmp`]) writeFileSync(env.at(name), 'fictif');
    await expect(expoUpgradePresence()).resolves.toEqual({ status: 'kept' });
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_FINISHED']);
  });

  // 111q (décision du porteur du 2026-12-05) : l'appli s'ouvre, l'état reste bloqué.
  it('fin impossible au démarrage : un code, la reprise continue, rien n’est effacé', async () => {
    const before = withWal('presence.db');
    await interrupted('presence.db');
    failMoveTo(SAFETY);
    const result = await expoUpgradePresence();
    expect(result).not.toEqual({ status: 'failed', cause: 'invalid' });
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISH_FAILED']);
    expect([env.sha('presence.db'), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
  });
});
