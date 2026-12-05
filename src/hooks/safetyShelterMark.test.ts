/**
 * @jest-environment node
 */
// Ticket 111l, ABS-05, ABS-04 (zone sensible ; décision du porteur du 2026-12-05) : marque
// `legacy_safety_shelter_pending` posée dans `kila.db` quand la copie de secours, dernière trace de
// l'ancienne base, n'a pas pu être mise de côté. Tant qu'elle est là, aucun effacement de la copie
// (sauvegarde, nouvel essai du démarrage) ; au démarrage, la mise de côté est retentée et la marque
// retirée si elle aboutit. Défense (b) de la revue : rien n'est effacé si des annexes de
// `presence-illisible.db` sont sans leur base. Marques jamais copiées dans une sauvegarde. Fichiers
// et bases fictifs sur node:fs et node:sqlite. Le 111g passe par le même cycle : une suppression
// d'un membre n'efface pas la copie tant que la marque est posée (vrai hook, vraie base).
import { copyFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { exportBackup } from '@/data/backup';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import * as settingsModule from '@/data/settingsRepo';
import { isValidSetting, SETTING_KEYS, settingsRepo } from '@/data/settingsRepo';
import {
  eraseSafetyCopyLocked,
  resetUpgradeForTests,
  shelterSafetyCopyLocked,
} from '@/hooks/startupUpgrade';
import { useMember } from '@/hooks/useMembers';
import {
  eraseSafetyCopyAfterBackup,
  resetStartupCleanupForTests,
  retrySafetyEraseAtStartup,
} from '@/hooks/useStartupCleanup';

let mockDir: unknown = null;
let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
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
const fs = jest.requireMock('expo-file-system') as { File: { prototype: Record<'move', Method> } };
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const LEGACY = 'presence.db';
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';

let legacy: ReturnType<typeof legacyDir>;
let db: Db;
const repo = () => settingsRepo(db);
const move = (from: string, to: string) => {
  copyFileSync(legacy.at(from), legacy.at(to));
  rmSync(legacy.at(from), { recursive: true, force: true });
};
const codes = () => log.mock.calls.map(([code]) => code);
/** Lancement suivant de l'appli : le nouvel essai du démarrage repart. */
const restart = () => {
  resetStartupCleanupForTests();
  return retrySafetyEraseAtStartup(db);
};
const failMovesOf = (name: string) => {
  const original = fs.File.prototype.move;
  return jest.spyOn(fs.File.prototype, 'move').mockImplementation(function (
    this: { uri: string },
    ...args: never[]
  ) {
    if (this.uri.includes(name)) throw new Error('panne fictive');
    return original.apply(this, args);
  });
};

beforeEach(async () => {
  legacy = legacyDir();
  mockDir = legacy.dir;
  db = await prepareDatabase(openNodeDb());
  mockDb = db;
  resetUpgradeForTests();
  resetStartupCleanupForTests();
});
afterEach(async () => {
  // ABS-04 : ni chemin ni nom de fichier au journal.
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/\.db|secours|illisible|preferences/);
  log.mockClear();
  jest.restoreAllMocks();
  await db.close();
  legacy.remove();
});

describe('111l marque : la dernière copie survit à la sauvegarde', () => {
  it('scénario de la revue : sauvegarde bloquée, puis mise de côté au redémarrage', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    await repo().setSafetyShelterPending();
    await eraseSafetyCopyAfterBackup(db);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(existsSync(legacy.settingsPath)).toBe(true);
    expect(codes()).toContain('LEGACY_SAFETY_BLOCKED');
    // La marque d'effacement du 111k reste posée pour le démarrage suivant.
    expect(await repo().safetyErasePending()).toBe(true);
    await restart();
    expect(legacy.list()).toEqual([ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
    expect(await repo().safetyShelterPending()).toBe(false);
    expect(await repo().safetyErasePending()).toBe(false);
    expect(existsSync(legacy.settingsPath)).toBe(true);
  });

  it('nouvel essai en échec : la marque reste, la copie intacte, rien d’effacé', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    await repo().setSafetyShelterPending();
    await repo().setSafetyErasePending();
    failMovesOf(SAFETY);
    await restart();
    expect(legacy.list()).toEqual([SAFETY]);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(await repo().safetyShelterPending()).toBe(true);
    expect(await repo().safetyErasePending()).toBe(true);
    expect(codes()).toEqual(['LEGACY_SAFETY_RESHELTER_FAILED', 'LEGACY_SAFETY_BLOCKED']);
  });

  it('`presence.db` encore là : marque retirée sans rien déplacer, copie effacée ensuite', async () => {
    copyFileSync(legacy.at(LEGACY), legacy.at(SAFETY));
    const sha = legacy.sha(LEGACY);
    await repo().setSafetyShelterPending();
    await repo().setSafetyErasePending();
    await restart();
    expect(legacy.list()).toEqual([LEGACY]);
    expect(legacy.sha(LEGACY)).toBe(sha);
    expect(await repo().safetyShelterPending()).toBe(false);
  });

  it('sans marque : la sauvegarde efface la copie (règle du 111k inchangée)', async () => {
    move(LEGACY, SAFETY);
    await eraseSafetyCopyAfterBackup(db);
    expect(legacy.list()).toEqual([]);
  });
});

