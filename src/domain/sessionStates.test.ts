// F-13 : ce que permet chaque état de séance (EX-09, EX-36, EX-38). Domaine pur, jeu fictif.
import type { LocalNow, Occurrence } from '@/domain/occurrences';
import { canCancel, canPrepare, canRecord, canRestore } from '@/domain/sessionStates';

// Mercredi 2026-12-02, 17:30.
const SESSION: Occurrence = { slotId: 1, date: '2026-12-02', startTime: '17:30' };
const at = (date: string, time: string): LocalNow => ({ date, time });
const ALL = ['recorded', 'prepared', 'cancelled', 'unscheduled'] as const;

describe('F-13 canPrepare, canRecord, canCancel, canRestore', () => {
  it('EX-36 préparable : J+7 à 23:59 oui, J+8 non', () => {
    // Jours de calendrier : aujourd'hui + 7 jours inclus, quelle que soit l'heure.
    const late: Occurrence = { slotId: 1, date: '2026-12-02', startTime: '23:59' };
    expect(canPrepare(late, null, at('2026-11-25', '00:00'))).toBe(true);
    expect(canPrepare(SESSION, null, at('2026-11-25', '08:00'))).toBe(true);
    expect(canPrepare(SESSION, 'prepared', at('2026-11-25', '17:30'))).toBe(true);
    const next: Occurrence = { slotId: 1, date: '2026-12-03', startTime: '00:00' };
    expect(canPrepare(next, null, at('2026-11-25', '23:59'))).toBe(false);
  });

  it('EX-36 Q3 le jour même : préparable à 17:29, enregistrable à 17:30 (début 17:30)', () => {
    expect(canPrepare(SESSION, null, at('2026-12-02', '17:29'))).toBe(true);
    expect(canRecord(SESSION, null, at('2026-12-02', '17:29'))).toBe(false);
    expect(canPrepare(SESSION, null, at('2026-12-02', '17:30'))).toBe(false);
    expect(canRecord(SESSION, null, at('2026-12-02', '17:30'))).toBe(true);
    expect(canRecord(SESSION, 'prepared', at('2026-12-02', '17:30'))).toBe(true);
    expect(canRecord(SESSION, null, at('2026-12-09', '08:00'))).toBe(true);
  });

  it('EX-09 jamais enregistrable un jour futur', () => {
    expect(canRecord(SESSION, null, at('2026-12-01', '23:59'))).toBe(false);
    expect(canRecord(SESSION, 'prepared', at('2026-11-30', '18:00'))).toBe(false);
  });

  it('EX-38 Q5 séance passée sans appel annulable', () => {
    expect(canCancel(SESSION, null, at('2026-12-20', '10:00'))).toBe(true);
    expect(canCancel(SESSION, 'prepared', at('2026-12-20', '10:00'))).toBe(true);
    expect(canCancel(SESSION, null, at('2026-11-30', '10:00'))).toBe(true);
  });

  it('EX-38 séance enregistrée : ni annulable, ni préparable, ni enregistrable', () => {
    for (const now of [at('2026-11-30', '10:00'), at('2026-12-20', '10:00')]) {
      expect(canCancel(SESSION, 'recorded', now)).toBe(false);
      expect(canPrepare(SESSION, 'recorded', now)).toBe(false);
      expect(canRecord(SESSION, 'recorded', now)).toBe(false);
    }
  });

  it('EX-38 annulée ou non planifiée rétablissable, les autres non', () => {
    const now = at('2026-11-30', '10:00');
    const restorable = ALL.filter((state) => canRestore(SESSION, state, now));
    expect(restorable).toEqual(['cancelled', 'unscheduled']);
    expect(canRestore(SESSION, null, now)).toBe(false);
  });

  it('EX-38 annulée : ni enregistrable, ni préparable', () => {
    for (const state of ['cancelled', 'unscheduled'] as const) {
      expect(canPrepare(SESSION, state, at('2026-11-30', '10:00'))).toBe(false);
      expect(canRecord(SESSION, state, at('2026-12-20', '10:00'))).toBe(false);
      // D13 : annulée → non planifiée passe par « Rétablir ».
      expect(canCancel(SESSION, state, at('2026-11-30', '10:00'))).toBe(false);
    }
  });

  it('RM-04 now invalide refusé', () => {
    for (const rule of [canPrepare, canRecord, canCancel, canRestore]) {
      expect(() => rule(SESSION, null, at('2026-12-02', '9:05'))).toThrow(/RM-04/);
      expect(() => rule(SESSION, null, at('02/12/2026', '09:05'))).toThrow(/RM-04/);
    }
  });

  it('changement d’heure : préparable en jours de calendrier (25-26 octobre, 28-29 mars)', () => {
    // Heure d'hiver le dimanche 2026-10-25 : 7 jours de calendrier, pas 7 × 24 h réelles.
    const october: Occurrence = { slotId: 1, date: '2026-10-26', startTime: '23:59' };
    expect(canPrepare(october, null, at('2026-10-19', '00:00'))).toBe(true);
    expect(canPrepare(october, null, at('2026-10-18', '23:59'))).toBe(false);
    // Heure d'été le dimanche 2027-03-28.
    const march: Occurrence = { slotId: 1, date: '2027-03-29', startTime: '18:00' };
    expect(canPrepare(march, null, at('2027-03-22', '23:59'))).toBe(true);
    expect(canPrepare(march, null, at('2027-03-21', '23:59'))).toBe(false);
    expect(canRecord(march, null, at('2027-03-29', '18:00'))).toBe(true);
  });
});
