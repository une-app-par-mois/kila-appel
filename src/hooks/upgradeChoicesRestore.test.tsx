/**
 * @jest-environment node
 */
// Ticket 111c, EX-22, EX-20, EX-45, SEC-10, ABS-04, ABS-05 (zone sensible) : « Restaurer une
// sauvegarde » depuis « Reprise impossible », au niveau de l'action (l'écran viendra au 111j).
// Rien n'est touché avant la confirmation ; `kila.db` ne s'ouvre qu'une fois le témoin effacé ;
// sans `kila.db`, la recopie se fait dans `kila-import.db`, renommé une fois la transaction validée
// (constat 1 de la revue de sécurité) ; l'ancienne base est mise de côté intacte. Les gardes sont
// dans upgradeChoicesGuards.test.tsx. Fichiers et bases fictifs sur node:fs et node:sqlite.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { openNode } from '@/__fixtures__/backupFiles';
import { legacyDir, stopper } from '@/__fixtures__/legacyFiles';
import { env, unchangedSince } from '@/__fixtures__/recoveryEnv';
import { backupFile, refusedFiles, rowCounts } from '@/__fixtures__/restoreFiles';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import type * as LegacyFilesModule from '@/data/legacy/expoLegacyFiles';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import type { LegacyRestoreState, LegacyRestoreUi } from '@/hooks/upgradeChoices';
import { resetDatabaseForTests, restoreOverLegacy, useDatabaseState } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

let mockDir: unknown = null;
// Base `kila-import.db` : ouverture ou recopie en échec, et fermetures notées.
const mockImport = { openFails: false, fillFails: false, events: [] as string[] };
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
jest.mock('@/data/expoDb', () => {
  const actual = jest.requireActual('@/data/expoDb');
  return {
    ...actual,
    ...require('@/__fixtures__/recoveryEnv').fakeExpoDb(),
    openExpoCopy: async (path: string) => {
      if (mockImport.openFails) throw new Error('Unable to open the database file');
      const db = await actual.openExpoCopy(path);
      return {
        ...db,
        execute: (sql: string, params?: never[]) =>
          mockImport.fillFails && /^ATTACH/.test(sql)
            ? Promise.reject(new Error('disque plein'))
            : db.execute(sql, params),
        close: () => {
          mockImport.events.push('fermeture');
          return db.close();
        },
      };
    },
  };
});
jest.mock('@/data/expoFiles', () => ({
  ...jest.requireActual('@/data/expoFiles'),
  ...require('@/__fixtures__/recoveryEnv').fakeExpoFiles(),
}));
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

type Method = (this: { uri: string }, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'delete' | 'move', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { openExpoDb } = jest.requireMock('@/data/expoDb') as { openExpoDb: () => Promise<Db> };
const notifications = jest.requireMock('@/data/expoNotifications') as Record<string, jest.Mock>;
const ASIDE = 'presence-illisible.db';
const IMPORT = 'kila-import.db';
const LEFTOVERS = [IMPORT, 'presence-lecture.db', 'reprise-a-terminer'];
const failedUpgrade = async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'invalid' });
const IDLE_FAILURE = { status: 'upgradeFailed', cause: 'invalid', pending: false };
const FAILED = { kind: 'show', state: { step: 'failed' } };

let legacy: ReturnType<typeof legacyDir>;
// Témoin présent à chaque ouverture de `kila.db` (ouverture espionnée).
let markerAtOpen: boolean[];
const open = () => {
  markerAtOpen.push(existsSync(legacy.at('reprise-a-terminer')));
  return openExpoDb();
};
const deps = (): RestoreDeps => ({ ...jest.requireMock('@/data/expoFiles').expoRestoreDeps });
const ui = (answer: boolean) => {
  const shown: LegacyRestoreState[] = [];
  return { shown, show: (s: LegacyRestoreState) => shown.push(s), decide: async () => answer };
};
const mount = async () => {
  const hook = await renderHook(() => useDatabaseState(open, failedUpgrade));
  await waitFor(() => expect(hook.result.current.status).toBe('upgradeFailed'));
  return hook;
};
/** L'action, jusqu'à sa fin ; rend son issue. */
const run = async (steps: LegacyRestoreUi = ui(true), base = deps()) => {
  let outcome: unknown;
  await act(async () => {
    outcome = await restoreOverLegacy(base, steps);
  });
  return outcome;
};
const pickBackup = async () => {
  env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
};
const writeKila = async () => {
  const db = await prepareDatabase(openNodeDb(env.file));
  await db.close();
};

beforeEach(() => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  legacy = legacyDir();
  mockDir = legacy.dir;
  env.reset(dirname(legacy.dir));
  env.file = legacy.at('kila.db');
  for (const name of LEFTOVERS) writeFileSync(legacy.at(name), 'fictif');
  Object.assign(mockImport, { openFails: false, fillFails: false, events: [] });
  markerAtOpen = [];
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  for (const mock of Object.values(notifications)) mock.mockClear();
});
afterEach(async () => {
  await waitFor(() => expect(fileLock.holder()).toBeNull());
  const logged = JSON.stringify(log.mock.calls);
  // ABS-04 : ni chemin ni nom de fichier ni valeur au journal.
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/presence\.db|kila\.db|kila-import|Fictif|Alix/);
  log.mockClear();
  jest.restoreAllMocks();
  jest.useRealTimers();
  legacy.remove();
});

