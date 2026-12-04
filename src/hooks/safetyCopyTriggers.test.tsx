// Ticket 111g (ABS-05, EX-44, ADR-010 point 8) : chaque suppression ou correction de
// l'organisation efface la copie de secours de l'ancienne version, après l'écriture réussie et
// le rechargement des écrans ; le nom d'un groupe, l'archivage, le réordonnancement des contacts
// et un échec d'écriture n'effacent rien. Dépôts et effacement imités : l'effacement est testé
// dans safetyCopyTrigger.test.
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { useContact, useMemberContacts } from '@/hooks/useContacts';
import { useErase } from '@/hooks/useErase';
import { useGroup } from '@/hooks/useGroups';
import { useMember, useMemberCreation } from '@/hooks/useMembers';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlot, useSlots } from '@/hooks/useSlots';

const mockDb = { fake: true };
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/hooks/useLocalNow', () => ({ useLocalNow: () => ({ date: '2026-12-04' }) }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const steps: string[] = [];
// Verrou commun tenu au moment de l'effacement : jamais (revue de sécurité du 111g).
const held: unknown[] = [];
const mockTrigger = jest.fn();
// L'effacement lui-même (marque, file `exclusive`) est imité : testé dans safetyCopyTrigger.test.
jest.mock('@/hooks/useStartupCleanup', () => ({
  eraseSafetyCopyAfterBackup: async (db: unknown) => mockTrigger(db),
}));
/** Fonctions imitées d'un dépôt ; chacune réussit sans rien rendre, sauf réglage du test. */
const fns = <K extends string>(...names: K[]) =>
  Object.fromEntries(names.map((name) => [name, jest.fn()])) as Record<K, jest.Mock>;
const mockRepos = {
  members: fns('list', 'get', 'create', 'update', 'archive', 'unarchive', 'remove'),
  enrollments: fns('listByMember', 'enroll', 'withdraw', 'cancel'),
  seasons: fns('list', 'getActive', 'create', 'update', 'activate', 'remove'),
  contacts: fns('listByMember', 'get', 'create', 'update', 'remove', 'reorder'),
  groups: fns('get', 'rename', 'archive', 'unarchive', 'remove'),
  slots: fns('listBySeason', 'get', 'create', 'update', 'remove'),
  purge: fns('purge'),
};
jest.mock('@/data/membersRepo', () => ({
  ...jest.requireActual('@/data/membersRepo'),
  membersRepo: () => mockRepos.members,
}));
jest.mock('@/data/enrollmentsRepo', () => ({ enrollmentsRepo: () => mockRepos.enrollments }));
jest.mock('@/data/seasonsRepo', () => ({ seasonsRepo: () => mockRepos.seasons }));
jest.mock('@/data/contactsRepo', () => ({ contactsRepo: () => mockRepos.contacts }));
jest.mock('@/data/groupsRepo', () => ({ groupsRepo: () => mockRepos.groups }));
jest.mock('@/data/slotsRepo', () => ({ slotsRepo: () => mockRepos.slots }));
jest.mock('@/data/settingsRepo', () => ({
  settingsRepo: () => ({
    retentionSeasons: async () => 1,
    setRetentionSeasons: async () => undefined,
  }),
}));
jest.mock('@/data/purge', () => ({
  purge: (...a: unknown[]) => mockRepos.purge.purge(...a),
  purgeCandidates: async () => [],
  purgeImpact: async () => ({}),
}));

const TODAY = '2026-12-04';
const member = { firstName: 'Alix', lastName: 'Exemple', birthDate: null };
const contact = { label: 'Sam Exemple', phone: '0600000000' };
const slot = {
  weekday: 3,
  startTime: '14:00',
  durationMin: 90,
  place: null,
  name: null,
  groupIds: [2],
};

// Tous les déclencheurs, montés ensemble (écritures en échec).
const useAll = () => ({
  m: useMember(4, TODAY),
  c: useContact(5),
  g: useGroup(2),
  s: useSlot(3),
  y: useSeasons(),
});
type All = ReturnType<typeof useAll>;

let stop: () => void = () => undefined;
beforeEach(() => {
  for (const r of Object.values(mockRepos))
    for (const f of Object.values<jest.Mock>(r)) f.mockReset().mockResolvedValue(undefined);
  mockRepos.seasons.list.mockResolvedValue([]);
  mockTrigger.mockReset().mockImplementation(() => {
    steps.push('effacement');
    held.push(fileLock.holder());
  });
  steps.length = 0;
  stop = onDataChanged(() => steps.push('rechargement'));
});
afterEach(() => stop());

