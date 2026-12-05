// Ticket 111o (ABS-05, EX-44, ADR-010 point 8) : « Rétablir la séance » de l'historique
// (ClosedSession, seul chemin d'écran de `restore`) efface la copie de secours de l'ancienne
// version après l'écriture réussie et le rechargement des écrans ; un refus n'efface rien. Vraie
// base node:sqlite et jeu fictif ; l'effacement est imité (testé dans safetyCopyTrigger.test).
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import SessionDetail from '@/app/seances/[id]';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { onDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const steps: string[] = [];
const mockTrigger = jest.fn();
jest.mock('@/hooks/useStartupCleanup', () => ({
  eraseSafetyCopyAfterBackup: async (db: unknown) => mockTrigger(db),
}));

const routes = { _layout: RootStack, ...tabRoutes, 'seances/[id]': SessionDetail };
const c = labels.closedSession;

describe('Rétablir une séance efface la copie de secours (111o)', () => {
  let db: Db;
  let s: Seeded;
  let stop: () => void = () => undefined;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    mockTrigger.mockReset().mockImplementation(() => steps.push('effacement'));
    steps.length = 0;
    stop = onDataChanged(() => steps.push('rechargement'));
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    stop();
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const cancelled = async () => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, '2026-11-18', '17:30', 'cancelled')",
      [s.seasonId, s.slotId],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
    return id;
  };

  it('ABS-05 : séance rétablie : copie effacée, après le rechargement des écrans', async () => {
    const id = await cancelled();
    const router = await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    await waitFor(() => expect(router.getPathname()).toBe('/historique'));
    expect(mockTrigger.mock.calls).toEqual([[db]]);
    expect(steps.indexOf('rechargement')).toBeLessThan(steps.indexOf('effacement'));
  });

  it('ABS-05 : l’effacement, même sans fin, n’est pas attendu : retour à l’historique', async () => {
    mockTrigger.mockImplementation(() => new Promise(() => undefined));
    const id = await cancelled();
    const router = await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    await waitFor(() => expect(router.getPathname()).toBe('/historique'));
    expect(mockTrigger).toHaveBeenCalledTimes(1);
  });

  it('ABS-05 : rétablir refusé (créneau sans groupe) : rien effacé', async () => {
    const id = await cancelled();
    await renderRouter(routes, { initialUrl: `/seances/${id}` });
    await db.execute('DELETE FROM slot_groups WHERE slot_id = ?', [s.slotId]);
    await fireEvent.press(await screen.findByRole('button', { name: c.restore }));
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expect(mockTrigger).not.toHaveBeenCalled();
  });
});
