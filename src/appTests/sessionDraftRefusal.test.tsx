// Annuler et rétablir pendant l'appel de cette séance (ticket 066d, EX-14, F-13, Q16) : au refus
// DRAFT_IN_PROGRESS, « seulement abandonné » si le brouillon lu de cette séance ne peut plus être
// repris ; sinon (autre séance, pas encore lu, lecture en échec) le texte du 065. Vraie base
// node:sqlite et jeu fictif : créneau du mercredi 17:30, Poussins (actif) ; Aînés, lié au créneau
// puis archivé, seul groupe du brouillon (sinon NOT_FOUND passerait avant). Horloge au 27/11/2026.
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import SessionDetail from '@/app/seances/[id]';
import CancelSession from '@/app/seances/annuler';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import type { RollCallDraft } from '@/data/draftsRepo';
import { log } from '@/data/log';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

type Read = () => Promise<RollCallDraft | null>;
let mockDb: Db | null = null;
/** Lecture du brouillon par l'écran, remplacée quand elle est donnée ; lectures finies. */
let mockGet: ((read: Read) => Promise<RollCallDraft | null>) | null = null;
let mockDone = 0;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/draftsRepo', () => {
  const actual = jest.requireActual('@/data/draftsRepo');
  return {
    ...actual,
    draftsRepo: (db: Db) => {
      const repo = actual.draftsRepo(db);
      const get = async () => {
        const draft = await (mockGet ? mockGet(repo.get) : repo.get());
        mockDone += 1;
        return draft;
      };
      return { ...repo, get };
    },
  };
});

const routes = {
  _layout: RootStack,
  ...tabRoutes,
  'seances/annuler': CancelSession,
  'seances/[id]': SessionDetail,
};
const DATE = '2026-11-18';
const d = labels.draft;

describe('Annuler et rétablir pendant l’appel de cette séance (ticket 066d)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    const { lastInsertRowId: aines } = await db.execute(
      "INSERT INTO groups (season_id, name, archived_at) VALUES (?, 'Aînés', '2026-11-19')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups VALUES (?, ?)', [s.slotId, aines]);
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, '17:32', '2026-11-18T17:32:00')",
      [s.seasonId, s.slotId, DATE],
    );
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?)', [aines]);
    mockDb = db;
    mockGet = null;
    mockDone = 0;
    jest.mocked(log).mockClear();
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const states = () =>
    db.query<{ state: string }>('SELECT state FROM sessions WHERE slot_id = ? AND date = ?', [
      s.slotId,
      DATE,
    ]);
  /** Écrans : ouverture (bouton affiché), appui, et séances attendues ensuite (rien d'écrit). */
  const SCREENS = [
    {
      name: 'annuler',
      button: labels.cancelSession.unscheduled,
      open: async () => {
        await renderRouter(routes, {
          initialUrl: `/seances/annuler?creneau=${s.slotId}&date=${DATE}`,
        });
      },
      kept: [],
    },
    {
      name: 'rétablir',
      button: labels.closedSession.restore,
      open: async () => {
        const { lastInsertRowId: id } = await db.execute(
          "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', 'cancelled')",
          [s.seasonId, s.slotId, DATE],
        );
        await db.execute('INSERT INTO session_groups VALUES (?, ?)', [id, s.groupId]);
        await renderRouter(routes, { initialUrl: `/seances/${id}` });
      },
      kept: [{ state: 'cancelled' }],
    },
  ];
  type Screen = (typeof SCREENS)[number];
  const press = async (screenUnderTest: Screen) =>
    fireEvent.press(await screen.findByRole('button', { name: screenUnderTest.button }));
  /** Affichage du texte attendu, l'autre absent, bouton gardé, rien d'écrit. */
  const expectRefusal = async (sc: Screen, shown: string, hidden: string) => {
    expect(await screen.findByText(shown)).toBeTruthy();
    expect(screen.queryByText(hidden)).toBeNull();
    expect(await screen.findByRole('button', { name: sc.button })).toBeEnabled();
    expect(await states()).toEqual(sc.kept);
  };
  const readShown = async () => {
    await waitFor(() => expect(mockDone).toBeGreaterThan(0));
    await act(async () => {});
  };

  describe.each(SCREENS)('$name', (sc) => {
    it('EX-14 F-13 Q16 brouillon de cette séance qui ne peut plus être repris : « seulement abandonné »', async () => {
      await sc.open();
      await readShown();
      await press(sc);
      await expectRefusal(sc, d.notRecordable, d.sameSession);
    });

    it.each([
      ['d’un autre créneau', (r: RollCallDraft) => ({ ...r, slotId: (r.slotId ?? 0) + 1 })],
      ['d’une autre date', (r: RollCallDraft) => ({ ...r, date: '2026-11-11' })],
    ])('EX-14 Q16 brouillon lu %s : repli sur le texte du 065', async (_, change) => {
      mockGet = (read) => read().then((r) => r && change(r));
      await sc.open();
      await readShown();
      await press(sc);
      await expectRefusal(sc, d.sameSession, d.notRecordable);
    });

    it('EX-14 Q16 lecture du brouillon en échec : repli sur le texte du 065', async () => {
      mockGet = () => Promise.reject(new Error('lecture'));
      await sc.open();
      await waitFor(() => expect(log).toHaveBeenCalledWith('DRAFT_LOAD_FAILED', {}));
      await press(sc);
      await expectRefusal(sc, d.sameSession, d.notRecordable);
    });

    it('EX-14 Q16 relecture en échec après un brouillon non repris : repli sur le texte du 065', async () => {
      await sc.open();
      await readShown();
      mockGet = () => Promise.reject(new Error('lecture'));
      await act(async () => notifyDataChanged());
      await waitFor(() => expect(log).toHaveBeenCalledWith('DRAFT_LOAD_FAILED', {}));
      await press(sc);
      await expectRefusal(sc, d.sameSession, d.notRecordable);
    });

    it('EX-14 Q16 appui avant la fin de la lecture : le texte se corrige une fois le brouillon lu', async () => {
      let release = () => {};
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      mockGet = (read) => gate.then(read);
      await sc.open();
      await press(sc);
      expect(await screen.findByText(d.sameSession)).toBeTruthy();
      await act(async () => release());
      await expectRefusal(sc, d.notRecordable, d.sameSession);
    });
  });
});
