// Frise de l'accueil, entrée « Annuler la séance » (ticket 062b, EX-38, F-12, NF-06) : appui long
// et action accessible sur une pastille « À venir » ou « Préparée » → « Que s'est-il passé ? ».
// Vraie base node:sqlite et jeu fictif : Poussins le mercredi 17:30, séance du 25/11 enregistrée.
// Horloge figée au mercredi 11/11/2026 18:00 : la séance du 18/11 est à venir.
import { userEvent } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import CancelSession from '@/app/seances/annuler';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: () => null,
  'seances/[id]': () => null,
  'seances/annuler': CancelSession,
  'creneaux/nouveau': () => null,
};
const st = labels.strip.states;
/** Libellé d'une pastille du mercredi à 17:30, Poussins. */
const pill = (day: number, month: string, state: string) =>
  labels.strip.pill('Mercredi', day, month, '17:30', 'Poussins', state);
const cancelAction = { name: 'cancel', label: labels.strip.cancel };
type Router = Awaited<ReturnType<typeof renderRouter>>;

describe('Frise : annuler une séance à venir (ticket 062b)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 11, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  /** Ouvre l'accueil et attend la pastille demandée. */
  const open = async (name: string) => {
    const router = await renderRouter(routes, { initialUrl: '/' });
    return { router, target: await screen.findByRole('button', { name }) };
  };
  const at = (router: Router) => ({ path: router.getPathname(), params: router.getSearchParams() });
  const opened = (path: string, date: string) => ({
    path,
    params: expect.objectContaining({ creneau: String(s.slotId), date }),
  });
  /** Séance du créneau du jeu à cette date, dans cet état, groupe Poussins. */
  const add = async (date: string, state: string) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, date, '17:30', state],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
  };

  it('EX-38 F-12 appui long sur « À venir » ouvre « Que s’est-il passé ? »', async () => {
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    await fireEvent(target, 'longPress');
    expect(at(router)).toEqual(opened('/seances/annuler', '2026-11-18'));
  });

  it('EX-38 F-12 appui long sur « Préparée » ouvre « Que s’est-il passé ? »', async () => {
    await add('2026-11-18', 'prepared');
    const { router, target } = await open(pill(18, 'novembre', st.prepared));
    await fireEvent(target, 'longPress');
    expect(at(router)).toEqual(opened('/seances/annuler', '2026-11-18'));
  });

  it('EX-38 NF-06 action accessible « Annuler la séance » sur « À venir », même écran', async () => {
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    expect(target.props.accessibilityActions).toEqual([cancelAction]);
    await fireEvent(target, 'accessibilityAction', { nativeEvent: { actionName: 'cancel' } });
    expect(at(router)).toEqual(opened('/seances/annuler', '2026-11-18'));
  });

  it('EX-38 NF-06 action accessible « Annuler la séance » sur « Préparée »', async () => {
    await add('2026-11-18', 'prepared');
    const { target } = await open(pill(18, 'novembre', st.prepared));
    expect(target.props.accessibilityActions).toEqual([cancelAction]);
  });

  it('EX-38 NF-06 ni appui long ni action sur En cours, Fait, Appel manquant, Annulée, Non planifiée', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 18, 0));
    await add('2026-11-04', 'cancelled');
    await add('2026-10-28', 'unscheduled');
    const { router } = await open(pill(18, 'novembre', st.live));
    for (const name of [
      pill(18, 'novembre', st.live),
      pill(25, 'novembre', st.done),
      pill(11, 'novembre', st.missing),
      pill(4, 'novembre', st.cancelled),
      pill(28, 'octobre', st.unscheduled),
    ]) {
      const other = screen.getByRole('button', { name });
      expect(other.props.accessibilityActions).toBeUndefined();
      expect(other.props.onAccessibilityAction).toBeUndefined();
      expect(other.props.onLongPress).toBeUndefined();
    }
    expect(router.getPathname()).toBe('/');
  });

  it('EX-38 EX-36 (081c) ni appui long ni action sur « Préparée » quand c’est la séance du moment', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 12, 0));
    await add('2026-11-18', 'prepared');
    const { router, target } = await open(pill(18, 'novembre', st.preparedNow));
    expect(target.props.accessibilityActions).toBeUndefined();
    expect(target.props.onAccessibilityAction).toBeUndefined();
    expect(target.props.onLongPress).toBeUndefined();
    expect(router.getPathname()).toBe('/');
  });

  it('EX-35 EX-36 un appui lent (0,7 s) ouvre encore la préparation, pas l’annulation', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    await user.longPress(target, { duration: 700 });
    expect(at(router)).toEqual(opened('/appel', '2026-11-18'));
  });

  it('EX-38 un appui tenu 0,9 s ouvre l’annulation', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    await user.longPress(target, { duration: 900 });
    expect(at(router)).toEqual(opened('/seances/annuler', '2026-11-18'));
  });

  it('EX-38 F-12 parcours : appui long, « La séance a été annulée », la pastille dit « Annulée »', async () => {
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    await fireEvent(target, 'longPress');
    expect(await screen.findByRole('header', { name: labels.cancelSession.title })).toBeTruthy();
    await fireEvent.press(
      await screen.findByRole('button', { name: labels.cancelSession.cancelled }),
    );
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(
      await screen.findByRole('button', { name: pill(18, 'novembre', st.cancelled) }),
    ).toBeTruthy();
    const [row] = await db.query<{ state: string }>(
      'SELECT state FROM sessions WHERE slot_id = ? AND date = ?',
      [s.slotId, '2026-11-18'],
    );
    expect(row?.state).toBe('cancelled');
  });

  it('EX-35 EX-36 l’appui simple sur « À venir » ouvre toujours la préparation', async () => {
    const { router, target } = await open(pill(18, 'novembre', st.upcoming));
    await fireEvent.press(target);
    expect(at(router)).toEqual(opened('/appel', '2026-11-18'));
  });
});