describe('EX-22 restauration depuis « Reprise impossible » (ticket 111c)', () => {
  it('réussite sans kila.db : témoin effacé avant l’ouverture, données publiées, ancienne base de côté', async () => {
    await pickBackup();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    const order: string[] = [];
    notifications.cancelAllReminders?.mockImplementation(async () =>
      order.push(`annulation ${fileLock.holder()}`),
    );
    notifications.dismissAllReminders?.mockImplementation(async () => {
      order.push(`retrait ${fileLock.holder()}`);
    });
    const off = onDataChanged(() => order.push('relecture'));
    const steps = ui(true);
    const outcome = await run(steps);
    off();
    expect(markerAtOpen).toEqual([false]);
    expect(steps.shown.find((s) => s.step === 'confirm')).toMatchObject({ replaces: false });
    expect(outcome).toMatchObject({ kind: 'show', state: { step: 'done' } });
    expect(hook.result.current).toEqual({ status: 'ready', db: expect.anything() });
    expect(order).toEqual(['annulation null', 'retrait null', 'relecture']);
    const restored = await rowCounts((hook.result.current as { db: Db }).db);
    const source = await openNode(env.picker.next as string);
    expect(restored.members).toBe((await rowCounts(source)).members);
    await source.close();
    expect(legacy.sha(ASIDE)).toBe(sha);
    expect(legacy.list()).toEqual(['kila.db', ASIDE]);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_ASIDE_DONE']);
  });

  it('Annuler, puis fichier refusé : tout reste intact, rien n’est ouvert', async () => {
    await pickBackup();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    const before = legacy.list();
    expect(await run(ui(false))).toEqual({ kind: 'declined' });
    env.picker.next = join(dirname(legacy.dir), 'texte.db');
    await refusedFiles['fichier texte'].write(env.picker.next);
    const outcome = await run();
    expect(outcome).toEqual({ kind: 'show', state: { step: 'rejected', reason: 'NOT_SQLITE' } });
    expect(legacy.list()).toEqual(before);
    expect(legacy.sha('presence.db')).toBe(sha);
    expect(markerAtOpen).toEqual([]);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
  });

  it('effacement en échec : échec, kila.db jamais ouverte, témoin et ancienne base gardés', async () => {
    await pickBackup();
    const hook = await mount();
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    expect(await run()).toEqual(FAILED);
    expect(markerAtOpen).toEqual([]);
    expect(existsSync(legacy.at('reprise-a-terminer'))).toBe(true);
    expect(existsSync(legacy.at('presence.db'))).toBe(true);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_FAILED_BEFORE_MARKER']);
  });
});

describe('EX-22 recopie en échec : rien n’est modifié (ticket 111c)', () => {
  it('sans kila.db : import fermé puis effacé, aucune kila.db créée', async () => {
    await pickBackup();
    const hook = await mount();
    mockImport.fillFails = true;
    const original = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      if (this.uri.endsWith(IMPORT)) mockImport.events.push('effacement');
      return original.call(this);
    });
    expect(await run()).toEqual(FAILED);
    expect(mockImport.events.slice(mockImport.events.indexOf('fermeture'))).toEqual([
      'fermeture',
      'effacement',
    ]);
    expect(legacy.list()).toEqual(['presence.db']);
    expect(env.deletes).toBe(0);
    expect(markerAtOpen).toEqual([]);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_FILL_FAILED']);
  });

  it('avec kila.db : elle reste intacte, jamais effacée', async () => {
    await writeKila();
    const bytes = readFileSync(env.file);
    await pickBackup();
    await mount();
    env.attachFails = 1;
    expect(await run()).toEqual(FAILED);
    expect(env.deletes).toBe(0);
    expect(unchangedSince(bytes)).toBe(true);
    expect(existsSync(legacy.at('presence.db'))).toBe(true);
  });

  it('import qui ne s’ouvre pas : échec, rien de créé', async () => {
    await pickBackup();
    await mount();
    mockImport.openFails = true;
    expect(await run()).toEqual(FAILED);
    expect(legacy.list()).toEqual(['presence.db']);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_OPEN_FAILED']);
  });

  it('renommage de l’import en échec : échec sans perte, import effacé', async () => {
    await pickBackup();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    expect(await run()).toEqual(FAILED);
    expect(legacy.list()).toEqual(['presence.db']);
    expect(legacy.sha('presence.db')).toBe(sha);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_RENAME_FAILED']);
  });

  it('kila.db renommée qui ne s’ouvre pas : effacée ; effacement en échec : un code', async () => {
    await pickBackup();
    await mount();
    env.openFails = 1;
    expect(await run()).toEqual(FAILED);
    expect(env.deletes).toBe(1);
    expect(legacy.list()).toEqual(['presence.db']);
    env.openFails = 1;
    env.deleteFails = 1;
    for (const name of LEFTOVERS) writeFileSync(legacy.at(name), 'fictif');
    expect(await run()).toEqual(FAILED);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_DROP_FAILED']);
  });

  it('arrêt brutal avant le renommage : import effacé au démarrage suivant, vraie reprise', async () => {
    await pickBackup();
    await mount();
    const stop = stopper();
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => stop.stop());
    await act(async () => {
      void restoreOverLegacy(deps(), ui(true));
      await stop.reached;
    });
    expect(legacy.list()).toEqual([IMPORT, 'presence.db']);
    // Appli tuée : le verrou et le module repartent de zéro au lancement suivant.
    jest.restoreAllMocks();
    fileLock.release('restore');
    const actual = jest.requireActual<typeof LegacyFilesModule>('@/data/legacy/expoLegacyFiles');
    await expect(actual.expoUpgradePresence()).resolves.toMatchObject({ status: 'done' });
    expect(existsSync(legacy.at(IMPORT))).toBe(false);
  });
});
