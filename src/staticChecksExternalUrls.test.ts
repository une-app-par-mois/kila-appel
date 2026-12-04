/**
 * @jest-environment node
 */
// ABS-01, SEC-01 (revue de sécurité du ticket 095, M1 et F3) : expo-router ouvre le navigateur
// (expo-linking.openURL) pour une adresse externe passée à `router.push/replace/navigate`,
// `<Link href>`, `<Redirect href>` (expo-router/build/utils/url.js). Deux contrôles :
// (a) `pageUrl`, `siteBaseUrl` et `sitePaths` (site.ts) ne servent qu'à site.ts, siteHtml.ts
//     (pages statiques du site, jamais importé par l'appli), openLink.ts (`pageUrl` importé de
//     site.ts, jamais redéclaré) et legal/[doc].tsx (`pageUrl(…).replace(…)` pour afficher
//     l'adresse, rien d'autre) ; les tests restent libres ;
// (b) hors tests, aucune chaîne ni tête de gabarit ne commence par un schéma d'adresse externe ou
//     par `//`, sauf les exceptions nommées une par une dans SCHEME_EXCEPTIONS.
// Arbre syntaxique de TypeScript, comme staticChecksLinks. Limite : une adresse assemblée
// (`'ht' + 'tps:'`) n'est pas vue ; la revue complète.
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { literalText, modulesOf, visitModules } from '@/__fixtures__/expoAccess';
import { TEST_FILE, walkSources } from '@/__fixtures__/sourceFiles';

const SITE_FILE = 'src/config/legal/site.ts';
const OPEN_LINK = 'src/data/openLink.ts';
const LEGAL_PAGE = 'src/app/legal/[doc].tsx';
const SITE = '@/config/legal/site';
const SITE_NAMES = new Set(['pageUrl', 'siteBaseUrl', 'sitePaths']);
/** Seul nom de site.ts permis hors de site.ts, dans ces deux fichiers. */
const PAGE_URL_FILES = new Set([OPEN_LINK, LEGAL_PAGE]);
/** Génère les pages statiques du site (096), jamais importé par l'appli (test du dépôt) : tous les
 * noms de site.ts y sont permis. */
const SITE_HTML = 'src/config/legal/siteHtml.ts';
const SITE_HTML_MODULE = /(^|\/)siteHtml$/;
/** Schémas qu'expo-router ou le système ouvriraient hors de l'appli, et `//` (même schéma). */
const SCHEME = /^(https?|mailto|tel|sms|geo|maps|market|itmss?|itms-apps|content|file):|^\/\//i;

/** Chaînes ou têtes de gabarit à schéma permises hors de site.ts, nommées une par une. */
const SCHEME_EXCEPTIONS: Record<string, (node: ts.Node) => boolean> = {
  // Appel du contact d'urgence : `Linking.openURL(`tel:${phone}`)` (staticChecksLinks).
  'src/app/urgence.tsx': (node) => ts.isTemplateHead(node) && node.text === 'tel:',
  // Préfixe des URI d'expo-file-system, retiré pour obtenir un chemin (014b).
  'src/data/expoFiles.ts': (node) =>
    ts.isVariableDeclaration(node.parent) && node.parent.name.getText() === 'FILE_SCHEME',
  // Simulation d'expo-file-system pour les tests : URI `file://${chemin}`.
  'src/__fixtures__/expoModules.ts': (node) => ts.isTemplateHead(node) && node.text === 'file://',
};

/** Texte d'une chaîne, d'un gabarit sans substitution ou d'une tête de gabarit. */
const stringText = (node: ts.Node): string | undefined =>
  ts.isTemplateHead(node) ? node.text : literalText(node);

/** `pageUrl(x).replace(…)` : seule forme permise dans legal/[doc].tsx (adresse affichée). */
const isDisplayed = (node: ts.Identifier): boolean => {
  const call = node.parent;
  if (!ts.isCallExpression(call) || call.expression !== node) return false;
  const access = call.parent;
  return ts.isPropertyAccessExpression(access) && access.name.text === 'replace';
};

/** Variable, paramètre, fonction ou classe nommé `pageUrl` (F3). */
const declaresPageUrl = (node: ts.Identifier): boolean => {
  const p = node.parent;
  const declaration =
    ts.isVariableDeclaration(p) ||
    ts.isParameter(p) ||
    ts.isBindingElement(p) ||
    ts.isFunctionDeclaration(p) ||
    ts.isFunctionExpression(p) ||
    ts.isClassDeclaration(p);
  return declaration && p.name === node;
};

