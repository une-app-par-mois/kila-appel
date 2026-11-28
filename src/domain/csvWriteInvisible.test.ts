// SEC-07 (ticket 044e, décision du porteur du 2026-11-28) : la classe de caractères sautée avant le
// premier caractère visible est l'union de l'ancienne classe et de toute la liste SEC-06. On
// neutralise toujours ; on ne refuse ni ne retire rien. Points de code écrits en clair.
import { char, hexCodes } from '@/__fixtures__/codePoints';
import { neutralize } from '@/domain/csvWrite';
import { validateGroupName } from '@/domain/validation';

/** Liste élargie du 044b : chaque point isolé, les bornes des plages, et U+E0061. */
const ADDED_044B = [
  0x00ad, 0x034f, 0x115f, 0x1160, 0x180e, 0x2061, 0x2062, 0x2063, 0x2064, 0x3164, 0xffa0, 0xfff9,
  0xfffa, 0xfffb, 0xe0000, 0xe0061, 0xe007f,
];

/** Reste de la liste SEC-06 absent de l'ancienne classe : contrôles, séparateurs, demi-caractères. */
const ADDED_SEC06 = [
  0x01, 0x08, 0x0e, 0x1f, 0x7f, 0x80, 0x85, 0x9f, 0x2028, 0x2029, 0xd800, 0xdfff,
];

const FORMULA = ['=', '+', '-', '@'];

const cases = hexCodes([...ADDED_044B, ...ADDED_SEC06]).flatMap(([hex, code]) =>
  FORMULA.map((f): [string, string, number] => [hex, f, code]),
);

describe('SEC-07 classe d’invisibles alignée sur SEC-06', () => {
  it.each(cases)('SEC-07 U+%s devant « %s » en tête : neutralisé, rien retiré', (_hex, f, code) => {
    const cell = `${char(code)}${f}1`;
    expect(neutralize(cell)).toBe(`'${cell}`);
  });

  it.each(cases)('SEC-07 U+%s devant « %s » après un séparateur : neutralisé', (_hex, f, code) => {
    expect(neutralize(`a;${char(code)}${f}1`)).toBe(`a;${char(code)}'${f}1`);
    expect(neutralize(`a,${char(code, code)}${f}1`)).toBe(`a,${char(code, code)}'${f}1`);
  });

  it('SEC-07 plusieurs invisibles de la liste élargie à la suite, puis « = »', () => {
    const cell = `${char(0x00ad, 0xe0067, 0x3164, 0x2028)}=1`;
    expect(neutralize(cell)).toBe(`'${cell}`);
  });

  it.each(hexCodes([0x00ae, 0x00ac, 0xfffc, 0x1f600]))(
    'SEC-07 U+%s est visible : « = » qui suit n’est pas en tête, cellule intacte',
    (_hex, code) => {
      const cell = `${char(code)}=1`;
      expect(neutralize(cell)).toBe(cell);
    },
  );

  it('SEC-07 tout caractère refusé par validateGroupName neutralise « c + "=" »', () => {
    const missed: string[] = [];
    let refused = 0;
    for (let code = 0; code <= 0x10ffff; code++) {
      const c = char(code);
      try {
        validateGroupName(`a${c}a`);
      } catch (error) {
        expect(error).toMatchObject({ code: 'NAME_INVALID_CHAR' });
        refused++;
        // Neutralisée : « ' » en tête ; rien retiré (la tabulation reçoit aussi « ' » devant « = »).
        const out = neutralize(`${c}=`);
        if (!out.startsWith("'") || out.replaceAll("'", '') !== `${c}=`)
          missed.push(code.toString(16));
      }
    }
    expect(refused).toBeGreaterThan(2048);
    expect(missed).toEqual([]);
  });
});
