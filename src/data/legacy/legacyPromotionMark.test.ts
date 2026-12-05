/**
 * @jest-environment node
 */
// Ticket 111r, EX-44, ABS-05 (zone sensible ; décisions du porteur du 2026-12-05) : marque
// « promotion en cours » (`promotion-en-cours`), posée avant le premier renommage de la promotion
// et retirée quand elle est finie. Sans marque, les motifs par les noms ne bloquent plus ; au
// démarrage seulement, un filet par le contenu (`sameStart`) répare une promotion coupée. Vrais
// fichiers sur node:fs (expo imité).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import { expoEraseLegacy } from './expoLegacyErase';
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
  File: { prototype: Record<'move' | 'delete' | 'write', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const MARK = 'promotion-en-cours';
const INVALID = { status: 'failed', cause: 'invalid' };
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
/** Promotion coupée dans le repli « copie puis effacement » : `-wal` renommé, base copiée en partie. */
const cut = async (source: string) => {
  await files.move(env.at(`${source}-wal`), env.at(`${SAFETY}-wal`));
  const bytes = readFileSync(env.at(source));
  writeFileSync(env.at(SAFETY), bytes.subarray(0, Math.floor(bytes.length / 2)));
};
/** Opération native `method` qui échoue pour le fichier `name`. */
const failOn = (method: 'delete' | 'write', name: string) => {
  const original = fs.File.prototype[method];
  jest.spyOn(fs.File.prototype, method).mockImplementation(function (
    this: { uri: string },
    ...args: never[]
  ) {
    if (this.uri.endsWith(`/${name}`)) throw new Error(`panne fictive ${env.dir}`);
    return original.apply(this, args);
  });
};
/** Rien n'a bougé : mêmes fichiers, mêmes empreintes. */
const untouched = async (act: () => Promise<unknown>) => {
  const names = env.list();
  const shas = names.map((name) => env.sha(name));
  await act();
  expect(env.list()).toEqual(names);
  expect(env.list().map((name) => env.sha(name))).toEqual(shas);
};
const logged = (code: string) => expect(log.mock.calls).toContainEqual([code]);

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

describe('ABS-05 marque posée puis retirée par la promotion (111r)', () => {
  it('deux anciennes bases, « Reprendre » depuis presence-illisible.db : rien ne bloque ensuite', async () => {
    // Seconde revue du 111q, constat 1 : presence.db n'a pas le `-wal` de la copie promue.
    await asAside();
    writeFileSync(env.at('presence.db'), 'seconde base fictive');
    await expoPromoteToSafety(ASIDE);
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`, 'presence.db']);
    await untouched(expoUpgradePresence);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
    await expect(expoEraseSafetyCopy()).resolves.toBe('erased');
    expect(env.list()).toEqual(['kila.db', 'presence.db']);
    await expoPromoteToSafety('presence.db');
    expect(env.list()).toEqual(['kila.db', SAFETY]);
  });

  it('écriture de la marque en échec : rien n’est renommé, la promotion échoue', async () => {
    const before = withWal('presence.db');
    failOn('write', MARK);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
  });

  /** Déplacement natif qui échoue quand il part d'un des fichiers `names`. */
  const failMoveFrom = (...names: string[]) => {
    const move = fs.File.prototype.move;
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(async function (
      this: { uri: string },
      ...args: never[]
    ) {
      if (names.some((name) => this.uri.endsWith(`/${name}`))) throw new Error('panne fictive');
      return move.apply(this, args);
    });
  };

  it('renommage de la base en échec, `undoPromotion` réussi : marque retirée', async () => {
    const before = withWal('presence.db');
    failMoveFrom('presence.db');
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', 'presence.db', 'presence.db-wal']);
    expect([env.sha('presence.db'), env.sha('presence.db-wal')]).toEqual([before.base, before.wal]);
  });

  it('`undoPromotion` en échec : marque gardée, la promotion reste bloquée', async () => {
    withWal('presence.db');
    failMoveFrom('presence.db', `${SAFETY}-wal`);
    await expect(expoPromoteToSafety('presence.db')).rejects.toThrow();
    expect(env.list()).toEqual(['kila.db', `${SAFETY}-wal`, 'presence.db', MARK]);
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
  });
});

describe('ABS-05 promotion coupée : marque et filet par le contenu (111r)', () => {
  it('avec la marque : réparée au démarrage, marque retirée', async () => {
    const before = withWal('presence.db');
    await cut('presence.db');
    writeFileSync(env.at(MARK), 'presence.db');
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    logged('LEGACY_PROMOTION_REPAIRED');
  });

  it('sans marque, copie qui est le début de la source : réparée au démarrage (filet)', async () => {
    const before = await asAside();
    await cut(ASIDE);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    logged('LEGACY_PROMOTION_REPAIRED');
  });

  it('filet : marque non écrite, rien n’est effacé, un code, l’appli s’ouvre', async () => {
    await asAside();
    await cut(ASIDE);
    failOn('write', MARK);
    await untouched(async () => expect(expoUpgradePresence()).resolves.not.toEqual(INVALID));
    logged('LEGACY_PROMOTION_FINISH_FAILED');
  });

  it('sans marque, copie qui n’est pas le début de la source : rien n’est fait, rien ne bloque', async () => {
    await asAside();
    writeFileSync(env.at('presence.db'), 'autre base fictive');
    await expoPromoteToSafety(ASIDE);
    await untouched(expoUpgradePresence);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_CUT_MISMATCH']);
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
  });

  it('avec la marque, copie qui n’est pas le début et kila.db absente : « Reprise impossible »', async () => {
    await asAside();
    writeFileSync(env.at('presence.db'), 'autre base fictive');
    await expoPromoteToSafety(ASIDE);
    writeFileSync(env.at(MARK), 'presence.db');
    await files.remove(env.at('kila.db'));
    await untouched(async () => expect(expoUpgradePresence()).resolves.toEqual(INVALID));
    logged('LEGACY_PROMOTION_CUT_MISMATCH');
    logged('LEGACY_PROMOTION_UNFINISHED_NO_APP');
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
  });

  it('marque illisible : posée par prudence, source déduite par les noms, un code', async () => {
    const before = withWal('presence.db');
    await cut('presence.db');
    writeFileSync(env.at(MARK), 'inconnue');
    await expect(expoPromotionUnfinished()).resolves.toBe(true);
    await expect(expoEraseSafetyCopy()).resolves.toBe('skipped');
    logged('LEGACY_PROMOTION_MARK_UNREADABLE');
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
  });
});

describe('ABS-05 promotion interrompue et marque périmée (111r)', () => {
  it('interrompue sans marque (annexe de la copie sans sa base) : rien au démarrage', async () => {
    withWal('presence.db');
    await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
    await expect(expoPromotionUnfinished()).resolves.toBe(false);
    await untouched(expoUpgradePresence);
    expect(log.mock.calls).not.toContainEqual(['LEGACY_PROMOTION_FINISHED']);
  });

  it('interrompue avec la marque : terminée au démarrage, marque retirée', async () => {
    const before = withWal('presence.db');
    await files.move(env.at('presence.db-wal'), env.at(`${SAFETY}-wal`));
    writeFileSync(env.at(MARK), 'presence.db');
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    expect([env.sha(SAFETY), env.sha(`${SAFETY}-wal`)]).toEqual([before.base, before.wal]);
    logged('LEGACY_PROMOTION_FINISHED');
  });

  it('marque périmée : retirée au démarrage, un code', async () => {
    withWal('presence.db');
    await expoPromoteToSafety('presence.db');
    writeFileSync(env.at(MARK), 'presence.db');
    await expoUpgradePresence();
    expect(env.list()).toEqual(['kila.db', SAFETY, `${SAFETY}-wal`]);
    logged('LEGACY_PROMOTION_MARK_STALE');
  });

  it('marque périmée qui ne s’efface pas : un code, l’appli n’est pas bloquée', async () => {
    writeFileSync(env.at(MARK), 'presence.db');
    failOn('delete', MARK);
    await expect(expoUpgradePresence()).resolves.not.toEqual(INVALID);
    logged('LEGACY_PROMOTION_MARK_REMOVE_FAILED');
    expect(env.list()).toContain(MARK);
  });
});

describe('ABS-05 Tout effacer efface la marque en dernier (111r)', () => {
  it('anciennes bases, copie, puis marque ; kila.db jamais touchée', async () => {
    withWal('presence.db');
    copyFileSync(env.at('presence.db'), env.at(SAFETY));
    writeFileSync(env.at(MARK), 'presence.db');
    const deleted: string[] = [];
    const original = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      deleted.push(this.uri.slice(this.uri.lastIndexOf('/') + 1));
      return original.apply(this, []);
    });
    await expect(expoEraseLegacy()).resolves.toEqual({ erased: true });
    expect(env.list()).toEqual(['kila.db']);
    expect(deleted.at(-1)).toBe(MARK);
    expect(deleted.indexOf(SAFETY)).toBeLessThan(deleted.indexOf(MARK));
    expect(deleted.indexOf('presence.db')).toBeLessThan(deleted.indexOf(MARK));
  });
});
