// Ticket 111h, EX-22, EX-44 (zone sensible) : états de la reprise vus par les écrans. « Reprise en
// cours » seulement si une ancienne base existe ; « Commencer sans les anciennes données » met
// l'ancienne base de côté puis ouvre `kila.db`. Ticket 111l : avant tout effacement de `kila.db`
// (« Repartir de zéro », restauration depuis l'écran de récupération), à chaque passage, la copie de
// secours est mise de côté, ou effacée si une base l'est déjà (décision du porteur du 2026-12-04).
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { Db } from '@/data/db';
import { LegacyEraseFailure } from '@/data/legacy/legacyErase';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { DATABASE_DAMAGED } from '@/data/open';
import {
  publishRestoredDatabase,
  replaceDamagedDatabase,
  resetDatabase,
  resetDatabaseForTests,
  retryUpgrade,
  startWithoutLegacy,
  useDatabaseState,
} from '@/hooks/useDatabase';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoDb', () => ({ openExpoDb: jest.fn(), deleteAppDatabase: jest.fn() }));
jest.mock('@/data/open', () => ({
  ...jest.requireActual('@/data/open'),
  openAppDatabase: jest.fn(),
}));
jest.mock('@/data/legacy/expoLegacyFiles', () => ({
  expoUpgradePresence: jest.fn(),
  expoLegacyPresent: jest.fn(),
  expoSetAsideLegacy: jest.fn(),
  expoSetAsideSafety: jest.fn(),
}));
jest.mock('@/data/legacy/expoSafetyErase', () => ({ expoEraseSafetyCopy: jest.fn() }));
const { expoEraseSafetyCopy: eraseCopy } = jest.requireMock('@/data/legacy/expoSafetyErase') as {
  expoEraseSafetyCopy: jest.Mock;
};
const { openAppDatabase } = jest.requireMock('@/data/open') as { openAppDatabase: jest.Mock };
const { deleteAppDatabase } = jest.requireMock('@/data/expoDb') as { deleteAppDatabase: jest.Mock };
const legacy = jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
  'expoLegacyPresent' | 'expoSetAsideLegacy' | 'expoSetAsideSafety',
  jest.Mock
>;

const fakeDb = { query: jest.fn() } as unknown as Db;
const open = async () => fakeDb;
const summary = {
  counts: { seasons: 1, groups: 1, members: 2, sessions: 0, attendances: 0, settings: 0 },
  corrections: { date: 0, fin: 0, invisible: 0 },
  settings: { corrections: 0, unreadable: false },
} as unknown as Extract<UpgradeResult, { summary: unknown }>['summary'];
const gate = <T,>() => {
  let release: (value: T) => void = () => undefined;
  const wait = new Promise<T>((resolve) => (release = resolve));
  return { wait, release: (value: T) => release(value) };
};
const failed = async (): Promise<UpgradeResult> => ({ status: 'failed', cause: 'invalid' });

beforeEach(() => {
  resetDatabaseForTests();
  openAppDatabase.mockReset();
  openAppDatabase.mockResolvedValue(fakeDb);
  deleteAppDatabase.mockReset();
  for (const fn of Object.values(legacy)) fn.mockReset();
  legacy.expoLegacyPresent.mockResolvedValue(true);
  legacy.expoSetAsideLegacy.mockResolvedValue('done');
  legacy.expoSetAsideSafety.mockResolvedValue('done');
  eraseCopy.mockReset();
  eraseCopy.mockResolvedValue('erased');
});