/**
 * Lance l'action (qui rejette seulement si `fails`) ; rend vrai si l'effacement est parti, après
 * le rechargement des écrans.
 */
const triggered = async (action: () => Promise<unknown>, fails = false): Promise<boolean> => {
  steps.length = 0;
  held.length = 0;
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
  expect(held).toEqual([null]);
  expect(steps.indexOf('rechargement')).toBeLessThan(steps.indexOf('effacement'));
  return true;
};

describe('Copie de secours effacée après une suppression ou une correction (111g)', () => {
  describe('membres et inscriptions', () => {
    const hook = async () => (await renderHook(() => useMember(4, TODAY))).result;

    it.each([
      ['modifier un membre', (h: ReturnType<typeof useMember>) => h.update(member)],
      ['supprimer un membre', (h: ReturnType<typeof useMember>) => h.remove()],
      ['retirer d’un groupe', (h: ReturnType<typeof useMember>) => h.withdraw(9, TODAY)],
      ['annuler une inscription', (h: ReturnType<typeof useMember>) => h.cancel(9)],
    ])('ABS-05 : %s efface la copie', async (_, run) => {
      const result = await hook();
      expect(await triggered(() => run(result.current))).toBe(true);
    });

    it.each([
      ['archiver', (h: ReturnType<typeof useMember>) => h.archive()],
      ['désarchiver', (h: ReturnType<typeof useMember>) => h.unarchive()],
      ['inscrire à un groupe', (h: ReturnType<typeof useMember>) => h.enrollIn(2)],
    ])('ABS-05 : %s n’efface rien', async (_, run) => {
      const result = await hook();
      expect(await triggered(() => run(result.current))).toBe(false);
    });

    it('ABS-05 : créer un membre n’efface rien', async () => {
      const { result } = await renderHook(() => useMemberCreation(TODAY));
      expect(await triggered(() => result.current(member))).toBe(false);
    });
  });

  describe('contacts', () => {
    it('ABS-05 : modifier ou supprimer un contact efface la copie', async () => {
      const { result } = await renderHook(() => useContact(5));
      expect(await triggered(() => result.current.update(contact))).toBe(true);
      expect(await triggered(() => result.current.remove())).toBe(true);
    });

    it('ABS-05 : contact enregistré sans changement : rien écrit, rien effacé', async () => {
      mockRepos.contacts.get.mockResolvedValue({ id: 5, memberId: 4, ...contact });
      const { result } = await renderHook(() => useContact(5));
      await waitFor(() => expect(result.current.contact).not.toBeNull());
      const same = { label: '  Sam Exemple ', phone: '06 00 00 00 00' };
      expect(await triggered(() => result.current.update(same))).toBe(false);
      expect(mockRepos.contacts.update).not.toHaveBeenCalled();
      expect(await triggered(() => result.current.update({ ...same, phone: '0611111111' }))).toBe(
        true,
      );
    });

    it('ABS-05 : créer ou réordonner des contacts n’efface rien', async () => {
      const { result } = await renderHook(() => useContact(null));
      expect(await triggered(() => result.current.create(4, contact))).toBe(false);
      const list = (await renderHook(() => useMemberContacts(4))).result;
      expect(await triggered(() => list.current.reorder([2, 1]))).toBe(false);
    });
  });

  describe('groupes', () => {
    it('ABS-05 : supprimer un groupe efface la copie', async () => {
      const { result } = await renderHook(() => useGroup(2));
      expect(await triggered(() => result.current.remove())).toBe(true);
    });

    it('ABS-05 : renommer, archiver ou désarchiver un groupe n’efface rien', async () => {
      const { result } = await renderHook(() => useGroup(2));
      expect(await triggered(() => result.current.rename('Poussins'))).toBe(false);
      expect(await triggered(() => result.current.archive(TODAY))).toBe(false);
      expect(await triggered(() => result.current.unarchive())).toBe(false);
    });
  });

  describe('créneaux', () => {
    const hook = async () => (await renderHook(() => useSlot(3))).result;

    it('ABS-05 : supprimer un créneau efface la copie', async () => {
      mockRepos.slots.remove.mockResolvedValue(null);
      const result = await hook();
      expect(await triggered(() => result.current.remove())).toBe(true);
    });

    it('ABS-05 : une suppression refusée (impact changé, rien écrit) n’efface rien', async () => {
      mockRepos.slots.remove.mockResolvedValue({ rollCallDraft: false, sessions: 2 });
      const result = await hook();
      const expected = { rollCallDraft: false, sessions: 1 };
      expect(await triggered(() => result.current.remove(expected))).toBe(false);
    });

    it('ABS-05 : une modification qui efface des séances efface la copie', async () => {
      mockRepos.slots.update.mockResolvedValue(null);
      const result = await hook();
      expect(await triggered(() => result.current.update(slot, TODAY, 2))).toBe(true);
    });

    it('ABS-05 : une modification sans nombre annoncé efface la copie (séances inconnues)', async () => {
      mockRepos.slots.update.mockResolvedValue(null);
      const result = await hook();
      expect(await triggered(() => result.current.update(slot, TODAY))).toBe(true);
    });

    it('ABS-05 : une modification sans séance effacée n’efface rien', async () => {
      mockRepos.slots.update.mockResolvedValue(null);
      const result = await hook();
      expect(await triggered(() => result.current.update(slot, TODAY, 0))).toBe(false);
    });

    it('ABS-05 : une modification refusée (nombre changé, rien écrit) n’efface rien', async () => {
      mockRepos.slots.update.mockResolvedValue({ sessions: 3 });
      const result = await hook();
      expect(await triggered(() => result.current.update(slot, TODAY, 2))).toBe(false);
    });

    it('ABS-05 : créer un créneau n’efface rien', async () => {
      const { result } = await renderHook(() => useSlots(1));
      expect(await triggered(() => result.current.create(slot, TODAY))).toBe(false);
    });
  });

  describe('saisons', () => {
    it('ABS-05 : supprimer une saison efface la copie', async () => {
      const { result } = await renderHook(() => useSeasons());
      expect(await triggered(() => result.current.remove(1))).toBe(true);
    });

    it('ABS-05 : créer, modifier ou activer une saison n’efface rien', async () => {
      const { result } = await renderHook(() => useSeasons());
      const season = { name: '2026-2027', startDate: '2026-09-01', endDate: '2027-06-30' };
      expect(await triggered(() => result.current.create(season))).toBe(false);
      expect(await triggered(() => result.current.update(1, season))).toBe(false);
      expect(await triggered(() => result.current.activate(1))).toBe(false);
    });
  });

  describe('purge', () => {
    const hook = async () => {
      const { result } = await renderHook(() => useErase());
      await waitFor(() => expect(result.current.retention).toBe(1));
      return result;
    };

    it('ABS-05 : une purge réussie efface la copie', async () => {
      const result = await hook();
      expect(await triggered(() => result.current.purgeNow([1]))).toBe(true);
    });

    it('ABS-05 : l’effacement, même sans fin, ne bloque ni la purge ni un hook', async () => {
      mockTrigger.mockImplementation(() => new Promise(() => undefined));
      const result = await hook();
      let purged: boolean | null = null;
      await act(async () => {
        purged = await result.current.purgeNow([1]);
      });
      expect(purged).toBe(true);
      expect(fileLock.holder()).toBeNull();
      const group = (await renderHook(() => useGroup(2))).result;
      await act(() => group.current.remove());
      expect(mockTrigger).toHaveBeenCalledTimes(2);
    });

    it('ABS-05 : une purge en échec, ou la conservation changée, n’efface rien', async () => {
      mockRepos.purge.purge.mockRejectedValue(new Error('NOT_PURGEABLE'));
      const result = await hook();
      expect(await triggered(() => result.current.purgeNow([1]))).toBe(false);
      expect(await triggered(() => result.current.setRetention(2))).toBe(false);
    });
  });

  it.each([
    ['modifier un membre', 'members', 'update', (h: All) => h.m.update(member)],
    ['supprimer un membre', 'members', 'remove', (h: All) => h.m.remove()],
    ['retirer d’un groupe', 'enrollments', 'withdraw', (h: All) => h.m.withdraw(9, TODAY)],
    ['annuler une inscription', 'enrollments', 'cancel', (h: All) => h.m.cancel(9)],
    ['modifier un contact', 'contacts', 'update', (h: All) => h.c.update(contact)],
    ['supprimer un contact', 'contacts', 'remove', (h: All) => h.c.remove()],
    ['supprimer un groupe', 'groups', 'remove', (h: All) => h.g.remove()],
    ['modifier un créneau', 'slots', 'update', (h: All) => h.s.update(slot, TODAY, 2)],
    ['supprimer un créneau', 'slots', 'remove', (h: All) => h.s.remove()],
    ['supprimer une saison', 'seasons', 'remove', (h: All) => h.y.remove(1)],
  ] as const)('ABS-05 : %s, écriture en échec : rien effacé', async (_, repo, fn, run) => {
    (mockRepos[repo] as Record<string, jest.Mock>)[fn]?.mockRejectedValue(new Error('NOT_FOUND'));
    const { result } = await renderHook(useAll);
    expect(await triggered(() => run(result.current), true)).toBe(false);
  });
});
