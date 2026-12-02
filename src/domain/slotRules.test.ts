// Règles d'un créneau (EX-07, EX-33, EX-34), sorties de validation.test.ts au ticket 049.
import { labels } from '@/config/libelles';
import { type SlotInput, validateSlot } from '@/domain/slotRules';
import { ROLL_CALL_GROUPS_MAX } from '@/domain/validation';

describe('EX-07 créneau hebdomadaire', () => {
  const slot = {
    weekday: 3,
    startTime: '14:00',
    durationMin: 90,
    place: '  Gymnase  ',
    name: '   ',
    groupIds: [4],
  };

  it('EX-07 accepte un créneau valide ; lieu nettoyé, nom vide → aucun', () => {
    expect(validateSlot(slot)).toEqual({
      weekday: 3,
      startTime: '14:00',
      durationMin: 90,
      place: 'Gymnase',
      name: null,
      groupIds: [4],
    });
    expect(validateSlot({ ...slot, place: null, name: 'Technique' })).toMatchObject({
      place: null,
      name: 'Technique',
    });
  });

  it.each([0, 8, 2.5, Number.NaN])('EX-07 refuse le jour %p', (weekday) => {
    expect(() => validateSlot({ ...slot, weekday })).toThrow(
      expect.objectContaining({ code: 'WEEKDAY_INVALID' }),
    );
  });

  it.each(['24:00', '9:00', '14:60', '14h00', ''])('EX-07 refuse l’heure %j', (startTime) => {
    expect(() => validateSlot({ ...slot, startTime })).toThrow(
      expect.objectContaining({ code: 'TIME_INVALID' }),
    );
  });

  it.each([0, 1441, 30.5, Number.NaN])('EX-07 refuse la durée %p', (durationMin) => {
    expect(() => validateSlot({ ...slot, durationMin })).toThrow(
      expect.objectContaining({ code: 'DURATION_INVALID' }),
    );
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'EX-07 refuse le groupe %p (aucun groupe choisi)',
    (groupId) => {
      expect(() => validateSlot({ ...slot, groupIds: [groupId] })).toThrow(
        expect.objectContaining({ code: 'GROUP_REQUIRED' }),
      );
    },
  );

  it('EX-07 ne garde que les champs du créneau', () => {
    expect(Object.keys(validateSlot({ ...slot, extra: 1 } as typeof slot)).sort()).toEqual([
      'durationMin',
      'groupIds',
      'name',
      'place',
      'startTime',
      'weekday',
    ]);
  });

  it('EX-07 durées limites : 1 min et 24 h', () => {
    expect(validateSlot({ ...slot, durationMin: 1 }).durationMin).toBe(1);
    expect(validateSlot({ ...slot, durationMin: 1440 }).durationMin).toBe(1440);
  });
});

describe('EX-34 créneau à plusieurs groupes', () => {
  const slot = {
    weekday: 3,
    startTime: '14:00',
    durationMin: 90,
    place: null,
    name: null,
    groupIds: [4, 2],
  };

  it('EX-34 accepte plusieurs groupes, dans l’ordre donné, sur une copie', () => {
    const groupIds = [4, 2, 7];
    const valid = validateSlot({ ...slot, groupIds });
    expect(valid.groupIds).toEqual([4, 2, 7]);
    expect(valid.groupIds).not.toBe(groupIds);
  });

  it('EX-34 au moins un groupe', () => {
    expect(() => validateSlot({ ...slot, groupIds: [] })).toThrow(
      expect.objectContaining({ code: 'GROUP_REQUIRED' }),
    );
  });

  it.each([
    ['un identifiant invalide parmi d’autres', [4, 0]],
    ['un texte', ['4']],
    ['autre chose qu’une liste', 4],
    ['aucune liste', undefined],
  ])('EX-34 refuse %s (GROUP_REQUIRED)', (_, groupIds) => {
    expect(() => validateSlot({ ...slot, groupIds: groupIds as unknown as number[] })).toThrow(
      expect.objectContaining({ code: 'GROUP_REQUIRED' }),
    );
  });

  it('EX-34 groupIds à trou refusé (GROUP_REQUIRED : every saute les cases vides)', () => {
    // biome-ignore lint/suspicious/noSparseArray: le trou est le cas testé.
    for (const groupIds of [[4, , 2], [,]] as unknown as number[][])
      expect(() => validateSlot({ ...slot, groupIds })).toThrow(
        expect.objectContaining({ code: 'GROUP_REQUIRED' }),
      );
  });

  it('EX-34 groupe en double refusé', () => {
    expect(() => validateSlot({ ...slot, groupIds: [4, 2, 4] })).toThrow(
      expect.objectContaining({ code: 'GROUP_DUPLICATE' }),
    );
  });

  // Ticket 052b2 (décision du porteur du 2026-11-30, « même borne partout ») : 50 groupes au plus.
  it('EX-34 F-11 50 groupes acceptés, 51 refusés (TOO_MANY_GROUPS)', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect(validateSlot({ ...slot, groupIds: many(50) }).groupIds).toHaveLength(50);
    expect(() => validateSlot({ ...slot, groupIds: many(51) })).toThrow(
      expect.objectContaining({ code: 'TOO_MANY_GROUPS' }),
    );
  });

  it('EX-34 F-11 tableau creux d’un million de cases refusé sans être parcouru', () => {
    const from = jest.spyOn(Array, 'from');
    try {
      expect(() => validateSlot({ ...slot, groupIds: new Array<number>(1e6) })).toThrow(
        expect.objectContaining({ code: 'TOO_MANY_GROUPS' }),
      );
      expect(from).not.toHaveBeenCalled();
    } finally {
      from.mockRestore();
    }
  });

  it('EX-34 F-11 le libellé TOO_MANY_GROUPS nomme la borne ROLL_CALL_GROUPS_MAX', () => {
    expect(ROLL_CALL_GROUPS_MAX).toBe(50);
    expect(labels.errors.TOO_MANY_GROUPS).toBe(`${ROLL_CALL_GROUPS_MAX} groupes au plus.`);
  });
});

