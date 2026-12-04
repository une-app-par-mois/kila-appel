/**
 * @jest-environment node
 */
// Ticket 111c, EX-22, SEC-10 (zone sensible) : gardes de « Restaurer une sauvegarde » depuis
// « Reprise impossible » (revue de sécurité du 111c) : double appel, nettoyage du démarrage
// attendu, verrou de la reprise, autres choix pendant la confirmation et la séquence, publication
// après le verrou rendu, dossier des bases perdu en cours de route. Fichiers et bases fictifs.
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { env, gate } from '@/__fixtures__/recoveryEnv';
import { backupFile } from '@/__fixtures__/restoreFiles';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { fileLock } from '@/hooks/fileLock';
import { runUpgrade, setUpgrader } from '@/hooks/startupUpgrade';
import type { LegacyRestoreState, LegacyRestoreUi } from '@/hooks/upgradeChoices';
import {
  databaseStateForTests,
  resetDatabaseForTests,
  restoreOverLegacy,
  retryUpgrade,
  startWithoutLegacy,
  useDatabaseState,
} from '@/hooks/useDatabase';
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

type Method = (this: { uri: string }, ...args: never[]) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: Record<'delete' | 'move', Method> };
};
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { openExpoDb } = jest.requireMock('@/data/expoDb') as { openExpoDb: () => Promise<Db> };
const failedUpgrade = async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'invalid' });
const FAILED = { kind: 'show', state: { step: 'failed' } };

let legacy: ReturnType<typeof legacyDir>;
let markerAtOpen: boolean[];
// Appelé pendant l'ouverture de `kila.db`, au milieu de la séquence.
let duringOpen: (() => void) | null = null;
const open = () => {
  markerAtOpen.push(existsSync(legacy.at('reprise-a-terminer')));
  const during = duringOpen;
  duringOpen = null;
  during?.();
  return openExpoDb();
};
const deps = (): RestoreDeps => ({ ...jest.requireMock('@/data/expoFiles').expoRestoreDeps });
const ui = (answer: boolean): LegacyRestoreUi => ({
  show: () => undefined,
  decide: async () => answer,
});
const mount = async () => {
  const hook = await renderHook(() => useDatabaseState(open, failedUpgrade));
  await waitFor(() => expect(hook.result.current.status).toBe('upgradeFailed'));
  return hook;
};
/** Écran qui note les états montrés ; `replaces` de la confirmation. */
const recording = (answer: boolean) => {
  const shown: LegacyRestoreState[] = [];
  const steps = { show: (s: LegacyRestoreState) => shown.push(s), decide: async () => answer };
  const replaces = () => shown.find((s) => s.step === 'confirm')?.replaces;
  return { steps, replaces };
};
const writeKila = async () => {
  const kila = await prepareDatabase(openNodeDb(env.file));
  await kila.close();
};
const run = async (steps: LegacyRestoreUi = ui(true), base = deps()) => {
  let outcome: unknown;
  await act(async () => {
    outcome = await restoreOverLegacy(base, steps);
  });
  return outcome;
};

beforeEach(async () => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  legacy = legacyDir();
  mockDir = legacy.dir;
  env.reset(dirname(legacy.dir));
  env.file = legacy.at('kila.db');
  writeFileSync(legacy.at('reprise-a-terminer'), 'fictif');
  env.picker.next = await backupFile(join(dirname(legacy.dir), 'choisi.db'));
  markerAtOpen = [];
  duringOpen = null;
  resetDatabaseForTests();
  resetStartupCleanupForTests();
});
afterEach(async () => {
  await waitFor(() => expect(fileLock.holder()).toBeNull());
  expect(JSON.stringify(log.mock.calls)).not.toContain(legacy.dir);
  log.mockClear();
  jest.restoreAllMocks();
  jest.useRealTimers();
  legacy.remove();
});

