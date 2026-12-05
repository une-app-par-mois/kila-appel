// Ticket 111b, EX-22, EX-44 (zone sensible) : la reprise et la mise de côté de l'ancienne base
// passent par un même verrou, un seul appel à la fois (décision du porteur du 2026-12-04). Les
// actions ne rejettent jamais ; le journal ne reçoit que des codes (ABS-04).
import type { Db } from '@/data/db';
import { LegacyEraseFailure } from '@/data/legacy/legacyErase';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import {
  eraseLegacyLocked,
  eraseSafetyCopyLocked,
  resetUpgradeForTests,
  runUpgrade,
  setAsideLegacyLocked,
  setUpgrader,
  shelterSafetyCopyLocked,
} from './startupUpgrade';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/legacy/expoLegacyFiles', () => ({
  expoUpgradePresence: jest.fn(),
  expoSetAsideLegacy: jest.fn(),
  expoSetAsideSafety: jest.fn(),
}));
jest.mock('@/data/legacy/expoLegacyErase', () => ({ expoEraseLegacy: jest.fn() }));
jest.mock('@/data/legacy/expoSafetyErase', () => ({ expoEraseSafetyCopy: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const expo = {
  ...(jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
    'expoUpgradePresence' | 'expoSetAsideLegacy' | 'expoSetAsideSafety',
    jest.Mock
  >),
  ...(jest.requireMock('@/data/legacy/expoLegacyErase') as Record<'expoEraseLegacy', jest.Mock>),
  ...(jest.requireMock('@/data/legacy/expoSafetyErase') as Record<
    'expoEraseSafetyCopy',
    jest.Mock
  >),
};

const gate = <T>() => {
  let release: (value: T) => void = () => undefined;
  const wait = new Promise<T>((resolve) => (release = resolve));
  return { wait, release: (value: T) => release(value) };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
// Base sans la marque du 111l (aucun réglage) : l'effacement n'est pas bloqué.
const noMark = { query: async () => [] } as unknown as Db;

beforeEach(() => {
  resetUpgradeForTests();
  log.mockClear();
  for (const fn of Object.values(expo)) fn.mockReset();
});

describe('EX-22 verrou commun de la reprise et de la mise de côté (ticket 111b)', () => {
  it('« Commencer sans » attend la fin d’une reprise en cours', async () => {
    const upgrade = gate<UpgradeResult>();
    setUpgrader(() => upgrade.wait);
    expo.expoSetAsideLegacy.mockResolvedValue('done');
    const running = runUpgrade();
    const aside = setAsideLegacyLocked();
    await flush();
    expect(expo.expoSetAsideLegacy).not.toHaveBeenCalled();
    upgrade.release({ status: 'failed', cause: 'invalid' });
    await running;
    await expect(aside).resolves.toBe('done');
    expect(expo.expoSetAsideLegacy).toHaveBeenCalledTimes(1);
  });

  it('une reprise demandée pendant une mise de côté attend sa fin', async () => {
    const aside = gate<string>();
    expo.expoSetAsideLegacy.mockImplementation(() => aside.wait);
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    setUpgrader(upgrade);
    const first = setAsideLegacyLocked();
    const second = runUpgrade();
    await flush();
    expect(upgrade).not.toHaveBeenCalled();
    aside.release('done');
    await first;
    await expect(second).resolves.toEqual({ status: 'none' });
    expect(upgrade).toHaveBeenCalledTimes(1);
  });

  it('deux mises de côté se suivent, jamais en même temps', async () => {
    const first = gate<string>();
    expo.expoSetAsideLegacy.mockImplementationOnce(() => first.wait).mockResolvedValue('none');
    const a = setAsideLegacyLocked();
    const b = setAsideLegacyLocked();
    await flush();
    expect(expo.expoSetAsideLegacy).toHaveBeenCalledTimes(1);
    first.release('done');
    await expect(a).resolves.toBe('done');
    await expect(b).resolves.toBe('none');
  });

  it('issue au journal par un code : DONE, KEPT, FAILED_BEFORE_MARKER ; copie absente : rien (111l)', async () => {
    expo.expoSetAsideLegacy
      .mockResolvedValueOnce('done')
      .mockResolvedValueOnce('kept')
      .mockResolvedValueOnce('failedBeforeMarker');
    expo.expoSetAsideSafety.mockResolvedValueOnce('none');
    await setAsideLegacyLocked();
    await setAsideLegacyLocked();
    await expect(setAsideLegacyLocked()).resolves.toBe('failedBeforeMarker');
    await shelterSafetyCopyLocked();
    expect(log.mock.calls).toEqual([
      ['LEGACY_SET_ASIDE_DONE'],
      ['LEGACY_SET_ASIDE_KEPT'],
      ['LEGACY_SET_ASIDE_FAILED_BEFORE_MARKER'],
    ]);
  });

  it.each([
    ['rejette', () => Promise.reject(new Error('/chemin/fictif'))],
    [
      'lève de façon synchrone',
      () => {
        throw new Error('/chemin/fictif');
      },
    ],
  ])('une mise de côté qui %s : `failed`, un code sans message, verrou libéré', async (_, act) => {
    expo.expoSetAsideLegacy.mockImplementationOnce(act);
    expo.expoSetAsideSafety.mockImplementationOnce(act);
    await expect(setAsideLegacyLocked()).resolves.toBe('failed');
    await expect(shelterSafetyCopyLocked()).resolves.toBe('failed');
    expect(log.mock.calls).toEqual([['LEGACY_SET_ASIDE_FAILED'], ['LEGACY_SAFETY_ASIDE_FAILED']]);
    setUpgrader(async () => ({ status: 'none' }));
    await expect(runUpgrade()).resolves.toEqual({ status: 'none' });
  });
});

describe('ABS-05 copie de secours avant l’effacement de kila.db (ticket 111l)', () => {
  it('base déjà mise de côté (`kept`) : copie effacée dans la même entrée du verrou', async () => {
    const aside = gate<string>();
    expo.expoSetAsideSafety.mockImplementation(() => aside.wait);
    expo.expoEraseSafetyCopy.mockResolvedValue('erased');
    expo.expoSetAsideLegacy.mockResolvedValue('none');
    const order: string[] = [];
    const shelter = shelterSafetyCopyLocked().then((outcome) => order.push(outcome));
    const other = setAsideLegacyLocked().then(() => order.push('autre opération'));
    await flush();
    aside.release('kept');
    await Promise.all([shelter, other]);
    expect(order).toEqual(['erased', 'autre opération']);
    expect(log.mock.calls.slice(0, 2)).toEqual([
      ['LEGACY_SAFETY_ASIDE_KEPT'],
      ['LEGACY_SAFETY_ERASED'],
    ]);
  });

  it.each([
    ['done', 'done'],
    ['none', 'none'],
  ])('mise de côté `%s` : issue `%s`, aucun effacement', async (aside, outcome) => {
    expo.expoSetAsideSafety.mockResolvedValue(aside);
    await expect(shelterSafetyCopyLocked()).resolves.toBe(outcome);
    expect(expo.expoEraseSafetyCopy).not.toHaveBeenCalled();
  });

  it.each<[string, () => Promise<unknown>]>([
    ['sautée (témoin)', async () => 'skipped'],
    ['en échec', () => Promise.reject(new LegacyEraseFailure(5))],
  ])('`kept` puis effacement %s : `failed`', async (_, erase) => {
    expo.expoSetAsideSafety.mockResolvedValue('kept');
    expo.expoEraseSafetyCopy.mockImplementation(erase);
    await expect(shelterSafetyCopyLocked()).resolves.toBe('failed');
  });
});

describe('EX-23 Tout effacer : fichiers hérités sous le même verrou (ticket 111e)', () => {
  it('attend la fin d’une reprise en cours, puis `done` et un code', async () => {
    const upgrade = gate<UpgradeResult>();
    setUpgrader(() => upgrade.wait);
    expo.expoEraseLegacy.mockResolvedValue({ erased: true });
    const running = runUpgrade();
    const erase = eraseLegacyLocked();
    await flush();
    expect(expo.expoEraseLegacy).not.toHaveBeenCalled();
    upgrade.release({ status: 'none' });
    await running;
    await expect(erase).resolves.toEqual({ outcome: 'done', erased: true });
    expect(log.mock.calls).toEqual([['LEGACY_ERASE_DONE']]);
  });

  it('une reprise demandée pendant l’effacement attend sa fin', async () => {
    const erase = gate<{ erased: boolean }>();
    expo.expoEraseLegacy.mockImplementation(() => erase.wait);
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    setUpgrader(upgrade);
    const first = eraseLegacyLocked();
    const second = runUpgrade();
    await flush();
    expect(upgrade).not.toHaveBeenCalled();
    erase.release({ erased: false });
    await expect(first).resolves.toEqual({ outcome: 'done', erased: false });
    await expect(second).resolves.toEqual({ status: 'none' });
  });

  it.each([
    [0, false],
    [3, true],
  ] as const)(
    'échec à l’étape %p : `failed`, `stepId` au journal, `erased` %p',
    async (step, erased) => {
      expo.expoEraseLegacy.mockRejectedValueOnce(new LegacyEraseFailure(step, erased));
      await expect(eraseLegacyLocked()).resolves.toEqual({ outcome: 'failed', erased });
      expect(log.mock.calls).toEqual([['LEGACY_ERASE_FAILED', { stepId: step }]]);
    },
  );

  it.each([
    ['rejette', () => Promise.reject(new Error('/chemin/fictif/presence.db'))],
    [
      'lève de façon synchrone',
      () => {
        throw new Error('/chemin/fictif/presence.db');
      },
    ],
  ])('un effacement qui %s : `failed`, un code sans message, verrou libéré', async (_, act) => {
    expo.expoEraseLegacy.mockImplementationOnce(act);
    // Erreur inattendue : on ne sait pas ce qui a été effacé, donc `erased` vrai (prudence).
    await expect(eraseLegacyLocked()).resolves.toEqual({ outcome: 'failed', erased: true });
    expect(log.mock.calls).toEqual([['LEGACY_ERASE_FAILED']]);
    setUpgrader(async () => ({ status: 'none' }));
    await expect(runUpgrade()).resolves.toEqual({ status: 'none' });
  });
});

describe('ADR-010 point 8 copie de secours effacée sous le même verrou (ticket 111k)', () => {
  it('attend la fin d’une reprise en cours, puis `erased` et un code', async () => {
    const upgrade = gate<UpgradeResult>();
    setUpgrader(() => upgrade.wait);
    expo.expoEraseSafetyCopy.mockResolvedValue('erased');
    const running = runUpgrade();
    const erase = eraseSafetyCopyLocked(noMark);
    await flush();
    expect(expo.expoEraseSafetyCopy).not.toHaveBeenCalled();
    upgrade.release({ status: 'none' });
    await running;
    await expect(erase).resolves.toBe('erased');
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_ERASED']]);
  });

  it('une reprise ou Tout effacer demandés pendant l’effacement attendent sa fin', async () => {
    const erase = gate<string>();
    expo.expoEraseSafetyCopy.mockImplementation(() => erase.wait);
    expo.expoEraseLegacy.mockResolvedValue({ erased: false });
    const upgrade = jest.fn(async (): Promise<UpgradeResult> => ({ status: 'none' }));
    setUpgrader(upgrade);
    const first = eraseSafetyCopyLocked(noMark);
    const second = runUpgrade();
    const third = eraseLegacyLocked();
    await flush();
    expect(upgrade).not.toHaveBeenCalled();
    expect(expo.expoEraseLegacy).not.toHaveBeenCalled();
    erase.release('skipped');
    await expect(first).resolves.toBe('skipped');
    await expect(second).resolves.toEqual({ status: 'none' });
    await expect(third).resolves.toEqual({ outcome: 'done', erased: false });
    expect(log.mock.calls[0]).toEqual(['LEGACY_SAFETY_SKIPPED']);
  });

  it('rien n’existait : `none` et LEGACY_SAFETY_NONE (contradicteur)', async () => {
    expo.expoEraseSafetyCopy.mockResolvedValueOnce('none');
    await expect(eraseSafetyCopyLocked(noMark)).resolves.toBe('none');
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_NONE']]);
  });

  it.each([0, 4, 5] as const)(
    'échec à l’étape %p : `failed`, `stepId` au journal',
    async (step) => {
      expo.expoEraseSafetyCopy.mockRejectedValueOnce(new LegacyEraseFailure(step));
      await expect(eraseSafetyCopyLocked(noMark)).resolves.toBe('failed');
      expect(log.mock.calls).toEqual([['LEGACY_SAFETY_FAILED', { stepId: step }]]);
    },
  );

  it.each([
    ['rejette', () => Promise.reject(new Error('/chemin/fictif/presence-secours.db'))],
    [
      'lève de façon synchrone',
      () => {
        throw new Error('/chemin/fictif/presence-secours.db');
      },
    ],
  ])('un effacement qui %s : `failed`, un code sans message, verrou libéré', async (_, act) => {
    expo.expoEraseSafetyCopy.mockImplementationOnce(act);
    await expect(eraseSafetyCopyLocked(noMark)).resolves.toBe('failed');
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_FAILED']]);
    setUpgrader(async () => ({ status: 'none' }));
    await expect(runUpgrade()).resolves.toEqual({ status: 'none' });
  });
});