describe('111l marque et 111g : suppressions et corrections', () => {
  it('marque posée : la suppression d’un membre n’efface pas la copie', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    await repo().setSafetyShelterPending();
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Fictif', 'Alix')",
    );
    const { result } = await renderHook(() => useMember(id, '2026-12-05'));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    await act(async () => result.current.remove());
    await waitFor(() => expect(codes()).toContain('LEGACY_SAFETY_BLOCKED'));
    expect(await db.query('SELECT id FROM members')).toEqual([]);
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(await repo().safetyErasePending()).toBe(true);
  });
});

describe('111l marque illisible (mutation N4)', () => {
  const unreadable = () => {
    const actual = settingsModule.settingsRepo;
    jest.spyOn(settingsModule, 'settingsRepo').mockImplementation((base) => ({
      ...actual(base),
      safetyShelterPending: () => Promise.reject(new Error('panne fictive')),
    }));
  };

  it('lecture en échec : `blocked`, rien n’est effacé', async () => {
    move(LEGACY, SAFETY);
    const sha = legacy.sha(SAFETY);
    unreadable();
    await expect(eraseSafetyCopyLocked(db)).resolves.toBe('blocked');
    expect(legacy.sha(SAFETY)).toBe(sha);
    expect(existsSync(legacy.settingsPath)).toBe(true);
  });

  it('nouvel essai, lecture en échec : RESHELTER_FAILED, la marque reste, rien ne bouge', async () => {
    move(LEGACY, SAFETY);
    await repo().setSafetyShelterPending();
    unreadable();
    await restart();
    jest.restoreAllMocks();
    expect(codes()).toContain('LEGACY_SAFETY_RESHELTER_FAILED');
    expect(await repo().safetyShelterPending()).toBe(true);
    expect(legacy.list()).toEqual([SAFETY]);
  });
});

describe('111l défense (b) et mise à l’abri sur de vrais fichiers', () => {
  it('annexes de presence-illisible.db sans leur base : rien n’est effacé (`skipped`)', async () => {
    move(LEGACY, SAFETY);
    writeFileSync(legacy.at(`${ASIDE}-wal`), 'annexe fictive');
    await expect(eraseSafetyCopyLocked(db)).resolves.toBe('skipped');
    expect(legacy.list()).toEqual([`${ASIDE}-wal`, SAFETY]);
    expect(existsSync(legacy.settingsPath)).toBe(true);
    expect(codes()).toContain('LEGACY_SAFETY_ASIDE_UNFINISHED');
  });

  it('avant d’effacer kila.db, base déjà de côté (`kept`) : la copie, doublon, est effacée', async () => {
    move(LEGACY, ASIDE);
    writeFileSync(legacy.at(SAFETY), 'copie fictive');
    const sha = legacy.sha(ASIDE);
    await expect(shelterSafetyCopyLocked()).resolves.toBe('erased');
    expect(legacy.list()).toEqual([ASIDE]);
    expect(legacy.sha(ASIDE)).toBe(sha);
  });
});

describe('111l marques jamais sauvegardées', () => {
  it('exportBackup retire les deux marques du fichier ; la vérification les refuse', async () => {
    await repo().setSafetyShelterPending();
    await repo().setSafetyErasePending();
    const path = join(dirname(legacy.dir), 'sauvegarde.db');
    await exportBackup(db, path, '2026-12-05');
    const copy = openNodeDb(path);
    const keys = await copy.query<{ key: string }>('SELECT key FROM settings');
    await copy.close();
    expect(keys.map((row) => row.key)).toEqual([SETTING_KEYS.lastBackupAt]);
    expect(isValidSetting(SETTING_KEYS.safetyShelterPending, '1')).toBe(false);
    expect(await repo().safetyShelterPending()).toBe(true);
  });
});