describe('EX-22 gardes de la restauration depuis « Reprise impossible » (ticket 111c)', () => {
  it('double appel : un seul sélecteur, une seule restauration', async () => {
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

  it('SEC-10 nettoyage du démarrage en cours : attendu avant le sélecteur', async () => {
    await mount();
    const cleaning = gate();
    env.clearGate = cleaning.wait;
    const pick = jest.fn(async () => null);
    let done: Promise<unknown> = Promise.resolve();
    await act(async () => {
      done = restoreOverLegacy({ ...deps(), pick }, ui(true));
    });
    expect(fileLock.holder()).toBe('cleanup');
    expect(pick).not.toHaveBeenCalled();
    await act(async () => {
      cleaning.release();
      await done;
    });
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it('séquence sous le verrou de la reprise : rien n’est effacé avant la fin de l’opération en cours', async () => {
    await mount();
    let finish: (result: UpgradeResult) => void = () => undefined;
    setUpgrader(() => new Promise<UpgradeResult>((resolve) => (finish = resolve)));
    const upgrading = runUpgrade();
    let done: Promise<unknown> = Promise.resolve();
    await act(async () => {
      done = restoreOverLegacy(deps(), ui(true));
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    expect(existsSync(legacy.at('reprise-a-terminer'))).toBe(true);
    expect(markerAtOpen).toEqual([]);
    await act(async () => {
      finish({ status: 'none' });
      await upgrading;
      await done;
    });
    expect(markerAtOpen).toEqual([false]);
  });

  it('`ready` publié une fois le verrou commun rendu', async () => {
    const hook = await mount();
    const seen: string[] = [];
    const release = fileLock.release;
    jest.spyOn(fileLock, 'release').mockImplementation((task) => {
      seen.push(`${task} ${databaseStateForTests().status}`);
      release(task);
    });
    await run();
    expect(seen).toContain('restore upgradeFailed');
    expect(hook.result.current.status).toBe('ready');
  });

  it('« Commencer sans » pendant la confirmation : une seule ouverture, échec sans rien toucher', async () => {
    const hook = await mount();
    const decide = async () => {
      await startWithoutLegacy();
      return true;
    };
    expect(await run({ show: () => undefined, decide })).toEqual(FAILED);
    expect(markerAtOpen).toEqual([false]);
    expect(hook.result.current.status).toBe('ready');
  });

  it('choix pendant la séquence : sans effet', async () => {
    const hook = await mount();
    duringOpen = () => {
      void startWithoutLegacy();
      retryUpgrade();
    };
    expect(await run()).toMatchObject({ kind: 'show', state: { step: 'done' } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(markerAtOpen).toEqual([false]);
    expect(hook.result.current.status).toBe('ready');
  });

  it('dossier des bases perdu après l’effacement : kila.db comptée présente, remplie en place', async () => {
    await writeKila();
    await mount();
    const original = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      original.call(this);
      if (this.uri.endsWith('reprise-a-terminer')) mockDir = undefined;
    });
    expect(await run()).toMatchObject({ kind: 'show', state: { step: 'done' } });
    expect(env.deletes).toBe(0);
    expect(existsSync(env.file)).toBe(true);
    expect(markerAtOpen).toEqual([false]);
  });
});

describe('EX-22 kila.db présente (ticket 111c, décision du porteur du 2026-12-04)', () => {
  it('annoncée « remplacées », jamais ouverte avant la confirmation', async () => {
    await writeKila();
    await mount();
    const { steps, replaces } = recording(true);
    const decide = async () => {
      expect(markerAtOpen).toEqual([]);
      return true;
    };
    await run({ ...steps, decide });
    expect(replaces()).toBe(true);
    expect(markerAtOpen).toEqual([false]);
  });

  it('présence inconnue : annoncée « remplacées » par prudence', async () => {
    await mount();
    mockDir = undefined;
    const { steps, replaces } = recording(false);
    await run(steps);
    expect(replaces()).toBe(true);
  });

  it('mise de côté en échec après la restauration : données publiées, presence.db en place', async () => {
    await writeKila();
    const sha = legacy.sha('presence.db');
    const hook = await mount();
    jest.spyOn(fs.File.prototype, 'move').mockImplementation(() => {
      throw new Error('panne fictive');
    });
    await run();
    expect(hook.result.current.status).toBe('ready');
    expect(legacy.sha('presence.db')).toBe(sha);
    expect(existsSync(legacy.at('presence-illisible.db'))).toBe(false);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESTORE_ASIDE_FAILED']);
  });
});
