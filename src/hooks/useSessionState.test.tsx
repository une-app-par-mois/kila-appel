import { act, renderHook, waitFor } from '@testing-library/react-native';
import { DataError } from '@/data/errors';
import { onDataChanged } from '@/hooks/dataChanged';
import { useSessionState } from '@/hooks/useSessionState';

// Ticket 054a : la base et le dépôt sont simulés ; le dépôt est testé sur node:sqlite.
const mockDb = { fake: true };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const mockRepo = {
  get: jest.fn(),
  prepare: jest.fn(),
  cancel: jest.fn(),
  unschedule: jest.fn(),
  restore: jest.fn(),
};
const mockFactory = jest.fn((_db: unknown, _now: unknown) => mockRepo);
jest.mock('@/data/sessionStatesRepo', () => ({
  sessionStatesRepo: (db: unknown, now: unknown) => mockFactory(db, now),
}));

const SLOT = 4;
const DATE = '2026-12-02';
const statuses = [{ memberId: 1, status: 'present' as const }];

describe('useSessionState (ticket 054a, F-13)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Horloge fictive : heure locale de l'appareil (toIsoDate, toLocalTime).
    jest.useFakeTimers({
      now: new Date(2026, 11, 1, 23, 0),
      doNotFake: ['setTimeout', 'nextTick', 'setImmediate', 'queueMicrotask'],
    });
    mockRepo.get.mockResolvedValue({ state: null, statuses: [] });
    // Ticket 111o : la préparation rend si elle en remplace une autre.
    mockRepo.prepare.mockResolvedValue({ replaced: false });
  });

  afterEach(() => jest.useRealTimers());

  it('EX-36 EX-38 lit l’état de la séance (créneau, date)', async () => {
    const { result } = await renderHook(() => useSessionState(SLOT, DATE));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session).toEqual({ state: null, statuses: [] });
    expect(mockRepo.get).toHaveBeenCalledWith(SLOT, DATE);
  });

  it('EX-28 notifyDataChanged après chaque écriture réussie (les relances se recalculent)', async () => {
    const changed = jest.fn();
    const stop = onDataChanged(changed);
    const { result } = await renderHook(() => useSessionState(SLOT, DATE));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    changed.mockClear();
    await act(async () => {
      await result.current.prepare(statuses);
      await result.current.cancel();
      await result.current.unschedule();
      await result.current.restore();
    });
    expect(mockRepo.prepare).toHaveBeenCalledWith(SLOT, DATE, statuses);
    for (const action of [mockRepo.cancel, mockRepo.unschedule, mockRepo.restore])
      expect(action).toHaveBeenCalledWith(SLOT, DATE);
    expect(changed).toHaveBeenCalledTimes(4);
    stop();
  });

  it('CONV-11 EX-36 l’heure passée au dépôt est celle de l’action, même sans nouveau rendu', async () => {
    const { result } = await renderHook(() => useSessionState(SLOT, DATE));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    jest.setSystemTime(new Date(2026, 11, 2, 17, 29));
    await act(async () => {
      await result.current.prepare(statuses);
    });
    expect(mockFactory).toHaveBeenLastCalledWith(mockDb, { date: '2026-12-02', time: '17:29' });
    expect(mockRepo.get).toHaveBeenCalledTimes(2); // Relu après l'écriture seulement.
  });

  it('EX-36 EX-38 un refus remonte à l’écran, sans notifyDataChanged', async () => {
    mockRepo.cancel.mockRejectedValue(new DataError('ALREADY_RECORDED'));
    const changed = jest.fn();
    const { result } = await renderHook(() => useSessionState(SLOT, DATE));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    const stop = onDataChanged(changed);
    await expect(result.current.cancel()).rejects.toMatchObject({ code: 'ALREADY_RECORDED' });
    expect(changed).not.toHaveBeenCalled();
    stop();
  });

  it('lecture en échec : signalée, journal sans donnée (ABS-04)', async () => {
    mockRepo.get.mockRejectedValue(new Error('Alix Exemple'));
    const { result } = await renderHook(() => useSessionState(SLOT, DATE));
    await waitFor(() => expect(result.current.loadFailed).toBe(true));
    expect(log).toHaveBeenCalledWith('SESSION_STATE_LOAD_FAILED', { slotId: SLOT });
  });
});
