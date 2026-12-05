// EX-15 : enregistrer un appel depuis le hook (sorti de useRollCall.test.tsx, ticket 054c). F-13 Q3 :
// la date et l'heure passées au dépôt sont celles de l'appui, lues une fois (CONV-11).
import { act, renderHook } from '@testing-library/react-native';
import { onDataChanged } from '@/hooks/dataChanged';
import { useRollCall } from '@/hooks/useRollCall';

// La base et le dépôt sont simulés : l'enregistrement est testé sur node:sqlite.
const mockDb = { fake: true };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
const mockSessions = { recordCall: jest.fn(), sessionState: jest.fn() };
const mockSessionsRepo = jest.fn((_db: unknown, _today: string) => mockSessions);
jest.mock('@/data/sessionsRepo', () => ({
  sessionsRepo: (db: unknown, today: string) => mockSessionsRepo(db, today),
}));

const call = {
  slotId: 3,
  groupIds: [2],
  date: '2026-12-02',
  startTime: '17:30',
  statuses: [],
  comment: null,
};

describe('useRollCall : enregistrer (EX-15, F-13)', () => {
  // Abonnement aux changements de données, toujours retiré, même si le test échoue.
  let stop = () => {};
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => {
    stop();
    stop = () => {};
    jest.useRealTimers();
  });

  it('EX-15 enregistrer prévient les écrans ouverts ; état de la séance lu dans le dépôt', async () => {
    jest.setSystemTime(new Date(2026, 11, 2, 18, 0));
    mockSessions.recordCall.mockResolvedValue({ id: 9, resumedPrepared: false });
    mockSessions.sessionState.mockResolvedValue('cancelled');
    const changed = jest.fn();
    stop = onDataChanged(changed);
    const { result } = await renderHook(() => useRollCall());
    let id = 0;
    await act(async () => {
      id = await result.current.record(call);
    });
    expect(id).toBe(9);
    expect(mockSessions.recordCall).toHaveBeenCalledWith(call, '18:00');
    expect(changed).toHaveBeenCalled();
    expect(await result.current.sessionState(3, '2026-12-02')).toBe('cancelled');
  });

  it('F-13 Q3 CONV-11 l’heure passée est celle de l’appui, pas celle de l’ouverture de l’écran', async () => {
    jest.setSystemTime(new Date(2026, 11, 2, 17, 0));
    mockSessions.recordCall.mockResolvedValue({ id: 1, resumedPrepared: false });
    const { result } = await renderHook(() => useRollCall());
    // L'horloge avance pendant que l'écran est ouvert : 17:31, puis après minuit.
    jest.setSystemTime(new Date(2026, 11, 2, 17, 31));
    await act(async () => {
      await result.current.record(call);
    });
    expect(mockSessionsRepo).toHaveBeenLastCalledWith(mockDb, '2026-12-02');
    expect(mockSessions.recordCall).toHaveBeenLastCalledWith(call, '17:31');
    jest.setSystemTime(new Date(2026, 11, 3, 0, 5));
    await act(async () => {
      await result.current.record(call);
    });
    expect(mockSessionsRepo).toHaveBeenLastCalledWith(mockDb, '2026-12-03');
    expect(mockSessions.recordCall).toHaveBeenLastCalledWith(call, '00:05');
  });

  it('F-13 Q3 un refus du dépôt remonte tel quel et ne prévient aucun écran', async () => {
    jest.setSystemTime(new Date(2026, 11, 2, 17, 0));
    const refusal = Object.assign(new Error('SESSION_NOT_STARTED'), {
      code: 'SESSION_NOT_STARTED',
    });
    mockSessions.recordCall.mockRejectedValue(refusal);
    const changed = jest.fn();
    stop = onDataChanged(changed);
    const { result } = await renderHook(() => useRollCall());
    await act(async () => {
      await expect(result.current.record(call)).rejects.toBe(refusal);
    });
    expect(changed).not.toHaveBeenCalled();
  });
});
