// Ticket 111o (ABS-05, EX-44, ADR-010 point 8) : la suppression d'une séance, une correction qui
// change un statut, une préparation remplacée, une séance rétablie et l'appel d'une séance
// préparée effacent la copie de secours de l'ancienne version, après l'écriture réussie et le
// rechargement des écrans. Le commentaire seul, l'annulation, « non planifier », la première
// préparation, le premier appel, l'abandon d'un brouillon et une écriture en échec n'effacent
// rien. Dépôts et effacement imités (safetyCopyTriggers.test, 111g) ; valeurs des dépôts testées
// sur une vraie base dans sessionsErasingChanges.test.
import { act, renderHook } from '@testing-library/react-native';
import { onDataChanged } from '@/hooks/dataChanged';
import { useSessionDetail } from '@/hooks/useHistory';
import { useDraft, useRollCall } from '@/hooks/useRollCall';
import { useSessionState } from '@/hooks/useSessionState';

const mockDb = { fake: true };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const steps: string[] = [];
const mockTrigger = jest.fn();
jest.mock('@/hooks/useStartupCleanup', () => ({
  eraseSafetyCopyAfterBackup: async (db: unknown) => mockTrigger(db),
}));
const fns = <K extends string>(...names: K[]) =>
  Object.fromEntries(names.map((name) => [name, jest.fn()])) as Record<K, jest.Mock>;
const mockRepos = {
  sessions: fns('get', 'getClosed', 'correct', 'remove', 'recordCall', 'record'),
  states: fns('get', 'prepare', 'cancel', 'unschedule', 'restore'),
  drafts: fns('get', 'discard'),
};
jest.mock('@/data/sessionsRepo', () => ({ sessionsRepo: () => mockRepos.sessions }));
jest.mock('@/data/sessionStatesRepo', () => ({ sessionStatesRepo: () => mockRepos.states }));
jest.mock('@/data/draftsRepo', () => ({ draftsRepo: () => mockRepos.drafts }));

const NOW = { date: '2026-12-02', time: '18:00' };
const statuses = [{ memberId: 1, status: 'present' as const }];
const correction = { statuses, comment: null };
const call = {
  slotId: 3,
  groupIds: [2],
  date: '2026-12-02',
  startTime: '17:30',
  statuses,
  comment: null,
};

let stop: () => void = () => undefined;
beforeEach(() => {
  for (const r of Object.values(mockRepos))
    for (const f of Object.values<jest.Mock>(r)) f.mockReset().mockResolvedValue(undefined);
  mockRepos.sessions.get.mockResolvedValue(null);
  mockRepos.sessions.getClosed.mockResolvedValue(null);
  mockRepos.states.get.mockResolvedValue({ state: null, statuses: [] });
  mockRepos.drafts.get.mockResolvedValue(null);
  mockTrigger.mockReset().mockImplementation(() => steps.push('effacement'));
  steps.length = 0;
  stop = onDataChanged(() => steps.push('rechargement'));
});
afterEach(() => stop());

/** Lance l'action ; rend vrai si l'effacement est parti, après le rechargement des écrans. */
const triggered = async (action: () => Promise<unknown>, fails = false): Promise<boolean> => {
  steps.length = 0;
  mockTrigger.mockClear();
  let rejected = false;
  await act(async () => {
    await action().catch(() => {
      rejected = true;
    });
  });
  expect(rejected).toBe(fails);
  if (mockTrigger.mock.calls.length === 0) return false;
  expect(mockTrigger.mock.calls).toEqual([[mockDb]]);
  expect(steps.indexOf('rechargement')).toBeLessThan(steps.indexOf('effacement'));
  return true;
};

