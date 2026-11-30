import { act, renderHook, waitFor } from '@testing-library/react-native';
import { loadMissingRollCalls, useProposedSession, useRoster } from '@/hooks/useRollCall';

// La base et les dépôts sont simulés : les dépôts sont testés sur node:sqlite.
const mockDb = { fake: true };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const mockEnrollments = { listByGroup: jest.fn() };
const mockSeasons = { getActive: jest.fn() };
const mockSlots = { listBySeason: jest.fn() };
const mockGroups = { listBySeason: jest.fn() };
const mockSessions = { isRecorded: jest.fn(), reminderSessions: jest.fn() };
jest.mock('@/data/enrollmentsRepo', () => ({ enrollmentsRepo: () => mockEnrollments }));
jest.mock('@/data/seasonsRepo', () => ({ seasonsRepo: () => mockSeasons }));
jest.mock('@/data/slotsRepo', () => ({ slotsRepo: () => mockSlots }));
jest.mock('@/data/groupsRepo', () => ({ groupsRepo: () => mockGroups }));
jest.mock('@/data/sessionsRepo', () => ({ sessionsRepo: () => mockSessions }));

const season = { id: 1, startDate: '2026-09-01', endDate: '2027-07-31' };
// Mercredi 17:30, 90 min, depuis le début de la saison.
const slot = {
  id: 3,
  seasonId: 1,
  weekday: 3,
  startTime: '17:30',
  durationMin: 90,
  place: 'Gymnase',
  name: null,
  scheduleFrom: '2026-09-01',
  groups: [{ id: 2, name: 'Poussins' }],
};

const member = (memberId: number, lastName: string, firstName: string) => ({
  enrollmentId: memberId,
  memberId,
  firstName,
  lastName,
  startDate: '2026-09-01',
  endDate: null,
});
/** Ligne de la liste : le membre et les groupes appelés où il est inscrit. */
const shown = (memberId: number, lastName: string, firstName: string, groupIds: number[]) => ({
  memberId,
  firstName,
  lastName,
  groupIds,
});

