// Ticket 110b, EX-44, EX-22 (zone sensible) : la reprise des données de l'ancienne version passe
// avant toute ouverture de `kila.db`. Un seul appel à la fois (décision du porteur du 2026-12-04) ;
// l'issue est transmise avec l'état `ready` (111b). Bases `presence` fictives (SEC-13).

import { existsSync } from 'node:fs';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import {
  at,
  legacyDir,
  nodeLegacyFiles,
  recordingOpener,
  stopper,
  TODAY,
} from '@/__fixtures__/legacyFiles';
import RootLayout from '@/app/_layout';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { type UpgradeResult, upgradePresence } from '@/data/legacy/presenceUpgrade';
import { DATABASE_DAMAGED } from '@/data/open';
import {
  replaceDamagedDatabase,
  resetDatabase,
  resetDatabaseForTests,
  retryDatabase,
  retryUpgrade,
  useDatabaseState,
} from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoDb', () => ({ openExpoDb: jest.fn(), deleteAppDatabase: jest.fn() }));
jest.mock('@/data/expoFiles', () => ({
  expoStorage: () => ({ clear: async () => undefined }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
}));
jest.mock('@/data/open', () => ({
  ...jest.requireActual('@/data/open'),
  openAppDatabase: jest.fn(),
}));
const { openAppDatabase } = jest.requireMock('@/data/open') as { openAppDatabase: jest.Mock };
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { deleteAppDatabase } = jest.requireMock('@/data/expoDb') as { deleteAppDatabase: jest.Mock };
// Imitation globale de jest.setup.js : la reprise par défaut rend `none`.
const { expoUpgradePresence } = jest.requireMock('@/data/legacy/expoLegacyFiles') as {
  expoUpgradePresence: jest.Mock;
};

// Route de la pile, pour vérifier qu'elle n'est pas montée.
const Pile = () => <Text>pile fictive</Text>;
const fakeDb = { query: jest.fn() } as unknown as Db;
const open = async () => fakeDb;
const summary = {
  counts: { seasons: 1, groups: 1, members: 2, sessions: 0, attendances: 0, settings: 0 },
  corrections: { date: 0, fin: 0, invisible: 0 },
  settings: { corrections: 0, unreadable: false },
} as unknown as Extract<UpgradeResult, { summary: unknown }>['summary'];
const gate = () => {
  let release: (result: UpgradeResult) => void = () => undefined;
  const wait = new Promise<UpgradeResult>((resolve) => (release = resolve));
  return { wait, release: (result: UpgradeResult) => release(result) };
};

beforeEach(() => {
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  log.mockClear();
  openAppDatabase.mockReset();
  openAppDatabase.mockResolvedValue(fakeDb);
  deleteAppDatabase.mockReset();
  expoUpgradePresence.mockClear();
});

describe('EX-44 reprise avant l’ouverture de kila.db (ticket 110b)', () => {
  it('aucune ouverture avant la fin de la reprise', async () => {
    const upgrade = gate();
    const state = await renderHook(() => useDatabaseState(open, () => upgrade.wait));
    await waitFor(() => expect(state.result.current).toEqual({ status: 'upgrading' }));
    expect(openAppDatabase).not.toHaveBeenCalled();
    await act(async () => upgrade.release({ status: 'none' }));
    expect(state.result.current).toEqual({
      status: 'ready',
      db: fakeDb,
      upgrade: { status: 'none' },
    });
    expect(openAppDatabase).toHaveBeenCalledTimes(1);
  });

  it('`failed` : état upgradeFailed avec la cause, sans aucune ouverture', async () => {
    const upgrade = async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'space' });
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() =>
      expect(state.result.current).toEqual({ status: 'upgradeFailed', cause: 'space' }),
    );
    expect(openAppDatabase).not.toHaveBeenCalled();
  });

  it.each<UpgradeResult>([
    { status: 'none' },
    { status: 'kept' },
    { status: 'done', summary },
    { status: 'empty', summary },
    { status: 'resumed', summary },
  ])('issue %j : kila.db ouverte, issue transmise avec `ready`', async (result) => {
    const state = await renderHook(() => useDatabaseState(open, async () => result));
    await waitFor(() =>
      expect(state.result.current).toEqual({ status: 'ready', db: fakeDb, upgrade: result }),
    );
    expect(openAppDatabase).toHaveBeenCalledTimes(1);
  });

  it('par défaut, la reprise d’expo (expoUpgradePresence)', async () => {
    const state = await renderHook(() => useDatabaseState(open));
    await waitFor(() => expect(state.result.current.status).toBe('ready'));
    expect(expoUpgradePresence).toHaveBeenCalledTimes(1);
  });
});

