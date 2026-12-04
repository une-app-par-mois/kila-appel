// Ticket 111h, EX-22, EX-44 (zone sensible) : états de la reprise vus par les écrans. « Reprise en
// cours » seulement si une ancienne base existe ; « Commencer sans les anciennes données » met
// l'ancienne base de côté puis ouvre `kila.db` ; base abîmée juste après la reprise : la copie de
// secours est mise de côté avant « Repartir de zéro » (décision du porteur du 2026-12-04).
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { Db } from '@/data/db';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { DATABASE_DAMAGED } from '@/data/open';
import {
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

describe('EX-22 base abîmée juste après la reprise (ticket 111h)', () => {
  const damagedAfter = async (result: UpgradeResult) => {
    openAppDatabase.mockRejectedValueOnce(new Error(DATABASE_DAMAGED));
    const state = await renderHook(() => useDatabaseState(open, async () => result));
    await waitFor(() => expect(state.result.current.status).toBe('failed'));
    return state;
  };

  it.each<UpgradeResult>([
    { status: 'done', summary },
    { status: 'empty', summary },
    { status: 'resumed', summary },
  ])('issue %j : copie de secours mise de côté avant l’effacement', async (result) => {
    const order: string[] = [];
    legacy.expoSetAsideSafety.mockImplementation(async () => order.push('secours') && 'done');
    deleteAppDatabase.mockImplementation(async () => order.push('effacement'));
    const state = await damagedAfter(result);
    await act(async () => resetDatabase());
    expect(order).toEqual(['secours', 'effacement']);
    expect(state.result.current).toEqual({ status: 'ready', db: fakeDb });
  });

  it.each<UpgradeResult>([{ status: 'none' }, { status: 'kept' }])(
    'issue %j : aucune mise de côté',
    async (result) => {
      await damagedAfter(result);
      await act(async () => resetDatabase());
      expect(legacy.expoSetAsideSafety).not.toHaveBeenCalled();
      expect(deleteAppDatabase).toHaveBeenCalledTimes(1);
    },
  );

  it('mise de côté en échec : rien n’est effacé, message d’échec de l’effacement', async () => {
    legacy.expoSetAsideSafety.mockRejectedValue(new Error('panne'));
    const state = await damagedAfter({ status: 'done', summary });
    await act(async () => resetDatabase());
    expect(deleteAppDatabase).not.toHaveBeenCalled();
    expect(state.result.current).toMatchObject({ status: 'failed', resetFailed: true });
  });

  it('`kept` (cible déjà là) : l’effacement a lieu, la copie reste en place', async () => {
    legacy.expoSetAsideSafety.mockResolvedValue('kept');
    await damagedAfter({ status: 'done', summary });
    await act(async () => resetDatabase());
    expect(deleteAppDatabase).toHaveBeenCalledTimes(1);
  });
});
