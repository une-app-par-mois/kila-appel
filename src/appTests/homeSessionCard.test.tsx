// Carte de la séance de l'accueil, cas limites du ticket 081b (revue) : identifiant de la séance
// enregistrée introuvable ou en échec, proposition en échec. Vraie base node:sqlite et jeu fictif
// (créneau du mercredi 17:30–19:00, séance du 25/11 enregistrée) ; la lecture ciblée est simulée
// par défaut avec le vrai module.
import { Stack } from 'expo-router';
import { act, renderHook, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { useProposedSession } from '@/hooks/useRollCall';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/sessionLookup', () => {
  const actual = jest.requireActual('@/data/sessionLookup');
  return { recordedSessionId: jest.fn(actual.recordedSessionId) };
});
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const { recordedSessionId: lookup } = jest.requireMock('@/data/sessionLookup') as {
  recordedSessionId: jest.Mock;
};

const routes = { _layout: () => <Stack screenOptions={{ headerShown: false }} />, ...tabRoutes };
const h = labels.home;
const isDisabled = (el: { props: { accessibilityState?: { disabled?: boolean } } }) =>
  el.props.accessibilityState?.disabled === true;

describe('Carte de la séance : cas limites (ticket 081b)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    lookup.mockReset();
    lookup.mockImplementation(jest.requireActual('@/data/sessionLookup').recordedSessionId);
    log.mockClear();
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 25, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-09 identifiant introuvable : « Voir la séance » reste, désactivé', async () => {
    lookup.mockResolvedValue(null);
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(h.moments.recorded)).toBeTruthy();
    expect(isDisabled(await screen.findByRole('button', { name: h.viewSession }))).toBe(true);
  });

  it('EX-09 ABS-04 lecture de l’identifiant en échec : séance gardée, bouton désactivé, journal sans nom', async () => {
    lookup.mockRejectedValue(new Error('Alix Exemple'));
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(h.moments.recorded)).toBeTruthy();
    expect(isDisabled(await screen.findByRole('button', { name: h.viewSession }))).toBe(true);
    expect(log).toHaveBeenCalledWith('RECORDED_SESSION_LOOKUP_FAILED', { slotId: s.slotId });
    expect(JSON.stringify(log.mock.calls)).not.toContain('Alix');
  });

  it('EX-09 proposition relue en échec : ni « Aucune séance à proposer. » ni « Nouvel appel » de la carte', async () => {
    await db.execute("UPDATE slots SET schedule_from = '2026-12-01'");
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(labels.rollCall.noSession)).toBeTruthy();
    expect(screen.getByTestId('now-actions')).toBeTruthy();
    const query = db.query.bind(db);
    jest
      .spyOn(db, 'query')
      .mockImplementation((sql, params) =>
        sql.includes('FROM seasons') ? Promise.reject(new Error('lecture')) : query(sql, params),
      );
    await act(async () => notifyDataChanged());
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(screen.queryByText(labels.rollCall.noSession)).toBeNull();
    expect(screen.queryByTestId('now-actions')).toBeNull();
  });

  it('EX-18 hook : `recordedId` de la séance enregistrée ; sans appel fait, `null` et aucune lecture', async () => {
    lookup.mockResolvedValue(7);
    const { result } = await renderHook(() =>
      useProposedSession({ date: '2026-11-25', time: '18:00' }),
    );
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.session?.recorded).toBe(true);
    expect(result.current.recordedId).toBe(7);
    expect(lookup).toHaveBeenCalledWith(db, s.slotId, '2026-11-25');
    lookup.mockClear();
    const { result: open } = await renderHook(() =>
      useProposedSession({ date: '2026-11-18', time: '18:00' }),
    );
    await waitFor(() => expect(open.current.loaded).toBe(true));
    expect(open.current.session?.recorded).toBe(false);
    expect(open.current.recordedId).toBeNull();
    expect(lookup).not.toHaveBeenCalled();
  });
});
