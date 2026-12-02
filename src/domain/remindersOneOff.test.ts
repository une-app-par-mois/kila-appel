// EX-28 : relances d'un créneau ponctuel (F-10) et effet de l'état de séance (EX-36, EX-38).
// Domaine pur, jeu fictif.
import type { LocalNow, Season } from '@/domain/occurrences';
import {
  dueSessions,
  plannedReminders,
  type ReminderInput,
  type ReminderSlot,
} from '@/domain/reminders';

const SEASON: Season = { startDate: '2026-09-01', endDate: '2027-07-31' };
// Lundi 2026-11-30 à 08:00.
const NOW: LocalNow = { date: '2026-11-30', time: '08:00' };
const STAGE = { id: 1, name: 'Stage de Noël' };
// Ponctuel à 10:00 : hier, samedi 5 (dans l'horizon), lundi 7 à 10:00 (au-delà de maintenant + 7 j).
const stage: ReminderSlot = {
  id: 20,
  weekday: null,
  startTime: '10:00',
  durationMin: 120,
  scheduleFrom: '2026-12-01',
  dates: ['2026-11-29', '2026-12-05', '2026-12-07', '2026-11-14'],
  groups: [STAGE],
};

const input = (over: Partial<ReminderInput> = {}): ReminderInput => ({
  slots: [stage],
  activeGroupIds: [STAGE.id],
  season: SEASON,
  sessions: [],
  settings: { enabled: true, delayMin: 30 },
  now: NOW,
  ...over,
});
const moments = (over: Partial<ReminderInput> = {}) =>
  plannedReminders(input(over)).map((r) => `${r.date} → ${r.fireDate} ${r.fireTime}`);

describe('EX-28 relances et séances dues d’un créneau ponctuel', () => {
  it('EX-28 relance d’un ponctuel au début + délai, dans l’horizon', () => {
    expect(plannedReminders(input())).toEqual([
      {
        slotId: 20,
        date: '2026-12-05',
        startTime: '10:00',
        fireDate: '2026-12-05',
        fireTime: '10:30',
        groupNames: ['Stage de Noël'],
      },
    ]);
    // Le lundi 7 à 10:30 dépasse maintenant + 7 jours (lundi 7 à 08:00).
    expect(moments({ now: { date: '2026-11-30', time: '10:30' } })).toEqual([
      '2026-12-05 → 2026-12-05 10:30',
      '2026-12-07 → 2026-12-07 10:30',
    ]);
  });

  it('EX-28 groupNames dans l’ordre de sortGroups (075), pas dans l’ordre binaire', () => {
    // Ordre binaire de SQLite en entrée (withGroups) : « Poussins » avant « Écureuils ».
    const groups = [
      { id: 3, name: 'Poussins' },
      { id: 4, name: 'Écureuils' },
    ];
    const slots = [{ ...stage, groups }];
    const [reminder] = plannedReminders(input({ slots, activeGroupIds: [3, 4] }));
    expect(reminder?.groupNames).toEqual(['Écureuils', 'Poussins']);
  });

  it('EX-38 pas de relance d’une annulée ou non planifiée', () => {
    for (const state of ['cancelled', 'unscheduled', 'recorded'] as const) {
      const sessions = [{ slotId: 20, date: '2026-12-05', state }];
      expect(moments({ sessions })).toEqual([]);
      expect(dueSessions(input({ sessions: [{ slotId: 20, date: '2026-11-29', state }] }))).toEqual(
        [{ slotId: 20, date: '2026-11-14' }],
      );
    }
  });

  it('EX-36 relance d’une préparée', () => {
    const sessions = [{ slotId: 20, date: '2026-12-05', state: 'prepared' as const }];
    expect(moments({ sessions })).toEqual(['2026-12-05 → 2026-12-05 10:30']);
  });

  it('EX-28 dueSessions d’un ponctuel', () => {
    // Dates passées et du jour, triées, jamais futures ; date d'effet ignorée (D3).
    expect(dueSessions(input())).toEqual([
      { slotId: 20, date: '2026-11-14' },
      { slotId: 20, date: '2026-11-29' },
    ]);
    const prepared = [{ slotId: 20, date: '2026-11-29', state: 'prepared' as const }];
    expect(dueSessions(input({ sessions: prepared }))).toHaveLength(2);
  });
});
