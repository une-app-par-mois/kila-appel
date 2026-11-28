// SEC-06 (ticket 044b) : liste élargie des caractères invisibles refusés dans un nom de membre et
// de groupe (décision du porteur du 2026-11-28). Les points de code sont écrits en clair, sans
// importer la liste du code, et placés au milieu du nom (aucun trim() ne les retire).
import { char } from '@/__fixtures__/codePoints';
import {
  hasInvisible,
  validateContact,
  validateGroupName,
  validateMemberName,
  validateSeason,
  validateSlot,
} from '@/domain/validation';

/** Caractères ajoutés par le 044b : chaque point isolé, les bornes des plages, et U+E0061. */
const ADDED: [string, number][] = [
  ['U+00AD trait d’union conditionnel', 0x00ad],
  ['U+034F graphème combinant invisible', 0x034f],
  ['U+115F remplissage hangul de début', 0x115f],
  ['U+1160 remplissage hangul de voyelle', 0x1160],
  ['U+180E séparateur de voyelles mongol', 0x180e],
  ['U+2060 gluon de mots (borne basse)', 0x2060],
  ['U+2061 application de fonction', 0x2061],
  ['U+2062 multiplication invisible', 0x2062],
  ['U+2063 séparateur invisible', 0x2063],
  ['U+2064 plus invisible (borne haute)', 0x2064],
  ['U+3164 remplissage hangul', 0x3164],
  ['U+FFA0 remplissage hangul demi-chasse', 0xffa0],
  ['U+FFF9 ancre d’annotation (borne basse)', 0xfff9],
  ['U+FFFA séparateur d’annotation', 0xfffa],
  ['U+FFFB fin d’annotation (borne haute)', 0xfffb],
  ['U+E0000 étiquette (borne basse)', 0xe0000],
  ['U+E0061 étiquette « a »', 0xe0061],
  ['U+E007F fin d’étiquette (borne haute)', 0xe007f],
];

/** Voisins non listés et émojis qui restent acceptés. */
const ACCEPTED: [string, string][] = [
  ['U+00AC signe négation', char(0x00ac)],
  ['U+00AE marque déposée', char(0x00ae)],
  ['U+205F espace moyenne mathématique', char(0x205f)],
  ['U+FFFC caractère de remplacement d’objet', char(0xfffc)],
  ['U+1F600 visage souriant', char(0x1f600)],
  ['nom coréen', '김민준'],
  ['drapeau de la France', char(0x1f1eb, 0x1f1f7)],
  ['pouce avec teinte de peau', char(0x1f44d, 0x1f3fd)],
  ['cœur rouge avec U+FE0F', char(0x2764, 0xfe0f)],
  ['touche 1 avec U+FE0F', char(0x31, 0xfe0f, 0x20e3)],
  ['famille avec U+200D', char(0x1f469, 0x200d, 0x1f467)],
  ['drapeau arc-en-ciel avec U+FE0F et U+200D', char(0x1f3f3, 0xfe0f, 0x200d, 0x1f308)],
];

/** Drapeaux faits de tags : U+1F3F4 puis des étiquettes U+E0020 à U+E007F. */
const TAG_FLAGS: [string, string][] = [
  ['Écosse', char(0x1f3f4, 0xe0067, 0xe0062, 0xe0073, 0xe0063, 0xe0074, 0xe007f)],
  ['Angleterre', char(0x1f3f4, 0xe0067, 0xe0062, 0xe0065, 0xe006e, 0xe0067, 0xe007f)],
  ['Pays de Galles', char(0x1f3f4, 0xe0067, 0xe0062, 0xe0077, 0xe006c, 0xe0073, 0xe007f)],
];

const validators: [string, (text: string) => string][] = [
  ['membre', validateMemberName],
  ['groupe', validateGroupName],
];

describe.each(validators)('SEC-06 liste élargie : nom de %s', (_kind, validate) => {
  it.each(ADDED)('SEC-06 refuse %s au milieu du nom', (_label, code) => {
    expect(() => validate(`Al${char(code)}ix`)).toThrow(
      expect.objectContaining({ code: 'NAME_INVALID_CHAR' }),
    );
  });

  it.each(ACCEPTED)('SEC-06 accepte %s au milieu du nom', (_label, text) => {
    expect(validate(`Al${text}ix`)).toBe(`Al${text}ix`);
  });

  it.each(TAG_FLAGS)('SEC-06 refuse le drapeau fait de tags : %s', (_label, flag) => {
    expect(() => validate(`Poussins ${flag}`)).toThrow(
      expect.objectContaining({ code: 'NAME_INVALID_CHAR' }),
    );
  });

  it('ABS-04 le message d’erreur ne contient pas la saisie', () => {
    expect(() => validate(`Alix${char(0x2060)}Exemple`)).toThrow(
      expect.objectContaining({ message: 'Saisie invalide : NAME_INVALID_CHAR' }),
    );
  });
});

