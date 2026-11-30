/**
 * @jest-environment node
 */
// Contrôles du brouillon d'appel (ticket 054b3, EX-14, RM-03, RM-05, SEC-10, zone sensible) : à sa
// naissance, la date de l'appel et l'état de la séance ; à chaque statut, l'inscription du membre.
// Chaque refus n'écrit rien dans les tables du brouillon.
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { checkMemberCalled } from '@/data/draftChecks';
import { type DraftTarget, draftsRepo } from '@/data/draftsRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

// Mercredi 18/11/2026 ; le créneau du jeu fictif est le mercredi à 17:30.
const NOW = '2026-11-18T10:05';
const TABLES = ['roll_call_drafts', 'roll_call_draft_groups', 'roll_call_draft_statuses'] as const;

describe('Contrôles du brouillon d’appel (EX-14, RM-03, RM-05, ticket 054b3)', () => {
  let db: Db;
  let s: Seeded;
  let target: DraftTarget;
  let free: DraftTarget;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    // Le jeu fictif a un brouillon (créneau, 02/12) : chaque test part sans.
    await db.execute('DELETE FROM roll_call_drafts');
    target = { slotId: s.slotId, groupIds: [s.groupId], date: '2026-11-18', startedAt: '17:32' };
    free = { slotId: null, groupIds: [s.groupId], date: '2026-11-18', startedAt: '10:05' };
  });
  afterEach(async () => {
    await db.close();
  });

  const nothingWritten = async () => {
    for (const table of TABLES) expect(await count(db, table)).toBe(0);
  };
  /** Refus à la naissance du brouillon, par un statut puis par un commentaire : rien d'écrit. */
  const refusedAtBirth = async (t: DraftTarget, code: string, now = NOW) => {
    const repo = draftsRepo(db);
    await expect(repo.setStatus(t, s.memberId, 'absent', now)).rejects.toMatchObject({ code });
    await expect(repo.setComment(t, 'Stage', now)).rejects.toMatchObject({ code });
    await nothingWritten();
  };
  const addSession = (date: string, state: string, slotId: number | null = s.slotId) =>
    db.execute(
      "INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, '17:30', ?)",
      [s.seasonId, slotId, date, state],
    );
  const toOneOff = async (dates: string[]) => {
    await db.execute('UPDATE slots SET weekday = NULL WHERE id = ?', [s.slotId]);
    for (const date of dates)
      await db.execute('INSERT INTO slot_dates (slot_id, date) VALUES (?, ?)', [s.slotId, date]);
  };

  it.each([
    ['un mardi', async () => '2026-11-17'],
    [
      'un mercredi avant la date d’effet de l’horaire',
      async () => {
        await db.execute("UPDATE slots SET schedule_from = '2026-11-18' WHERE id = ?", [s.slotId]);
        return '2026-11-11';
      },
    ],
    ['un mercredi futur', async () => '2026-12-02'],
    [
      'un ponctuel hors de ses dates',
      async () => {
        await toOneOff(['2026-11-17']);
        return '2026-11-18';
      },
    ],
  ])(
    'EX-17 brouillon refusé hors des dates du créneau (%s) : NOT_A_SLOT_SESSION',
    async (_c, f) => {
      await refusedAtBirth({ ...target, date: await f() }, 'NOT_A_SLOT_SESSION');
    },
  );

  it('EX-33 un ponctuel à l’une de ses dates : brouillon accepté', async () => {
    await toOneOff(['2026-11-17']);
    await draftsRepo(db).setStatus({ ...target, date: '2026-11-17' }, s.memberId, 'absent', NOW);
    expect(await draftsRepo(db).get()).toMatchObject({ date: '2026-11-17', resumable: true });
  });

  it('EX-14 brouillon d’un créneau hors de la saison : DATE_OUTSIDE_SEASON', async () => {
    // Un mercredi d'avant la saison (01/09/2026), après la date d'effet de l'horaire.
    await refusedAtBirth({ ...target, date: '2026-08-26' }, 'DATE_OUTSIDE_SEASON');
  });

  it('RM-05 séance déjà enregistrée : ALREADY_RECORDED, par un statut comme par un commentaire', async () => {
    await addSession('2026-11-18', 'recorded');
    await refusedAtBirth(target, 'ALREADY_RECORDED');
  });

  it('EX-36 séance préparée : le brouillon naît, pour la reprendre', async () => {
    await addSession('2026-11-18', 'prepared');
    await draftsRepo(db).setStatus(target, s.memberId, 'late', NOW);
    expect(await draftsRepo(db).get()).toMatchObject({ statuses: { [s.memberId]: 'late' } });
  });

  it.each([
    ['avec un group_count', 2, () => s.seasonId],
    ['d’une autre saison', null, () => s.otherSeasonId],
  ])('SEC-10 séance préparée %s (copie modifiée) : NOT_FOUND', async (_c, groupCount, season) => {
    await db.execute(
      `INSERT INTO sessions (season_id, slot_id, date, start_time, state, group_count)
       VALUES (?, ?, '2026-11-18', '17:30', 'prepared', ?)`,
      [season(), s.slotId, groupCount],
    );
    await refusedAtBirth(target, 'NOT_FOUND');
  });

  it.each([
    ['cancelled', 'SESSION_CANCELLED'],
    ['unscheduled', 'SESSION_UNSCHEDULED'],
  ])('EX-38 séance %s : brouillon refusé (%s)', async (state, code) => {
    await addSession('2026-11-18', state);
    await refusedAtBirth(target, code);
  });

  it('EX-39 appel sans créneau : jamais futur, jamais hors saison', async () => {
    await refusedAtBirth({ ...free, date: '2026-11-19' }, 'DATE_IN_FUTURE');
    await refusedAtBirth({ ...free, date: '2026-08-31' }, 'DATE_OUTSIDE_SEASON');
  });

  it('EX-39 RM-05 appel sans créneau : un appel du groupe déjà enregistré ce jour ne bloque pas', async () => {
    await addSession('2026-11-18', 'recorded', null);
    await addSession('2026-11-18', 'cancelled');
    await draftsRepo(db).setStatus(free, s.memberId, 'absent', NOW);
    expect(await draftsRepo(db).get()).toMatchObject({ slotId: null, resumable: true });
  });

  it('EX-14 brouillon existant : les contrôles de sa naissance ne sont pas rejoués', async () => {
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    // Le créneau passe au mardi et la séance est annulée : le brouillon se poursuit.
    await db.execute('UPDATE slots SET weekday = 2 WHERE id = ?', [s.slotId]);
    await addSession('2026-11-18', 'cancelled');
    await repo.setStatus(target, s.otherMemberId, 'late', '2026-11-19T09:00');
    await repo.setComment(target, 'Stage', '2026-11-19T09:01');
    expect(await repo.get()).toMatchObject({
      comment: 'Stage',
      statuses: { [s.memberId]: 'absent', [s.otherMemberId]: 'late' },
    });
  });

  const addGroup = async (name: string) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO groups (season_id, name) VALUES (?, ?)',
      [s.seasonId, name],
    );
    await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [s.slotId, id]);
    return id;
  };
  const addMember = async (groupId: number) => {
    const { lastInsertRowId: id } = await db.execute(
      "INSERT INTO members (last_name, first_name) VALUES ('Témoin', 'Lou')",
    );
    await db.execute(
      "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
      [id, groupId],
    );
    return id;
  };
  const onEnrollment = (sql: string) =>
    db.execute(`UPDATE enrollments SET ${sql} WHERE member_id = ? AND group_id = ?`, [
      s.memberId,
      s.groupId,
    ]);

  it.each([
    [
      'inscrit seulement à un groupe du créneau non appelé',
      async () => addMember(await addGroup('Aînés')),
    ],
    [
      'inscription finie à la date',
      async () => {
        await onEnrollment("end_date = '2026-11-18'");
        return s.memberId;
      },
    ],
    [
      'inscription commencée après la date',
      async () => {
        await onEnrollment("start_date = '2026-11-19'");
        return s.memberId;
      },
    ],
    [
      'membre archivé',
      async () => {
        await db.execute("UPDATE members SET archived_at = '2026-11-10' WHERE id = ?", [
          s.memberId,
        ]);
        return s.memberId;
      },
    ],
    ['membre inconnu', async () => 9999],
  ])('RM-03 statut d’un membre non appelé (%s) : NOT_ENROLLED', async (_c, f) => {
    const memberId = await f();
    const repo = draftsRepo(db);
    // Premier appui : rien d'écrit, le brouillon ne naît pas.
    await expect(repo.setStatus(target, memberId, 'absent', NOW)).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    await nothingWritten();
    // Brouillon déjà écrit : refusé aussi, les autres statuts intacts.
    await repo.setStatus(target, s.otherMemberId, 'late', NOW);
    await expect(repo.setStatus(target, memberId, 'excused', NOW)).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    expect((await repo.get())?.statuses).toEqual({ [s.otherMemberId]: 'late' });
  });

  it('RM-03 membre d’un groupe du brouillon archivé depuis : son statut reste accepté', async () => {
    const ainesId = await addGroup('Aînés');
    const repo = draftsRepo(db);
    const both = { ...target, groupIds: [s.groupId, ainesId] };
    await repo.setStatus(both, s.otherMemberId, 'late', NOW);
    await db.execute("UPDATE groups SET archived_at = '2026-11-18' WHERE id = ?", [s.groupId]);
    await repo.setStatus(both, s.memberId, 'absent', NOW);
    expect((await repo.get())?.statuses).toEqual({
      [s.memberId]: 'absent',
      [s.otherMemberId]: 'late',
    });
  });

  it.each([
    'n’importe quoi',
    '2026-11-18 10:05',
    '2026-11-18T10:05:00',
    '2026-02-30T10:05',
    '2026-11-18T24:00',
    '2026-11-18T10:5',
  ])('EX-14 instant illisible (%s) : DATE_INVALID, rien d’écrit', async (now) => {
    await refusedAtBirth(target, 'DATE_INVALID', now);
    const repo = draftsRepo(db);
    await repo.setStatus(target, s.memberId, 'absent', NOW);
    await expect(repo.setStatus(target, s.memberId, 'late', now)).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
    await expect(repo.setComment(target, 'Stage', now)).rejects.toMatchObject({
      code: 'DATE_INVALID',
    });
    expect(await repo.get()).toMatchObject({ comment: null, statuses: { [s.memberId]: 'absent' } });
    expect(await db.query('SELECT updated_at FROM roll_call_drafts')).toEqual([
      { updated_at: NOW },
    ]);
  });

  it('RM-03 liste de groupes vide : NOT_ENROLLED, sans requête', async () => {
    const tx = { ...db, query: jest.fn() } as unknown as Db;
    await expect(checkMemberCalled(tx, '2026-11-18', [], s.memberId)).rejects.toMatchObject({
      code: 'NOT_ENROLLED',
    });
    expect(tx.query).not.toHaveBeenCalled();
  });

  it('ABS-04 un refus ne nomme aucun groupe ni membre', async () => {
    await addSession('2026-11-18', 'recorded');
    const refusals: [DraftTarget, number, string][] = [
      [target, s.memberId, 'ALREADY_RECORDED'],
      [{ ...target, date: '2026-11-17' }, s.memberId, 'NOT_A_SLOT_SESSION'],
      [{ ...free, date: '2026-11-19' }, s.memberId, 'DATE_IN_FUTURE'],
      [free, 9999, 'NOT_ENROLLED'],
    ];
    for (const [t, memberId, code] of refusals) {
      const error = await draftsRepo(db)
        .setStatus(t, memberId, 'absent', NOW)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Error);
      expect(error).toMatchObject({ code });
      expect(String(error)).not.toMatch(/Poussins|Alix|Exemple|Sam|Fictif/);
      expect(JSON.stringify(error)).not.toMatch(/Poussins|Alix|Exemple|Sam|Fictif/);
    }
  });
});
