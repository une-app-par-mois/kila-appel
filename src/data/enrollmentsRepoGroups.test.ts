/**
 * @jest-environment node
 */
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { enrollmentsRepo } from '@/data/enrollmentsRepo';
import { membersRepo } from '@/data/membersRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

const TODAY = '2026-11-26';

// Ticket 052c2 : `listByGroups`, inscrits de plusieurs groupes en une seule requête (NF-01).
describe('Dépôt des inscriptions, plusieurs groupes (EX-34, NF-01)', () => {
  let db: Db;
  let s: Seeded;
  let aines: number;
  const addMember = (firstName: string, lastName: string) =>
    membersRepo(db).create({ firstName, lastName, birthDate: null }, { today: TODAY });
  const addEnrollment = (memberId: number, groupId: number, start: string, end: string | null) =>
    db.execute(
      'INSERT INTO enrollments (member_id, group_id, start_date, end_date) VALUES (?, ?, ?, ?)',
      [memberId, groupId, start, end],
    );

  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    aines = (
      await db.execute("INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')", [s.seasonId])
    ).lastInsertRowId;
  });
  afterEach(async () => {
    await db.close();
  });

  it('EX-34 NF-01 groupes mêlés : une ligne par inscription avec son groupe, triées par nom', async () => {
    const repo = enrollmentsRepo(db);
    const noah = await addMember('Noah', 'Girard');
    await repo.enroll(aines, [noah, s.memberId], '2026-09-01');
    const rows = await repo.listByGroups([s.groupId, aines], TODAY);
    expect(rows.map((r) => [r.lastName, r.groupId])).toEqual([
      ['Exemple', s.groupId],
      ['Exemple', aines],
      ['Fictif', s.groupId],
      ['Girard', aines],
    ]);
    for (const groupId of [s.groupId, aines])
      expect(rows.filter((r) => r.groupId === groupId).map(({ groupId: _, ...r }) => r)).toEqual(
        await repo.listByGroup(groupId, TODAY),
      );
  });

  it('RM-03 mêmes filtres que listByGroup : future, finie, fin le jour du début, archivé exclus', async () => {
    const repo = enrollmentsRepo(db);
    const future = await addMember('Léa', 'Avenir');
    const ended = await addMember('Tom', 'Parti');
    const sameDay = await addMember('Zoé', 'Jour');
    const endsTomorrow = await addMember('Ugo', 'Demain');
    await addEnrollment(future, aines, '2026-11-27', null);
    await addEnrollment(ended, aines, '2026-09-01', TODAY);
    await addEnrollment(sameDay, aines, TODAY, TODAY);
    await addEnrollment(endsTomorrow, aines, TODAY, '2026-11-27');
    await membersRepo(db).archive(s.otherMemberId, TODAY);
    const rows = await repo.listByGroups([s.groupId, aines], TODAY);
    expect(rows.map((r) => [r.memberId, r.groupId])).toEqual([
      [endsTomorrow, aines],
      [s.memberId, s.groupId],
    ]);
    for (const groupId of [s.groupId, aines])
      expect(rows.filter((r) => r.groupId === groupId).map(({ groupId: _, ...r }) => r)).toEqual(
        await repo.listByGroup(groupId, TODAY),
      );
  });

  it('NF-01 SEC-05 une seule requête paramétrée, aucune valeur dans le texte SQL', async () => {
    const query = jest.spyOn(db, 'query');
    await enrollmentsRepo(db).listByGroups([s.groupId, aines], TODAY);
    expect(query.mock.calls).toEqual([[expect.any(String), [TODAY, s.groupId, aines]]]);
    const sql = String(query.mock.calls[0]?.[0]);
    expect(sql).toContain('IN (?2, ?3)');
    expect(sql).not.toContain(TODAY);
  });

  it('EX-34 liste vide : aucun accès à la base', async () => {
    const query = jest.spyOn(db, 'query');
    expect(await enrollmentsRepo(db).listByGroups([], TODAY)).toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });

  it('EX-34 50 identifiants au plus, entiers positifs, sans doublon ; date contrôlée', async () => {
    const repo = enrollmentsRepo(db);
    const query = jest.spyOn(db, 'query');
    const many = Array.from({ length: 51 }, (_, i) => i + 1);
    await expect(repo.listByGroups(many, TODAY)).rejects.toMatchObject({
      code: 'TOO_MANY_GROUPS',
    });
    await expect(repo.listByGroups([1.5], TODAY)).rejects.toMatchObject({ code: 'GROUP_REQUIRED' });
    await expect(repo.listByGroups([0], TODAY)).rejects.toMatchObject({ code: 'GROUP_REQUIRED' });
    await expect(repo.listByGroups([aines, aines], TODAY)).rejects.toMatchObject({
      code: 'GROUP_DUPLICATE',
    });
    await expect(repo.listByGroups([aines], '2026-13-01')).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
    await expect(repo.listByGroups([], '2026-13-01')).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
    expect(query).not.toHaveBeenCalled();
    await expect(
      repo.listByGroups(
        Array.from({ length: 50 }, (_, i) => aines + i),
        TODAY,
      ),
    ).resolves.toEqual([]);
  });

  it('ABS-04 aucun nom dans une erreur', async () => {
    const error = await enrollmentsRepo(db)
      .listByGroups([s.groupId, s.groupId], TODAY)
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'GROUP_DUPLICATE' });
    expect(String((error as Error).message)).not.toMatch(/Alix|Exemple|Sam|Fictif/);
  });
});
