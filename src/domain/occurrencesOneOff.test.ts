// F-10, F-13 : séances d'un créneau ponctuel et effet de l'état de séance (EX-17, EX-33, EX-36,
// EX-38). Jeu fictif.
import {
  isSlotDate,
  type LocalNow,
  missingRollCalls,
  proposedSession,
  type Season,
  type SlotSchedule,
  slotDates,
  type WeeklySlot,
} from '@/domain/occurrences';

const SEASON: Season = { startDate: '2026-09-01', endDate: '2027-06-30' };
const at = (date: string, time: string): LocalNow => ({ date, time });
// Stage ponctuel, 10:00, 2 h ; sa date d'effet est postérieure à ses dates (ignorée, D3).
const stage: SlotSchedule = {
  id: 2,
  weekday: null,
  startTime: '10:00',
  durationMin: 120,
  scheduleFrom: '2026-12-15',
  dates: ['2026-11-07', '2026-11-21', '2026-12-19'],
};
// Mercredi 17:30, 90 min.
const wednesday: WeeklySlot = {
  id: 1,
  weekday: 3,
  startTime: '17:30',
  durationMin: 90,
  scheduleFrom: '2026-11-01',
};
const occ = (slotId: number, date: string, startTime: string) => ({ slotId, date, startTime });

