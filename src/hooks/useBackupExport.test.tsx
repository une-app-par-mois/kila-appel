/**
 * @jest-environment node
 */
// useBackupExport (ticket 014b, revue de code et de sécurité ; ticket 014g) : un seul export à la
// fois, vidage du dossier au début de chaque export et jamais au montage, date notée à part. Vrai
// cycle sur node:fs et node:sqlite ; le partage est imité. Vidage sous le verrou : fichier voisin.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { nodeStorage, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import type { BackupDeps, BackupStorage } from '@/data/expoFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { useBackupExport } from '@/hooks/useBackupExport';
import { resetStartupCleanupForTests, retrySafetyEraseAtStartup } from '@/hooks/useStartupCleanup';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Ticket 111k : l'effacement de la copie de secours est imité (testé dans startupUpgrade.test).
jest.mock('@/hooks/startupUpgrade', () => ({
  eraseSafetyCopyLocked: jest.fn(),
  reshelterSafetyCopyLocked: jest.fn(async () => undefined),
}));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { eraseSafetyCopyLocked: eraseSafety } = jest.requireMock('@/hooks/startupUpgrade') as {
  eraseSafetyCopyLocked: jest.Mock;
};

/** Partage qui attend `finish()` : la feuille du système reste ouverte jusque-là. */
const pendingShare = () => {
  let finish: () => void = () => undefined;
  const shared: string[] = [];
  const share = jest.fn(
    (path: string) =>
      new Promise<void>((resolve) => {
        shared.push(path);
        finish = resolve;
      }),
  );
  return { share, shared, finish: () => finish() };
};

