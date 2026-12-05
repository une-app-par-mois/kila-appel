/**
 * @jest-environment node
 */
// Ticket 111o (ABS-05, EX-44, ADR-010 point 8 ; zone sensible) : les dépôts des séances rendent,
// lu dans leur transaction, ce qui décide l'effacement de la copie de secours de l'ancienne
// version : un statut corrigé (pas le commentaire seul), une préparation remplacée, une séance
// préparée devenue l'appel. Vraie base node:sqlite et jeu fictif (créneau du mercredi 17:30).
import { type Seeded, seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { recordSession } from '@/data/sessionRecord';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import type { LocalNow } from '@/domain/occurrences';
import type { RollCallInput } from '@/domain/validation';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const TODAY = '2026-12-02'; // mercredi, jour du créneau
const MORNING: LocalNow = { date: TODAY, time: '09:00' };
const NOW: LocalNow = { date: TODAY, time: '18:00' };

describe('Valeurs rendues pour la copie de secours (111o, ABS-05)', () => {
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

  const repo = () => sessionsRepo(db, TODAY);
  const states = () => sessionStatesRepo(db, MORNING);
  const call = (overrides: Partial<RollCallInput> = {}): RollCallInput => ({
    slotId: s.slotId,
    groupIds: [s.groupId],
    date: TODAY,
    startTime: '17:30',
    statuses: [{ memberId: s.memberId, status: 'absent' }],
    comment: null,
    ...overrides,
  });
  const seeded = (comment: string | null, other: 'late' | 'absent' = 'late') => ({
    statuses: [
      { memberId: s.memberId, status: 'present' as const },
      { memberId: s.otherMemberId, status: other },
    ],
    comment,
  });
  const marks = (id: number) =>
    db.query('SELECT member_id, status FROM attendances WHERE session_id = ? ORDER BY member_id', [
      id,
    ]);

  describe('correction (EX-18)', () => {
    it('ABS-05 : un statut changé est rendu', async () => {
      expect(await repo().correct(s.sessionId, seeded(null, 'absent'))).toEqual({
        statusChanged: true,
      });
      expect(await marks(s.sessionId)).toEqual([
        { member_id: s.memberId, status: 'present' },
        { member_id: s.otherMemberId, status: 'absent' },
      ]);
    });

    it('ABS-05 : le commentaire seul, ou les mêmes statuts, ne changent aucun statut', async () => {
      expect(await repo().correct(s.sessionId, seeded('Séance fictive'))).toEqual({
        statusChanged: false,
      });
      expect(await repo().correct(s.sessionId, { statuses: [], comment: null })).toEqual({
        statusChanged: false,
      });
    });

    it('EX-18 : une séance préparée ne se corrige pas (NOT_FOUND), ses statuts restent', async () => {
      const excused = [{ memberId: s.otherMemberId, status: 'excused' as const }];
      await states().prepare(s.slotId, TODAY, excused);
      const [prepared] = await db.query<{ id: number }>(
        'SELECT id FROM sessions WHERE slot_id = ? AND date = ?',
        [s.slotId, TODAY],
      );
      const id = prepared?.id ?? 0;
      const absent = [{ memberId: s.otherMemberId, status: 'absent' as const }];
      await expect(repo().correct(id, { statuses: absent, comment: null })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      expect(await marks(id)).toEqual([{ member_id: s.otherMemberId, status: 'excused' }]);
    });
  });

  describe('enregistrement d’un appel (EX-15, EX-36)', () => {
    it('ABS-05 : premier appel, de créneau ou sans créneau : pas de séance préparée reprise', async () => {
      const outcome = await recordSession(db, NOW, call());
      expect(outcome).toEqual({ id: expect.any(Number), resumedPrepared: false });
      const free = call({ slotId: null, date: '2026-11-30', startTime: '09:00' });
      expect(await repo().recordCall(free, '18:00')).toEqual({
        id: expect.any(Number),
        resumedPrepared: false,
      });
    });

    it('ABS-05 : appel sur une séance préparée : reprise rendue (recordCall)', async () => {
      await states().prepare(s.slotId, TODAY, [{ memberId: s.otherMemberId, status: 'excused' }]);
      const [prepared] = await db.query<{ id: number }>(
        'SELECT id FROM sessions WHERE slot_id = ? AND date = ?',
        [s.slotId, TODAY],
      );
      expect(await repo().recordCall(call(), '18:00')).toEqual({
        id: prepared?.id,
        resumedPrepared: true,
      });
    });

    it('ABS-05 report J6-6d : groupe retiré du créneau, puis appel de la séance préparée : reprise rendue, statut préparé effacé', async () => {
      const { lastInsertRowId: aines } = await db.execute(
        "INSERT INTO groups (season_id, name) VALUES (?, 'Aînés')",
        [s.seasonId],
      );
      await db.execute('INSERT INTO slot_groups (slot_id, group_id) VALUES (?, ?)', [
        s.slotId,
        aines,
      ]);
      const { lastInsertRowId: lou } = await db.execute(
        "INSERT INTO members (last_name, first_name) VALUES ('Fictif', 'Lou')",
      );
      await db.execute(
        "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-09-01')",
        [lou, aines],
      );
      await states().prepare(s.slotId, TODAY, [{ memberId: lou, status: 'excused' }]);
      // rewriteKeptSessions (créneau modifié, aucune séance effacée) garde le statut préparé.
      const slot = {
        weekday: 3,
        startTime: '17:30',
        durationMin: 90,
        place: 'Gymnase',
        name: null,
        groupIds: [s.groupId],
      };
      expect(await slotsRepo(db).update(s.slotId, slot, TODAY, 0)).toBeNull();
      const [prepared] = await db.query<{ id: number }>(
        'SELECT id FROM sessions WHERE slot_id = ? AND date = ?',
        [s.slotId, TODAY],
      );
      const id = prepared?.id ?? 0;
      expect(await marks(id)).toEqual([{ member_id: lou, status: 'excused' }]);
      expect(await recordSession(db, NOW, call())).toEqual({ id, resumedPrepared: true });
      expect(await marks(id)).toEqual([{ member_id: s.memberId, status: 'absent' }]);
    });
  });

  describe('préparation (EX-36)', () => {
    it('ABS-05 : première préparation : rien remplacé ; la suivante remplace', async () => {
      const excused = [{ memberId: s.otherMemberId, status: 'excused' as const }];
      expect(await states().prepare(s.slotId, TODAY, excused)).toEqual({ replaced: false });
      expect(await states().prepare(s.slotId, TODAY, [])).toEqual({ replaced: true });
    });

    it('ABS-05 : préparation d’une séance rétablie (redevenue préparée) : remplacement', async () => {
      const excused = [{ memberId: s.otherMemberId, status: 'excused' as const }];
      await states().prepare(s.slotId, TODAY, excused);
      await states().cancel(s.slotId, TODAY);
      await states().restore(s.slotId, TODAY);
      expect(await states().prepare(s.slotId, TODAY, excused)).toEqual({ replaced: true });
    });
  });
});