describe('SEC-06 hasInvisible (ticket 044e)', () => {
  it.each(ADDED)('SEC-06 vrai avec %s', (_label, code) => {
    expect(hasInvisible(`Poussins${char(code)} mercredi`)).toBe(true);
  });

  it.each([
    ['U+202E renversement droite à gauche', char(0x202e)],
    ['U+200B espace sans largeur', char(0x200b)],
    ['U+0000 caractère nul', char(0x00)],
    ['U+000A saut de ligne', char(0x0a)],
    ['U+D800 demi-caractère isolé', char(0xd800)],
  ])('SEC-06 vrai avec %s, au début ou à la fin', (_label, c) => {
    expect(hasInvisible(`${c}Poussins`)).toBe(true);
    expect(hasInvisible(`Poussins${c}`)).toBe(true);
  });

  it.each([...ACCEPTED, ['texte vide', ''], ['nom simple', 'Poussins mercredi']])(
    'SEC-06 faux avec %s',
    (_label, text) => {
      expect(hasInvisible(`Al${text}ix`)).toBe(false);
    },
  );

  it('SEC-06 cohérent avec validateGroupName', () => {
    for (const text of [`a${char(0x202e)}b`, `a${char(0xe0001)}b`, 'Adultes jeudi']) {
      const refused = (() => {
        try {
          validateGroupName(text);
          return false;
        } catch {
          return true;
        }
      })();
      expect(hasInvisible(text)).toBe(refused);
    }
  });
});

// SEC-06 (ticket 044c) : nom de saison, libellé de contact, lieu et nom de créneau.
const SLOT = {
  weekday: 3,
  startTime: '17:30',
  durationMin: 90,
  place: null,
  name: null,
  groupId: 1,
};
const seasonName = (t: string) =>
  validateSeason({ name: t, startDate: '2026-09-01', endDate: '2027-07-31' }).name;
const contactLabel = (t: string) => validateContact({ label: t, phone: '0612345678' }).label;
const texts: [string, (text: string) => string | null][] = [
  ['nom de saison', seasonName],
  ['libellé de contact', contactLabel],
  ['lieu de créneau', (t) => validateSlot({ ...SLOT, place: t }).place],
  ['nom de créneau', (t) => validateSlot({ ...SLOT, name: t }).name],
];
const REFUSED_044C: [string, number][] = [
  ['U+202E renversement droite à gauche', 0x202e],
  ['U+200B espace sans largeur', 0x200b],
  ...ADDED,
];

describe.each(texts)('SEC-06 %s (ticket 044c)', (_kind, validate) => {
  it.each(REFUSED_044C)('SEC-06 refuse %s au milieu du texte', (_label, code) => {
    expect(() => validate(`Al${char(code)}ix`)).toThrow(
      expect.objectContaining({ code: 'NAME_INVALID_CHAR' }),
    );
  });

  it.each(TAG_FLAGS)('SEC-06 refuse le drapeau fait de tags : %s', (_label, flag) => {
    expect(() => validate(`Gymnase ${flag}`)).toThrow(
      expect.objectContaining({ code: 'NAME_INVALID_CHAR' }),
    );
  });

  it.each(ACCEPTED)('SEC-06 accepte %s au milieu du texte', (_label, text) => {
    expect(validate(` Al${text}ix `)).toBe(`Al${text}ix`);
  });

  it('ABS-04 le message d’erreur ne contient pas la saisie', () => {
    expect(() => validate(`Alix${char(0x202e)}Exemple`)).toThrow(
      expect.objectContaining({ message: 'Saisie invalide : NAME_INVALID_CHAR' }),
    );
  });
});

describe('SEC-06 lieu et nom de créneau facultatifs (ticket 044c)', () => {
  it('SEC-06 vide, espaces ou absent : aucun (NULL)', () => {
    for (const value of [null, '', '   ']) {
      const slot = validateSlot({ ...SLOT, place: value, name: value });
      expect([slot.place, slot.name]).toEqual([null, null]);
    }
  });

  it('SEC-06 une tabulation seule autour du texte est retirée, pas refusée', () => {
    expect(validateSlot({ ...SLOT, place: `${char(0x09)}Gymnase ` }).place).toBe('Gymnase');
  });

  it('SEC-06 nom de saison et libellé de contact vides : NAME_REQUIRED', () => {
    expect(() => seasonName('  ')).toThrow(expect.objectContaining({ code: 'NAME_REQUIRED' }));
    expect(() => contactLabel('  ')).toThrow(expect.objectContaining({ code: 'NAME_REQUIRED' }));
  });
});