describe('useBackupExport', () => {
  let dir: ReturnType<typeof tempDir>;
  let backups: string;
  let files: BackupStorage;
  let db: Db;
  const depsWith = (share: BackupDeps['share']): BackupDeps => ({ files, share, open: openNode });

  beforeEach(async () => {
    dir = tempDir();
    backups = dir.path('sauvegardes');
    const storage = nodeStorage(backups);
    files = { ...storage, clear: jest.fn(storage.clear), newDir: jest.fn(storage.newDir) };
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    mockDb = db;
    log.mockClear();
    eraseSafety.mockReset();
    eraseSafety.mockResolvedValue('erased');
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
    dir.remove();
  });

  it('SEC-10 : aucun vidage au montage, même si `deps` change d’identité', async () => {
    const share = jest.fn(async () => undefined);
    const { rerender, unmount } = await renderHook(
      ({ deps }: { deps: BackupDeps }) => useBackupExport(deps),
      {
        initialProps: { deps: depsWith(share) },
      },
    );
    await rerender({ deps: depsWith(share) });
    await act(async () => undefined);
    expect(files.clear).not.toHaveBeenCalled();
    await unmount();
  });

  it('SEC-10 : un second écran monté pendant un partage ne vide pas le dossier', async () => {
    const { share, shared, finish } = pendingShare();
    const first = await renderHook(() => useBackupExport(depsWith(share)));
    let running: Promise<void> = Promise.resolve();
    await act(async () => {
      running = first.result.current.exportNow();
    });
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    // Le seul vidage est celui du début de l'export en cours.
    expect(files.clear).toHaveBeenCalledTimes(1);
    const second = await renderHook(() => useBackupExport(depsWith(share)));
    await act(async () => undefined);
    expect(files.clear).toHaveBeenCalledTimes(1);
    expect(existsSync(shared[0] ?? '')).toBe(true);
    // Le second écran ne lance pas d'autre export, ni de vidage, pendant ce temps.
    await act(() => second.result.current.exportNow());
    expect(share).toHaveBeenCalledTimes(1);
    expect(files.clear).toHaveBeenCalledTimes(1);
    expect(existsSync(shared[0] ?? '')).toBe(true);
    finish();
    await act(() => running);
    expect(existsSync(shared[0] ?? '')).toBe(false);
    await first.unmount();
    await second.unmount();
  });

  it('deux appels directs de exportNow : un seul export', async () => {
    const { share, finish } = pendingShare();
    const { result, unmount } = await renderHook(() => useBackupExport(depsWith(share)));
    let first: Promise<void> = Promise.resolve();
    let second: Promise<void> = Promise.resolve();
    await act(async () => {
      first = result.current.exportNow();
      second = result.current.exportNow();
    });
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    finish();
    await act(async () => {
      await Promise.all([first, second]);
    });
    expect(share).toHaveBeenCalledTimes(1);
    expect(files.newDir).toHaveBeenCalledTimes(1);
    await unmount();
  });

  it('l’export attend la fin du vidage du dossier avant d’y écrire', async () => {
    mkdirSync(join(backups, 'ancien'), { recursive: true });
    writeFileSync(join(backups, 'ancien', 'reste.db'), 'x');
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const realClear = files.clear;
    files.clear = jest.fn(async () => {
      await gate;
      await realClear();
    });
    const share = jest.fn(async (path: string) => {
      expect(existsSync(path)).toBe(true);
    });
    const { result, unmount } = await renderHook(() => useBackupExport(depsWith(share)));
    let running: Promise<void> = Promise.resolve();
    await act(async () => {
      running = result.current.exportNow();
    });
    await act(async () => undefined);
    expect(files.newDir).not.toHaveBeenCalled();
    release();
    await act(() => running);
    expect(share).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalledWith('BACKUP_EXPORT_FAILED');
    expect(result.current.failed).toBe(false);
    await unmount();
  });

  it('après un partage réussi, un échec de la date n’annonce pas un export raté', async () => {
    mockDb = {
      ...db,
      execute: (sql, params) =>
        /^INSERT INTO settings/.test(sql)
          ? Promise.reject(new Error('disque plein'))
          : db.execute(sql, params),
    };
    const share = jest.fn(async () => undefined);
    const { result, unmount } = await renderHook(() => useBackupExport(depsWith(share)));
    await act(() => result.current.exportNow());
    expect(share).toHaveBeenCalledTimes(1);
    expect(result.current.failed).toBe(false);
    expect(log).toHaveBeenCalledWith('LAST_BACKUP_SAVE_FAILED');
    expect(log).not.toHaveBeenCalledWith('BACKUP_EXPORT_FAILED');
    await unmount();
  });

  it('un rechargement qui échoue après la date notée n’annonce pas un export raté', async () => {
    const stop = onDataChanged(() => {
      throw new Error('écran en erreur');
    });
    const share = jest.fn(async () => undefined);
    const { result, unmount } = await renderHook(() => useBackupExport(depsWith(share)));
    await act(() => result.current.exportNow());
    stop();
    expect(result.current.failed).toBe(false);
    expect(await settingsRepo(db).lastBackupDate()).not.toBeNull();
    expect(log).toHaveBeenCalledWith('LAST_BACKUP_SAVE_FAILED');
    await unmount();
  });

  // Ticket 111k (ADR-010 point 8) : marque propre posée avant l'effacement, retirée s'il aboutit.
  const okShare = async () => undefined;
  const exportWith = async (share: BackupDeps['share']) => {
    const hook = await renderHook(() => useBackupExport(depsWith(share)));
    await act(() => hook.result.current.exportNow());
    await hook.unmount();
    return hook.result.current;
  };
  const pending = () => settingsRepo(db).safetyErasePending();

  it.each(['erased', 'none'])(
    '111k : marque posée avant l’effacement, retirée sur %s',
    async (outcome) => {
      let pendingAtErase = false;
      let dateAtErase: string | null = null;
      eraseSafety.mockImplementation(async () => {
        pendingAtErase = await pending();
        dateAtErase = await settingsRepo(db).lastBackupDate();
        return outcome;
      });
      await exportWith(okShare);
      expect(eraseSafety).toHaveBeenCalledTimes(1);
      expect([pendingAtErase, dateAtErase !== null]).toEqual([true, true]);
      expect(await pending()).toBe(false);
    },
  );

  it.each(['failed', 'skipped'])(
    '111k : %s garde la marque, le démarrage suivant réessaie',
    async (outcome) => {
      eraseSafety.mockResolvedValueOnce(outcome);
      const state = await exportWith(okShare);
      // Rien à l'écran.
      expect([state.failed, state.busy]).toEqual([false, false]);
      expect(await pending()).toBe(true);
      resetStartupCleanupForTests();
      await retrySafetyEraseAtStartup(db);
      expect(eraseSafety).toHaveBeenCalledTimes(2);
      expect(await pending()).toBe(false);
    },
  );

  it('111k : marque absente du fichier ; sa restauration ne déclenche aucun effacement', async () => {
    eraseSafety.mockResolvedValue('failed');
    await exportWith(okShare);
    const copy = dir.path('copie.db');
    const state = await exportWith(async (path) => copyFileSync(path, copy));
    // Une marque copiée ferait refuser la sauvegarde par sa vérification (clé inconnue).
    expect(state.failed).toBe(false);
    const restored = openNodeDb(copy);
    expect(await settingsRepo(restored).lastBackupDate()).not.toBeNull();
    expect(await settingsRepo(restored).safetyErasePending()).toBe(false);
    eraseSafety.mockClear();
    resetStartupCleanupForTests();
    await retrySafetyEraseAtStartup(restored);
    expect(eraseSafety).not.toHaveBeenCalled();
    await restored.close();
  });

  it('111k M14 : l’export reste `busy` tant que l’effacement est en cours', async () => {
    let release: () => void = () => undefined;
    eraseSafety.mockImplementation(
      () => new Promise((resolve) => (release = () => resolve('erased'))),
    );
    const { result, unmount } = await renderHook(() => useBackupExport(depsWith(okShare)));
    let running: Promise<void> = Promise.resolve();
    await act(async () => {
      running = result.current.exportNow();
    });
    await waitFor(() => expect(eraseSafety).toHaveBeenCalledTimes(1));
    expect(result.current.busy).toBe(true);
    expect(fileLock.holder()).toBe('export');
    release();
    await act(() => running);
    expect(result.current.busy).toBe(false);
    await unmount();
  });

  it('111k : sauvegarde en échec, rien n’est effacé ni marqué', async () => {
    const state = await exportWith(async () => Promise.reject(new Error('partage impossible')));
    expect(state.failed).toBe(true);
    expect(eraseSafety).not.toHaveBeenCalled();
    expect(await pending()).toBe(false);
  });

  it('111k : date non notée, rien n’est effacé', async () => {
    mockDb = {
      ...db,
      execute: (sql, params) =>
        /^INSERT INTO settings/.test(sql)
          ? Promise.reject(new Error('disque plein'))
          : db.execute(sql, params),
    };
    await exportWith(okShare);
    expect(eraseSafety).not.toHaveBeenCalled();
  });
});