// EX-15 enregistrer : useRollCallRecord.test.tsx (ticket 054c).
describe('useRoster, useProposedSession (EX-09, EX-15)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSessions.reminderSessions.mockResolvedValue([]);
  });

  it('EX-09 liste de l’appel : inscrits au groupe à la date de la séance', async () => {
    mockEnrollments.listByGroup.mockResolvedValue([member(1, 'Exemple', 'Alix')]);
    const { result } = await renderHook(() => useRoster([2], '2026-12-02'));
    await waitFor(() => expect(result.current.roster).toEqual([shown(1, 'Exemple', 'Alix', [2])]));
    expect(result.current.loaded).toBe(true);
    expect(mockEnrollments.listByGroup).toHaveBeenCalledWith(2, '2026-12-02');
  });

  it('EX-09 RM-03 liste de deux groupes appelés : fusionnée, membre commun une fois, triée, sans boucle', async () => {
    const lists: Record<number, unknown[]> = {
      2: [member(1, 'Exemple', 'Alix'), member(3, 'Fictif', 'Sam')],
      4: [member(7, 'Essai', 'Lou'), { ...member(1, 'Exemple', 'Alix'), enrollmentId: 99 }],
    };
    mockEnrollments.listByGroup.mockImplementation(async (id: number) => lists[id]);
    const { result, rerender } = await renderHook(
      ({ ids }: { ids: number[] }) => useRoster(ids, '2026-12-02'),
      { initialProps: { ids: [2, 4] } },
    );
    await waitFor(() => expect(result.current.loaded).toBe(true));
    // Une nouvelle liste des mêmes groupes ne relance pas la lecture (clé texte).
    await rerender({ ids: [2, 4] });
    // Alix, inscrite aux deux groupes, une seule fois.
    expect(result.current.roster).toEqual([
      shown(7, 'Essai', 'Lou', [4]),
      shown(1, 'Exemple', 'Alix', [2, 4]),
      shown(3, 'Fictif', 'Sam', [2]),
    ]);
    expect(mockEnrollments.listByGroup.mock.calls).toEqual([
      [2, '2026-12-02'],
      [4, '2026-12-02'],
    ]);
  });

  it('EX-09 RM-03 un groupe qui sort du même appel : liste gardée sans ses seuls membres, jamais un appel voisin', async () => {
    const lists: Record<number, unknown[]> = {
      2: [member(1, 'Exemple', 'Alix')],
      4: [member(7, 'Essai', 'Lou'), member(1, 'Exemple', 'Alix')],
    };
    mockEnrollments.listByGroup.mockImplementation(async (id: number) => lists[id]);
    const { result, rerender } = await renderHook(
      ({ ids, call }: { ids: number[]; call: string }) => useRoster(ids, '2026-12-02', call),
      { initialProps: { ids: [2, 4], call: 'X' } },
    );
    await waitFor(() => expect(result.current.roster).toHaveLength(2));
    // Relectures retenues : seule la liste déjà lue peut s'afficher.
    mockEnrollments.listByGroup.mockReturnValue(new Promise(() => {}));
    await rerender({ ids: [2], call: 'X' });
    expect(result.current.roster).toEqual([shown(1, 'Exemple', 'Alix', [2, 4])]);
    await rerender({ ids: [2], call: 'Y' });
    expect(result.current.roster).toBeNull();
    expect(result.current.loaded).toBe(false);
  });

  it('EX-09 un groupe qui entre (accueil) ou une lecture en échec : liste en chargement, jamais l’ancienne', async () => {
    let answer: (rows: unknown[]) => void = () => {};
    // Groupe 4 : lecture retenue jusqu'à `answer`.
    mockEnrollments.listByGroup.mockImplementation((id: number) =>
      id === 2
        ? Promise.resolve([member(1, 'Exemple', 'Alix')])
        : new Promise((resolve) => {
            answer = resolve;
          }),
    );
    const { result, rerender } = await renderHook(
      ({ ids }: { ids: number[] }) => useRoster(ids, '2026-12-02', 'X'),
      { initialProps: { ids: [2] } },
    );
    await waitFor(() => expect(result.current.roster).toHaveLength(1));
    await rerender({ ids: [2, 4] });
    expect(result.current).toMatchObject({ roster: null, loaded: false });
    await act(async () => answer([member(7, 'Essai', 'Lou')]));
    await waitFor(() => expect(result.current.roster).toHaveLength(2));
    mockEnrollments.listByGroup.mockRejectedValue(new Error('base'));
    await rerender({ ids: [4] });
    await waitFor(() => expect(result.current.loadFailed).toBe(true));
    expect(result.current.roster).toBeNull();
  });

  it('liste de l’appel en échec : signalée, journal sans donnée (ABS-04)', async () => {
    mockEnrollments.listByGroup.mockRejectedValue(new Error('Alix Exemple'));
    const { result } = await renderHook(() => useRoster([2, 4], '2026-12-02'));
    await waitFor(() => expect(result.current.loadFailed).toBe(true));
    expect(log).toHaveBeenCalledWith('ROSTER_LOAD_FAILED', { groupId: 2, groupCount: 2 });
  });

  it('EX-09 séance proposée : le créneau en cours, avec son groupe et son lieu', async () => {
    mockSeasons.getActive.mockResolvedValue(season);
    mockSlots.listBySeason.mockResolvedValue([slot]);
    mockGroups.listBySeason.mockResolvedValue([{ id: 2 }]);
    mockSessions.isRecorded.mockResolvedValue(false);
    const now = { date: '2026-12-02', time: '18:00' };
    const { result } = await renderHook(() => useProposedSession(now));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session).toEqual({
      slot,
      group: { id: 2, name: 'Poussins' },
      groups: [{ id: 2, name: 'Poussins' }],
      date: '2026-12-02',
      startTime: '17:30',
      recorded: false,
    });
    expect(mockSessions.reminderSessions).toHaveBeenCalledWith(1);
  });

  it('EX-09 RM-03 séance proposée d’un créneau commun : tous ses groupes actifs (compte de l’accueil)', async () => {
    const shared = {
      ...slot,
      groups: [
        { id: 4, name: 'Aînés' },
        { id: 5, name: 'Benjamins' },
        { id: 2, name: 'Poussins' },
      ],
    };
    mockSeasons.getActive.mockResolvedValue(season);
    mockSlots.listBySeason.mockResolvedValue([shared]);
    mockGroups.listBySeason.mockResolvedValue([{ id: 2 }, { id: 4 }]);
    const { result } = await renderHook(() =>
      useProposedSession({ date: '2026-12-02', time: '18:00' }),
    );
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session).toMatchObject({
      group: { id: 4, name: 'Aînés' },
      groups: [
        { id: 4, name: 'Aînés' },
        { id: 2, name: 'Poussins' },
      ],
    });
  });

  it('EX-36, EX-38 séances avec leur état : préparée due, annulée retirée', async () => {
    mockSeasons.getActive.mockResolvedValue(season);
    mockSlots.listBySeason.mockResolvedValue([slot]);
    mockGroups.listBySeason.mockResolvedValue([{ id: 2, name: 'Poussins' }]);
    mockSessions.reminderSessions.mockResolvedValue([
      { slotId: 3, date: '2026-11-18', state: 'cancelled' },
      { slotId: 3, date: '2026-11-25', state: 'prepared' },
      { slotId: 3, date: '2026-12-02', state: 'prepared' },
    ]);
    const now = { date: '2026-12-02', time: '18:00' };
    const { result } = await renderHook(() => useProposedSession(now));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    // 054b : comme l'écran d'appel (isRecorded), seule une séance enregistrée compte comme appel
    // fait ; une séance préparée s'ouvre pour être reprise (EX-36).
    expect(result.current.session?.recorded).toBe(false);
    expect(mockSessions.isRecorded).not.toHaveBeenCalled();
    const missing = await loadMissingRollCalls(mockDb as never, now, { keepShown: true });
    const dates = missing.map((m) => m.date);
    expect(dates).toContain('2026-11-25');
    expect(dates).not.toContain('2026-11-18');
    mockSessions.reminderSessions.mockResolvedValue([
      { slotId: 3, date: '2026-12-02', state: 'recorded' },
    ]);
    const { result: done } = await renderHook(() => useProposedSession(now));
    await waitFor(() => expect(done.current.loaded).toBe(true));
    expect(done.current.session?.recorded).toBe(true);
  });

  it('EX-09 un créneau dont le groupe est archivé n’est pas proposé (l’enregistrement le refuserait)', async () => {
    mockSeasons.getActive.mockResolvedValue(season);
    mockSlots.listBySeason.mockResolvedValue([slot]);
    mockGroups.listBySeason.mockResolvedValue([]);
    const now = { date: '2026-12-02', time: '18:00' };
    const { result } = await renderHook(() => useProposedSession(now));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session).toBeNull();
  });

  it('liste de l’appel sans groupe choisi : rien à charger, pas d’attente sans fin', async () => {
    const { result } = await renderHook(() => useRoster(null, '2026-12-02'));
    expect(result.current.roster).toBeNull();
    expect(result.current.loaded).toBe(false);
    expect(mockEnrollments.listByGroup).not.toHaveBeenCalled();
  });

  it('EX-09 liste de l’appel sans aucun groupe appelé : rien à charger', async () => {
    const { result } = await renderHook(() => useRoster([], '2026-12-02'));
    expect(result.current.roster).toBeNull();
    expect(mockEnrollments.listByGroup).not.toHaveBeenCalled();
  });

  it('EX-09 sans saison active ni créneau : aucune séance proposée', async () => {
    mockSeasons.getActive.mockResolvedValue(null);
    const now = { date: '2026-12-02', time: '18:00' };
    const { result } = await renderHook(() => useProposedSession(now));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session).toBeNull();
    expect(mockSlots.listBySeason).not.toHaveBeenCalled();
  });

  it('EX-17 appel manquant qui nomme les deux groupes actifs du créneau (ticket 051)', async () => {
    const shared = {
      ...slot,
      groups: [
        { id: 4, name: 'Aînés' },
        { id: 5, name: 'Benjamins' },
        { id: 2, name: 'Poussins' },
      ],
    };
    mockSeasons.getActive.mockResolvedValue(season);
    mockSlots.listBySeason.mockResolvedValue([shared]);
    // Benjamins archivé : absent de la liste des groupes actifs.
    mockGroups.listBySeason.mockResolvedValue([{ id: 2 }, { id: 4 }]);
    const now = { date: '2026-11-26', time: '10:00' };
    const [last] = await loadMissingRollCalls(mockDb as never, now, { keepShown: true });
    expect(last).toEqual({
      slotId: 3,
      date: '2026-11-25',
      startTime: '17:30',
      groupId: 4,
      groupIds: [4, 2],
      groupName: 'Aînés et Poussins',
    });
  });
});
