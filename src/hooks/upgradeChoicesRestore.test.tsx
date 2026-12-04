/**
 * @jest-environment node
 */
// Ticket 111c, EX-22, EX-20, EX-45, SEC-10, ABS-04, ABS-05 (zone sensible) : « Restaurer une
// sauvegarde » depuis « Reprise impossible », au niveau de l'action (l'écran viendra au 111j).
// Rien n'est touché avant la confirmation ; `kila.db` ne s'ouvre qu'une fois le témoin effacé ;
// l'ancienne base est mise de côté intacte. Fichiers et bases fictifs sur node:fs et node:sqlite.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { openNode } from '@/__fixtures__/backupFiles';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { env, unchangedSince } from '@/__fixtures__/recoveryEnv';
import { backupFile, refusedFiles, rowCounts } from '@/__fixtures__/restoreFiles';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import type { LegacyRestoreState, LegacyRestoreUi } from '@/hooks/upgradeChoices';
import { resetDatabaseForTests, restoreOverLegacy, useDatabaseState } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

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
jest.mock('@/data/expoDb', () => ({
  ...jest.requireActual('@/data/expoDb'),
  ...require('@/__fixtures__/recoveryEnv').fakeExpoDb(),
}));
jest.mock('@/data/expoFiles', () => ({
  ...jest.requireActual('@/data/expoFiles'),
  ...require('@/__fixtures__/recoveryEnv').fakeExpoFiles(),
}));
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

type Method = (this: object, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'delete' | 'move', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { openExpoDb } = jest.requireMock('@/data/expoDb') as { openExpoDb: () => Promise<Db> };
const notifications = jest.requireMock('@/data/expoNotifications') as Record<string, jest.Mock>;
const ASIDE = 'presence-illisible.db';
const LEFTOVERS = ['kila-import.db', 'presence-lecture.db', 'reprise-a-terminer'];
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
  expect(logged).not.toMatch(/presence\.db|kila\.db|Fictif|Alix/);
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

  it('kila.db présente : annoncée « remplacées », jamais ouverte avant la confirmation', async () => {
    await writeKila();
    await pickBackup();
    await mount();
    const steps = ui(true);
    const decide = async () => {
      expect(markerAtOpen).toEqual([]);
      return true;
    };
    await run({ ...steps, decide });
    expect(steps.shown.find((s) => s.step === 'confirm')).toMatchObject({ replaces: true });
    expect(markerAtOpen).toEqual([false]);
  });

  it('présence de kila.db inconnue : annoncée « remplacées » par prudence', async () => {
    await pickBackup();
    await mount();
    mockDir = undefined;
    const steps = ui(false);
    await run(steps);
    expect(steps.shown.find((s) => s.step === 'confirm')).toMatchObject({ replaces: true });
  });

  it('Annuler : tout reste intact, rien n’est ouvert', async () => {
    await pickBackup();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    const before = legacy.list();
    expect(await run(ui(false))).toEqual({ kind: 'declined' });
    expect(legacy.list()).toEqual(before);
    expect(legacy.sha('presence.db')).toBe(sha);
    expect(markerAtOpen).toEqual([]);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
  });

  it('fichier refusé : tout reste intact, rien n’est ouvert', async () => {
    env.picker.next = join(dirname(legacy.dir), 'texte.db');
    await refusedFiles['fichier texte'].write(env.picker.next);
    await mount();
    const before = legacy.list();
    const outcome = await run();
    expect(outcome).toEqual({ kind: 'show', state: { step: 'rejected', reason: 'NOT_SQLITE' } });
    expect(legacy.list()).toEqual(before);
    expect(markerAtOpen).toEqual([]);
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

  it('restauration en échec sans kila.db : base vide fermée puis effacée, ancienne base en place', async () => {
    await pickBackup();
    const hook = await mount();
    env.attachFails = 1;
    expect(await run()).toEqual(FAILED);
    expect(env.deletes).toBe(1);
    expect(existsSync(env.file)).toBe(false);
    expect(legacy.list()).toEqual(['presence.db']);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_FILL_FAILED']);
  });

  it('restauration en échec avec kila.db : elle reste intacte, jamais effacée', async () => {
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

  it('ouverture en échec sans kila.db : échec, base créée effacée', async () => {
    await pickBackup();
    await mount();
    env.openFails = 1;
    expect(await run()).toEqual(FAILED);
    expect(env.deletes).toBe(1);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_OPEN_FAILED']);
  });

  it('base créée qui ne s’efface pas : échec quand même, un code au journal', async () => {
    await pickBackup();
    const hook = await mount();
    env.attachFails = 1;
    env.deleteFails = 1;
    expect(await run()).toEqual(FAILED);
    expect(hook.result.current).toEqual(IDLE_FAILURE);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_DROP_FAILED']);
  });

  it('renommage en échec après la restauration : données publiées, presence.db en place', async () => {
    await pickBackup();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    await run();
    expect(hook.result.current.status).toBe('ready');
    expect(legacy.sha('presence.db')).toBe(sha);
    expect(existsSync(legacy.at(ASIDE))).toBe(false);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_ASIDE_FAILED']);
  });

  it('double appel : un seul sélecteur, une seule restauration', async () => {
    await pickBackup();
    await mount();
    const pick = jest.fn(() => env.pick());
    let second: unknown;
    await act(async () => {
      const first = restoreOverLegacy({ ...deps(), pick }, ui(true));
      second = await restoreOverLegacy({ ...deps(), pick }, ui(true));
      await first;
    });
    expect(second).toEqual({ kind: 'ignored' });
    expect(pick).toHaveBeenCalledTimes(1);
    expect(markerAtOpen).toEqual([false]);
  });

  it('hors de « Reprise impossible » : rien n’est fait', async () => {
    const pick = jest.fn(() => env.pick());
    const hook = await renderHook(() => useDatabaseState(open, async () => ({ status: 'none' })));
    await waitFor(() => expect(hook.result.current.status).toBe('ready'));
    expect(await run(ui(true), { ...deps(), pick })).toEqual({ kind: 'ignored' });
    expect(pick).not.toHaveBeenCalled();
  });
});
