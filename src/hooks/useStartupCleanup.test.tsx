// Nettoyage des dossiers temporaires au démarrage (ticket 014c ; revues de sécurité du 014b et du
// 014e) : une fois par processus, sous le verrou commun, jamais pendant une opération en cours.
import { act, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { type FileTask, fileLock } from '@/hooks/fileLock';
import {
  cleanupAtStartup,
  readyDb,
  resetStartupCleanupForTests,
  retrySafetyEraseAtStartup,
  useSafetyCopyRetry,
  useStartupCleanup,
} from '@/hooks/useStartupCleanup';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Ticket 111k : base prête, marque de l'effacement en attente et date de la dernière sauvegarde
// imitées ; l'effacement aussi (testé dans startupUpgrade.test et expoSafetyErase.test ; vraie
// base dans useBackupExport.test).
const mockPending = jest.fn();
const mockClearPending = jest.fn();
// Cycle d'import ouvert par la fusion du 111j (useDatabase → upgradeChoices → useStartupCleanup) :
// ce module ne doit plus charger useDatabase ; la base lui est passée par le layout.
jest.mock('@/hooks/useDatabase', () => {
  throw new Error('useStartupCleanup ne doit pas importer useDatabase (cycle)');
});
jest.mock('@/data/settingsRepo', () => ({
  settingsRepo: () => ({
    lastBackupDate: async () => '2026-11-30',
    safetyErasePending: () => mockPending(),
    clearSafetyErasePending: () => mockClearPending(),
  }),
}));
jest.mock('@/hooks/startupUpgrade', () => ({
  eraseSafetyCopyLocked: jest.fn(),
  reshelterSafetyCopyLocked: jest.fn(async () => undefined),
}));
const { eraseSafetyCopyLocked: eraseSafety } = jest.requireMock('@/hooks/startupUpgrade') as {
  eraseSafetyCopyLocked: jest.Mock;
};
const mockClear = {
  sauvegardes: jest.fn(),
  restauration: jest.fn(),
  exports: jest.fn(),
  Print: jest.fn(),
};
const mockClearPicked = jest.fn();
const mockPickerOs = jest.fn();
jest.mock('@/data/expoFiles', () => ({
  expoStorage: (name: 'sauvegardes' | 'restauration' | 'exports') => ({
    clear: () => mockClear[name](),
  }),
  expoPicker: (os: string) => {
    mockPickerOs(os);
    return { clearPicked: () => mockClearPicked() };
  },
}));
// Ticket 040a : PDF laissé par expo-print dans `cache/Print/` après un arrêt brutal (SEC-08, SEC-10).
jest.mock('@/data/expoExports', () => ({ clearPrint: () => mockClear.Print() }));
// Ticket 111f : fichiers de la 1.1.3 à la racine du cache, effacés avec les dossiers.
const mockClearLegacyCache = jest.fn();
jest.mock('@/data/legacy/expoLegacyFiles', () => ({
  expoClearLegacyCache: () => mockClearLegacyCache(),
}));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

const allClears = [
  mockClear.sauvegardes,
  mockClear.restauration,
  mockClear.exports,
  mockClear.Print,
  mockClearPicked,
  mockClearLegacyCache,
];

describe('Nettoyage au démarrage (ticket 014c)', () => {
  beforeEach(() => {
    resetStartupCleanupForTests();
    log.mockClear();
    mockPickerOs.mockClear();
    for (const clear of allClears) {
      clear.mockReset();
      clear.mockResolvedValue(undefined);
    }
  });
  afterEach(() => {
    const tasks: FileTask[] = ['export', 'restore', 'cleanup', 'erase', 'import', 'csv', 'report'];
    for (const task of tasks) fileLock.release(task);
  });

  it('SEC-10 vide sauvegardes, restauration, exports, Print, le sélecteur et le cache 1.1.3 (111f)', async () => {
    await cleanupAtStartup();
    await cleanupAtStartup();
    for (const clear of allClears) expect(clear).toHaveBeenCalledTimes(1);
    expect(mockPickerOs).toHaveBeenCalledWith(Platform.OS);
    expect(log).not.toHaveBeenCalled();
  });

  it('tient le verrou pendant le nettoyage : export et restauration attendent', async () => {
    let finish: () => void = () => undefined;
    mockClearPicked.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    const running = cleanupAtStartup();
    expect(fileLock.holder()).toBe('cleanup');
    expect(fileLock.acquire('export')).toBe(false);
    expect(fileLock.acquire('restore')).toBe(false);
    for (const task of ['import', 'csv', 'report'] as const) {
      expect(fileLock.acquire(task)).toBe(false);
    }
    finish();
    await running;
    expect(fileLock.holder()).toBeNull();
  });

  it.each(['restore', 'import', 'csv', 'report'] as const)(
    'sauté pendant une opération (%s) : rien n’est vidé, le verrou lui reste',
    async (task) => {
      expect(fileLock.acquire(task)).toBe(true);
      await cleanupAtStartup();
      for (const clear of allClears) expect(clear).not.toHaveBeenCalled();
      expect(fileLock.holder()).toBe(task);
      fileLock.release(task);
    },
  );

  it('un échec écrit STARTUP_CLEANUP_FAILED, les autres dossiers sont vidés, rien ne bloque', async () => {
    mockClear.sauvegardes.mockRejectedValueOnce(new Error('/chemin/privé'));
    mockClearPicked.mockImplementationOnce(() => {
      throw new Error('erreur immédiate');
    });
    await expect(cleanupAtStartup()).resolves.toBeUndefined();
    expect(mockClear.restauration).toHaveBeenCalledTimes(1);
    expect(mockClear.exports).toHaveBeenCalledTimes(1);
    expect(mockClear.Print).toHaveBeenCalledTimes(1);
    expect(mockClearLegacyCache).toHaveBeenCalledTimes(1);
    // ABS-04 : un code seul.
    expect(log.mock.calls).toEqual([['STARTUP_CLEANUP_FAILED']]);
    expect(fileLock.holder()).toBeNull();
  });

  it('111f un échec du cache de la 1.1.3 n’empêche pas les dossiers, code seul', async () => {
    mockClearLegacyCache.mockRejectedValueOnce(new Error('/cache/kila-20261204-0930.jvpresence'));
    await expect(cleanupAtStartup()).resolves.toBeUndefined();
    for (const clear of allClears) expect(clear).toHaveBeenCalledTimes(1);
    expect(log.mock.calls).toEqual([['STARTUP_CLEANUP_FAILED']]);
  });

  it('useStartupCleanup rend vrai une fois le nettoyage fini, échec compris', async () => {
    let finish: () => void = () => undefined;
    mockClearPicked.mockReturnValueOnce(
      new Promise<void>((_resolve, reject) => (finish = () => reject(new Error('x')))),
    );
    const hook = await renderHook(() => useStartupCleanup());
    expect(hook.result.current).toBe(false);
    await act(async () => finish());
    expect(hook.result.current).toBe(true);
    // Nouveau montage dans le même processus : déjà fini.
    const again = await renderHook(() => useStartupCleanup());
    await act(async () => undefined);
    expect(again.result.current).toBe(true);
  });

  it('useStartupCleanup : vrai aussi quand le nettoyage est sauté (verrou pris)', async () => {
    expect(fileLock.acquire('export')).toBe(true);
    const hook = await renderHook(() => useStartupCleanup());
    await act(async () => undefined);
    expect(hook.result.current).toBe(true);
  });

  it('useStartupCleanup : lancé au montage, une fois même après plusieurs montages', async () => {
    const first = await renderHook(() => useStartupCleanup());
    await first.unmount();
    await renderHook(() => useStartupCleanup());
    for (const clear of allClears) expect(clear).toHaveBeenCalledTimes(1);
  });
});

describe('ADR-010 point 8 nouvel essai au démarrage de l’effacement de la copie (ticket 111k)', () => {
  const db = { fictive: true };
  beforeEach(() => {
    resetStartupCleanupForTests();
    log.mockClear();
    mockPending.mockReset();
    mockClearPending.mockReset();
    mockClearPending.mockResolvedValue(undefined);
    eraseSafety.mockReset();
    eraseSafety.mockResolvedValue('erased');
  });

  it('marque posée : effacement relancé une fois par processus, marque retirée', async () => {
    mockPending.mockResolvedValue(true);
    await retrySafetyEraseAtStartup(db as never);
    await retrySafetyEraseAtStartup(db as never);
    expect(eraseSafety).toHaveBeenCalledTimes(1);
    expect(mockClearPending).toHaveBeenCalledTimes(1);
  });

  it('marque absente, `last_backup_at` posé (sauvegarde restaurée) : rien n’est effacé', async () => {
    mockPending.mockResolvedValue(false);
    await retrySafetyEraseAtStartup(db as never);
    expect(eraseSafety).not.toHaveBeenCalled();
  });

  it('effacement en échec : la marque reste', async () => {
    mockPending.mockResolvedValue(true);
    eraseSafety.mockResolvedValue('failed');
    await retrySafetyEraseAtStartup(db as never);
    expect(mockClearPending).not.toHaveBeenCalled();
  });

  it('marque non retirée : un code seul, ne rejette pas', async () => {
    mockPending.mockResolvedValue(true);
    mockClearPending.mockRejectedValue(new Error('/chemin/privé'));
    await expect(retrySafetyEraseAtStartup(db as never)).resolves.toBeUndefined();
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_PENDING_CLEAR_FAILED']]);
  });

  it('marque illisible : rien n’est effacé, un code seul, ne rejette pas', async () => {
    mockPending.mockRejectedValue(new Error('/chemin/privé'));
    await expect(retrySafetyEraseAtStartup(db as never)).resolves.toBeUndefined();
    expect(eraseSafety).not.toHaveBeenCalled();
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_RETRY_READ_FAILED']]);
  });

  it('readyDb (N7) : la base seulement si elle est prête, sinon null', () => {
    const base = db as never;
    expect(readyDb({ status: 'ready', db: base })).toBe(db);
    expect(readyDb({ status: 'restoreFailed', db: base, pending: false })).toBeNull();
    expect(readyDb({ status: 'upgradeFailed', cause: 'invalid', pending: false })).toBeNull();
    expect(
      readyDb({ status: 'failed', cause: 'damaged', pending: false, resetFailed: false }),
    ).toBeNull();
  });

  const mountRetry = () =>
    renderHook(({ ready }: { ready: object | null }) => useSafetyCopyRetry(ready as never), {
      initialProps: { ready: null as object | null },
    });

  it('base restaurée qui passe à `ready` dans le même processus, sans marque : rien', async () => {
    mockPending.mockResolvedValue(false);
    const hook = await mountRetry();
    await hook.rerender({ ready: { restored: true } });
    await act(async () => undefined);
    await hook.rerender({ ready: { restoredAgain: true } });
    await act(async () => undefined);
    expect(eraseSafety).not.toHaveBeenCalled();
  });

  it('useSafetyCopyRetry : attend la base prête, puis relance l’effacement', async () => {
    mockPending.mockResolvedValue(true);
    const hook = await mountRetry();
    await act(async () => undefined);
    expect(eraseSafety).not.toHaveBeenCalled();
    await hook.rerender({ ready: db });
    await act(async () => undefined);
    expect(eraseSafety).toHaveBeenCalledTimes(1);
  });
});