describe('EX-44 un seul appel à la reprise à la fois (ticket 110b)', () => {
  it('double démarrage (double effet de React, deux montages) : un seul appel', async () => {
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    const first = await renderHook(() => useDatabaseState(open, upgrade));
    await first.unmount();
    const second = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() => expect(second.result.current.status).toBe('ready'));
    expect(upgrade).toHaveBeenCalledTimes(1);
  });

  it('retryUpgrade relance une fois, même appelé plusieurs fois', async () => {
    const upgrade = jest.fn(
      async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'invalid' }),
    );
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() => expect(state.result.current.status).toBe('upgradeFailed'));
    const again = gate();
    upgrade.mockImplementationOnce(() => again.wait);
    await act(async () => {
      retryUpgrade();
      retryUpgrade();
      retryUpgrade();
    });
    expect(state.result.current).toEqual({ status: 'upgrading' });
    await act(async () => again.release({ status: 'resumed', summary }));
    expect(upgrade).toHaveBeenCalledTimes(2);
    expect(state.result.current).toEqual({
      status: 'ready',
      db: fakeDb,
      upgrade: { status: 'resumed', summary },
    });
  });

  it('retryUpgrade hors de upgradeFailed : rien', async () => {
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() => expect(state.result.current.status).toBe('ready'));
    await act(async () => retryUpgrade());
    expect(upgrade).toHaveBeenCalledTimes(1);
    expect(openAppDatabase).toHaveBeenCalledTimes(1);
  });

  it.each(['upgrading', 'upgradeFailed'])(
    'en %s : retryDatabase, resetDatabase et replaceDamagedDatabase sans effet',
    async (status) => {
      const upgrade = gate();
      const state = await renderHook(() => useDatabaseState(open, () => upgrade.wait));
      if (status === 'upgradeFailed')
        await act(async () => upgrade.release({ status: 'failed', cause: 'invalid' }));
      await waitFor(() => expect(state.result.current.status).toBe(status));
      const fill = jest.fn();
      await act(async () => {
        retryDatabase();
        await resetDatabase();
        await expect(replaceDamagedDatabase(fill)).resolves.toBe('ignored');
      });
      expect(state.result.current.status).toBe(status);
      expect(openAppDatabase).not.toHaveBeenCalled();
      expect(deleteAppDatabase).not.toHaveBeenCalled();
      expect(fill).not.toHaveBeenCalled();
    },
  );

  it('un échec d’ouverture après la reprise garde l’issue pour « Réessayer »', async () => {
    openAppDatabase.mockRejectedValueOnce(new Error(DATABASE_DAMAGED));
    const state = await renderHook(() => useDatabaseState(open, async () => ({ status: 'kept' })));
    await waitFor(() => expect(state.result.current.status).toBe('failed'));
    await act(async () => retryDatabase());
    expect(state.result.current).toEqual({
      status: 'ready',
      db: fakeDb,
      upgrade: { status: 'kept' },
    });
  });
});

describe('EX-44 avec la vraie reprise sur node:fs (ticket 110b)', () => {
  let env: ReturnType<typeof legacyDir>;
  beforeEach(() => {
    env = legacyDir();
  });
  afterEach(() => env.remove());
  const real = (intercept?: Parameters<typeof nodeLegacyFiles>[0]) => () =>
    upgradePresence({
      files: nodeLegacyFiles(intercept),
      openDb: recordingOpener([]),
      dir: env.dir,
      settingsPath: env.settingsPath,
      today: TODAY,
    });

  it('kila.db reste absente jusqu’au renommage de kila-import.db, et rien ne l’ouvre avant', async () => {
    const { reached, stop } = stopper();
    const upgrade = real({ intercept: at('move', 'kila-import.db', stop, 'kila.db') });
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await act(async () => reached);
    expect(existsSync(env.at('kila.db'))).toBe(false);
    expect(env.list()).toContain('reprise-a-terminer');
    expect(state.result.current).toEqual({ status: 'upgrading' });
    expect(openAppDatabase).not.toHaveBeenCalled();
  });

  it('reprise finie : kila.db en place avant l’ouverture, issue `done`', async () => {
    const seen: boolean[] = [];
    openAppDatabase.mockImplementation(async () => {
      seen.push(existsSync(env.at('kila.db')) && !existsSync(env.at('presence.db')));
      return fakeDb;
    });
    const state = await renderHook(() => useDatabaseState(open, real()));
    await waitFor(() => expect(state.result.current.status).toBe('ready'));
    expect(seen).toEqual([true]);
    expect(state.result.current).toMatchObject({ upgrade: { status: 'done' } });
  });
});

describe('EX-44 reprise qui lève (ticket 110b, revue de sécurité F1)', () => {
  const thrown = (): Promise<UpgradeResult> => {
    throw new Error('panne fictive');
  };
  it.each([
    ['rejette', async (): Promise<UpgradeResult> => Promise.reject(new Error('panne fictive'))],
    ['lève de façon synchrone', thrown],
  ])('une reprise qui %s : upgradeFailed/invalid, un code, rien d’ouvert', async (_, upgrade) => {
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() =>
      expect(state.result.current).toEqual({ status: 'upgradeFailed', cause: 'invalid' }),
    );
    expect(log.mock.calls).toEqual([['LEGACY_UPGRADE_THREW']]);
    expect(openAppDatabase).not.toHaveBeenCalled();
  });
});

describe('EX-44 layout racine pendant la reprise (ticket 110b, revue F7)', () => {
  const mount = () => renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
  const neutral = () => {
    expect(screen.getByTestId('startup')).toBeTruthy();
    expect(screen.queryByText(labels.recovery.title)).toBeNull();
    expect(screen.queryByText('pile fictive')).toBeNull();
  };

  it('pendant `upgrading`, puis après `failed` : vue neutre, ni récupération ni pile', async () => {
    const upgrade = gate();
    expoUpgradePresence.mockImplementationOnce(() => upgrade.wait);
    await mount();
    await act(async () => undefined);
    neutral();
    await act(async () => upgrade.release({ status: 'failed', cause: 'space' }));
    neutral();
    expect(openAppDatabase).not.toHaveBeenCalled();
  });
});
