/**
 * @jest-environment node
 */
// Ticket 111q, EX-44, ABS-05 (zone sensible ; décisions du porteur du 2026-12-05) : promotion
// coupée dans le repli « copie puis effacement » de `File.move` (copie de la base faite, en tout ou
// en partie, source pas effacée, annexes déjà renommées). Au démarrage, la base de la copie, doublon,
// est effacée, puis la promotion interrompue du 111m est terminée ; pendant la séance, la copie
// n'est pas effacée et « Reprendre » est refusé. La source n'est jamais effacée, aucune taille
// n'est comparée. Vrais fichiers sur node:fs (expo imité).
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
  File: { prototype: Record<'move' | 'delete', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const REPAIRED = ['LEGACY_PROMOTION_REPAIRED'];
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
  await files.move(env.at(`${source}-wal`), env.at(`${SAFETY}-wal`));
  if (partial) writeFileSync(env.at(SAFETY), 'copie partielle fictive');
  else copyFileSync(env.at(source), env.at(SAFETY));
};
/**
 * Opération native `method` qui échoue pour le fichier `name` (cible d'un déplacement, fichier
 * effacé) ; `partial` : un fichier partiel reste sous ce nom, comme le repli coupé pendant la copie.
 */
const failOn = (method: 'move' | 'delete', name: string, partial = false) => {
  const original = fs.File.prototype[method];
  const fails = (uri: string) => {
    if (!uri.endsWith(`/${name}`)) return false;
    if (partial) writeFileSync(env.at(name), 'copie partielle fictive');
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
    await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
    await expoUpgradePresence();
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISHED']);
  });

  it('arrêt pendant le repli d’une annexe : doublon de l’annexe effacé, la source fait foi', async () => {
    const before = withWal('presence.db');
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
      await expect(expoUpgradePresence()).resolves.toEqual({ status: 'failed', cause: 'invalid' });
      expect(log.mock.calls).toContainEqual(['LEGACY_PROMOTION_FINISH_FAILED']);
      expect([env.sha('presence.db'), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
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
    failOn('move', SAFETY, true);
    failOn('delete', SAFETY);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`, 'presence.db']);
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

describe('ABS-05 faux positif à deux bases, verrouillé (question Q1 de la fiche 111q)', () => {
  // Promotion réussie depuis presence-illisible.db (avec son -wal), presence.db sans annexe : le
  // motif est reconnu, la copie promue est effacée et presence.db prend sa place avec l'annexe de
  // l'autre base. Comportement de la règle décidée le 2026-12-05, soumis au porteur (Q1).
  it('la copie promue est remplacée par presence.db, l’annexe reste', async () => {
    const aside = await asAside();
    writeFileSync(env.at('presence.db'), 'autre base fictive');
    const other = env.sha('presence.db');
    await expoPromoteToSafety(ASIDE);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([other, aside.wal]);
    expect(readFileSync(env.at('kila.db'), 'utf8')).toBe('kila fictive');
    expect(log.mock.calls).toContainEqual(REPAIRED);
  });
});
