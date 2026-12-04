/**
 * @jest-environment node
 */
// ABS-01, SEC-01 (ticket 095, réponse du porteur Q1 (a) du 2026-12-04) : `Linking` de react-native
// seulement dans une liste fermée : openLink.ts, `Linking.openURL(pageUrl(id))` (pageUrl de
// site.ts) ; urgence.tsx, `Linking.openURL` sur un gabarit qui commence par `tel:` ; relance.tsx,
// `Linking.openSettings()`. Partout ailleurs, tests compris : ni import de `Linking`, ni `.openURL`
// ou `.openSettings`, ni `canOpenURL`, `sendIntent`, expo-linking, `obj['openURL']`. Seule
// tolérance des tests (question au porteur, fiche 095) : `jest.spyOn(Linking, 'openURL' |
// 'openSettings')`, qui n'ouvre rien. Arbre syntaxique de TypeScript ; staticChecks.test.ts
// inchangé. Limite : un nom calculé (`open${'URL'}`) et une adresse externe passée à expo-router
// (`<Link href>`, `router.push`) ne sont pas vus ; la revue complète.
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { literalText, visitModules } from '@/__fixtures__/expoAccess';
import { TEST_FILE, walkSources } from '@/__fixtures__/sourceFiles';

const OPEN_LINK = 'src/data/openLink.ts';
const EMERGENCY = 'src/app/urgence.tsx';
const REMINDER = 'src/app/relance.tsx';
const SITE = '@/config/legal/site';

type Allowed = { method: string; args: (args: ts.NodeArray<ts.Expression>) => boolean };
const ALLOWED: Record<string, Allowed> = {
  [OPEN_LINK]: {
    method: 'openURL',
    args: ([a, ...rest]) =>
      rest.length === 0 &&
      a !== undefined &&
      ts.isCallExpression(a) &&
      ts.isIdentifier(a.expression) &&
      a.expression.text === 'pageUrl' &&
      a.arguments.length === 1 &&
      a.arguments.every(ts.isIdentifier),
  },
  [EMERGENCY]: {
    method: 'openURL',
    args: ([a, ...rest]) =>
      rest.length === 0 &&
      a !== undefined &&
      ts.isTemplateExpression(a) &&
      a.head.text.startsWith('tel:'),
  },
  [REMINDER]: { method: 'openSettings', args: (args) => args.length === 0 },
};
/** Méthodes de `Linking` qu'une liste permet, ou qu'un test peut simuler. */
const METHODS = new Set(['openURL', 'openSettings']);
/** Refusés partout, comme identifiant ou comme chaîne. */
const REFUSED = new Set(['canOpenURL', 'sendIntent']);
/** Noms refusés entre crochets (`obj['openURL']`). */
const BRACKETED = new Set([...METHODS, ...REFUSED, 'Linking']);
/** expo-linking et tout sous-chemin qui nomme Linking (react-native/Libraries/Linking/…). */
const LINK_MODULE = /(^|[/-])linking(\/|$)/i;

/** `Linking.<méthode>(…)` dont ce nœud est l'objet ; sinon undefined. */
const memberCall = (node: ts.Identifier) => {
  const access = node.parent;
  if (!ts.isPropertyAccessExpression(access) || access.expression !== node) return undefined;
  const call = access.parent;
  return ts.isCallExpression(call) && call.expression === access
    ? { method: access.name.text, call }
    : undefined;
};

/** `jest.spyOn(Linking, 'openURL' | 'openSettings')` dont ce nœud est le premier argument. */
const isSpy = (node: ts.Identifier): boolean => {
  const call = node.parent;
  if (!ts.isCallExpression(call) || call.arguments[0] !== node) return false;
  return (
    call.expression.getText() === 'jest.spyOn' &&
    call.arguments.length === 2 &&
    METHODS.has(literalText(call.arguments[1]) ?? '')
  );
};

/** Référence à `Linking` hors de l'import : permise seulement dans la forme de la liste. */
const referenceOk = (file: string, node: ts.Identifier): boolean => {
  if (TEST_FILE.test(file)) return isSpy(node);
  const allowed = ALLOWED[file];
  const member = memberCall(node);
  return (
    allowed !== undefined &&
    member !== undefined &&
    member.method === allowed.method &&
    allowed.args(member.call.arguments)
  );
};

/** `import { Linking } from 'react-native'`, sans alias ni type, dans un fichier de la liste ou un test. */
const importOk = (file: string, specifier: ts.ImportSpecifier): boolean => {
  const declaration = specifier.parent.parent.parent;
  return (
    (ALLOWED[file] !== undefined || TEST_FILE.test(file)) &&
    specifier.propertyName === undefined &&
    !specifier.isTypeOnly &&
    !declaration.importClause?.isTypeOnly &&
    literalText(declaration.moduleSpecifier) === 'react-native'
  );
};

