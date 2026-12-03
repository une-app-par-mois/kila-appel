// Masques de saisie (ticket 088, décision du porteur du 2026-12-03) : « / » des dates et
// « : » des heures ajoutés à l'arrivée du chiffre suivant. Données fictives (SEC-13).
import { maskDate, maskTime } from '@/domain/inputMasks';

/** Frappe chiffre par chiffre : chaque nouvelle valeur part du texte affiché juste avant. */
const typeEach = (mask: (previous: string, next: string) => string, keys: string) => {
  const shown: string[] = [];
  for (const key of keys) {
    const previous = shown.at(-1) ?? '';
    shown.push(mask(previous, previous + key));
  }
  return shown;
};

describe('maskDate (088)', () => {
  it('088 frappe chiffre par chiffre : le « / » n’arrive qu’avec le chiffre suivant', () => {
    expect(typeEach(maskDate, '27122026')).toEqual([
      '2',
      '27',
      '27/1',
      '27/12',
      '27/12/2',
      '27/12/20',
      '27/12/202',
      '27/12/2026',
    ]);
  });

  it.each([
    ['', '27/12/2026', '27/12/2026'],
    ['', '27122026', '27/12/2026'],
    ['', ' 27 / 12 / 2026 ', '27/12/2026'],
    ['', '27.12.2026', '27/12/2026'],
    ['12', '12/', '12'],
    ['12', '12a', '12'],
    ['', 'abc', ''],
  ])('collage et caractères non numériques : « %s » puis « %s » → « %s »', (prev, next, shown) => {
    expect(maskDate(prev, next)).toBe(shown);
  });

  it('longueur maximale : 8 chiffres, le reste est ignoré', () => {
    expect(maskDate('', '271220261234')).toBe('27/12/2026');
    expect(maskDate('27/12/2026', '27/12/20267')).toBe('27/12/2026');
  });

  it('effacer le dernier chiffre retire aussi le « / » devenu final', () => {
    expect(maskDate('12/3', '12/')).toBe('12');
    expect(maskDate('27/12/2', '27/12/')).toBe('27/12');
    expect(maskDate('27/12', '27/1')).toBe('27/1');
  });

  it('effacer un « / » efface aussi le chiffre qui le précède', () => {
    expect(maskDate('27/12/2026', '2712/2026')).toBe('21/22/026');
    expect(maskDate('27/12/2026', '27/122026')).toBe('27/12/026');
    expect(maskDate('12/3', '123')).toBe('13');
  });

  it('saisie au milieu : le chiffre s’insère, les « / » se recalent', () => {
    expect(maskDate('2/12/2026', '27/12/2026')).toBe('27/12/2026');
    expect(maskDate('27/1/2026', '27/12/2026')).toBe('27/12/2026');
    expect(maskDate('27/122026', '27/1x22026')).toBe('27/12/2026');
  });

  it('effacer au milieu : les chiffres suivants remontent', () => {
    expect(maskDate('27/12/2026', '2/12/2026')).toBe('21/22/026');
  });

  it('tout effacer donne un champ vide', () => {
    expect(maskDate('27/12/2026', '')).toBe('');
  });
});

describe('maskTime (088, pour le 090)', () => {
  it('frappe chiffre par chiffre : le « : » n’arrive qu’avec le chiffre suivant', () => {
    expect(typeEach(maskTime, '1830')).toEqual(['1', '18', '18:3', '18:30']);
  });

  it('un 0 est ajouté devant un premier chiffre de 3 à 9', () => {
    expect(typeEach(maskTime, '930')).toEqual(['09', '09:3', '09:30']);
    expect(maskTime('', '3')).toBe('03');
    expect(maskTime('', '2')).toBe('2');
    expect(maskTime('', '0')).toBe('0');
    expect(maskTime('', '1')).toBe('1');
  });

  it.each([
    ['', '10:00', '10:00'],
    ['', '930', '09:30'],
    ['', '9 h 30', '09:30'],
    ['18', '18:', '18'],
    ['', 'h', ''],
  ])('collage et caractères non numériques : « %s » puis « %s » → « %s »', (prev, next, shown) => {
    expect(maskTime(prev, next)).toBe(shown);
  });

  it('longueur maximale : 4 chiffres', () => {
    expect(maskTime('', '183045')).toBe('18:30');
  });

  it('088 le 0 ajouté ne revient pas : seulement quand le champ était vide', () => {
    expect(maskTime('09:30', '9:30')).toBe('93:0');
    expect(maskTime('09', '0')).toBe('0');
    expect(maskTime('0', '')).toBe('');
    expect(maskTime('03:0', '03:09')).toBe('03:09');
  });

  it('effacer : dernier chiffre, puis « : » avec le chiffre qui le précède', () => {
    expect(maskTime('18:3', '18:')).toBe('18');
    expect(maskTime('18:30', '1830')).toBe('13:0');
    expect(maskTime('18:30', '')).toBe('');
  });
});
