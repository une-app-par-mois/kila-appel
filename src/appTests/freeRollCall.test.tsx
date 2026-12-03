// Appel sans créneau d'avant la mise à jour (ticket 010c, EX-39) et ajout d'un membre pendant
// l'appel (EX-12), sur une vraie base node:sqlite et le jeu fictif : groupe Poussins, membres Alix
// Exemple et Sam Fictif. Le Nouvel appel (créneau ponctuel, ticket 085) : newRollCallSlot.test.tsx.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import RollCall from '@/app/appel';
import FreeRollCall from '@/app/appel-libre';
import NewMember from '@/app/membres/nouveau';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

// Pile comme dans l'appli (`_layout.tsx`) : l'appel reste ouvert sous Nouveau membre (EX-12).
const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: RollCall,
  'appel-libre': FreeRollCall,
  'membres/nouveau': NewMember,
};
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.rollCall;
const st = labels.statuses;
const row = (name: string, status: string) =>
  screen.findByRole('button', { name: t.row(name, status) });

describe('Appel sans créneau, ajout pendant l’appel (EX-12, EX-39)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le brouillon du jeu fictif bloquerait tout autre appel (ticket 011) : chaque test part sans.
    await db.execute('DELETE FROM roll_call_drafts');
    // Invitation à sauvegarder déjà vue : l'enregistrement revient à l'Historique (ticket 014d,
    // invitation testée dans backupReminder.test.tsx).
    await db.execute("INSERT INTO settings (key, value) VALUES ('backup_invite_seen', '1')");
    mockDb = db;
    // Horloge figée : mardi 17/11/2026 10:05, aucun créneau ce jour-là.
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 17, 10, 5) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  // Ticket 085 : le Nouvel appel crée un créneau ponctuel (newRollCallSlot.test.tsx) ; un brouillon
  // sans créneau d'avant la mise à jour se reprend toujours par `/appel?groupe=` (EX-14).
  it('EX-39 EX-14 brouillon sans créneau d’avant la mise à jour : repris par /appel?groupe=, séance sans créneau', async () => {
    await db.execute(
      "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, NULL, '2026-11-16', '10:05', '2026-11-16T10:06')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      s.groupId,
    ]);
    const router = await open(`/appel?groupe=${s.groupId}&date=2026-11-16`);
    expect(await screen.findByRole('header', { name: 'Poussins' })).toBeTruthy();
    expect(screen.getByText('Lun. 16/11/2026 · 10:05')).toBeTruthy();
    await fireEvent.press(await row('Sam Fictif', st.present));
    await fireEvent.press(screen.getByRole('button', { name: t.save }));
    expect(await screen.findByText(t.saved)).toBeTruthy();
    // Retour à l'Historique, pas au choix du groupe (ticket 013, décision du 2026-11-27).
    await waitFor(() => expect(router.getPathname()).toBe('/historique'), { timeout: 3000 });
    const sessions = await db.query<{ id: number; slot_id: number | null; start_time: string }>(
      "SELECT id, slot_id, start_time FROM sessions WHERE date = '2026-11-16'",
    );
    expect(sessions).toEqual([{ id: expect.any(Number), slot_id: null, start_time: '10:05' }]);
    expect(
      await db.query('SELECT member_id, status FROM attendances WHERE session_id = ?', [
        sessions[0]?.id ?? 0,
      ]),
    ).toEqual(
      expect.arrayContaining([
        { member_id: s.memberId, status: 'present' },
        { member_id: s.otherMemberId, status: 'absent' },
      ]),
    );
  });

  it('EX-39 date future dans l’adresse de l’appel : refusée dès l’ouverture', async () => {
    await open(`/appel?groupe=${s.groupId}&date=2026-11-18`);
    expect(await screen.findByText(labels.errors.DATE_IN_FUTURE)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.save })).toBeNull();
  });

  it('EX-12 ajouter un membre sans quitter l’appel : inscrit à la date de la séance, à Présent, statuts gardés', async () => {
    const router = await open(`/appel?groupe=${s.groupId}&date=2026-11-16`);
    await fireEvent.press(await row('Alix Exemple', st.present));
    await fireEvent.press(screen.getByRole('button', { name: t.addMember }));
    expect(router.getPathname()).toBe('/membres/nouveau');
    expect(
      await screen.findByText(labels.memberForm.rollCallNote('Poussins', '16/11/2026')),
    ).toBeTruthy();
    // Version « appel » : pas de choix du groupe.
    expect(screen.queryByLabelText(labels.memberForm.group)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(labels.memberForm.firstName), 'Yanis');
    await fireEvent.changeText(screen.getByLabelText(labels.memberForm.lastName), 'Colin');
    await fireEvent.press(screen.getByRole('button', { name: labels.memberForm.rollCallCreate }));
    await waitFor(() => expect(router.getPathname()).toBe('/appel'));
    expect(await row('Yanis Colin', st.present)).toBeTruthy();
    expect(await row('Alix Exemple', st.absent)).toBeTruthy();
    expect(
      await db.query(
        "SELECT e.start_date FROM enrollments e JOIN members m ON m.id = e.member_id WHERE m.first_name = 'Yanis'",
      ),
    ).toEqual([{ start_date: '2026-11-16' }]);
  });

  it('EX-12 ajout le jour même : « à partir d’aujourd’hui »', async () => {
    await open(`/appel?groupe=${s.groupId}&date=2026-11-17`);
    await fireEvent.press(await screen.findByRole('button', { name: t.addMember }));
    expect(await screen.findByText(labels.memberForm.rollCallNote('Poussins', null))).toBeTruthy();
  });

  it('EX-12 groupe de l’appel introuvable dans Nouveau membre : dit, pas un bouton grisé muet', async () => {
    await open('/membres/nouveau?groupe=9999&debut=2026-11-16&retour=1&appel=1');
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
  });
});