describe('F-10 créneau ponctuel : slotDates, missingRollCalls, proposedSession', () => {
  it('EX-33 dates passées réclamées', () => {
    expect(missingRollCalls([stage], SEASON, [], at('2026-11-21', '12:00'))).toEqual([
      occ(2, '2026-11-07', '10:00'),
      occ(2, '2026-11-21', '10:00'),
    ]);
    // Pas avant sa fin (10:00 + 2 h).
    const dates = missingRollCalls([stage], SEASON, [], at('2026-11-21', '11:59'));
    expect(dates.map((m) => m.date)).toEqual(['2026-11-07']);
  });

  it('EX-33 hors saison ignorées', () => {
    const season = { startDate: '2026-11-10', endDate: '2026-12-01' };
    expect(slotDates(stage, season, '2026-01-01', '2027-12-31')).toEqual(['2026-11-21']);
    expect(missingRollCalls([stage], season, [], at('2026-12-31', '12:00'))).toEqual([
      occ(2, '2026-11-21', '10:00'),
    ]);
  });

  it('EX-33 date antérieure à scheduleFrom réclamée (ponctuel)', () => {
    expect(slotDates(stage, SEASON, '2026-11-01', '2026-11-30')).toEqual([
      '2026-11-07',
      '2026-11-21',
    ]);
  });

  it('EX-33 dates non triées ou en double', () => {
    const messy = { ...stage, dates: ['2026-12-19', '2026-11-07', '2026-12-19', '2026-11-21'] };
    expect(slotDates(messy, SEASON, '2026-11-08', '2026-12-31')).toEqual([
      '2026-11-21',
      '2026-12-19',
    ]);
    expect(slotDates({ ...stage, dates: [] }, SEASON, '2026-11-01', '2026-12-31')).toEqual([]);
    // D2 : un jour de semaine fait un créneau hebdomadaire ; ses dates (sauvegarde fabriquée,
    // impossible à typer) sont ignorées.
    const weekly = { ...wednesday, dates: ['2026-11-07'] } as unknown as SlotSchedule;
    expect(slotDates(weekly, SEASON, '2026-11-01', '2026-11-10')).toEqual(['2026-11-04']);
  });

  it('D1 un ponctuel sans dates ou un hebdomadaire avec dates ne compile pas', () => {
    const { dates: _omitted, ...rest } = stage;
    // @ts-expect-error D1 : un ponctuel a toujours ses dates.
    const noDates: SlotSchedule = rest;
    // @ts-expect-error D1 : un hebdomadaire n'a pas de dates.
    const weeklyDates: SlotSchedule = { ...wednesday, dates: ['2026-11-07'] };
    expect([noDates.weekday, weeklyDates.weekday]).toEqual([null, 3]);
  });

  it('EX-36 préparée encore manquante après l’heure', () => {
    const sessions = [
      { slotId: 2, date: '2026-11-07', state: 'prepared' as const },
      { slotId: 1, date: '2026-11-04', state: 'prepared' as const },
    ];
    const missing = missingRollCalls(
      [stage, wednesday],
      SEASON,
      sessions,
      at('2026-11-08', '12:00'),
    );
    expect(missing).toEqual([occ(1, '2026-11-04', '17:30'), occ(2, '2026-11-07', '10:00')]);
  });

  it('EX-38 annulée ou non planifiée ni manquante ni proposée, la suivante proposée (Q11)', () => {
    const sessions = [
      { slotId: 2, date: '2026-11-07', state: 'cancelled' as const },
      { slotId: 1, date: '2026-11-04', state: 'unscheduled' as const },
      { slotId: 1, date: '2026-11-11', state: 'recorded' as const },
      { slotId: null, date: '2026-11-18', state: 'recorded' as const },
    ];
    const now = at('2026-11-21', '13:00');
    expect(missingRollCalls([stage, wednesday], SEASON, sessions, now)).toEqual([
      occ(1, '2026-11-18', '17:30'),
      occ(2, '2026-11-21', '10:00'),
    ]);
    // Samedi 2026-11-07 à 10:30 : le stage en cours est annulé ; le mercredi précédent n'est pas
    // proposé à sa place (Q11 reformulée : jamais une séance antérieure).
    const during = at('2026-11-07', '10:30');
    expect(proposedSession([stage, wednesday], SEASON, [], during)).toEqual(
      occ(2, '2026-11-07', '10:00'),
    );
    expect(proposedSession([stage, wednesday], SEASON, sessions.slice(0, 1), during)).toBeNull();
    // Les deux annulées : rien d'autre dans la semaine passée.
    expect(proposedSession([stage, wednesday], SEASON, sessions.slice(0, 2), during)).toBeNull();
    // Une séance enregistrée reste proposée (la carte dit « appel fait », D9).
    const recorded = [{ slotId: 2, date: '2026-11-07', state: 'recorded' as const }];
    expect(proposedSession([stage], SEASON, recorded, during)?.date).toBe('2026-11-07');
  });

  it('EX-38 Q11 annulée à 10:00, séance de 18:00 du jour proposée', () => {
    const morning: WeeklySlot = { ...wednesday, id: 3, startTime: '10:00', durationMin: 60 };
    const evening: WeeklySlot = { ...wednesday, id: 4, startTime: '18:00', durationMin: 60 };
    const cancelled = [{ slotId: 3, date: '2026-11-18', state: 'cancelled' as const }];
    const now = at('2026-11-18', '10:30');
    expect(proposedSession([morning, evening], SEASON, [], now)).toEqual(
      occ(3, '2026-11-18', '10:00'),
    );
    expect(proposedSession([morning, evening], SEASON, cancelled, now)).toEqual(
      occ(4, '2026-11-18', '18:00'),
    );
    // Une séance déjà finie plus tôt dans la journée n'est pas proposée à la place.
    const early: WeeklySlot = { ...wednesday, id: 5, startTime: '08:00', durationMin: 60 };
    expect(proposedSession([early, morning], SEASON, cancelled, now)).toBeNull();
  });

  it('EX-38 Q11 séance en cours proposée quand une séance chevauchante plus tardive est annulée', () => {
    const long: WeeklySlot = { ...wednesday, id: 6, startTime: '10:00', durationMin: 120 };
    const short: WeeklySlot = { ...wednesday, id: 7, startTime: '11:00', durationMin: 30 };
    const cancelled = [{ slotId: 7, date: '2026-11-18', state: 'cancelled' as const }];
    expect(proposedSession([long, short], SEASON, cancelled, at('2026-11-18', '11:15'))).toEqual(
      occ(6, '2026-11-18', '10:00'),
    );
  });

  it('EX-17 isSlotDate d’un ponctuel', () => {
    expect(isSlotDate(stage, '2026-11-07', '2026-11-30')).toBe(true);
    expect(isSlotDate(stage, '2026-11-08', '2026-11-30')).toBe(false);
    // Jamais future.
    expect(isSlotDate(stage, '2026-12-19', '2026-11-30')).toBe(false);
    expect(isSlotDate({ ...stage, dates: undefined }, '2026-11-07', '2026-11-30')).toBe(false);
  });

  it('changement d’heure : aucune date ni heure décalée (25 octobre 2026, 28 mars 2027)', () => {
    const dst = { ...stage, startTime: '02:30', dates: ['2026-10-25', '2027-03-28'] };
    expect(slotDates(dst, SEASON, '2026-10-01', '2027-04-30')).toEqual([
      '2026-10-25',
      '2027-03-28',
    ]);
    expect(missingRollCalls([dst], SEASON, [], at('2027-03-28', '04:30'))).toEqual([
      occ(2, '2026-10-25', '02:30'),
      occ(2, '2027-03-28', '02:30'),
    ]);
    expect(missingRollCalls([dst], SEASON, [], at('2027-03-28', '04:29'))).toEqual([
      occ(2, '2026-10-25', '02:30'),
    ]);
    expect(proposedSession([dst], SEASON, [], at('2026-10-25', '03:00'))).toEqual(
      occ(2, '2026-10-25', '02:30'),
    );
  });
});