describe('Copie de secours effacée : séances et présences (111o)', () => {
  describe('historique (EX-18)', () => {
    const hook = async () => (await renderHook(() => useSessionDetail(7, NOW))).result;

    it('ABS-05 : supprimer une séance efface la copie', async () => {
      const result = await hook();
      expect(await triggered(() => result.current.remove())).toBe(true);
    });

    it('ABS-05 : une correction qui change un statut efface la copie', async () => {
      mockRepos.sessions.correct.mockResolvedValue({ statusChanged: true });
      const result = await hook();
      expect(await triggered(() => result.current.correct(correction))).toBe(true);
    });

    it('ABS-05 : le commentaire seul corrigé n’efface rien', async () => {
      mockRepos.sessions.correct.mockResolvedValue({ statusChanged: false });
      const result = await hook();
      expect(await triggered(() => result.current.correct(correction))).toBe(false);
    });

    it.each([
      ['supprimer', 'remove', (h: ReturnType<typeof useSessionDetail>) => h.remove()],
      ['corriger', 'correct', (h: ReturnType<typeof useSessionDetail>) => h.correct(correction)],
    ] as const)('ABS-05 : %s, écriture en échec : rien effacé', async (_, fn, run) => {
      mockRepos.sessions[fn].mockRejectedValue(new Error('NOT_FOUND'));
      const result = await hook();
      expect(await triggered(() => run(result.current), true)).toBe(false);
    });
  });

  describe('états d’une séance (F-13)', () => {
    const hook = async () => (await renderHook(() => useSessionState(3, '2026-12-02'))).result;

    it('ABS-05 : une préparation qui en remplace une autre efface la copie', async () => {
      mockRepos.states.prepare.mockResolvedValue({ replaced: true });
      const result = await hook();
      expect(await triggered(() => result.current.prepare(statuses))).toBe(true);
    });

    it('ABS-05 : la première préparation n’efface rien', async () => {
      mockRepos.states.prepare.mockResolvedValue({ replaced: false });
      const result = await hook();
      expect(await triggered(() => result.current.prepare(statuses))).toBe(false);
    });

    it('ABS-05 : rétablir une séance efface la copie', async () => {
      const result = await hook();
      expect(await triggered(() => result.current.restore())).toBe(true);
    });

    it('ABS-05 : annuler ou non planifier n’efface rien', async () => {
      const result = await hook();
      expect(await triggered(() => result.current.cancel())).toBe(false);
      expect(await triggered(() => result.current.unschedule())).toBe(false);
    });

    it.each([
      ['préparer', 'prepare', (h: ReturnType<typeof useSessionState>) => h.prepare(statuses)],
      ['rétablir', 'restore', (h: ReturnType<typeof useSessionState>) => h.restore()],
    ] as const)('ABS-05 : %s, écriture en échec : rien effacé', async (_, fn, run) => {
      mockRepos.states[fn].mockRejectedValue(new Error('DRAFT_IN_PROGRESS'));
      const result = await hook();
      expect(await triggered(() => run(result.current), true)).toBe(false);
    });
  });

  describe('appel (EX-15, EX-36)', () => {
    it('ABS-05 : l’appel d’une séance préparée efface la copie ; l’identifiant est rendu', async () => {
      mockRepos.sessions.recordCall.mockResolvedValue({ id: 9, resumedPrepared: true });
      const { result } = await renderHook(() => useRollCall());
      let id = 0;
      expect(
        await triggered(async () => {
          id = await result.current.record(call);
        }),
      ).toBe(true);
      expect(id).toBe(9);
    });

    it('ABS-05 : le premier appel n’efface rien', async () => {
      mockRepos.sessions.recordCall.mockResolvedValue({ id: 9, resumedPrepared: false });
      const { result } = await renderHook(() => useRollCall());
      expect(await triggered(() => result.current.record(call))).toBe(false);
    });

    it('ABS-05 : un appel en échec n’efface rien', async () => {
      mockRepos.sessions.recordCall.mockRejectedValue(new Error('ALREADY_RECORDED'));
      const { result } = await renderHook(() => useRollCall());
      expect(await triggered(() => result.current.record(call), true)).toBe(false);
    });

    it('ABS-05 : l’effacement, même sans fin, n’est jamais attendu par l’action', async () => {
      mockTrigger.mockImplementation(() => new Promise(() => undefined));
      mockRepos.sessions.correct.mockResolvedValue({ statusChanged: true });
      mockRepos.sessions.recordCall.mockResolvedValue({ id: 9, resumedPrepared: true });
      mockRepos.states.prepare.mockResolvedValue({ replaced: true });
      const detail = (await renderHook(() => useSessionDetail(7, NOW))).result;
      const state = (await renderHook(() => useSessionState(3, '2026-12-02'))).result;
      const roll = (await renderHook(() => useRollCall())).result;
      const actions = [
        () => detail.current.remove(),
        () => detail.current.correct(correction),
        () => state.current.prepare(statuses),
        () => state.current.restore(),
        () => roll.current.record(call),
      ];
      for (const action of actions) {
        let settled = false;
        await act(async () => {
          const timeout = new Promise((resolve) => setTimeout(resolve, 100));
          await Promise.race([action().then(() => (settled = true)), timeout]);
        });
        expect(settled).toBe(true);
      }
      expect(mockTrigger).toHaveBeenCalledTimes(actions.length);
    });

    it('ABS-05 : abandonner un brouillon n’efface rien', async () => {
      const { result } = await renderHook(() => useDraft());
      expect(await triggered(() => result.current.discard())).toBe(false);
    });
  });
});
