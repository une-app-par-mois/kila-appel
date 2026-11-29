// SEC-06 (ticket 044h) : `isHiddenText`, la règle commune du caractère visible, suivie par le
// domaine (`ensureVisible`) et par les écrans. Points de code écrits en clair (`char`).
import { char } from '@/__fixtures__/codePoints';
import { isHiddenText, validateGroupName } from '@/domain/validation';

/** Code d'erreur du domaine pour ce nom de groupe, ou `null` s'il est accepté. */
const domainCode = (text: string): string | null => {
  try {
    validateGroupName(text);
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? 'AUTRE';
  }
};

const hiddenNotEmpty: [string, string][] = [
  ['U+0301 seul', char(0x0301)],
  ['U+200D seul', char(0x200d)],
  ['U+2800 seul', char(0x2800)],
  ['U+202E dans un texte', `Poussins${char(0x202e)}mardi`],
];
const empty: [string, string][] = [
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
  it.each([...hiddenNotEmpty, ...empty])('SEC-06 vrai pour %s', (_, text) => {
    expect(isHiddenText(text)).toBe(true);
  });

  it.each(visible)('SEC-06 faux pour %s', (_, text) => {
    expect(isHiddenText(text)).toBe(false);
  });

  it.each(hiddenNotEmpty)('SEC-06 %s : validateGroupName rend NAME_INVALID_CHAR', (_, text) => {
    expect(domainCode(text)).toBe('NAME_INVALID_CHAR');
  });

  it.each(visible)('SEC-06 %s : validateGroupName accepte', (_, text) => {
    expect(domainCode(text)).toBeNull();
  });

  // Le vide est contrôlé avant `isHiddenText`, par les écrans comme par le domaine.
  it.each(empty)('EX-02 %s : validateGroupName rend NAME_REQUIRED', (_, text) => {
    expect(domainCode(text)).toBe('NAME_REQUIRED');
  });
});
