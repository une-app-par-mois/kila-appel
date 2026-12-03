import { INVALID_NOW, type LocalNow, sessionMoment } from '@/domain/occurrences';

// Jeu fictif : mercredi 18/11/2026, 17:30 pour 90 minutes (fin 19:00, exclue).
const wednesday = { date: '2026-11-18', startTime: '17:30' };
const at = (date: string, time: string): LocalNow => ({ date, time });
const moment = (now: LocalNow, recorded = false, durationMin = 90, session = wednesday) =>
  sessionMoment(session, durationMin, now, recorded);

describe('EX-09 sessionMoment : moment d’une séance pour le titre de la carte (ticket 081)', () => {
  it('EX-09 « Plus tard aujourd’hui » : avant le début, le jour même, jusqu’à la minute d’avant', () => {
    expect(moment(at('2026-11-18', '00:00'))).toBe('later');
    expect(moment(at('2026-11-18', '17:29'))).toBe('later');
  });

  it('EX-09 « En cours » : du début inclus à la fin exclue (début + durée)', () => {
    expect(moment(at('2026-11-18', '17:30'))).toBe('live');
    expect(moment(at('2026-11-18', '18:59'))).toBe('live');
  });

  it('EX-09 « Terminée » : dès la fin, le jour même puis les jours suivants', () => {
    expect(moment(at('2026-11-18', '19:00'))).toBe('ended');
    expect(moment(at('2026-11-18', '23:59'))).toBe('ended');
    expect(moment(at('2026-11-19', '00:00'))).toBe('ended');
    expect(moment(at('2026-11-25', '17:45'))).toBe('ended');
  });

  it('EX-09 « À venir » : avant le début, un autre jour (jusqu’à 23:59 la veille)', () => {
    expect(moment(at('2026-11-17', '23:59'))).toBe('upcoming');
    expect(moment(at('2026-11-11', '18:00'))).toBe('upcoming');
  });

  it('EX-09 séance qui passe minuit : en cours après minuit, terminée à sa fin', () => {
    const late = { date: '2026-11-18', startTime: '23:00' };
    expect(moment(at('2026-11-18', '22:59'), false, 120, late)).toBe('later');
    expect(moment(at('2026-11-18', '23:00'), false, 120, late)).toBe('live');
    expect(moment(at('2026-11-19', '00:00'), false, 120, late)).toBe('live');
    expect(moment(at('2026-11-19', '00:59'), false, 120, late)).toBe('live');
    expect(moment(at('2026-11-19', '01:00'), false, 120, late)).toBe('ended');
  });

  it('EX-09 RM-05 « Appel enregistré » l’emporte sur l’heure', () => {
    expect(moment(at('2026-11-18', '17:00'), true)).toBe('recorded');
    expect(moment(at('2026-11-18', '18:00'), true)).toBe('recorded');
    expect(moment(at('2026-11-19', '10:00'), true)).toBe('recorded');
  });

  it('RM-04 heure invalide : refusée', () => {
    expect(() => moment(at('2026-11-18', '25:00'))).toThrow(INVALID_NOW);
    expect(() => moment(at('18/11/2026', '18:00'))).toThrow(INVALID_NOW);
  });
});
