import {
  asSeason,
  checkFields,
  choiceError,
  customPeriod,
  monthPeriod,
  received,
  resolvePeriod,
  seasonPeriod,
} from '@/domain/statsPeriod';

const season = { id: 4, startDate: '2026-09-01', endDate: '2027-07-31' };
const month = (from: string, to: string) => ({ kind: 'month', from, to, seasonId: null });

describe('Période des statistiques (EX-27, RM-04)', () => {
  it('EX-27 « Saison » : du début de la saison active à aujourd’hui, séances de cette saison seulement', () => {
    expect(seasonPeriod(season, '2026-11-27')).toEqual({
      kind: 'season',
      from: '2026-09-01',
      to: '2026-11-27',
      seasonId: 4,
    });
  });

  it('EX-27 « Saison » finie : bornée à sa fin ; à venir : bornée à son début', () => {
    expect(seasonPeriod(season, '2027-09-15').to).toBe('2027-07-31');
    expect(seasonPeriod(season, '2026-08-15')).toMatchObject({
      from: '2026-09-01',
      to: '2026-09-01',
    });
  });

  it('EX-27 « Ce mois » : du 1er à aujourd’hui (fin de mois, 29 février), toutes saisons', () => {
    expect(monthPeriod('2026-11-27')).toEqual(month('2026-11-01', '2026-11-27'));
    expect(monthPeriod('2026-12-31')).toEqual(month('2026-12-01', '2026-12-31'));
    expect(monthPeriod('2028-02-29')).toEqual(month('2028-02-01', '2028-02-29'));
    expect(monthPeriod('2026-11-01')).toEqual(month('2026-11-01', '2026-11-01'));
  });

  it('EX-27 RM-04 dates libres : bornes comprises, un seul jour permis, toutes saisons', () => {
    expect(customPeriod('2026-09-02', '2026-09-02')).toEqual({
      kind: 'custom',
      from: '2026-09-02',
      to: '2026-09-02',
      seasonId: null,
    });
  });

  it('EX-27 RM-04 dates libres : « du » après « au » refusé, date invalide refusée', () => {
    expect(() => customPeriod('2026-11-02', '2026-11-01')).toThrow(
      expect.objectContaining({ code: 'END_BEFORE_START' }),
    );
    expect(() => customPeriod('2026-02-30', '2026-03-01')).toThrow(
      expect.objectContaining({ code: 'DATE_INVALID' }),
    );
    expect(() => customPeriod('2026-11-01', '01/12/2026')).toThrow(
      expect.objectContaining({ code: 'DATE_INVALID' }),
    );
    expect(() => monthPeriod('2026-13-01')).toThrow(
      expect.objectContaining({ code: 'DATE_INVALID' }),
    );
  });

  it('EX-27 code de saisie d’un choix, sans exception (affiché par l’écran)', () => {
    expect(choiceError(null)).toBeNull();
    expect(choiceError({ kind: 'season' })).toBeNull();
    expect(choiceError({ kind: 'custom', from: '2026-03-01', to: '2026-03-31' })).toBeNull();
    expect(choiceError({ kind: 'custom', from: '2026-04-01', to: '2026-03-31' })).toBe(
      'END_BEFORE_START',
    );
    expect(choiceError({ kind: 'custom', from: '31/03/2026', to: '2026-03-31' })).toBe(
      'DATE_INVALID',
    );
  });

  it('EX-27 période par défaut : la saison active ; sans saison active, « Ce mois »', () => {
    expect(resolvePeriod(null, season, '2026-11-27').kind).toBe('season');
    expect(resolvePeriod(null, null, '2026-11-27')).toEqual(monthPeriod('2026-11-27'));
    expect(resolvePeriod({ kind: 'season' }, null, '2026-11-27').kind).toBe('month');
  });

  it('EX-27 choix explicite : mois ou dates libres validées', () => {
    expect(resolvePeriod({ kind: 'month' }, season, '2026-11-27')).toEqual(
      monthPeriod('2026-11-27'),
    );
    expect(
      resolvePeriod({ kind: 'custom', from: '2026-03-01', to: '2026-03-31' }, season, '2026-11-27'),
    ).toEqual(customPeriod('2026-03-01', '2026-03-31'));
    expect(() =>
      resolvePeriod({ kind: 'custom', from: '2026-04-01', to: '2026-03-31' }, season, '2026-11-27'),
    ).toThrow(expect.objectContaining({ code: 'END_BEFORE_START' }));
  });
});

