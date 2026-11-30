/**
 * @jest-environment node
 */
// Brouillon d'un créneau à plusieurs groupes (tickets 051 et 052b1, EX-14, RM-03) : le brouillon
// garde exactement les groupes appelés reçus, fixés à l'ouverture de l'appel.
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { type DraftTarget, draftsRepo, sameCall } from '@/data/draftsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

const NOW = '2026-11-18T10:05';

describe('Brouillon des groupes appelés (EX-14, RM-03, tickets 051 et 052b1)', () => {
  let db: Db;
  let s: Seeded;
  let ainesId: number;
  let target: DraftTarget;
  const addGroup = async (name: string, link = true) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO groups (season_id, name) VALUES (?, ?)',
      [s.seasonId, name],
    );
    if (link)
      await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    return id;
  };
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le jeu fictif a un brouillon (créneau, 02/12) : chaque test part sans.
    await db.execute('DELETE FROM roll_call_drafts');
    ainesId = await addGroup('Aînés');
    target = {
      slotId: s.slotId,
      groupIds: [s.groupId, ainesId],
      date: '2026-11-18',
      startedAt: '17:32',
    };
  });
  afterEach(async () => {
    await db.close();
  });
  const groupsOfDraft = async () =>
    (
      await db.query<{ group_id: number }>(
        'SELECT group_id FROM roll_call_draft_groups ORDER BY group_id',
      )
    ).map((r) => r.group_id);
  const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b);

  it('EX-14 brouillon à deux groupes repris tel quel : groupes par nom, noms joints', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    expect(await groupsOfDraft()).toEqual(sorted([s.groupId, ainesId]));
    expect(await repo.get()).toEqual({
      slotId: s.slotId,
      groups: [
        { id: ainesId, name: 'Aînés' },
        { id: s.groupId, name: 'Poussins' },
      ],
      groupName: 'Aînés et Poussins',
      date: '2026-11-18',
      startedAt: '17:32',
      comment: null,
      statuses: { [s.memberId]: 'absent' },
      resumable: true,
    });
  });

  it('RM-03 EX-34 le brouillon écrit exactement les groupes appelés, pas tous ceux du créneau', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus({ ...target, groupIds: [s.groupId] }, s.memberId, 'absent', NOW);
    expect(await groupsOfDraft()).toEqual([s.groupId]);
    expect(await repo.get()).toMatchObject({ groupName: 'Poussins', resumable: true });
  });

  it('RM-03 un groupe lié au créneau après l’ouverture de l’appel n’est pas écrit', async () => {
    await addGroup('Cadets');
    await draftsRepo(db).setComment(target, 'Stage', NOW);
    expect(await groupsOfDraft()).toEqual(sorted([s.groupId, ainesId]));
  });

  it('EX-14 même appel : les groupes reçus doivent être ceux du brouillon (ordre libre), sinon NOT_FOUND', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await repo.setStatus(
      { ...target, groupIds: [ainesId, s.groupId] },
      s.otherMemberId,
      'late',
      NOW,
    );
    const cadetsId = await addGroup('Cadets');
    for (const groupIds of [[ainesId], [s.groupId, ainesId, cadetsId]]) {
      await expect(
        repo.setStatus({ ...target, groupIds }, s.memberId, 'late', NOW),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      await expect(repo.setComment({ ...target, groupIds }, 'x', NOW)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    }
    expect(await repo.get()).toMatchObject({
      comment: null,
      statuses: { [s.memberId]: 'absent', [s.otherMemberId]: 'late' },
    });
    expect(await groupsOfDraft()).toEqual(sorted([s.groupId, ainesId]));
    await expect(
      repo.setStatus({ ...target, date: '2026-11-11' }, s.memberId, 'late', NOW),
    ).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
  });

  const refusals: [string, () => Promise<Partial<DraftTarget>>][] = [
    ['aucun groupe', async () => ({ groupIds: [] })],
    ['51 groupes', async () => ({ groupIds: Array.from({ length: 51 }, (_, i) => i + 1) })],
    ['tableau creux d’un million de cases', async () => ({ groupIds: new Array(1e6) })],
    ['doublon', async () => ({ groupIds: [s.groupId, s.groupId] })],
    // biome-ignore lint/suspicious/noSparseArray: case vide voulue (revue de sécurité du 052a)
    ['case vide', async () => ({ groupIds: [, s.groupId] as number[] })],
    ['identifiant non entier', async () => ({ groupIds: [1.5] })],
    ['identifiant texte', async () => ({ groupIds: [String(s.groupId)] as unknown as number[] })],
    ['pas une liste', async () => ({ groupIds: s.groupId as unknown as number[] })],
    ['groupe inconnu', async () => ({ groupIds: [s.groupId, 9999] })],
    ['groupe non lié au créneau', async () => ({ groupIds: [await addGroup('Hors', false)] })],
    [
      'groupe archivé',
      async () => {
        await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [ainesId]);
        return {};
      },
    ],
    [
      'groupe d’une autre saison lié au créneau',
      async () => {
        const [other] = await db.query<{ id: number }>(
          'SELECT id FROM groups WHERE season_id = ?',
          [s.otherSeasonId],
        );
        const id = other?.id ?? 0;
        await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
          s.slotId,
          id,
        ]);
        return { groupIds: [s.groupId, id] };
      },
    ],
    ['sans créneau, deux groupes', async () => ({ slotId: null })],
    [
      'saison plus active',
      async () => {
        await db.execute('UPDATE seasons SET is_active = 0');
        return {};
      },
    ],
    [
      'sans créneau, saison plus active',
      async () => {
        await db.execute('UPDATE seasons SET is_active = 0');
        return { slotId: null, groupIds: [s.groupId] };
      },
    ],
    [
      'sans créneau, groupe archivé',
      async () => {
        await db.execute("UPDATE groups SET archived_at = '2026-11-01' WHERE id = ?", [ainesId]);
        return { slotId: null, groupIds: [ainesId] };
      },
    ],
  ];
  it.each(refusals)(
    'EX-14 RM-03 groupes appelés refusés (%s) : NOT_FOUND, rien d’écrit',
    async (_c, f) => {
      const bad = { ...target, ...(await f()) };
      const repo = draftsRepo(db);
      await expect(repo.setStatus(bad, s.memberId, 'absent', NOW)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      await expect(repo.setComment(bad, 'Stage', NOW)).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect(await count(db, 'roll_call_drafts')).toBe(0);
      expect(await count(db, 'roll_call_draft_groups')).toBe(0);
    },
  );

  it('ABS-04 un refus ne nomme aucun groupe ni membre', async () => {
    const error = await draftsRepo(db)
      .setStatus({ ...target, groupIds: [9999] }, s.memberId, 'absent', NOW)
      .catch((e: unknown) => e);
    expect(String(error)).not.toMatch(/Poussins|Aînés|Alix|Exemple/);
    expect(JSON.stringify(error)).not.toMatch(/Poussins|Aînés|Alix|Exemple/);
  });

  it('EX-39 appel sans créneau : un groupe, identifié par sa date et son groupe', async () => {
    const repo = draftsRepo(db);
    const free = { ...target, slotId: null, groupIds: [s.groupId] };
    await repo.setStatus(free, s.memberId, 'absent', NOW);
    expect(await groupsOfDraft()).toEqual([s.groupId]);
    await expect(
      repo.setStatus({ ...free, groupIds: [ainesId] }, s.memberId, 'late', NOW),
    ).rejects.toMatchObject({ code: 'DRAFT_IN_PROGRESS' });
    expect(await repo.get()).toMatchObject({ groupName: 'Poussins', resumable: true });
  });

  it('EX-14 resumable faux quand plus aucun groupe du brouillon n’est actif', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
    expect(await repo.get()).toMatchObject({ groupName: 'Aînés et Poussins', resumable: true });
    await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [ainesId]);
    expect(await repo.get()).toMatchObject({ groupName: 'Aînés et Poussins', resumable: false });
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
    await db.execute("INSERT INTO roll_call_draft_statuses VALUES (1, ?, 'absent')", [s.memberId]);
  };

  it('EX-14 brouillon sur un seul groupe, archivé : ni repris ni réutilisé, même si un autre groupe du créneau est actif', async () => {
    await oldDraft([s.groupId]);
    await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
    const repo = draftsRepo(db);
    const draft = await repo.get();
    expect(draft).toMatchObject({ groupName: 'Poussins', resumable: false });
    const other = { ...target, groupIds: [ainesId] };
    expect(draft && sameCall(draft, other)).toBe(false);
    await expect(repo.setStatus(other, s.otherMemberId, 'late', NOW)).rejects.toMatchObject({
      code: 'DRAFT_IN_PROGRESS',
    });
    expect(await repo.get()).toEqual(draft);
  });

  it('EX-14 brouillon antérieur d’un créneau devenu commun : repris avec ses seuls groupes', async () => {
    await oldDraft([s.groupId]);
    const repo = draftsRepo(db);
    const draft = await repo.get();
    expect(draft).toMatchObject({ groups: [{ id: s.groupId, name: 'Poussins' }], resumable: true });
    expect(draft && sameCall(draft, target)).toBe(true);
    await expect(repo.setStatus(target, s.otherMemberId, 'late', NOW)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await repo.setStatus({ ...target, groupIds: [s.groupId] }, s.otherMemberId, 'late', NOW);
    expect(await groupsOfDraft()).toEqual([s.groupId]);
  });

  it('EX-14 brouillon à deux groupes dont un archivé : repris avec ses deux groupes', async () => {
    await oldDraft([s.groupId, ainesId]);
    await db.execute("UPDATE groups SET archived_at = '2026-11-19' WHERE id = ?", [s.groupId]);
    const draft = await draftsRepo(db).get();
    expect(draft).toMatchObject({
      groups: [
        { id: ainesId, name: 'Aînés' },
        { id: s.groupId, name: 'Poussins' },
      ],
      resumable: true,
    });
    expect(draft && sameCall(draft, { ...target, groupIds: [ainesId] })).toBe(true);
  });
});
