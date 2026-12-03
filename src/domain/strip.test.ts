// F-12, EX-35 (ticket 060) : séances de la frise et leur état, heure en paramètre (CONV-11).
// Jeu fictif : saison 2026-2027, Poussins le mercredi 17:30 (90 min), maintenant le mercredi
// 18/11/2026 à 18:00, pendant la séance.
import { dayNumber, isoFromDay, type LocalNow, type Season } from '@/domain/occurrences';
import { canPrepare } from '@/domain/sessionStates';
import {
  centerTarget,
  focusIndex,
  type StripItem,
  type StripSession,
  type StripSlot,
  stripItems,
  stripOffset,
  stripRange,
} from '@/domain/strip';

const SEASON: Season = { startDate: '2026-09-01', endDate: '2027-07-31' };
const NOW: LocalNow = { date: '2026-11-18', time: '18:00' };
const slot = (s: Partial<StripSlot> & Pick<StripSlot, 'id'>): StripSlot =>
  ({
    weekday: 3,
    startTime: '17:30',
    durationMin: 90,
    scheduleFrom: '2026-09-01',
    label: 'Poussins',
    ...s,
  }) as StripSlot;
const POUSSINS = slot({ id: 1 });
const session = (s: Partial<StripSession> & Pick<StripSession, 'id' | 'date'>): StripSession => ({
  slotId: 1,
  startTime: '17:30',
  state: 'recorded',
  label: 'Poussins',
  ...s,
});
const items = (slots: StripSlot[], sessions: StripSession[] = [], now = NOW, season = SEASON) =>
  stripItems({ slots, season, sessions, now });
const brief = (list: StripItem[]) => list.map((i) => `${i.date} ${i.startTime} ${i.state}`);

describe('F-12 EX-35 frise : période', () => {
  it('F-12 de aujourd’hui − 28 jours à aujourd’hui + 7 jours, bornes comprises', () => {
    expect(stripRange(SEASON, NOW.date)).toEqual({ from: '2026-10-21', to: '2026-11-25' });
    const oneOff = slot({
      id: 2,
      weekday: null,
      dates: ['2026-10-20', '2026-10-21', '2026-11-25', '2026-11-26'],
      label: 'Stage',
    } as Partial<StripSlot> & { id: number });
    expect(items([oneOff]).map((i) => i.date)).toEqual(['2026-10-21', '2026-11-25']);
  });

  it('F-12 coupée à la saison active', () => {
    const short: Season = { startDate: '2026-11-01', endDate: '2026-11-20' };
    expect(stripRange(short, NOW.date)).toEqual({ from: '2026-11-01', to: '2026-11-20' });
    expect(items([POUSSINS], [], NOW, short).map((i) => i.date)).toEqual([
      '2026-11-04',
      '2026-11-11',
      '2026-11-18',
    ]);
    expect(stripRange({ startDate: '2027-01-01', endDate: '2027-06-30' }, NOW.date)).toBeNull();
    expect(items([POUSSINS], [], NOW, { startDate: '2027-01-01', endDate: '2027-06-30' })).toEqual(
      [],
    );
  });

  it('EX-36 dernier jour de la frise = dernier jour préparable (PREPARE_HORIZON_DAYS)', () => {
    const range = stripRange(SEASON, NOW.date);
    const occurrence = (date: string) => ({ slotId: 1, date, startTime: '17:30' });
    expect(canPrepare(occurrence(range?.to ?? ''), null, NOW)).toBe(true);
    const after = isoFromDay(dayNumber(range?.to ?? '') + 1);
    expect(canPrepare(occurrence(after), null, NOW)).toBe(false);
  });

  it('F-12 séance hors de la période ignorée', () => {
    const list = items([], [session({ id: 9, slotId: null, date: '2026-10-20' })]);
    expect(list).toEqual([]);
  });

  it('RM-04 heure invalide refusée', () => {
    expect(() => items([POUSSINS], [], { date: '2026-11-18', time: '25:00' })).toThrow();
  });
});

