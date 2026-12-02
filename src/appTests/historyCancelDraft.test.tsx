// Historique et appel en cours (ticket 057b, EX-14, EX-38, NF-06) : l'historique ne connaît que le
// créneau et la date de l'appel en cours, lus une fois ; aucun « Annuler » avant cette lecture, tous
// affichés si elle échoue (le refus du dépôt reste le garde-fou). Vraie base node:sqlite et jeu
// fictif ; horloge figée au vendredi 27/11/2026 10:00 : appels manquants des 18/11, 11/11, 04/11.
import { renderRouter, screen } from 'expo-router/testing-library';
import { seed } from '@/__fixtures__/seed';
import HistoryScreen from '@/app/(tabs)/historique';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import type { useRollCallStart } from '@/hooks/useRollCall';

let mockDb: Db | null = null;
/** Lectures du brouillon, et lecture remplacée (retenue ou en échec) quand elle est donnée. */
let mockReads = 0;
let mockGet: (() => Promise<null>) | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/draftsRepo', () => {
  const actual = jest.requireActual('@/data/draftsRepo');
  return {
    ...actual,
    draftsRepo: (db: Db) => {
      const repo = actual.draftsRepo(db);
      return {
        ...repo,
        get: () => {
          mockReads += 1;
          return mockGet ? mockGet() : repo.get();
        },
      };
    },
  };
});

const h = labels.history;
const cancelOf = (day: number) =>
  labels.home.cancelRow('Poussins', 'Mercredi', day, 'nov.', '17:30');
const missing = (day: string) =>
  labels.rowAccessibility(h.missingRow('Poussins'), h.missingWhen(day, '17:30'));
/** Historique seul, sans la barre d'onglets (qui lit aussi l'appel en cours). */
const open = () => renderRouter({ historique: HistoryScreen }, { initialUrl: '/historique' });

describe('Historique et appel en cours (ticket 057b)', () => {
  let db: Db;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    mockReads = 0;
    mockGet = null;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  // Ticket 073 (comme le 066d) : type exact, qui attrape aussi une fuite par union de types.
  it('EX-14 l’historique ne reçoit ni écriture ni autre champ du brouillon (type exact)', () => {
    type Equals<A, B> =
      (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
    // Route : forme normalisée par TypeScript (les deux `params` de `/appel` en une union).
    type Params =
      | { creneau: number; date: string; groupe?: undefined }
      | { groupe: number; date: string; creneau?: undefined };
    type Expected = {
      route: '/' | '/appel-libre' | { pathname: '/appel'; params: Params } | null;
      inProgress: { slotId: number | null; date: string } | null;
      inProgressKnown: boolean;
    };
    const exact: Equals<ReturnType<typeof useRollCallStart>, Expected> = true;
    expect(exact).toBe(true);
  });

  it('EX-14 une seule lecture de l’appel en cours par chargement de l’historique', async () => {
    await open();
    expect(await screen.findByRole('button', { name: cancelOf(18) })).toBeTruthy();
    expect(mockReads).toBe(1);
  });

  it('EX-38 D2 aucun « Annuler » tant que l’appel en cours n’est pas lu', async () => {
    mockGet = () => new Promise<null>(() => {});
    await open();
    expect(await screen.findByRole('button', { name: missing('Mer. 18/11') })).toBeTruthy();
    expect(screen.queryAllByRole('button', { name: /^Annuler, / })).toHaveLength(0);
  });

  it('NF-06 la ligne garde sa structure avant et après la lecture (focus du lecteur d’écran)', async () => {
    mockGet = () => new Promise<null>(() => {});
    await open();
    const zone = await screen.findByRole('button', { name: missing('Mer. 18/11') });
    // Zone d'appui déjà à part (espace réservé à droite) : elle ne porte pas le testID de la ligne.
    expect(zone.props.testID).toBeUndefined();
  });

  it('EX-38 D2 lecture de l’appel en cours en échec : « Annuler » affichés partout', async () => {
    mockGet = () => Promise.reject(new Error('lecture'));
    await open();
    expect(await screen.findByRole('button', { name: cancelOf(18) })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Annuler, / })).toHaveLength(3);
  });
});
