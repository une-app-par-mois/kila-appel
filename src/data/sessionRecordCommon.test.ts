/**
 * @jest-environment node
 */
// Ticket 052a (zone sensible) : groupes crédités = groupes appelés (décision du porteur du
// 2026-11-30). Séance commune lue par les statistiques, l'export CSV et le rapport (sortie de
// sessionRecord.test.ts, ticket 051).
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import { attendanceExportRepo } from '@/data/attendanceExportRepo';
import { exportBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { reportRepo } from '@/data/reportRepo';
import { recordSession } from '@/data/sessionRecord';
import { statsRepo } from '@/data/statsRepo';
import { customPeriod } from '@/domain/statsPeriod';
import type { RollCallInput } from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

// Mercredi : jour du créneau hebdomadaire du jeu fictif (mercredi 17:30).
const TODAY = '2026-12-02';
const NOW = { date: TODAY, time: '18:00' }; // après 17:30 : F-13 Q3 (054c)
const NAMES = ['Alix', 'Exemple', 'Sam', 'Fictif', 'Lou', 'Essai', 'Poussins', 'Aînés', 'Noa'];

describe('Séance commune : groupes appelés (tickets 051, 052a)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  let louId: number;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Deuxième groupe du créneau du mercredi, avec son membre fictif.
    ainesId = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      ainesId,
    ]);
    louId = (
      await db.execute("INSERT INTO members (last_name, first_name) VALUES ('Essai', 'Lou')")
    ).lastInsertRowId;
    await enroll(louId, ainesId);
    // Le brouillon du jeu fictif (créneau, 02/12) porte les deux groupes appelés.
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      ainesId,
    ]);
  });
  afterEach(async () => {
    await db.close();
  });

  const enroll = (memberId: number, groupId: number) =>
    db.execute('INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, ?)', [
      memberId,
      groupId,
      '2026-09-01',
    ]);
  const call = (overrides: Partial<RollCallInput> = {}): RollCallInput => ({
    slotId: s.slotId,
    groupIds: [s.groupId, ainesId],
    date: TODAY,
    startTime: '17:30',
    statuses: [
      { memberId: s.memberId, status: 'present' },
      { memberId: s.otherMemberId, status: 'absent' },
      { memberId: louId, status: 'late' },
    ],
    comment: null,
    ...overrides,
  });
  const groupsOf = async (id: number) =>
    (
      await db.query<{ group_id: number }>(
        'SELECT group_id FROM session_groups WHERE session_id = ? ORDER BY group_id',
        [id],
      )
    ).map((g) => g.group_id);
  const groupCount = async (id: number) =>
    (await db.query<{ n: number }>('SELECT group_count AS n FROM sessions WHERE id = ?', [id]))[0]
      ?.n;
  const both = () => [s.groupId, ainesId].sort((a, b) => a - b);
  const archiveAines = () =>
    db.execute("UPDATE groups SET archived_at = '2026-12-02' WHERE id = ?", [ainesId]);
  const nothingWritten = async () => {
    expect(await count(db, 'sessions', 'date = ?', [TODAY])).toBe(0);
    expect(await count(db, 'session_groups', 'group_id = ?', [ainesId])).toBe(0);
  };

  it('RM-03 séance commune lue par les statistiques, l’export CSV et le rapport : une séance, présences par groupe', async () => {
    await enroll(s.memberId, ainesId); // Alix compte pour les deux groupes (Q13).
    await recordSession(db, NOW, call());
    const period = customPeriod(TODAY, TODAY);
    const perGroup = (groups: { name: string; sessions: number; counts: object }[]) =>
      groups
        .map(({ name, sessions, counts }) => ({ name, sessions, counts }))
        .sort((a, b) => a.name.localeCompare(b.name));
    const expected = [
      { name: 'Aînés', sessions: 1, counts: { present: 1, late: 1, excused: 0, absent: 0 } },
      { name: 'Poussins', sessions: 1, counts: { present: 1, late: 0, excused: 0, absent: 1 } },
    ];
    const stats = await statsRepo(db).overview(period);
    expect(stats.sessions).toBe(1);
    expect(stats.counts).toEqual({ present: 1, late: 1, excused: 0, absent: 1 });
    expect(perGroup(stats.groups)).toEqual(expected);
    const report = await reportRepo(db).report(period, null, TODAY);
    expect(report?.sessions).toBe(1);
    expect(perGroup(report?.groups ?? [])).toEqual(expected);
    const rows = await attendanceExportRepo(db).rows(period, null);
    expect(rows.map((r) => [r.firstName, r.groups])).toEqual([
      ['Lou', ['Aînés']],
      ['Alix', ['Aînés', 'Poussins']],
      ['Sam', ['Poussins']],
    ]);
    expect(await count(db, 'sessions', 'date = ?', [TODAY])).toBe(1);
  });

  /** Groupe actif ajouté au créneau pendant l'appel, avec un membre fictif (Noa). */
  const addedGroup = async () => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins mercredi')",
      [s.seasonId],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    const { lastInsertRowId: noa } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Témoin', 'Noa')",
    );
    await enroll(noa, id);
    return { id, noa };
  };
  /** 043d : la sauvegarde de la base est acceptée par la vérification de la restauration. */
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
  const refused = async (input: RollCallInput, code: string) => {
    await expect(recordSession(db, NOW, input)).rejects.toMatchObject({ code });
    await nothingWritten();
  };

  it('RM-03 groupe ajouté au créneau pendant l’appel non crédité : seuls les groupes appelés', async () => {
    await addedGroup();
    const { id } = await recordSession(db, NOW, call());
    expect(await groupsOf(id)).toEqual(both());
    expect(await groupCount(id)).toBe(2);
  });

  it('RM-03 membre inscrit seulement à un groupe non appelé : NOT_ENROLLED, rien d’écrit', async () => {
    const { noa } = await addedGroup();
    const statuses = [...call().statuses, { memberId: noa, status: 'present' as const }];
    await refused(call({ statuses }), 'NOT_ENROLLED');
    // Lou n'est inscrit qu'aux Aînés, non appelés ici (retirés du brouillon : 052b1, 054b).
    await db.execute('DELETE FROM roll_call_draft_groups WHERE group_id = ?', [ainesId]);
    await refused(call({ groupIds: [s.groupId] }), 'NOT_ENROLLED');
  });

  it('RM-03 groupe archivé pendant l’appel, dans le brouillon : crédité, group_count = 2, verifyBackup accepte', async () => {
    await archiveAines();
    // Seul, sans un groupe appelé encore actif et lié au créneau : refusé (resumable, 051).
    const louLate = { memberId: louId, status: 'late' as const };
    await refused(call({ groupIds: [ainesId], statuses: [louLate] }), 'NOT_FOUND');
    const { id } = await recordSession(db, NOW, call());
    expect(await groupsOf(id)).toEqual(both());
    expect(await groupCount(id)).toBe(2);
    expect(await count(db, 'roll_call_drafts')).toBe(0);
    await expectBackupAccepted();
  });

  it('RM-03 groupe retiré du créneau pendant l’appel, dans le brouillon : crédité, compté, verifyBackup accepte', async () => {
    await db.execute('DELETE FROM slot_groups WHERE slot_id = ? AND group_id = ?', [
      s.slotId,
      ainesId,
    ]);
    const { id } = await recordSession(db, NOW, call());
    expect(await groupsOf(id)).toEqual(both());
    expect(await groupCount(id)).toBe(2);
    const stats = await statsRepo(db).overview(customPeriod(TODAY, TODAY));
    expect(stats.groups.map((g) => [g.name, g.sessions]).sort()).toEqual([
      ['Aînés', 1],
      ['Poussins', 1],
    ]);
    await expectBackupAccepted();
  });

  it('RM-03 sans brouillon, groupe archivé : NOT_FOUND, rien d’écrit', async () => {
    await db.execute('DELETE FROM roll_call_drafts');
    await archiveAines();
    await refused(call(), 'NOT_FOUND');
  });

  it('RM-03 brouillon qui ne peut plus être repris (aucun groupe actif) : DRAFT_IN_PROGRESS, brouillon gardé', async () => {
    await archiveAines();
    // Poussins retiré du créneau : plus aucun groupe du brouillon utilisable (resumable, 051).
    await db.execute('DELETE FROM slot_groups WHERE slot_id = ? AND group_id = ?', [
      s.slotId,
      s.groupId,
    ]);
    await refused(call(), 'DRAFT_IN_PROGRESS');
    // Même avec un groupe ajouté au créneau depuis : l'appel en cours bloque (051).
    const { id: added } = await addedGroup();
    await refused(call({ groupIds: [added, ainesId], statuses: [] }), 'DRAFT_IN_PROGRESS');
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    // Ordre des refus inchangé (revue du 052a) : saison, date et RM-05 avant le brouillon.
    await db.execute("UPDATE roll_call_drafts SET date = '2027-08-04'");
    await refused(call({ date: '2027-08-04' }), 'DATE_OUTSIDE_SEASON');
    await db.execute('UPDATE roll_call_drafts SET date = ?', [TODAY]);
    await db.execute(
      `INSERT INTO sessions (season_id, slot_id, date, start_time, state)
       VALUES (?, ?, ?, '17:30', 'recorded')`,
      [s.seasonId, s.slotId, TODAY],
    );
    await expect(recordSession(db, NOW, call())).rejects.toMatchObject({
      code: 'ALREADY_RECORDED',
    });
  });

  it('EX-14 brouillon sur un groupe archivé, groupe lié ensuite : DRAFT_IN_PROGRESS, statuts gardés', async () => {
    // Revue de sécurité du 052a (F2) : l'envoi d'un groupe nouvellement lié effaçait le brouillon.
    await db.execute('DELETE FROM roll_call_draft_groups WHERE group_id = ?', [ainesId]);
    await db.execute("UPDATE groups SET archived_at = '2026-12-02' WHERE id = ?", [s.groupId]);
    const { id: added } = await addedGroup();
    await refused(call({ groupIds: [added], statuses: [] }), 'DRAFT_IN_PROGRESS');
    expect(await count(db, 'roll_call_drafts')).toBe(1);
    expect(await count(db, 'roll_call_draft_statuses')).toBe(2);
  });

  it('RM-03 brouillon repris : un groupe ajouté au créneau pendant l’appel, hors du brouillon, NOT_FOUND', async () => {
    const { id: added } = await addedGroup();
    await refused(call({ groupIds: [s.groupId, ainesId, added] }), 'NOT_FOUND');
    expect(await count(db, 'roll_call_drafts')).toBe(1);
  });

  it('RM-03 groupe d’un autre brouillon (autre date, autre créneau, sans créneau) : NOT_FOUND', async () => {
    await archiveAines();
    const { lastInsertRowId: otherSlot } = await db.execute(
      `INSERT INTO slots (season_id, weekday, start_time, duration_min, schedule_from)
       VALUES (?, 3, '17:30', 60, '2026-09-01')`,
      [s.seasonId],
    );
    for (const [slotId, date, seasonId, code] of [
      [s.slotId, '2026-11-25', s.seasonId, 'NOT_FOUND'],
      [otherSlot, TODAY, s.seasonId, 'NOT_FOUND'],
      [null, TODAY, s.seasonId, 'NOT_FOUND'],
      // Brouillon de ce créneau à cette date, d'une saison inactive : ne peut être repris (051).
      [s.slotId, TODAY, s.otherSeasonId, 'DRAFT_IN_PROGRESS'],
    ]) {
      await db.execute('UPDATE roll_call_drafts SET slot_id = ?, date = ?, season_id = ?', [
        slotId ?? null,
        date ?? null,
        seasonId ?? null,
      ]);
      await refused(call(), String(code));
    }
  });

  it('RM-03 groupe d’une autre saison, lié au créneau et dans le brouillon : NOT_FOUND', async () => {
    const [other] = await db.query<{ id: number }>('SELECT id FROM groups WHERE season_id = ?', [
      s.otherSeasonId,
    ]);
    const otherId = other?.id ?? 0;
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
      s.slotId,
      otherId,
    ]);
    await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
      otherId,
    ]);
    await refused(call({ groupIds: [s.groupId, otherId], statuses: [] }), 'NOT_FOUND');
  });

  it('ABS-04 aucun nom dans les refus des groupes appelés ni au journal', async () => {
    const { noa } = await addedGroup();
    const errors: unknown[] = [];
    const noaPresent = { memberId: noa, status: 'present' as const };
    await recordSession(db, NOW, call({ statuses: [noaPresent] })).catch((e: unknown) =>
      errors.push(e),
    );
    await db.execute('DELETE FROM roll_call_drafts');
    await archiveAines();
    await recordSession(db, NOW, call()).catch((e: unknown) => errors.push(e));
    expect(errors).toHaveLength(2);
    const seen = JSON.stringify(
      errors.map((e) => ({ ...(e as object), message: (e as Error).message })),
    );
    for (const name of NAMES) expect(seen).not.toContain(name);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(new RegExp(NAMES.join('|')));
  });
});