/** `import { pageUrl } from '@/config/legal/site'`, sans alias. */
const importsPageUrl = (tree: ts.SourceFile): boolean =>
  tree.statements.some((st) => {
    if (!ts.isImportDeclaration(st) || literalText(st.moduleSpecifier) !== SITE) return false;
    const bindings = st.importClause?.namedBindings;
    return (
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some((e) => e.name.text === 'pageUrl' && e.propertyName === undefined)
    );
  });

/** Écarts du contrôle (a), pour un nom de site.ts trouvé dans `file`. */
const siteNameProblems = (file: string, node: ts.Node, name: string): string[] => {
  if (file === SITE_HTML) return [];
  if (!PAGE_URL_FILES.has(file) || name !== 'pageUrl') return ['ABS-01 adresse du site hors liste'];
  if (!ts.isIdentifier(node)) return ['ABS-01 adresse du site hors liste'];
  if (file === OPEN_LINK && declaresPageUrl(node)) return ['ABS-01 pageUrl redéclaré'];
  if (file !== LEGAL_PAGE || ts.isImportSpecifier(node.parent)) return [];
  return isDisplayed(node) ? [] : ['ABS-01 pageUrl hors affichage'];
};

const check = (file: string, source: string): string[] => {
  if (TEST_FILE.test(file) || file === SITE_FILE) return [];
  const found: string[] = [];
  const tree = visitModules(file, source, () => {});
  const allowed = SCHEME_EXCEPTIONS[file];
  const visit = (node: ts.Node) => {
    const text = stringText(node);
    if (text !== undefined && SCHEME.test(text) && !allowed?.(node)) {
      found.push('ABS-01 adresse externe');
    }
    const name = ts.isIdentifier(node) ? node.text : literalText(node);
    if (name !== undefined && SITE_NAMES.has(name))
      found.push(...siteNameProblems(file, node, name));
    ts.forEachChild(node, visit);
  };
  visit(tree);
  if (file === OPEN_LINK && !importsPageUrl(tree)) found.push('ABS-01 pageUrl hors de site.ts');
  return found;
};

const SITE_IMPORT = "import { pageUrl } from '@/config/legal/site';";

describe('ABS-01 (b) aucune adresse externe écrite hors de site.ts', () => {
  it.each([
    "router.push('https://exemple.invalid/');",
    "router.replace('http://exemple.invalid');",
    "router.navigate('//exemple.invalid/x');",
    "const to = '//x';",
    "router.push('mailto:contact@exemple.invalid');",
    `const h = \`https://\${host}/x\`;`,
    "router.push('tel:0600000000');",
    "router.push('sms:0600000000');",
    "const a = 'geo:0,0';",
    "const b = 'market://details?id=x';",
    "const c = 'itms-apps://x';",
    "const d = 'content://x';",
    "const e = 'file:///x';",
    "const f = 'HTTPS://X';",
  ])('repère : %s', (source) => {
    expect(check('src/app/a.tsx', source)).toEqual(['ABS-01 adresse externe']);
  });

  it('repère <Link href="https://…"> et <Redirect href="mailto:…">', () => {
    const source =
      'const A = () => <><Link href="https://x.invalid">x</Link><Redirect href="mailto:a" /></>;';
    expect(check('src/app/a.tsx', source)).toEqual([
      'ABS-01 adresse externe',
      'ABS-01 adresse externe',
    ]);
  });

  it('laisse passer les routes internes, les tests et les mots voisins', () => {
    const source = "router.push('/legal/privacy'); const t = 'telephone: x'; const u = 'http';";
    expect(check('src/app/a.tsx', source)).toEqual([]);
    expect(check('src/app/a.test.tsx', "router.push('https://x');")).toEqual([]);
  });

  it('exceptions nommées : site.ts, tel: d’urgence.tsx, FILE_SCHEME, simulation de fichiers', () => {
    expect(check('src/config/legal/site.ts', "const u = 'https://x';")).toEqual([]);
    expect(check('src/app/urgence.tsx', `Linking.openURL(\`tel:\${phone}\`);`)).toEqual([]);
    expect(check('src/data/expoFiles.ts', "const FILE_SCHEME = 'file://';")).toEqual([]);
    expect(check('src/__fixtures__/expoModules.ts', `const u = \`file://\${p}\`;`)).toEqual([]);
    // Hors de la forme nommée, la même chaîne est refusée dans ces fichiers.
    expect(check('src/app/urgence.tsx', "const u = 'https://x';")).toEqual([
      'ABS-01 adresse externe',
    ]);
    expect(check('src/data/expoFiles.ts', "const OTHER = 'file://';")).toEqual([
      'ABS-01 adresse externe',
    ]);
  });
});

