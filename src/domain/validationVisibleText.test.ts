// SEC-06 (ticket 044h) : `isHiddenText`, la règle commune du caractère visible, suivie par le
// domaine (`ensureVisible`) et par les écrans. Points de code écrits en clair (`char`).
import { char } from '@/__fixtures__/codePoints';
import { isHiddenText, validateGroupName } from '@/domain/validation';

/** Vrai si le domaine refuse ce nom de groupe (même règle, après trim()). */
const refusedByDomain = (text: string) => {
  try {
    validateGroupName(text);
    return false;
  } catch {
    return true;
  }
};

const hidden: [string, string][] = [
  ['U+0301 seul', char(0x0301)],
  ['U+200D seul', char(0x200d)],
  ['U+2800 seul', char(0x2800)],
  ['U+202E dans un texte', `Poussins${char(0x202e)}mardi`],
  ['des espaces', '   '],
  ['un texte vide', ''],
];

const visible: [string, string][] = [
  ['« Zoë » en NFD', `Zoe${char(0x0308)}`],
  ['une famille avec U+200D', `Poussins ${char(0x1f469, 0x200d, 0x1f467)}`],
  [
    'un nom persan fictif avec U+200C',
    char(0x0646, 0x06cc, 0x0645, 0x200c, 0x0631, 0x0648, 0x0632),
  ],
];

describe('isHiddenText (SEC-06, ticket 044h)', () => {
  it.each(hidden)('SEC-06 vrai pour %s', (_, text) => {
    expect(isHiddenText(text)).toBe(true);
  });

  it.each(visible)('SEC-06 faux pour %s', (_, text) => {
    expect(isHiddenText(text)).toBe(false);
  });

  it.each([...hidden, ...visible])('SEC-06 même résultat que validateGroupName : %s', (_, text) => {
    expect(isHiddenText(text.trim())).toBe(refusedByDomain(text));
  });
});