describe('Saisie de la période, commune à l’export et au rapport (EX-27, EX-31, EX-32)', () => {
  it('EX-27 EX-31 EX-32 checkFields : date illisible, erreur sous le champ concerné', () => {
    expect(checkFields({ from: '31/02/2026', to: '15/03/2026' })).toEqual({
      errors: { from: 'DATE_INVALID', to: undefined },
    });
    expect(checkFields({ from: '01/03/2026', to: '2026-03-15' })).toEqual({
      errors: { from: undefined, to: 'DATE_INVALID' },
    });
    expect(checkFields({ from: '', to: 'abc' })).toEqual({
      errors: { from: 'DATE_INVALID', to: 'DATE_INVALID' },
    });
  });

  it('EX-27 EX-31 EX-32 checkFields : fin avant début, erreur sous « Au » seulement', () => {
    expect(checkFields({ from: '02/04/2026', to: '01/04/2026' })).toEqual({
      errors: { to: 'END_BEFORE_START' },
    });
  });

  it('EX-27 EX-31 EX-32 checkFields : dates valides, choix libre en AAAA-MM-JJ', () => {
    expect(checkFields({ from: '01/03/2026', to: '31/03/2026' })).toEqual({
      choice: { kind: 'custom', from: '2026-03-01', to: '2026-03-31' },
    });
    expect(checkFields({ from: '02/09/2026', to: '02/09/2026' })).toEqual({
      choice: { kind: 'custom', from: '2026-09-02', to: '2026-09-02' },
    });
  });

  it('EX-31 EX-32 received : absente vide, AAAA-MM-JJ en JJ/MM/AAAA, illisible telle quelle', () => {
    expect(received(undefined)).toBe('');
    expect(received('2026-03-01')).toBe('01/03/2026');
    expect(received('2026-02-30')).toBe('2026-02-30');
    expect(received('n’importe')).toBe('n’importe');
  });

  it('EX-31 EX-32 SEC-06 received : paramètre en double ou d’un autre type, champ vide', () => {
    expect(received(['2026-03-01', '2026-04-01'])).toBe('');
    expect(received(['2026-03-01'])).toBe('');
    expect(received(42)).toBe('');
    expect(received(null)).toBe('');
  });

  it('EX-27 EX-31 EX-32 asSeason : dates égales à la saison du jour, la saison est gardée', () => {
    const same = { kind: 'custom', from: '2026-09-01', to: '2026-11-27' } as const;
    expect(asSeason(same, season, '2026-11-27')).toEqual({ kind: 'season' });
  });

  it('EX-27 EX-31 EX-32 asSeason : sans saison, autres dates ou autre choix, inchangé', () => {
    const same = { kind: 'custom', from: '2026-09-01', to: '2026-11-27' } as const;
    const other = { kind: 'custom', from: '2026-09-01', to: '2026-11-26' } as const;
    expect(asSeason(same, null, '2026-11-27')).toBe(same);
    expect(asSeason(other, season, '2026-11-27')).toBe(other);
    expect(asSeason({ kind: 'month' }, season, '2026-11-27')).toEqual({ kind: 'month' });
  });

  it('EX-27 EX-31 EX-32 asSeason (046) : plage d’hier après minuit, le choix reste libre', () => {
    const yesterday = { kind: 'custom', from: '2026-09-01', to: '2026-11-27' } as const;
    const today = { kind: 'custom', from: '2026-09-01', to: '2026-11-28' } as const;
    expect(asSeason(yesterday, season, '2026-11-28')).toBe(yesterday);
    expect(asSeason(today, season, '2026-11-28')).toEqual({ kind: 'season' });
    expect(asSeason(today, null, '2026-11-28')).toBe(today);
  });
});
