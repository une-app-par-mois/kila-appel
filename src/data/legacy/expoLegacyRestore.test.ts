/**
 * @jest-environment node
 */
// Ticket 111c, EX-22, EX-45, ABS-04, ABS-05 : adaptateurs expo de la restauration depuis
// « Reprise impossible » (zone sensible). expo-file-system et expo-sqlite sont imités sur node:fs et
// node:sqlite (ADR-008). Effacement avant le témoin, présence de `kila.db` sans l'ouvrir, mise de
// côté intacte (SHA-256), réglages lus dans `jvp.preferences`. Bases et réglages fictifs (SEC-13).
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { freezeWriting, legacyDir } from '@/__fixtures__/legacyFiles';
import {
  expoAppPresent,
  expoClearUpgradeFiles,
  expoLegacySettings,
  expoSetAsideRestored,
} from './expoLegacyRestore';
import { MMKV_MAX_BYTES } from './mmkvRead';
import { KILA_DEFAULT_SETTINGS } from './presenceBackup';
import { presenceSettings } from './presenceSettings';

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
  File: { prototype: Record<'delete' | 'move', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const LEFTOVERS = [
  'kila-import.db',
  'kila-import.db-wal',
  'presence-lecture.db',
  'presence-lecture.db-journal',
  'reprise-a-terminer',
];
let env: ReturnType<typeof legacyDir>;

beforeEach(() => {
  env = legacyDir();
  mockDir = env.dir;
});
afterEach(() => {
  jest.restoreAllMocks();
  log.mockClear();
  env.remove();
});

describe('EX-22 effacement avant le témoin (ticket 111c, contrat du 110a)', () => {
  it('import, copie de travail, annexes et témoin effacés ; presence.db et kila.db intactes', async () => {
    for (const name of LEFTOVERS) writeFileSync(env.at(name), 'fictif');
    writeFileSync(env.at('kila.db'), 'kila fictive');
    const before = env.sha('presence.db');
    await expect(expoClearUpgradeFiles()).resolves.toBe(true);
    expect(env.list()).toEqual(['kila.db', 'presence.db']);
    expect(env.sha('presence.db')).toBe(before);
    expect(readFileSync(env.at('kila.db'), 'utf8')).toBe('kila fictive');
  });

  it('effacement en échec : faux, témoin et ancienne base gardés, aucun chemin au journal', async () => {
    writeFileSync(env.at('reprise-a-terminer'), 'fictif');
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error(`échec sur ${env.at('reprise-a-terminer')}`);
    });
    await expect(expoClearUpgradeFiles()).resolves.toBe(false);
    expect(existsSync(env.at('reprise-a-terminer'))).toBe(true);
    expect(existsSync(env.at('presence.db'))).toBe(true);
    expect(JSON.stringify(log.mock.calls)).not.toContain(env.dir);
  });

  it('dossier des bases inconnu : faux, rien de touché', async () => {
    mockDir = undefined;
    await expect(expoClearUpgradeFiles()).resolves.toBe(false);
  });
});

describe('EX-22 présence de kila.db, jamais ouverte (ticket 111c)', () => {
  it('fausse sans kila.db, vraie avec, même illisible', async () => {
    await expect(expoAppPresent()).resolves.toBe(false);
    writeFileSync(env.at('kila.db'), 'pas une base');
    await expect(expoAppPresent()).resolves.toBe(true);
  });

  it('dossier des bases inconnu : refus sans chemin', async () => {
    mockDir = undefined;
    await expect(expoAppPresent()).rejects.toThrow('Dossier des bases inconnu');
  });
});

describe('ABS-05 mise de côté après la restauration (ticket 111c)', () => {
  it('presence.db et ses annexes renommées, SHA-256 identique', async () => {
    freezeWriting(env.at('presence.db'), 'wal', ['CREATE TABLE fictive (x)']);
    const before = { base: env.sha('presence.db'), wal: env.sha('presence.db-wal') };
    await expect(expoSetAsideRestored()).resolves.toBe('done');
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('base déjà mise de côté : rien n’est écrasé (`kept`)', async () => {
    writeFileSync(env.at(ASIDE), 'mise de côté fictive');
    const before = env.sha('presence.db');
    await expect(expoSetAsideRestored()).resolves.toBe('kept');
    expect(readFileSync(env.at(ASIDE), 'utf8')).toBe('mise de côté fictive');
    expect(env.sha('presence.db')).toBe(before);
  });

  it('renommage en échec : erreur sans chemin, ancienne base intacte', async () => {
    const before = env.sha('presence.db');
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error(`échec sur ${env.at('presence.db')}`);
    });
    const error = await expoSetAsideRestored().catch((e: Error) => e);
    expect((error as Error).message).not.toContain(env.dir);
    expect(env.sha('presence.db')).toBe(before);
  });
});

describe('EX-45 réglages d’une sauvegarde de l’ancienne version (ticket 111c)', () => {
  it('lus dans jvp.preferences par le lecteur MMKV', async () => {
    await expect(expoLegacySettings()).resolves.toEqual({
      alertThreshold: 5,
      retentionSeasons: 2,
      reminderEnabled: false,
      reminderDelayMin: 45,
      corrections: 0,
      unreadable: false,
    });
  });

  // Contradicteur du 111c : même lecture que la reprise du démarrage (`readSettings`).
  it('fichier absent : défauts de l’ancienne version, comme la reprise', async () => {
    rmSync(env.settingsPath, { recursive: true, force: true });
    await expect(expoLegacySettings()).resolves.toEqual(presenceSettings(new Map()));
  });

  it('fichier illisible ou trop gros : défauts de l’ancienne version, marqués illisibles', async () => {
    writeFileSync(env.settingsPath, Uint8Array.of(0xff, 0xff, 0xff, 0xff, 1));
    await expect(expoLegacySettings()).resolves.toEqual(presenceSettings(null));
    writeFileSync(env.settingsPath, new Uint8Array(MMKV_MAX_BYTES + 1));
    await expect(expoLegacySettings()).resolves.toEqual(presenceSettings(null));
  });

  it('dossier des bases inconnu : valeurs par défaut de Ki&La', async () => {
    mockDir = undefined;
    await expect(expoLegacySettings()).resolves.toEqual(KILA_DEFAULT_SETTINGS);
  });
});