describe('ABS-01 (a) adresse du site : pageUrl, siteBaseUrl, sitePaths dans une liste fermée', () => {
  it.each([
    ['src/app/a.tsx', `${SITE_IMPORT}router.push(pageUrl('privacy'));`],
    ['src/app/a.tsx', `${SITE_IMPORT}const A = () => <Link href={pageUrl('terms')}>x</Link>;`],
    ['src/app/a.tsx', "import { siteBaseUrl } from '@/config/legal/site';"],
    ['src/ui/b.tsx', "import * as site from '@/config/legal/site'; site.sitePaths.terms;"],
    ['src/data/openLink.ts', "import { siteBaseUrl } from '@/config/legal/site';"],
  ])('refuse hors liste (%s) : %s', (file, source) => {
    expect(check(file, source)).toContain('ABS-01 adresse du site hors liste');
  });

  it.each([
    `${SITE_IMPORT}const A = () => <Link href={pageUrl(id)}>x</Link>;`,
    `${SITE_IMPORT}router.push(pageUrl(id));`,
    `${SITE_IMPORT}const u = pageUrl(id);`,
  ])('legal/[doc].tsx : pageUrl seulement pour afficher l’adresse : %s', (source) => {
    expect(check('src/app/legal/[doc].tsx', source)).toContain('ABS-01 pageUrl hors affichage');
  });

  it('siteHtml.ts (générateur du site) : noms de site.ts permis, adresses externes refusées', () => {
    const source = "import { sitePaths } from './site'; const f = sitePaths.terms;";
    expect(check(SITE_HTML, source)).toEqual([]);
    expect(check(SITE_HTML, "const u = 'https://x';")).toEqual(['ABS-01 adresse externe']);
  });

  it('formes permises : openLink.ts, legal/[doc].tsx, site.ts, tests', () => {
    const open = `${SITE_IMPORT}await Linking.openURL(pageUrl(id));`;
    expect(check('src/data/openLink.ts', open)).toEqual([]);
    const shown = `${SITE_IMPORT}const t = pageUrl(id).replace(/^https:\\/\\//, '');`;
    expect(check('src/app/legal/[doc].tsx', shown)).toEqual([]);
    expect(
      check('src/config/legal/site.ts', `export const pageUrl = (id) => \`\${siteBaseUrl}\`;`),
    ).toEqual([]);
    expect(check('src/a.test.ts', `${SITE_IMPORT}const u = pageUrl('privacy');`)).toEqual([]);
  });

  it.each([
    ['locale', 'const pageUrl = (i) => i; Linking.openURL(pageUrl(id));'],
    ['paramètre', `${SITE_IMPORT}function f(pageUrl) { Linking.openURL(pageUrl(id)); }`],
    ['bloc', `${SITE_IMPORT}{ const pageUrl = (i) => i; Linking.openURL(pageUrl(id)); }`],
    ['fonction', `${SITE_IMPORT}function g() { function pageUrl() {} }`],
  ])('F3 openLink.ts : pageUrl de site.ts seulement, jamais redéclaré (%s)', (_, source) => {
    expect(check('src/data/openLink.ts', source)).toContain('ABS-01 pageUrl redéclaré');
  });

  it('openLink.ts : sans import de site.ts, refusé', () => {
    expect(check('src/data/openLink.ts', 'Linking.openURL(pageUrl(id));')).toContain(
      'ABS-01 pageUrl hors de site.ts',
    );
  });
});

describe('ABS-01 le code du dépôt respecte le contrôle des adresses externes', () => {
  const root = join(__dirname, '..');
  const files = walkSources(join(root, 'src')).map((path) => relative(root, path));

  it('aucun écart dans src/', () => {
    const violations = files.flatMap((file) =>
      check(file, readFileSync(join(root, file), 'utf8')).map((rule) => ({ file, rule })),
    );
    expect(violations).toEqual([]);
  });

  it('siteHtml.ts n’est importé par aucun fichier de l’appli (tests et __fixtures__ seulement)', () => {
    const importers = files
      .filter((file) => !TEST_FILE.test(file) && !file.startsWith('src/__fixtures__/'))
      .filter((file) =>
        modulesOf(file, readFileSync(join(root, file), 'utf8')).some((m) =>
          SITE_HTML_MODULE.test(m),
        ),
      );
    expect(importers).toEqual([]);
  });
});