/** `import { <name> } from '<module>'` sans alias (pageUrl de site.ts, Linking de react-native). */
const importsName = (tree: ts.SourceFile, module: string, name: string): boolean =>
  tree.statements.some((st) => {
    const bindings = ts.isImportDeclaration(st) ? st.importClause?.namedBindings : undefined;
    return (
      literalText((st as ts.ImportDeclaration).moduleSpecifier) === module &&
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some((e) => e.name.text === name && e.propertyName === undefined)
    );
  });

/** `RN.Linking`, `{ Linking } = …`, `export { Linking }` : Linking atteint sans l'import permis. */
const reachesLinking = (node: ts.Node): boolean =>
  (ts.isPropertyAccessExpression(node) && node.name.text === 'Linking') ||
  (ts.isBindingElement(node) && (node.propertyName ?? node.name).getText() === 'Linking') ||
  (ts.isExportSpecifier(node) && (node.propertyName ?? node.name).text === 'Linking');

const check = (file: string, source: string): string[] => {
  const found: string[] = [];
  const tree = visitModules(file, source, () => {});
  const visit = (node: ts.Node) => {
    const text = ts.isIdentifier(node) ? node.text : literalText(node);
    // Nom du module dans un import, un require, un jest.mock (avec fabrique ou non), ou une chaîne.
    if (LINK_MODULE.test(literalText(node) ?? '')) found.push('ABS-01 module de liens');
    if (text !== undefined && REFUSED.has(text)) found.push('ABS-01 nom refusé');
    if (ts.isElementAccessExpression(node)) {
      if (BRACKETED.has(literalText(node.argumentExpression) ?? '')) found.push('ABS-01 crochets');
    } else if (ts.isImportSpecifier(node)) {
      const imported = (node.propertyName ?? node.name).text;
      if ((imported === 'Linking' || node.name.text === 'Linking') && !importOk(file, node)) {
        found.push('ABS-01 import de Linking');
      }
    } else if (reachesLinking(node)) {
      found.push('ABS-01 import de Linking');
    } else if (ts.isIdentifier(node) && node.text === 'Linking' && isReference(node)) {
      if (!referenceOk(file, node)) found.push('ABS-01 Linking hors liste');
    } else if (ts.isPropertyAccessExpression(node) && opensSomething(node)) {
      const object = node.expression;
      const listed = ts.isIdentifier(object) && object.text === 'Linking';
      if (!listed) found.push('ABS-01 appel hors liste');
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  if (file === OPEN_LINK && !importsName(tree, SITE, 'pageUrl'))
    found.push('ABS-01 pageUrl hors de site.ts');
  return found;
};

/** `.openURL` sous toute forme ; `.openSettings` appelé (`r.openSettings` est aussi un libellé). */
const opensSomething = (node: ts.PropertyAccessExpression): boolean =>
  node.name.text === 'openURL' ||
  (node.name.text === 'openSettings' &&
    ts.isCallExpression(node.parent) &&
    node.parent.expression === node);

/** Identifiant `Linking` employé comme valeur (pas un nom de propriété, d'import ou de clé). */
const isReference = (node: ts.Identifier): boolean => {
  const parent = node.parent;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
  if (ts.isImportSpecifier(parent) || ts.isExportSpecifier(parent)) return false;
  if (ts.isBindingElement(parent)) return false;
  return !(ts.isPropertyAssignment(parent) && parent.name === node);
};

const IMPORT = "import { Linking } from 'react-native';";
const SITE_IMPORT = `import { pageUrl } from '${SITE}';`;
const linkFile = (body: string) => `${IMPORT}${SITE_IMPORT}${body}`;

describe('ABS-01 Linking : formes permises de la liste fermée', () => {
  it.each([
    [OPEN_LINK, linkFile('await Linking.openURL(pageUrl(id));')],
    [EMERGENCY, `${IMPORT}Linking.openURL(\`tel:\${phone}\`);`],
    [REMINDER, `${IMPORT}Linking.openSettings().catch(f);`],
    [
      'src/a.test.tsx',
      `${IMPORT}jest.spyOn(Linking, 'openURL'); jest.spyOn(Linking, 'openSettings');`,
    ],
  ])('%s : forme permise acceptée', (file, source) => {
    expect(check(file, source)).toEqual([]);
  });
});

describe('ABS-01 Linking : chaque refus vu sur un exemple', () => {
  it.each([
    ['src/app/a.tsx', IMPORT],
    ['src/data/b.ts', "import { Linking as L } from 'react-native';"],
    [OPEN_LINK, "import { Linking as L } from 'react-native';"],
    [OPEN_LINK, "import { Linking } from 'react-native-x';"],
    [OPEN_LINK, "import type { Linking } from 'react-native';"],
    ['src/app/a.tsx', "const { Linking } = require('react-native');"],
    ['src/app/a.tsx', "const L = require('react-native').Linking;"],
    ['src/app/a.tsx', 'RN.Linking.foo;'],
    ['src/app/a.tsx', "export { Linking } from 'react-native';"],
  ])('import ou accès à Linking hors liste (%s) : %s', (file, source) => {
    expect(check(file, source)).toContain('ABS-01 import de Linking');
  });

  it.each([
    [OPEN_LINK, "await Linking.openURL('https://exemple.invalid/');"],
    [OPEN_LINK, 'await Linking.openURL(url);'],
    [OPEN_LINK, 'await Linking.openURL(pageUrl(id), extra);'],
    [OPEN_LINK, "await Linking.openURL(pageUrl('privacy'));"],
    [OPEN_LINK, 'await Linking.openURL(other(id));'],
    [OPEN_LINK, 'await Linking.openSettings();'],
    [EMERGENCY, "Linking.openURL('tel:0600000000');"],
    [EMERGENCY, `Linking.openURL(\`https://x/\${a}\`);`],
    [EMERGENCY, 'Linking.openURL(phone);'],
    [REMINDER, 'Linking.openURL(pageUrl(id));'],
    [REMINDER, 'Linking.openSettings(x);'],
    [OPEN_LINK, 'const L = Linking; L.foo;'],
    [OPEN_LINK, 'const { openURL } = Linking;'],
    [OPEN_LINK, 'Linking.getInitialURL();'],
    // Dans un test, tout sauf jest.spyOn(Linking, méthode permise).
    ['src/a.test.tsx', 'Linking.openURL(pageUrl(id));'],
    ['src/a.test.tsx', "jest.spyOn(Linking, 'getInitialURL');"],
    ['src/a.test.tsx', 'jest.spyOn(Linking);'],
    ['src/a.test.tsx', 'const L = Linking;'],
  ])('usage de Linking hors liste (%s) : %s', (file, body) => {
    const source = file === OPEN_LINK ? linkFile(body) : `${IMPORT}${body}`;
    expect(check(file, source)).toContain('ABS-01 Linking hors liste');
  });

  it.each([
    ['src/app/a.tsx', "L.openURL('https://exemple.invalid/');"],
    ['src/app/a.tsx', 'x.openURL(url);'],
    ['src/app/a.test.tsx', 'RN.openSettings();'],
    [OPEN_LINK, 'RN.Linking.openURL(pageUrl(id));'],
  ])('openURL ou openSettings sur un autre objet (%s) : %s', (file, source) => {
    expect(check(file, source)).toContain('ABS-01 appel hors liste');
  });

  it.each([
    'Linking.canOpenURL(u);',
    "jest.spyOn(Linking, 'canOpenURL');",
    'IntentLauncher.sendIntent(a);',
    "const n = 'sendIntent';",
  ])('canOpenURL et sendIntent refusés partout, tests compris : %s', (body) => {
    for (const file of [OPEN_LINK, 'src/a.test.ts']) {
      expect(check(file, `${IMPORT}${body}`)).toContain('ABS-01 nom refusé');
    }
  });

  it.each([
    "import * as L from 'expo-linking';",
    "const L = require('expo-linking');",
    "jest.mock('expo-linking', () => ({}));",
    "import L from 'react-native/Libraries/Linking/Linking';",
  ])('module de liens refusé partout : %s', (source) => {
    for (const file of [OPEN_LINK, 'src/a.ts', 'src/a.test.ts']) {
      expect(check(file, source)).toContain('ABS-01 module de liens');
    }
  });

  it.each(["Linking['openURL'](u);", "RN['Linking'];", "obj['openSettings']();"])(
    'forme entre crochets refusée partout : %s',
    (body) => {
      for (const file of [OPEN_LINK, 'src/a.test.ts']) {
        expect(check(file, `${IMPORT}${body}`)).toContain('ABS-01 crochets');
      }
    },
  );

  it('openLink.ts : pageUrl doit venir de site.ts', () => {
    const local = `${IMPORT}const pageUrl = (i) => i; Linking.openURL(pageUrl(id));`;
    expect(check(OPEN_LINK, local)).toEqual(['ABS-01 pageUrl hors de site.ts']);
  });

  it('laisse passer les noms voisins : openUrl, linking, o.open()', () => {
    expect(
      check('src/a.ts', 'const openUrl = 1; const linking = 2; o.open(); f.openURLs;'),
    ).toEqual([]);
  });
});

describe('ABS-01 le code du dépôt respecte le contrôle de Linking', () => {
  const root = join(__dirname, '..');
  const files = walkSources(join(root, 'src')).map((path) => relative(root, path));
  const read = (file: string) => readFileSync(join(root, file), 'utf8');
  const parse = (file: string) => visitModules(file, read(file), () => {});
  // Ce fichier-ci nomme ces formes pour les contrôler.
  const SELF = 'src/staticChecksLinks.test.ts';

  it('aucun écart dans src/, tests compris', () => {
    const violations = files
      .filter((file) => file !== SELF)
      .flatMap((file) => check(file, read(file)).map((rule) => ({ file, rule })));
    expect(violations).toEqual([]);
  });

  it('Linking est importé par les trois fichiers de la liste, exactement', () => {
    const importing = files
      .filter((file) => !TEST_FILE.test(file))
      .filter((file) => importsName(parse(file), 'react-native', 'Linking'));
    expect(importing.sort()).toEqual([EMERGENCY, REMINDER, OPEN_LINK].sort());
  });
});
