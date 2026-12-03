import { labels } from '@/config/libelles';
import { endTime, parseDuration } from '@/domain/slots';

describe('EX-07 durée et horaire d’un créneau', () => {
  it.each([
    ['90', 90],
    ['1', 1],
    ['0', 0],
    ['1440', 1440],
    ['1441', 1441],
    ['0090', 90],
    [' 90 ', 90],
    ['90 ', 90],
  ])(
    'EX-07 lit la durée en minutes %j : %p (bornes vérifiées par validateSlot)',
    (text, minutes) => {
      expect(parseDuration(text)).toBe(minutes);
    },
  );

  // Ticket 090 : minutes seules, 1 à 4 chiffres ; les anciennes formes « h » et « min » refusées.
  it.each([
    '',
    'une heure',
    '1 h 30',
    '1h30',
    '2 h',
    '45 min',
    '12345',
    '9 0',
    '1,5',
    '1:30',
    '-30',
  ])('EX-07 refuse la durée %j', (text) => {
    expect(parseDuration(text)).toBeNull();
  });

  it.each([
    [90, '1 h 30'],
    [120, '2 h'],
    [45, '45 min'],
    [65, '1 h 05'],
  ])('EX-07 affiche %p min : %j', (minutes, text) => {
    expect(labels.duration(minutes)).toBe(text);
  });

  it('EX-07 heure de fin, après minuit comprise', () => {
    expect(endTime('14:00', 90)).toBe('15:30');
    expect(endTime('23:30', 60)).toBe('00:30');
    expect(endTime('00:00', 1440)).toBe('00:00');
  });
});
