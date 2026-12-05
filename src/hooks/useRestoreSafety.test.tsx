/**
 * @jest-environment node
 */
// Ticket 111l, EX-20, ABS-05 (zone sensible) : après une restauration réussie depuis l'écran
// Restauration, la copie de secours de l'ancienne version est effacée (eraseSafetyCopyLocked),
// une fois les relances annulées et les écrans prévenus ; jamais mise de côté (décision du porteur
// du 2026-12-04). Un effacement en échec ne défait pas la restauration. Vrai cycle sur node:fs et
// node:sqlite, jeu fictif ; horloge figée au 27/11/2026.
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native';
import { nodePicker, nodeStorage, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { backupFile, refusedFiles } from '@/__fixtures__/restoreFiles';
import { seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { onDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { useRestore } from '@/hooks/useRestore';

let mockDb: Db | null = null;
const mockOrder: string[] = [];
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => mockOrder.push('annulation')),
  dismissAllReminders: jest.fn(async () => {
    mockOrder.push('retrait');
  }),
}));
jest.mock('@/hooks/startupUpgrade', () => ({
  eraseSafetyCopyLocked: jest.fn(),
  shelterSafetyCopyLocked: jest.fn(),
}));
const upgrade = jest.requireMock('@/hooks/startupUpgrade') as Record<
  'eraseSafetyCopyLocked' | 'shelterSafetyCopyLocked',
  jest.Mock
>;

let dir: ReturnType<typeof tempDir>;
let db: Db;
let picker: ReturnType<typeof nodePicker>;
let deps: RestoreDeps;
const nav = { onCancel: jest.fn(), onDone: jest.fn() };

beforeEach(async () => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  dir = tempDir();
  picker = nodePicker(dir.path('DocumentPicker'));
  deps = {
    files: nodeStorage(dir.path('restauration')),
    open: openNode,
    pick: () => picker.pick(),
    removePicked: picker.removePicked,
    clearPicked: picker.clearPicked,
  };
  db = await prepareDatabase(openNodeDb());
  await seed(db);
  mockDb = db;
  mockOrder.length = 0;
  upgrade.eraseSafetyCopyLocked.mockReset();
  upgrade.eraseSafetyCopyLocked.mockImplementation(async () => {
    mockOrder.push(`copie effacée ${fileLock.holder()}`);
    return 'erased';
  });
});
afterEach(async () => {
  await cleanup();
  await waitFor(() => expect(fileLock.holder()).toBeNull());
  jest.useRealTimers();
  mockDb = null;
  await db.close();
  dir.remove();
});

/** Lance l'écran, confirme, et attend l'état final. */
const restoreWith = async (step: string) => {
  const { result } = await renderHook(() => useRestore(deps, nav));
  if (step === 'done') {
    await waitFor(() => expect(result.current.state.step).toBe('confirm'));
    await act(async () => result.current.confirm());
  }
  await waitFor(() => expect(result.current.state.step).toBe(step));
};

describe('111l écran Restauration : copie de secours effacée après la réussite', () => {
  it('après les relances et la relecture des écrans, jamais mise de côté', async () => {
    picker.next = await backupFile(dir.path('choisi.db'));
    const off = onDataChanged(() => mockOrder.push('relecture'));
    await restoreWith('done');
    off();
    expect(mockOrder).toEqual(['annulation', 'retrait', 'relecture', 'copie effacée restore']);
    expect(upgrade.shelterSafetyCopyLocked).not.toHaveBeenCalled();
  });

  it('effacement en échec : la restauration tient (`done`)', async () => {
    upgrade.eraseSafetyCopyLocked.mockResolvedValue('failed');
    picker.next = await backupFile(dir.path('choisi.db'));
    await restoreWith('done');
    expect(upgrade.eraseSafetyCopyLocked).toHaveBeenCalledTimes(1);
    expect(nav.onDone).toHaveBeenCalled();
  });

  it('fichier refusé : rien n’est effacé', async () => {
    picker.next = dir.path('choisi.db');
    await refusedFiles['fichier texte'].write(picker.next);
    await restoreWith('rejected');
    expect(upgrade.eraseSafetyCopyLocked).not.toHaveBeenCalled();
  });
});