describe('EX-44 « Reprise en cours » seulement avec une ancienne base (ticket 111h)', () => {
  it('sans ancienne base : `opening` pendant la reprise, jamais `upgrading`', async () => {
    legacy.expoLegacyPresent.mockResolvedValue(false);
    const upgrade = gate<UpgradeResult>();
    const state = await renderHook(() => useDatabaseState(open, () => upgrade.wait));
    await act(async () => undefined);
    expect(state.result.current).toEqual({ status: 'opening' });
    await act(async () => upgrade.release({ status: 'none' }));
    expect(state.result.current).toMatchObject({ status: 'ready', upgrade: { status: 'none' } });
  });

  it('présence illisible (rejet) : vue neutre, la reprise a lieu quand même', async () => {
    legacy.expoLegacyPresent.mockRejectedValue(new Error('panne fictive'));
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() => expect(state.result.current.status).toBe('ready'));
    expect(upgrade).toHaveBeenCalledTimes(1);
  });

  it('« Réessayer » montre toujours `upgrading`, même sans ancienne base constatée', async () => {
    legacy.expoLegacyPresent.mockResolvedValue(false);
    const upgrade = jest.fn(failed);
    const state = await renderHook(() => useDatabaseState(open, upgrade));
    await waitFor(() => expect(state.result.current.status).toBe('upgradeFailed'));
    const again = gate<UpgradeResult>();
    upgrade.mockImplementationOnce(() => again.wait);
    await act(async () => retryUpgrade());
    expect(state.result.current).toEqual({ status: 'upgrading' });
    await act(async () => again.release({ status: 'none' }));
  });
});

describe('EX-22 « Commencer sans les anciennes données » (ticket 111h)', () => {
  it('choix en cours (`pending`), mise de côté une fois, puis kila.db ouverte sans issue', async () => {
    const aside = gate<string>();
    legacy.expoSetAsideLegacy.mockImplementation(() => aside.wait);
    const state = await renderHook(() => useDatabaseState(open, failed));
    await waitFor(() =>
      expect(state.result.current).toEqual({
        status: 'upgradeFailed',
        cause: 'invalid',
        pending: false,
      }),
    );
    await act(async () => {
      void startWithoutLegacy();
      void startWithoutLegacy();
      retryUpgrade();
    });
    expect(state.result.current).toEqual({
      status: 'upgradeFailed',
      cause: 'invalid',
      pending: true,
    });
    expect(openAppDatabase).not.toHaveBeenCalled();
    await act(async () => aside.release('done'));
    expect(legacy.expoSetAsideLegacy).toHaveBeenCalledTimes(1);
    expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
  });

  it.each(['kept', 'none', 'failed'])(
    'mise de côté `%s` (témoin disparu) : kila.db ouverte quand même',
    async (outcome) => {
      if (outcome === 'failed') legacy.expoSetAsideLegacy.mockRejectedValue(new Error('panne'));
      else legacy.expoSetAsideLegacy.mockResolvedValue(outcome);
      const state = await renderHook(() => useDatabaseState(open, failed));
      await waitFor(() => expect(state.result.current.status).toBe('upgradeFailed'));
      await act(async () => startWithoutLegacy());
      expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
    },
  );

  it('échec avant la disparition du témoin : kila.db jamais ouverte, choix de nouveau possible', async () => {
    legacy.expoSetAsideLegacy.mockResolvedValueOnce('failedBeforeMarker');
    const state = await renderHook(() => useDatabaseState(open, failed));
    await waitFor(() => expect(state.result.current.status).toBe('upgradeFailed'));
    await act(async () => startWithoutLegacy());
    expect(state.result.current).toEqual({
      status: 'upgradeFailed',
      cause: 'invalid',
      pending: false,
    });
    expect(openAppDatabase).not.toHaveBeenCalled();
    await act(async () => startWithoutLegacy());
    expect(legacy.expoSetAsideLegacy).toHaveBeenCalledTimes(2);
    expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
  });

  it('hors de l’échec de la reprise : rien', async () => {
    const state = await renderHook(() => useDatabaseState(open, async () => ({ status: 'none' })));
    await waitFor(() => expect(state.result.current.status).toBe('ready'));
    await act(async () => startWithoutLegacy());
    expect(legacy.expoSetAsideLegacy).not.toHaveBeenCalled();
    expect(openAppDatabase).toHaveBeenCalledTimes(1);
  });
});

