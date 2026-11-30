/**
 * @jest-environment node
 */
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { type DraftTarget, draftsRepo, sameCall } from '@/data/draftsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { sessionsRepo } from '@/data/sessionsRepo';

const NOW = '2026-11-18T10:05';

describe('Dépôt du brouillon d’appel (EX-14)', () => {
  let db: Db;
  let s: Seeded;
  let target: DraftTarget;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le jeu fictif a un brouillon (créneau, 02/12) : chaque test part sans.
    await db.execute('DELETE FROM roll_call_drafts');
    target = { slotId: s.slotId, groupId: s.groupId, date: '2026-11-18', startedAt: '17:32' };
  });
  afterEach(async () => {
    await db.close();
  });

  it('EX-14 sans brouillon : rien ; le premier changement le crée, dans la saison du groupe', async () => {
    const repo = draftsRepo(db);
    expect(await repo.get()).toBeNull();
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    expect(await repo.get()).toEqual({
      slotId: s.slotId,
      groupId: s.groupId,
      groupName: 'Poussins',
      date: '2026-11-18',
      startedAt: '17:32',
      comment: null,
      statuses: { [s.memberId]: 'absent' },
      resumable: true,
    });
    expect(await db.query('SELECT season_id, updated_at FROM roll_call_drafts')).toEqual([
      { season_id: s.seasonId, updated_at: NOW },
    ]);
  });

  it('EX-14 chaque changement est écrit aussitôt : statut remplacé, commentaire nettoyé', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await repo.setStatus(target, s.memberId, 'late', NOW);
    await repo.setStatus(target, s.otherMemberId, 'excused', NOW);
    await repo.setComment(target, '  Gymnase froid ', '2026-11-18T10:06');
    expect(await repo.get()).toMatchObject({
      comment: 'Gymnase froid',
      statuses: { [s.memberId]: 'late', [s.otherMemberId]: 'excused' },
      // L'heure de début ne bouge pas.
      startedAt: '17:32',
    });
    await repo.setComment(target, '   ', NOW);
    expect((await repo.get())?.comment).toBeNull();
  });

  it('EX-14 le commentaire seul crée aussi le brouillon ; appel sans créneau (EX-39)', async () => {
    const free = { slotId: null, groupId: s.groupId, date: '2026-11-17', startedAt: '10:05' };
    await draftsRepo(db).setComment(free, 'Stage', NOW);
    expect(await draftsRepo(db).get()).toMatchObject({ slotId: null, startedAt: '10:05' });
  });

  it('EX-14 un seul brouillon : un autre appel est refusé tant qu’il existe (décision du 2026-11-27)', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    for (const other of [
      { ...target, date: '2026-11-11' },
      { ...target, slotId: null },
    ]) {
      await expect(repo.setStatus(other, s.memberId, 'late', NOW)).rejects.toMatchObject({
        code: 'DRAFT_IN_PROGRESS',
      });
      await expect(repo.setComment(other, 'x', NOW)).rejects.toMatchObject({
        code: 'DRAFT_IN_PROGRESS',
      });
    }
    expect((await repo.get())?.statuses).toEqual({ [s.memberId]: 'absent' });
  });

  it('EX-14 statut inconnu, identifiants invalides, commentaire trop long ou groupe inconnu refusés', async () => {
    const repo = draftsRepo(db);
    await expect(
      repo.setStatus(target, s.memberId, 'unknown' as unknown as 'absent', NOW),
    ).rejects.toMatchObject({ code: 'STATUS_INVALID' });
    await expect(repo.setStatus(target, 0, 'absent', NOW)).rejects.toMatchObject({
      code: 'STATUS_INVALID',
    });
    await expect(repo.setComment(target, 'a'.repeat(501), NOW)).rejects.toMatchObject({
      code: 'COMMENT_TOO_LONG',
    });
    await expect(
      repo.setStatus({ ...target, groupId: 9999 }, s.memberId, 'absent', NOW),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      repo.setStatus({ ...target, startedAt: '9:05' }, s.memberId, 'absent', NOW),
    ).rejects.toMatchObject({ code: 'TIME_INVALID' });
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });

  it('EX-14 abandonner efface le brouillon, ses groupes et ses statuts (ABS-05)', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await repo.discard();
    expect(await repo.get()).toBeNull();
    expect(await count(db, 'roll_call_draft_groups')).toBe(0);
    expect(await count(db, 'roll_call_draft_statuses')).toBe(0);
  });

  it('EX-14 EX-15 enregistrer l’appel efface son brouillon dans la même écriture, pas un autre', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    const call = {
      slotId: s.slotId,
      groupIds: [s.groupId],
      date: '2026-11-18',
      startTime: '17:30',
      statuses: [{ memberId: s.memberId, status: 'absent' as const }],
      comment: null,
    };
    // Un autre appel (sans créneau) ne touche pas au brouillon.
    await sessionsRepo(db, '2026-11-18').record({ ...call, slotId: null });
    expect(await repo.get()).not.toBeNull();
    await sessionsRepo(db, '2026-11-18').record(call);
    expect(await repo.get()).toBeNull();
  });

  it('EX-14 un brouillon dont le groupe a été supprimé reste lisible, pour pouvoir l’abandonner', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await db.execute('DELETE FROM groups WHERE id = ?', [s.groupId]);
    expect(await repo.get()).toMatchObject({ groupId: null, groupName: null, resumable: false });
  });

  it.each([
    ['groupe archivé', "UPDATE groups SET archived_at = '2026-11-19'"],
    ['groupe retiré du créneau', 'DELETE FROM slot_groups'],
    ['saison plus active', 'UPDATE seasons SET is_active = 0'],
  ])(
    'EX-14 brouillon qui ne peut plus être repris (%s) : seulement abandonné',
    async (_cas, sql) => {
      const repo = draftsRepo(db);
      await repo.setStatus(target, s.memberId, 'absent', NOW);
      await db.execute(sql);
      expect(await repo.get()).toMatchObject({ groupName: 'Poussins', resumable: false });
    },
  );

  it('EX-14 un commentaire vide ne crée pas de brouillon', async () => {
    await draftsRepo(db).setComment(target, '   ', NOW);
    expect(await count(db, 'roll_call_drafts')).toBe(0);
  });
  describe('créneau à plusieurs groupes (ticket 051)', () => {
    let ainesId: number;
    beforeEach(async () => {
      ainesId = (
        await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
      ).lastInsertRowId;
      await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
        s.slotId,
        ainesId,
      ]);
    });
    const groupsOfDraft = () =>
      db.query('SELECT group_id FROM roll_call_draft_groups ORDER BY group_id');

    it('EX-14 brouillon à deux groupes repris tel quel : noms joints, premier groupe par nom', async () => {
      const repo = draftsRepo(db);
      await repo.setStatus({ ...target, groupId: ainesId }, s.memberId, 'absent', NOW);
      expect(await groupsOfDraft()).toEqual([{ group_id: s.groupId }, { group_id: ainesId }]);
      expect(await repo.get()).toEqual({
        slotId: s.slotId,
        // Même premier groupe que l'appel manquant : Aînés avant Poussins.
        groupId: ainesId,
        groupName: 'Aînés et Poussins',
        date: '2026-11-18',
        startedAt: '17:32',
        comment: null,
        statuses: { [s.memberId]: 'absent' },
        resumable: true,
      });
    });

    it('EX-14 identification par créneau et date : un autre groupe du créneau est le même appel', async () => {
      const repo = draftsRepo(db);
      await repo.setStatus(target, s.memberId, 'absent', NOW);
      await repo.setStatus({ ...target, groupId: ainesId }, s.otherMemberId, 'late', NOW);
      expect((await repo.get())?.statuses).toEqual({
        [s.memberId]: 'absent',
        [s.otherMemberId]: 'late',
      });
      await expect(
        repo.setStatus(
          { ...target, date: '2026-11-11', groupId: ainesId },
          s.memberId,
          'late',
          NOW,
        ),
      ).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
    });

    it('EX-14 un groupe archivé du créneau n’est pas écrit ; un groupe hors du créneau est refusé', async () => {
      const repo = draftsRepo(db);
      await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [ainesId]);
      await expect(
        repo.setStatus({ ...target, groupId: ainesId }, s.memberId, 'absent', NOW),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      const { lastInsertRowId: other } = await db.execute(
        "INSERT INTO groups (season_id, name) VALUES (?, 'Benjamins lundi')",
        [s.seasonId],
      );
      await expect(
        repo.setStatus({ ...target, groupId: other }, s.memberId, 'absent', NOW),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await repo.setStatus(target, s.memberId, 'absent', NOW);
      expect(await groupsOfDraft()).toEqual([{ group_id: s.groupId }]);
      expect((await repo.get())?.groupName).toBe('Poussins');
    });

    it('EX-39 appel sans créneau inchangé : un groupe, identifié par sa date et son groupe', async () => {
      const repo = draftsRepo(db);
      const free = { ...target, slotId: null };
      await repo.setStatus(free, s.memberId, 'absent', NOW);
      expect(await groupsOfDraft()).toEqual([{ group_id: s.groupId }]);
      await expect(
        repo.setStatus({ ...free, groupId: ainesId }, s.memberId, 'late', NOW),
      ).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
      expect(await repo.get()).toMatchObject({ groupName: 'Poussins', resumable: true });
    });

    it('EX-14 resumable faux quand plus aucun groupe du créneau n’est actif', async () => {
      const repo = draftsRepo(db);
      await repo.setStatus(target, s.memberId, 'absent', NOW);
      await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
      expect(await repo.get()).toMatchObject({ groupName: 'Aînés et Poussins', resumable: true });
      await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [ainesId]);
      expect(await repo.get()).toMatchObject({ groupName: 'Aînés et Poussins', resumable: false });
    });
    it('RM-03 un groupe d’une autre saison lié au créneau n’est pas écrit dans le brouillon', async () => {
      const [other] = await db.query<{ id: number }>('SELECT id FROM groups WHERE season_id = ?', [
        s.otherSeasonId,
      ]);
      await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
        s.slotId,
        other?.id ?? 0,
      ]);
      const repo = draftsRepo(db);
      await expect(
        repo.setStatus({ ...target, groupId: other?.id ?? 0 }, s.memberId, 'absent', NOW),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await repo.setStatus(target, s.memberId, 'absent', NOW);
      expect(await groupsOfDraft()).toEqual(
        [{ group_id: s.groupId }, { group_id: ainesId }].sort((a, b) => a.group_id - b.group_id),
      );
    });

    /** Brouillon du créneau au 18/11 sur ces groupes (comme un brouillon d'avant le 051). */
    const oldDraft = async (groupIds: number[]) => {
      await db.execute(
        "INSERT INTO roll_call_drafts (id, season_id, slot_id, date, started_at, updated_at) VALUES (1, ?, ?, '2026-11-18', '17:32', ?)",
        [s.seasonId, s.slotId, NOW],
      );
      for (const id of groupIds)
        await db.execute('INSERT INTO roll_call_draft_groups (draft_id, group_id) VALUES (1, ?)', [
          id,
        ]);
      await db.execute("INSERT INTO roll_call_draft_statuses VALUES (1, ?, 'absent')", [
        s.memberId,
      ]);
    };

    it('EX-14 brouillon sur un seul groupe, archivé : ni repris ni réutilisé, même si un autre groupe du créneau est actif', async () => {
      await oldDraft([s.groupId]);
      await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
      const repo = draftsRepo(db);
      const draft = await repo.get();
      expect(draft).toMatchObject({ groupName: 'Poussins', resumable: false });
      const other = { ...target, groupId: ainesId };
      expect(draft && sameCall(draft, other)).toBe(false);
      await expect(repo.setStatus(other, s.otherMemberId, 'late', NOW)).rejects.toMatchObject({
        code: 'DRAFT_IN_PROGRESS',
      });
      expect(await repo.get()).toEqual(draft);
    });

    it('EX-14 brouillon à deux groupes dont un archivé : repris sur l’autre', async () => {
      await oldDraft([s.groupId, ainesId]);
      await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
      const draft = await draftsRepo(db).get();
      expect(draft).toMatchObject({ groupId: ainesId, resumable: true });
      expect(draft && sameCall(draft, { ...target, groupId: ainesId })).toBe(true);
    });
  });
});