describe('F-12 EX-35 frise : états', () => {
  it('EX-35 EX-17 EX-09 appels manquants, En cours, Fait, Annulée, Non planifiée, À venir', () => {
    const list = items(
      [POUSSINS],
      [
        session({ id: 1, date: '2026-10-28', state: 'cancelled' }),
        session({ id: 2, date: '2026-11-04', state: 'unscheduled' }),
        session({ id: 3, date: '2026-11-11', startTime: '17:30' }),
      ],
    );
    expect(brief(list)).toEqual([
      '2026-10-21 17:30 missing',
      '2026-10-28 17:30 cancelled',
      '2026-11-04 17:30 unscheduled',
      '2026-11-11 17:30 done',
      '2026-11-18 17:30 live',
      '2026-11-25 17:30 upcoming',
    ]);
    expect(list[3]).toMatchObject({ sessionId: 3, slotId: 1, key: 's3' });
    expect(list[0]).toMatchObject({ sessionId: null, slotId: 1, label: 'Poussins' });
  });

  it('EX-36 Préparée avant l’heure seulement, puis En cours', () => {
    const late = slot({ id: 2, startTime: '19:00', label: 'Adultes' });
    const prepared = [
      session({ id: 4, slotId: 2, date: '2026-11-18', startTime: '19:00', state: 'prepared' }),
      session({ id: 5, slotId: 1, date: '2026-11-25', state: 'prepared' }),
    ];
    const before = items([POUSSINS, late], prepared);
    expect(brief(before).slice(-4)).toEqual([
      '2026-11-18 17:30 live',
      '2026-11-18 19:00 prepared',
      '2026-11-25 17:30 prepared',
      '2026-11-25 19:00 upcoming',
    ]);
    // Préparée gardée sous son nom de créneau, avec l'identifiant de sa séance.
    expect(before.at(-3)).toMatchObject({ sessionId: 4, label: 'Adultes' });
    // 19:10 : la séance de 17:30 est finie ; celle de 19:00, préparée, est proposée.
    const after = items([POUSSINS, late], prepared, { date: '2026-11-18', time: '19:10' });
    expect(brief(after).slice(-4, -2)).toEqual([
      '2026-11-18 17:30 missing',
      '2026-11-18 19:00 live',
    ]);
  });

  it('EX-36 (081c) seule séance du jour, préparée, vue à 12:00 : Préparée du moment (pas Plus tard)', () => {
    const evening = slot({ id: 2, startTime: '19:00', label: 'Adultes' });
    const prepared = [
      session({ id: 4, slotId: 2, date: '2026-11-18', startTime: '19:00', state: 'prepared' }),
    ];
    const list = items([evening], prepared, { date: '2026-11-18', time: '12:00' });
    // Décision du porteur du 2026-12-03 : le mot « Préparée », mais séance du moment (la carte).
    expect(list.find((i) => i.date === '2026-11-18')).toMatchObject({ state: 'preparedNow' });
    // Sans préparation, la même séance proposée est « Plus tard » (carte de l'accueil, 081c).
    const plain = items([evening], [], { date: '2026-11-18', time: '12:00' });
    expect(plain.find((i) => i.date === '2026-11-18')?.state).toBe('later');
  });

  it('EX-09 séance finie proposée sur la carte : Terminée, pas Appel manquant', () => {
    const list = items([POUSSINS], [], { date: '2026-11-18', time: '20:00' });
    expect(brief(list).slice(-2)).toEqual(['2026-11-18 17:30 ended', '2026-11-25 17:30 upcoming']);
  });

  it('EX-09 séance en cours non proposée : En cours aussi', () => {
    const early = slot({ id: 2, startTime: '17:00', durationMin: 120, label: 'Adultes' });
    const list = items([POUSSINS, early]).filter((i) => i.date === NOW.date);
    expect(brief(list)).toEqual(['2026-11-18 17:00 live', '2026-11-18 17:30 live']);
  });

  it('EX-35 EX-09 (081c) séance proposée : Plus tard, En cours, Terminée (sessionMoment), bornes', () => {
    const at = (time: string) =>
      items([POUSSINS], [], { date: '2026-11-18', time }).find((i) => i.date === '2026-11-18')
        ?.state;
    expect(at('17:29')).toBe('later');
    expect(at('17:30')).toBe('live');
    expect(at('18:59')).toBe('live');
    expect(at('19:00')).toBe('ended');
  });

  it('EX-36 préparée d’une séance passée : Appel manquant (elle reste due)', () => {
    const list = items([POUSSINS], [session({ id: 6, date: '2026-11-11', state: 'prepared' })]);
    expect(list.find((i) => i.date === '2026-11-11')?.state).toBe('missing');
  });

  it('EX-39 séance sans créneau ou créneau supprimé : Fait, avec son nom', () => {
    const list = items(
      [],
      [
        session({ id: 7, slotId: null, date: '2026-11-17', startTime: '10:05', label: 'Adultes' }),
        session({ id: 8, slotId: null, date: '2026-11-16', label: null }),
      ],
    );
    expect(list).toEqual([
      expect.objectContaining({ key: 's8', date: '2026-11-16', state: 'done', label: null }),
      expect.objectContaining({ key: 's7', state: 'done', label: 'Adultes', slotId: null }),
    ]);
  });

  it('EX-38 séance fermée d’un créneau sans groupe actif : montrée ; préparée : cachée', () => {
    const list = items(
      [],
      [
        session({ id: 9, slotId: 3, date: '2026-11-20', state: 'cancelled', label: 'Archivés' }),
        session({ id: 10, slotId: 3, date: '2026-11-21', state: 'prepared' }),
      ],
    );
    expect(brief(list)).toEqual(['2026-11-20 17:30 cancelled']);
    expect(list[0]).toMatchObject({ sessionId: 9, label: 'Archivés' });
  });

  it('F-12 rangées par date puis heure', () => {
    const evening = slot({ id: 2, startTime: '19:30', label: 'Adultes' });
    const morning = slot({ id: 3, weekday: 4, startTime: '09:00', label: 'Seniors' });
    const list = items([evening, morning, POUSSINS]).filter((i) => i.date >= '2026-11-18');
    expect(list.map((i) => `${i.date} ${i.label}`)).toEqual([
      '2026-11-18 Poussins',
      '2026-11-18 Adultes',
      '2026-11-19 Seniors',
      '2026-11-25 Poussins',
      '2026-11-25 Adultes',
    ]);
  });

  it('F-12 changement d’heure : la séance garde sa date et son heure', () => {
    const sunday = slot({ id: 4, weekday: 7, startTime: '02:30', durationMin: 60 });
    const list = items([sunday], [], { date: '2026-10-25', time: '03:00' });
    expect(list.find((i) => i.date === '2026-10-25')).toMatchObject({
      startTime: '02:30',
      state: 'live',
    });
  });
});

