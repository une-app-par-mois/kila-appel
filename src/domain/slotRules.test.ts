// Règles d'un créneau (EX-07, EX-34), sorties de validation.test.ts au ticket 049.
import { keptGroupIds, validateSlot } from '@/domain/slotRules';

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

  it('EX-34 groupe en double refusé', () => {
    expect(() => validateSlot({ ...slot, groupIds: [4, 2, 4] })).toThrow(
      expect.objectContaining({ code: 'GROUP_DUPLICATE' }),
    );
  });
});

describe('EX-34 groupes envoyés par l’écran à un seul choix (avant le 050)', () => {
  it('EX-34 choix inchangé : tous les groupes du créneau sont gardés', () => {
    expect(keptGroupIds(2, [2, 5])).toEqual([2, 5]);
  });

  it('EX-34 autre groupe choisi : lui seul ; aucun choix : aucun groupe', () => {
    expect(keptGroupIds(7, [2, 5])).toEqual([7]);
    expect(keptGroupIds(5, [2, 5])).toEqual([5]);
    expect(keptGroupIds(3, [])).toEqual([3]);
    expect(keptGroupIds(null, [2, 5])).toEqual([]);
  });

  it('EX-34 rend une copie des groupes du créneau', () => {
    const current = [2, 5];
    expect(keptGroupIds(2, current)).not.toBe(current);
  });
});