describe('EX-33 dates d’un ponctuel (F-10)', () => {
  const oneOff = (dates: string[]): SlotInput => ({
    weekday: null,
    startTime: '10:00',
    durationMin: 120,
    place: null,
    name: 'Stage',
    groupIds: [4, 2],
    dates,
  });
  /** `n` dates distinctes (n ≤ 62) : octobre puis novembre 2026. */
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      i < 31
        ? `2026-10-${String(i + 1).padStart(2, '0')}`
        : `2026-11-${String(i - 30).padStart(2, '0')}`,
    );

  it('EX-33 une date : acceptée, aucun jour', () => {
    expect(validateSlot(oneOff(['2026-10-24']))).toEqual({
      weekday: null,
      startTime: '10:00',
      durationMin: 120,
      place: null,
      name: 'Stage',
      groupIds: [4, 2],
      dates: ['2026-10-24'],
    });
  });

  it('EX-33 dates triées, sur une copie', () => {
    const dates = ['2026-10-26', '2026-10-24', '2026-10-25'];
    const valid = validateSlot(oneOff(dates));
    expect(valid.dates).toEqual(['2026-10-24', '2026-10-25', '2026-10-26']);
    expect(valid.dates).not.toBe(dates);
    expect(dates[0]).toBe('2026-10-26');
  });

  it('EX-33 Q14 60 dates acceptées, 61 refusées (TOO_MANY_DATES)', () => {
    expect(validateSlot(oneOff(many(60))).dates).toHaveLength(60);
    expect(() => validateSlot(oneOff(many(61)))).toThrow(
      expect.objectContaining({ code: 'TOO_MANY_DATES' }),
    );
  });

  it('EX-33 trop de dates refusées avant d’en lire une seule', () => {
    expect(() => validateSlot(oneOff(Array.from({ length: 61 }, () => 'x')))).toThrow(
      expect.objectContaining({ code: 'TOO_MANY_DATES' }),
    );
  });

  it('EX-33 aucune date ou pas de liste : DATES_REQUIRED', () => {
    expect(() => validateSlot(oneOff([]))).toThrow(
      expect.objectContaining({ code: 'DATES_REQUIRED' }),
    );
    expect(() => validateSlot(oneOff(undefined as unknown as string[]))).toThrow(
      expect.objectContaining({ code: 'DATES_REQUIRED' }),
    );
  });

  it('EX-33 date en double : DATE_DUPLICATE', () => {
    expect(() => validateSlot(oneOff(['2026-10-24', '2026-10-25', '2026-10-24']))).toThrow(
      expect.objectContaining({ code: 'DATE_DUPLICATE' }),
    );
  });

  it.each(['24/10/2026', '2026-02-30', '2026-10-24 ', '', 20261024])(
    'EX-33 RM-04 date mal formée %j : DATE_INVALID',
    (date) => {
      expect(() => validateSlot(oneOff(['2026-10-24', date as string]))).toThrow(
        expect.objectContaining({ code: 'DATE_INVALID' }),
      );
    },
  );

  it('EX-33 RM-04 dates à trou refusées (DATE_INVALID : map saute les cases vides)', () => {
    // biome-ignore lint/suspicious/noSparseArray: le trou est le cas testé.
    for (const dates of [['2026-10-24', , '2026-10-25'], [,]] as unknown as string[][])
      expect(() => validateSlot(oneOff(dates))).toThrow(
        expect.objectContaining({ code: 'DATE_INVALID' }),
      );
  });

  it('EX-33 un hebdomadaire ne garde aucune date reçue', () => {
    const weekly: unknown = { ...oneOff(['2026-10-24']), weekday: 6 };
    expect(validateSlot(weekly as SlotInput)).not.toHaveProperty('dates');
  });
});
