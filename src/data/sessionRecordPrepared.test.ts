/**
 * @jest-environment node
 */
// Ticket 054b (zone sensible) : F-13 EX-36, une séance préparée s'enregistre comme un appel ;
// EX-38 : annulée ou non planifiée, l'enregistrement est refusé. Séances créées par le vrai
// sessionStatesRepo (jamais forceState) ; RM-03 (043d) : group_count figé au passage à `recorded`.
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import { exportBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import type { LocalNow } from '@/domain/occurrences';
import type { RollCallInput } from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

// Mercredi : jour du créneau hebdomadaire du jeu fictif (mercredi 17:30).
const TODAY = '2026-12-02';
const MORNING: LocalNow = { date: TODAY, time: '09:00' }; // préparation avant l'heure
const NOW: LocalNow = { date: TODAY, time: '18:00' }; // appel après 17:30 (054c)
const NAMES = ['Alix', 'Exemple', 'Sam', 'Fictif', 'Poussins', 'Aînés'];

describe('F-13 EX-36 séance préparée puis enregistrée (ticket 054b)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Une préparation est refusée pendant l'appel de la séance (EX-14) : on part sans brouillon.
    await db.execute('DELETE FROM roll_call_drafts');
  });
  afterEach(async () => {
    await db.close();
  });

  const states = () => sessionStatesRepo(db, MORNING);
  const prepare = () =>
    states().prepare(s.slotId, TODAY, [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'excused' },
    ]);
  const call = (overrides: Partial<RollCallInput> = {}): RollCallInput => ({
    slotId: s.slotId,
    groupIds: [s.groupId],
    date: TODAY,
    startTime: '17:30',
    statuses: [{ memberId: s.memberId, status: 'absent' }],
    comment: 'Séance fictive',
    ...overrides,
  });
  const row = () =>
    db.query<{ id: number; state: string; group_count: number | null; comment: string | null }>(
      'SELECT id, state, group_count, comment FROM sessions WHERE slot_id = ? AND date = ?',
      [s.slotId, TODAY],
    );
  const marks = (id: number) =>
    db.query('SELECT member_id, status FROM attendances WHERE session_id = ? ORDER BY member_id', [
      id,
    ]);
  const groupsOf = (id: number) =>
    db.query<{ group_id: number }>(
      'SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id',
      [id],
    );
  /** Groupe actif lié au créneau après la préparation (RM-03). */
  const addGroup = async () => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    return id;
  };
  /** Brouillon de cet appel (créneau, date), sur les groupes donnés. */
  const addDraft = async (groupIds: number[]) => {
    await db.execute(
      `INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at)
       VALUES (1, ?, ?, ?, '17:32', '2026-12-02T17:35:00')`,
      [s.seasonId, s.slotId, TODAY],
    );
    for (const groupId of groupIds)
      await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
        groupId,
      ]);
    await db.execute(
      "INSERT INTO roll_call_draft_statuses (draft_id, member_id, status) VALUES (1, ?, 'late')",
      [s.memberId],
    );
  };
  /** Instantané de la séance et du brouillon : rien n'a changé après un refus. */
  const snapshot = async () => ({
    sessions: await db.query('SELECT * FROM sessions ORDER BY id'),
    groups: await db.query('SELECT * FROM session_groups ORDER BY session_id, group_id'),
    attendances: await db.query('SELECT * FROM attendances ORDER BY session_id, member_id'),
    drafts: await count(db, 'roll_call_drafts'),
    draftStatuses: await db.query('SELECT * FROM roll_call_draft_statuses ORDER BY member_id'),
  });
  const errors: unknown[] = [];
  const refused = async (input: RollCallInput, code: string, now = NOW) => {
    const before = await snapshot();
    const attempt = recordSession(db, now, input);
    await attempt.catch((e: unknown) => errors.push(e));
    await expect(attempt).rejects.toMatchObject({ code });
    expect(await snapshot()).toEqual(before);
  };
  const expectBackupAccepted = async () => {
    const dir = tempDir();
    try {
      const path = dir.path('copie.db');
      await exportBackup(db, path, TODAY);
      const options = { files: nodeFiles, open: openNode, today: TODAY };
      expect((await verifyBackup(path, dir.path('verif.db'), options)).ok).toBe(true);
    } finally {
      dir.remove();
    }
  };

  it('043d EX-36 préparée puis enregistrée : même ligne, recorded, group_count figé, sauvegarde acceptée', async () => {
    await prepare();
    const [prepared] = await row();
    expect(prepared).toMatchObject({ state: 'prepared', group_count: null });
    const { id } = await recordSession(db, NOW, call());
    expect(id).toBe(prepared?.id);
    expect(await row()).toEqual([
      { id, state: 'recorded', group_count: 1, comment: 'Séance fictive' },
    ]);
    expect(await groupsOf(id)).toEqual([{ group_id: s.groupId }]);
    expect(await count(db, 'sessions', 'slot_id = ? AND date = ?', [s.slotId, TODAY])).toBe(1);
    await expectBackupAccepted();
  });

  it('RM-03 groupe ajouté au créneau entre la préparation et l’appel : non appelé, non crédité', async () => {
    await prepare();
    const added = await addGroup();
    const { id } = await recordSession(db, NOW, call());
    expect(await groupsOf(id)).toEqual([{ group_id: s.groupId }]);
    expect((await row())[0]?.group_count).toBe(1);
    await expectBackupAccepted();
    // Appelé avec les deux groupes : les deux sont crédités (groupes appelés, 052a).
    await db.execute('DELETE FROM sessions WHERE id = ?', [id]);
    await prepare();
    const { id: both } = await recordSession(db, NOW, call({ groupIds: [s.groupId, added] }));
    expect((await groupsOf(both)).map((g) => g.group_id).sort()).toEqual([s.groupId, added].sort());
    expect((await row())[0]?.group_count).toBe(2);
  });

  it('RM-03 groupe préparé non appelé : retiré des groupes de la séance', async () => {
    const added = await addGroup();
    await prepare();
    const [prepared] = await row();
    expect(await groupsOf(prepared?.id ?? 0)).toHaveLength(2);
    const { id } = await recordSession(db, NOW, call({ groupIds: [added], statuses: [] }));
    expect(await groupsOf(id)).toEqual([{ group_id: added }]);
    expect((await row())[0]?.group_count).toBe(1);
  });

  it('EX-36 statuts remplacés : l’Excusé préparé absent de l’appel disparaît, membre parti nettoyé', async () => {
    await prepare();
    // Sam quitte le groupe après la préparation (058a : statut préparé laissé).
    await db.execute(
      "UPDATE enrollments SET end_date = '2026-12-01' WHERE member_id = ? AND group_id = ?",
      [s.otherMemberId, s.groupId],
    );
    const { id } = await recordSession(db, NOW, call());
    expect(await marks(id)).toEqual([{ member_id: s.memberId, status: 'absent' }]);
    await expectBackupAccepted();
  });

  it('EX-14 brouillon de la séance préparée : enregistré puis effacé ; groupes du brouillon tous envoyés', async () => {
    await prepare();
    const added = await addGroup();
    await addDraft([s.groupId, added]);
    // 052b1 : les groupes reçus doivent être tous ceux du brouillon.
    await refused(call(), 'NOT_FOUND');
    const { id } = await recordSession(db, NOW, call({ groupIds: [s.groupId, added] }));
    expect((await row())[0]).toMatchObject({ id, state: 'recorded', group_count: 2 });
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('EX-38 annulée ou non planifiée : refus avec son code, rien d’écrit, brouillon gardé', async () => {
    await prepare();
    await states().cancel(s.slotId, TODAY);
    await addDraft([s.groupId]);
    await refused(call(), 'SESSION_CANCELLED');
    await db.execute('DELETE FROM sessions');
    await db.execute('DELETE FROM roll_call_drafts');
    await states().unschedule(s.slotId, TODAY);
    await addDraft([s.groupId]);
    await refused(call(), 'SESSION_UNSCHEDULED');
    expect(await count(db, 'roll_call_draft_statuses')).toBe(1);
  });

  it('RM-05 séance enregistrée : ALREADY_RECORDED, même après une préparation', async () => {
    await prepare();
    await recordSession(db, NOW, call());
    await refused(call(), 'ALREADY_RECORDED');
  });

  it('Q3 F-13 préparée, appel avant l’heure : SESSION_NOT_STARTED, préparation intacte', async () => {
    await prepare();
    await refused(call(), 'SESSION_NOT_STARTED', { date: TODAY, time: '17:29' });
    expect((await row())[0]?.state).toBe('prepared');
  });

  it('EX-38 ordre des refus : saison et date du créneau avant l’état, l’état avant le brouillon et l’heure', async () => {
    await prepare();
    await states().cancel(s.slotId, TODAY);
    await refused(call({ startTime: '18:00' }), 'NOT_A_SLOT_SESSION');
    // Brouillon qui ne peut plus être repris (son seul groupe archivé, 051) : l'état passe avant.
    await addDraft([s.groupId]);
    await db.execute("UPDATE groups SET archived_at = '2026-12-01' WHERE id = ?", [s.groupId]);
    await refused(call({ statuses: [] }), 'SESSION_CANCELLED', { date: TODAY, time: '17:00' });
  });

  it('SEC-10 ligne préparée fabriquée (group_count, autre saison, état inconnu) : NOT_FOUND, rien d’écrit', async () => {
    await prepare();
    const [prepared] = await row();
    const id = prepared?.id ?? 0;
    await db.execute('UPDATE sessions SET group_count = 1 WHERE id = ?', [id]);
    await refused(call(), 'NOT_FOUND');
    await db.execute('UPDATE sessions SET group_count = NULL, season_id = ? WHERE id = ?', [
      s.otherSeasonId,
      id,
    ]);
    await refused(call(), 'NOT_FOUND');
    await db.execute('UPDATE sessions SET season_id = ? WHERE id = ?', [s.seasonId, id]);
    await db.execute('PRAGMA ignore_check_constraints = ON');
    await db.execute("UPDATE sessions SET state = 'inconnu' WHERE id = ?", [id]);
    await db.execute('PRAGMA ignore_check_constraints = OFF');
    await refused(call(), 'NOT_FOUND');
  });

  it('SEC-05 ABS-04 aucun nom dans les erreurs ni le journal', async () => {
    errors.length = 0;
    await prepare();
    await refused(call(), 'SESSION_NOT_STARTED', { date: TODAY, time: '17:29' });
    await states().cancel(s.slotId, TODAY);
    await refused(call(), 'SESSION_CANCELLED');
    expect(errors).toHaveLength(2);
    for (const e of errors) {
      const text = `${String(e)} ${JSON.stringify(e)}`;
      for (const name of NAMES) expect(text).not.toContain(name);
    }
    const logged = JSON.stringify(log.mock.calls);
    for (const name of NAMES) expect(logged).not.toContain(name);
  });
});
