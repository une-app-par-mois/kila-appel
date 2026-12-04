// Ticket 111b, EX-22, EX-44 (zone sensible) : la reprise et la mise de côté de l'ancienne base
// passent par un même verrou, un seul appel à la fois (décision du porteur du 2026-12-04). Les
// actions ne rejettent jamais ; le journal ne reçoit que des codes (ABS-04).
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import {
  resetUpgradeForTests,
  runUpgrade,
  setAsideSafetyCopy,
  setUpgrader,
  startWithoutLegacy,
} from './startupUpgrade';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/legacy/expoLegacyFiles', () => ({
  expoUpgradePresence: jest.fn(),
  expoSetAsideLegacy: jest.fn(),
  expoSetAsideSafety: jest.fn(),
}));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const expo = jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
  'expoUpgradePresence' | 'expoSetAsideLegacy' | 'expoSetAsideSafety',
  jest.Mock
>;

const gate = <T>() => {
  let release: (value: T) => void = () => undefined;
  const wait = new Promise<T>((resolve) => (release = resolve));
  return { wait, release: (value: T) => release(value) };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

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
    const aside = startWithoutLegacy();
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
    const first = startWithoutLegacy();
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
    const a = startWithoutLegacy();
    const b = startWithoutLegacy();
    await flush();
    expect(expo.expoSetAsideLegacy).toHaveBeenCalledTimes(1);
    first.release('done');
    await expect(a).resolves.toBe('done');
    await expect(b).resolves.toBe('none');
  });

  it('issue au journal par un code : DONE, KEPT, NONE', async () => {
    expo.expoSetAsideLegacy.mockResolvedValueOnce('done').mockResolvedValueOnce('kept');
    expo.expoSetAsideSafety.mockResolvedValueOnce('none');
    await startWithoutLegacy();
    await startWithoutLegacy();
    await setAsideSafetyCopy();
    expect(log.mock.calls).toEqual([
      ['LEGACY_SET_ASIDE_DONE'],
      ['LEGACY_SET_ASIDE_KEPT'],
      ['LEGACY_SAFETY_ASIDE_NONE'],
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
    await expect(startWithoutLegacy()).resolves.toBe('failed');
    await expect(setAsideSafetyCopy()).resolves.toBe('failed');
    expect(log.mock.calls).toEqual([['LEGACY_SET_ASIDE_FAILED'], ['LEGACY_SAFETY_ASIDE_FAILED']]);
    setUpgrader(async () => ({ status: 'none' }));
    await expect(runUpgrade()).resolves.toEqual({ status: 'none' });
  });
});
