// Appel d'un créneau à deux groupes (052b1, RM-03, EX-14, EX-34), sur node:sqlite et le jeu fictif,
// plus Aînés lié au créneau : Lou Essai y est inscrite, Alix Exemple aussi (aux deux groupes).
import { router, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import NewMember from '@/app/membres/nouveau';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { draftsRepo } from '@/data/draftsRepo';
import { groupsRepo } from '@/data/groupsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { notifyDataChanged } from '@/hooks/dataChanged';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

// Pile comme dans l'appli (`_layout.tsx`) : l'appel reste ouvert sous Nouveau membre (EX-12).
const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'membres/nouveau': NewMember,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.rollCall;
const st = labels.statuses;
const DATE = '2026-11-18';
/** Avance l'horloge figée (« Appel enregistré » reste 1,2 s). */
const elapse = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });
/** Attend qu'une lecture de la base donne la valeur voulue (écritures du brouillon en arrière-plan). */
const eventually = async <T,>(read: () => Promise<T>, expected: T) => {
  for (let i = 0; i < 100; i++) {
    if (JSON.stringify(await read()) === JSON.stringify(expected)) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  expect(await read()).toEqual(expected);
};

describe('Appel d’un créneau à deux groupes (RM-03, EX-14, EX-34, ticket 052b1)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  const insert = async (sql: string, params: (string | number)[]) =>
    (await db.execute(sql, params)).lastInsertRowId;
  const enroll = (memberId: number, groupId: number) =>
    db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
      [memberId, groupId],
    );
  /** Groupe lié au créneau, avec un membre inscrit. */
  const linkedGroup = async (name: string, member: [string, string]) => {
    const id = await insert('INSERT INTO groups (season_id, name) VALUES (?, ?)', [
      s.seasonId,
      name,
    ]);
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    const memberId = await insert(
      'INSERT INTO members (last_name, first_name) VALUES (?, ?)',
      member,
    );
    await enroll(memberId, id);
    return id;
  };
  let louId = 0;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    ainesId = await linkedGroup('Aînés', ['Essai', 'Lou']);
    louId = (await db.query<{ id: number }>("SELECT id FROM members WHERE first_name = 'Lou'"))[0]
      ?.id as number;
    await enroll(s.memberId, ainesId);
    mockDb = db;
    // Horloge figée : mercredi 18/11/2026 18:00, pendant la séance du jeu fictif.
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const openCall = () => open(`/appel?creneau=${s.slotId}&date=${DATE}`);
  const names = () => screen.getAllByTestId('roll-call-name').map((n) => n.props.children);
  const ids = async (sql: string, params: number[] = []) =>
    (await db.query<{ group_id: number }>(sql, params)).map((r) => r.group_id);
  const draftGroups = () => ids('SELECT group_id FROM roll_call_draft_groups ORDER BY group_id');
  const both = () => [s.groupId, ainesId].sort((a, b) => a - b);
  const archiveAines = () =>
    db.execute("UPDATE groups SET archived_at = '2026-11-18' WHERE id = ?", [ainesId]);
  /** Enregistre, puis rend les groupes crédités et `group_count` de la séance. */
  const save = async () => {
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    const [session] = await db.query<{ id: number; group_count: number }>(
      'SELECT id, group_count FROM sessions WHERE slot_id = ? AND date = ?',
      [s.slotId, DATE],
    );
    const groupIds = await ids('SELECT group_id FROM session_groups WHERE session_id = ?', [
      session?.id ?? 0,
    ]);
    // Le retour à l'Historique (1,2 s) se fait dans ce test, pas pendant le suivant.
    await elapse(1500);
    return { groupIds: groupIds.sort((a, b) => a - b), groupCount: session?.group_count };
  };

  it('RM-03 EX-34 les deux groupes listés (membre commun une fois) et crédités, group_count 2', async () => {
    await openCall();
    await fireEvent.press(await row('Lou Essai', st.present));
    expect(names()).toEqual(['Lou Essai', 'Alix Exemple', 'Sam Fictif']);
    expect(await save()).toEqual({ groupIds: both(), groupCount: 2 });
    expect(
      await db.query(
        'SELECT a.member_id, a.status FROM attendances a JOIN sessions se ON se.id = a.session_id WHERE se.date = ? ORDER BY a.member_id',
        [DATE],
      ),
    ).toHaveLength(3);
  });

  it('EX-14 fermé puis rouvert : brouillon des deux groupes repris avec ses statuts', async () => {
    await open('/');
    await act(async () => {
      router.push(`/appel?creneau=${s.slotId}&date=${DATE}`);
    });
    await fireEvent.press(await row('Lou Essai', st.present));
    await eventually(draftGroups, both());
    await act(async () => {
      router.back();
    });
    await fireEvent.press(await screen.findByRole('button', { name: labels.draft.resume }));
    expect(await row('Lou Essai', st.absent)).toBeTruthy();
    expect(names()).toEqual(['Lou Essai', 'Alix Exemple', 'Sam Fictif']);
    expect(await save()).toEqual({ groupIds: both(), groupCount: 2 });
  });

  /** La prochaine transaction passe par `wrap`, qui reçoit l'appel d'origine. */
  const nextTransaction = (wrap: (run: () => Promise<unknown>) => Promise<unknown>) => {
    const original = db.transaction.bind(db);
    db.transaction = ((fn: Parameters<Db['transaction']>[0]) => {
      db.transaction = original;
      return wrap(() => original(fn));
    }) as Db['transaction'];
  };

  it('EX-14 RM-03 deux appuis rapides, 1re réponse retenue, groupe archivé entre-temps : dans l’ordre, crédité', async () => {
    await openCall();
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    // Le groupe est archivé après l'écriture du brouillon, avant que l'écran en ait la réponse.
    nextTransaction(async (run) => {
      await gate;
      const value = await run();
      await archiveAines();
      return value;
    });
    await fireEvent.press(await row('Lou Essai', st.present));
    await fireEvent.press(await row('Lou Essai', st.absent));
    await act(async () => release());
    await eventually(
      () => db.query('SELECT status FROM roll_call_draft_statuses'),
      [{ status: 'late' }],
    );
    expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
    expect(await save()).toEqual({ groupIds: both(), groupCount: 2 });
  });

  it('EX-14 RM-03 première écriture en échec puis groupe archivé : l’enregistrement ne l’envoie pas', async () => {
    await openCall();
    nextTransaction(() => Promise.reject(new Error('base occupée')));
    await fireEvent.press(await row('Sam Fictif', st.present));
    expect(await screen.findByText(labels.draft.writeFailed)).toBeTruthy();
    await archiveAines();
    await act(async () => notifyDataChanged());
    expect(await save()).toEqual({ groupIds: [s.groupId], groupCount: 1 });
  });

  /** Brouillon de la séance sur les deux groupes, Lou absente (appel fermé en plein milieu). */
  const resumedDraft = async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, ?, '18:00', '2026-11-18T18:01')",
      [s.seasonId, s.slotId, DATE],
    );
    await db.execute('INSERT INTO roll_call_draft_groups VALUES (1, ?), (1, ?)', [
      s.groupId,
      ainesId,
    ]);
    await db.execute("INSERT INTO roll_call_draft_statuses VALUES (1, ?, 'absent')", [louId]);
  };

  it('EX-14 EX-15 appel repris avec un groupe archivé : après « Enregistrer », message et liste restent', async () => {
    await resumedDraft();
    await archiveAines();
    await openCall();
    expect(await row('Lou Essai', st.absent)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    await elapse(600);
    expect(screen.getByText(t.saved)).toBeTruthy();
    expect(names()).toEqual(['Lou Essai', 'Alix Exemple', 'Sam Fictif']);
    await elapse(1000);
  });

  it.each([
    ['abandonné depuis l’accueil', () => draftsRepo(db).discard(), () => both()],
    ['effacé avec un de ses groupes', () => groupsRepo(db).remove(ainesId), () => [s.groupId]],
  ])(
    'EX-14 brouillon %s pendant l’appel : l’appui suivant le recrée, sans refus',
    async (_c, drop, expected) => {
      await resumedDraft();
      await openCall();
      expect(await row('Lou Essai', st.absent)).toBeTruthy();
      await drop();
      await act(async () => notifyDataChanged());
      await fireEvent.press(await row('Sam Fictif', st.present));
      await eventually(draftGroups, expected());
      expect(screen.queryByText(labels.draft.writeFailed)).toBeNull();
      expect((await save()).groupIds).toEqual(expected());
    },
  );

  it('EX-12 groupe affiché : premier groupe appelé actif et lié au créneau, sinon actif seulement', async () => {
    await resumedDraft();
    await db.execute('DELETE FROM slot_groups WHERE group_id = ?', [ainesId]);
    await openCall();
    expect(await screen.findByRole('header', { name: 'Poussins' })).toBeTruthy();
    expect(await row('Lou Essai', st.absent)).toBeTruthy();
  });

  it('EX-12 un groupe lié pendant l’appel : ni titre, ni groupe de « Ajouter un membre », ni appelé au retour', async () => {
    const screenRouter = await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    // « Abeilles » passe avant « Aînés » par son nom.
    const abeillesId = await linkedGroup('Abeilles', ['Témoin', 'Noa']);
    await act(async () => notifyDataChanged());
    expect(screen.getByRole('header', { name: 'Aînés' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/membres/nouveau'));
    expect(await screen.findByText(labels.memberForm.rollCallNote('Aînés', null))).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(labels.memberForm.firstName), 'Yanis');
    await fireEvent.changeText(screen.getByLabelText(labels.memberForm.lastName), 'Colin');
    await fireEvent.press(screen.getByRole('button', { name: labels.memberForm.rollCallCreate }));
    await waitFor(() => expect(screenRouter.getPathname()).toBe('/appel'));
    // Le nouveau membre est inscrit au premier groupe (052d : choix du groupe).
    expect(await row('Yanis Colin', st.present)).toBeTruthy();
    expect(screen.queryByText('Noa Témoin')).toBeNull();
    const { groupIds } = await save();
    expect(groupIds).not.toContain(abeillesId);
    expect(groupIds).toEqual(both());
  });

  it('RM-03 un groupe appelé archivé avant le premier appui sort de l’appel : brouillon et crédit sans lui', async () => {
    await openCall();
    expect(await row('Lou Essai', st.present)).toBeTruthy();
    await archiveAines();
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText('Lou Essai')).toBeNull());
    await fireEvent.press(await row('Sam Fictif', st.present));
    await eventually(draftGroups, [s.groupId]);
    expect(await save()).toEqual({ groupIds: [s.groupId], groupCount: 1 });
  });

  it.each([
    ['RM-03 tous les groupes appelés archivés avant le premier appui', false],
    ['F-11 plus de 50 groupes actifs au créneau, dès l’ouverture', true],
  ])('%s : appel introuvable, rien à enregistrer', async (_c, tooMany) => {
    for (let i = 0; tooMany && i < 49; i++) await linkedGroup(`G${i}`, ['Témoin', `N${i}`]);
    await openCall();
    if (!tooMany) {
      expect(await row('Lou Essai', st.present)).toBeTruthy();
      await db.execute("UPDATE groups SET archived_at = '2026-11-18'");
      await act(async () => notifyDataChanged());
    }
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
  });

  it('EX-09 accueil : « Maintenant » compte les membres de tous les groupes actifs du créneau, une fois chacun', async () => {
    await open('/');
    expect(
      await screen.findByText(labels.home.session('17:30', '19:00', 'Gymnase', 3)),
    ).toBeTruthy();
  });
});