describe('EX-22 copie de secours avant tout effacement de kila.db (tickets 111h, 111l)', () => {
  const damagedAfter = async (result: UpgradeResult = { status: 'none' }) => {
    openAppDatabase.mockRejectedValueOnce(new Error(DATABASE_DAMAGED));
    const state = await renderHook(() => useDatabaseState(open, async () => result));
    await waitFor(() => expect(state.result.current.status).toBe('failed'));
    return state;
  };
  /** Ordre des appels : mise de côté, effacement de la copie, effacement de `kila.db`. */
  const recordOrder = (aside: string) => {
    const order: string[] = [];
    legacy.expoSetAsideSafety.mockImplementation(async () => order.push('mise de côté') && aside);
    eraseCopy.mockImplementation(async () => order.push('copie effacée') && 'erased');
    deleteAppDatabase.mockImplementation(async () => order.push('kila.db effacée'));
    return order;
  };
  const replace = () => replaceDamagedDatabase(async () => undefined);

  it.each<UpgradeResult>([
    { status: 'none' },
    { status: 'kept' },
    { status: 'done', summary },
    { status: 'empty', summary },
    { status: 'resumed', summary },
  ])(
    '111l « Repartir de zéro », issue %j : copie mise de côté avant l’effacement',
    async (result) => {
      const order = recordOrder('done');
      const state = await damagedAfter(result);
      await act(async () => resetDatabase());
      expect(order).toEqual(['mise de côté', 'kila.db effacée']);
      expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
    },
  );

  it('111l aucune copie (`none`) : rien d’autre, kila.db effacée', async () => {
    const order = recordOrder('none');
    await damagedAfter();
    await act(async () => resetDatabase());
    expect(order).toEqual(['mise de côté', 'kila.db effacée']);
  });

  it('111l base déjà mise de côté (`kept`) : la copie, doublon, est effacée, puis kila.db', async () => {
    const order = recordOrder('kept');
    const state = await damagedAfter({ status: 'done', summary });
    await act(async () => resetDatabase());
    expect(order).toEqual(['mise de côté', 'copie effacée', 'kila.db effacée']);
    expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
  });

  it.each<[string, () => unknown]>([
    [
      'mise de côté en échec',
      () => legacy.expoSetAsideSafety.mockRejectedValue(new Error('panne')),
    ],
    ['effacement en échec', () => eraseCopy.mockRejectedValue(new LegacyEraseFailure(4))],
    ['effacement sauté (témoin)', () => eraseCopy.mockResolvedValue('skipped')],
  ])('111l %s : rien n’est effacé, message d’échec de l’effacement', async (_, fail) => {
    legacy.expoSetAsideSafety.mockResolvedValue('kept');
    fail();
    const state = await damagedAfter();
    await act(async () => resetDatabase());
    expect(deleteAppDatabase).not.toHaveBeenCalled();
    expect(state.result.current).toMatchObject({ status: 'failed', resetFailed: true });
  });

  it('111l à chaque passage : un nouvel essai refait la mise de côté', async () => {
    legacy.expoSetAsideSafety.mockRejectedValueOnce(new Error('panne'));
    const state = await damagedAfter();
    await act(async () => resetDatabase());
    await act(async () => resetDatabase());
    expect(legacy.expoSetAsideSafety).toHaveBeenCalledTimes(2);
    expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
  });

  it.each([
    ['done', ['mise de côté', 'kila.db effacée']],
    ['kept', ['mise de côté', 'copie effacée', 'kila.db effacée']],
  ])(
    '111l restauration depuis la récupération, `%s` : avant l’effacement, rien après',
    async (aside, expected) => {
      const order = recordOrder(aside);
      await damagedAfter();
      await act(async () => {
        await expect(replace()).resolves.toBe('filled');
        expect(publishRestoredDatabase()).toBe(true);
      });
      expect(order).toEqual(expected);
    },
  );

  it.each<[string, () => unknown]>([
    [
      'mise de côté en échec',
      () => legacy.expoSetAsideSafety.mockRejectedValue(new Error('panne')),
    ],
    ['effacement en échec', () => eraseCopy.mockRejectedValue(new LegacyEraseFailure(5))],
  ])(
    '111l restauration depuis la récupération, %s : `resetFailed`, rien d’effacé',
    async (_, fail) => {
      legacy.expoSetAsideSafety.mockResolvedValue('kept');
      fail();
      const fill = jest.fn();
      const state = await damagedAfter();
      await act(async () => {
        await expect(replaceDamagedDatabase(fill)).resolves.toBe('resetFailed');
      });
      expect(deleteAppDatabase).not.toHaveBeenCalled();
      expect(fill).not.toHaveBeenCalled();
      expect(state.result.current).toMatchObject({ status: 'failed', pending: false });
    },
  );
});
