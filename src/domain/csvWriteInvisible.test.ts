// SEC-07 (ticket 044e, décisions du porteur du 2026-11-28) : la classe de caractères sautée avant
// le premier caractère visible est l'union de l'ancienne classe, de toute la liste SEC-06, des
// formats (Cf) et des caractères ignorables par défaut. On neutralise toujours ; on ne refuse ni
// ne retire rien. Points de code écrits en clair.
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

/**
 * Neutralisation plus large (décision du porteur du 2026-11-28) : U+17B4 et les sélecteurs de
 * variante U+FE00 et U+E0100 (Mn ignorables par défaut), U+1D173 et U+0600 (formats, Cf).
 */
const WIDER = [0x17b4, 0xfe00, 0xe0100, 0x1d173, 0x0600];

const FORMULA = ['=', '+', '-', '@'];

const cases = hexCodes([...ADDED_044B, ...ADDED_SEC06, ...WIDER]).flatMap(([hex, code]) =>
  FORMULA.map((f): [string, string, number] => [hex, f, code]),
);

const TAB = 0x09;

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
    const cell = `${char(0x00ad, 0xe0067, 0x3164, 0x2028, 0x17b4, 0xfe00)}=1`;
    expect(neutralize(cell)).toBe(`'${cell}`);
  });

  it.each(hexCodes([0x00ae, 0x00ac, 0xfffc, 0x1f600]))(
    'SEC-07 U+%s est visible : « = » qui suit n’est pas en tête, cellule intacte',
    (_hex, code) => {
      const cell = `${char(code)}=1`;
      expect(neutralize(cell)).toBe(cell);
    },
  );

  it('SEC-07 tout caractère refusé par validateGroupName : neutralisé en tête et après « ; »', () => {
    const missed: string[] = [];
    let refused = 0;
    for (let code = 0; code <= 0x10ffff; code++) {
      const c = char(code);
      try {
        validateGroupName(`a${c}a`);
      } catch (error) {
        expect(error).toMatchObject({ code: 'NAME_INVALID_CHAR' });
        refused++;
        // Seule exception : U+0009 est aussi un séparateur, il reçoit « ' » devant « = » aussi.
        const atStart = code === TAB ? `'${c}'=` : `'${c}=`;
        if (neutralize(`${c}=`) !== atStart || neutralize(`a;${c}=1`) !== `a;${c}'=1`)
          missed.push(code.toString(16));
      }
    }
    expect(refused).toBeGreaterThan(2048);
    expect(missed).toEqual([]);
  });

  it('SEC-07 50 000 tabulations neutralisées en moins de 200 ms (pas de temps quadratique)', () => {
    const cell = char(TAB).repeat(50_000);
    const start = performance.now();
    const out = neutralize(cell);
    expect(performance.now() - start).toBeLessThan(200);
    expect(out.startsWith("'")).toBe(true);
    expect(out.replaceAll("'", '')).toBe(cell);
  });
});
