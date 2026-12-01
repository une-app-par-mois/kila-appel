// Conversion d'un jour de la semaine lu en base vers le type `Weekday` (ticket 054b5) : une seule
// fonction pour les dépôts, chacun gardant sa réaction à un jour invalide.
import { toWeekday, WEEKDAYS } from '@/domain/occurrences';

describe('toWeekday (054b5)', () => {
  it('accepte chaque jour de 1 (lundi) à 7 (dimanche)', () => {
    for (const day of [1, 2, 3, 4, 5, 6, 7]) expect(toWeekday(day)).toBe(day);
  });

  it.each([0, 8, -1, 1.5, Number.NaN])('refuse %s', (value) => {
    expect(toWeekday(value)).toBeUndefined();
  });

  it('refuse null (créneau ponctuel)', () => {
    expect(toWeekday(null)).toBeUndefined();
  });

  it('WEEKDAYS liste les sept jours dans l’ordre', () => {
    expect(WEEKDAYS).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('WEEKDAYS est gelé : aucun appelant ne peut le modifier', () => {
    expect(Object.isFrozen(WEEKDAYS)).toBe(true);
  });
});