describe('F-12 frise centrée sur aujourd’hui', () => {
  const at = (dates: string[]) => dates.map((date) => ({ date }));
  it('F-12 première séance d’aujourd’hui, sinon la suivante, sinon la dernière', () => {
    expect(focusIndex(at(['2026-11-17', '2026-11-18', '2026-11-18']), NOW.date)).toBe(1);
    expect(focusIndex(at(['2026-11-17', '2026-11-19', '2026-11-20']), NOW.date)).toBe(1);
    expect(focusIndex(at(['2026-11-10', '2026-11-17']), NOW.date)).toBe(1);
    expect(focusIndex([], NOW.date)).toBe(-1);
  });
});

describe('F-12 frise : centrage', () => {
  const strip = (date: string) => ({
    date,
    items: [{ date: '2026-11-17' }, { date: '2026-11-18' }],
  });
  it('F-12 centrage seulement sur une liste calculée pour aujourd’hui, une fois par jour', () => {
    expect(centerTarget(strip('2026-11-18'), '2026-11-18', null)).toBe(1);
    expect(centerTarget(strip('2026-11-18'), '2026-11-18', '2026-11-18')).toBeNull();
    // Nouveau jour, liste encore celle de la veille : on attend la relecture.
    expect(centerTarget(strip('2026-11-18'), '2026-11-19', '2026-11-18')).toBeNull();
    expect(centerTarget(strip('2026-11-19'), '2026-11-19', '2026-11-18')).toBe(1);
    expect(centerTarget({ date: '2026-11-18', items: [] }, '2026-11-18', null)).toBeNull();
  });

  it('F-12 décalage borné entre 0 et la fin du contenu', () => {
    // Pastilles de 92, écart 8, fenêtre 300, contenu 1000.
    expect(stripOffset(5, 92, 8, 300, 1000)).toBe(500 - 104);
    expect(stripOffset(0, 92, 8, 300, 1000)).toBe(0);
    expect(stripOffset(9, 92, 8, 300, 1000)).toBe(700);
    expect(stripOffset(3, 92, 8, 300, 200)).toBe(0);
  });
});
