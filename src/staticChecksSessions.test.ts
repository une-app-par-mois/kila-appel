/**
 * @jest-environment node
 */
// Garde-fous de l'état des séances (ticket 054a, décisions du porteur du 2026-11-30), sur l'arbre
// syntaxique de TypeScript : seul le texte des chaînes compte (commentaires de code ignorés), et
// chaque chaîne est normalisée (commentaires SQL retirés, blancs réduits).
// - EX-38, RM-03 : ni `REPLACE INTO`, ni `OR REPLACE`, ni `ON CONFLICT REPLACE` dans src hors
//   tests, migrations.ts compris (ils supprimeraient puis réinséreraient la ligne sans passer par
//   les déclencheurs de la migration 3, ARCHITECTURE §4.2).
// - EX-38 : aucun import de src/__fixtures__ hors tests et hors src/__fixtures__ (`forceState`
//   retire les déclencheurs).
// - RM-03 (043d) : seul src/data/sessionRecord.ts écrit `group_count` (migrations.ts et les
//   fixtures exclus) : toute chaîne qui contient UPDATE ou INSERT et `group_count` ; pas de
//   migration 4.
// - EX-14 : une seule chaîne de sessionStatesRepo.ts nomme le brouillon, la lecture attendue ;
//   aucune n'y supprime un créneau ou une saison.
// Limite connue : une requête dont le nom de colonne est calculé (liste de colonnes de la
// restauration, backup.ts) n'est pas vue ; la revue complète.
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { scriptKind, TEST_FILE, walkSources } from '@/__fixtures__/sourceFiles';

const FIXTURES = 'src/__fixtures__/';
const GROUP_COUNT_OWNER = 'src/data/sessionRecord.ts';
const GROUP_COUNT_EXCLUDED = new Set(['src/data/migrations.ts', GROUP_COUNT_OWNER]);
const STATES_REPO = 'src/data/sessionStatesRepo.ts';

const REPLACE = /\bREPLACE\s+INTO\b|\bOR\s+REPLACE\b|\bON\s+CONFLICT\s+REPLACE\b/i;
const WRITE = /\b(UPDATE|INSERT)\b/i;
const GROUP_COUNT = /\bgroup_count\b/i;
const DRAFT_TABLE = /roll_call_draft/i;
/** EX-14 : seule chaîne de sessionStatesRepo.ts qui nomme le brouillon (décision du 2026-11-30). */
const DRAFT_READ =
  'SELECT EXISTS (SELECT 1 FROM roll_call_drafts WHERE id = 1 AND slot_id = ? AND date = ?) AS busy';
const PARENT_DELETE = /\bDELETE\s+FROM\s+(\w+\.)?(slots|seasons)\b/i;
const FIXTURE_PATH = /(^|\/)__fixtures__(\/|$)/;

/** SQL comparable : commentaires remplacés par une espace, blancs réduits. */
const normalize = (sql: string): string =>
  sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Textes normalisés des chaînes et gabarits (`?` à la place d'une substitution). */
const strings = (file: string, source: string): string[] => {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind(file));
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) found.push(node.text);
    else if (ts.isTemplateExpression(node))
      found.push(node.head.text + node.templateSpans.map((s) => ` ? ${s.literal.text}`).join(''));
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found.map(normalize);
};

/** Modules chargés : import, export … from, import(), require(). */
const modules = (file: string, source: string): string[] => {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind(file));
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      found.push(node.moduleSpecifier.text);
    if (ts.isCallExpression(node)) {
      const [first] = node.arguments;
      const callee = node.expression;
      const loads =
        callee.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(callee) && callee.text === 'require');
      if (loads && first && ts.isStringLiteral(first)) found.push(first.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
};

type Rule = 'REPLACE' | 'FIXTURE_IMPORT' | 'GROUP_COUNT' | 'DRAFT' | 'PARENT_DELETE';

/** Écarts d'un fichier ; `file` est relatif à la racine du dépôt. */
const check = (file: string, source: string): Rule[] => {
  if (TEST_FILE.test(file)) return [];
  const texts = strings(file, source);
  const rules: Rule[] = [];
  if (texts.some((t) => REPLACE.test(t))) rules.push('REPLACE');
  if (!file.startsWith(FIXTURES) && modules(file, source).some((m) => FIXTURE_PATH.test(m)))
    rules.push('FIXTURE_IMPORT');
  if (
    !file.startsWith(FIXTURES) &&
    !GROUP_COUNT_EXCLUDED.has(file) &&
    texts.some((t) => WRITE.test(t) && GROUP_COUNT.test(t))
  )
    rules.push('GROUP_COUNT');
  if (file === STATES_REPO) {
    const drafts = texts.filter((t) => DRAFT_TABLE.test(t));
    if (drafts.length !== 1 || drafts[0] !== DRAFT_READ) rules.push('DRAFT');
    if (texts.some((t) => PARENT_DELETE.test(t))) rules.push('PARENT_DELETE');
  }
  return rules;
};

describe('Garde-fous de l’état des séances (ticket 054a)', () => {
  const app = 'src/data/a.ts';

  it.each([
    ["const q = 'REPLACE INTO sessions (id) VALUES (1)';", 'REPLACE'],
    ["const q = 'insert or replace into settings (key) VALUES (?)';", 'REPLACE'],
    ["const q = 'INSERT OR/**/REPLACE INTO sessions (id) VALUES (1)';", 'REPLACE'],
    ["const q = 'CREATE TABLE t (k TEXT UNIQUE ON CONFLICT REPLACE)';", 'REPLACE'],
    [`const q = \`UPDATE OR REPLACE sessions SET state = \${s}\`;`, 'REPLACE'],
    ["import { forceState } from '@/__fixtures__/seed';", 'FIXTURE_IMPORT'],
    ["export { seed } from '../__fixtures__/seed';", 'FIXTURE_IMPORT'],
    ["const m = require('@/__fixtures__/recoveryEnv');", 'FIXTURE_IMPORT'],
    ["const m = import('@/__fixtures__/seed');", 'FIXTURE_IMPORT'],
    ["const q = 'UPDATE sessions SET state = ?, group_count = 2 WHERE id = ?';", 'GROUP_COUNT'],
    [`const q = \`UPDATE main.sessions SET group_count = 1 WHERE id = \${id}\`;`, 'GROUP_COUNT'],
    ["const q = 'UPDATE sessions SET (state, group_count) = (?, NULL)';", 'GROUP_COUNT'],
    ["const q = 'INSERT INTO sessions (season_id, group_count) VALUES (?, ?)';", 'GROUP_COUNT'],
  ] as const)('EX-38 RM-03 repère %s', (source, rule) => {
    expect(check(app, source)).toEqual([rule]);
  });

  it('EX-38 RM-03 ignore les commentaires, les lectures et les fichiers autorisés', () => {
    const source = [
      '// Jamais de REPLACE INTO ni d’INSERT OR REPLACE (src/__fixtures__/seed).',
      "/* UPDATE sessions SET group_count = 1 */ const q = 'SELECT group_count FROM sessions';",
      "const r = 'SELECT REPLACE(name, ?, ?) FROM groups';",
    ].join('\n');
    expect(check(app, source)).toEqual([]);
    const write = "const q = 'UPDATE sessions SET group_count = 1';";
    expect(check(GROUP_COUNT_OWNER, write)).toEqual([]);
    expect(check('src/data/migrations.ts', write)).toEqual([]);
    expect(check('src/data/migrations.ts', "const q = 'REPLACE INTO x VALUES (1)';")).toEqual([
      'REPLACE',
    ]);
    expect(check(`${FIXTURES}seed.ts`, `${write} import { x } from '@/__fixtures__/a';`)).toEqual(
      [],
    );
    expect(check('src/data/a.test.ts', "const q = 'REPLACE INTO x VALUES (1)';")).toEqual([]);
  });

  it('EX-14 sessionStatesRepo.ts : une seule chaîne nomme le brouillon, la lecture attendue', () => {
    const read = `const q = \`SELECT EXISTS (SELECT 1 FROM roll_call_drafts
      WHERE id = 1 AND slot_id = ? AND date = ?) AS busy\`;`;
    expect(check(STATES_REPO, read)).toEqual([]);
    for (const sql of [
      'DELETE FROM roll_call_drafts WHERE id = 1',
      'DELETE FROM main.roll_call_drafts WHERE id = 1',
      'UPDATE roll_call_drafts SET date = ?',
      'INSERT INTO roll_call_draft_statuses (draft_id) VALUES (1)',
    ])
      expect(check(STATES_REPO, `${read} const w = '${sql}';`)).toEqual(['DRAFT']);
    expect(check(STATES_REPO, "const q = 'SELECT 1';")).toEqual(['DRAFT']);
    for (const table of ['slots', 'main.seasons'])
      expect(check(STATES_REPO, `${read} const d = 'DELETE FROM ${table} WHERE id = ?';`)).toEqual([
        'PARENT_DELETE',
      ]);
  });

  it('EX-14 EX-38 RM-03 le code de src/ respecte ces garde-fous', () => {
    const root = join(__dirname, '..');
    const files = walkSources(join(root, 'src')).map((path) => relative(root, path));
    expect(files).toContain(STATES_REPO);
    expect(files).toContain(GROUP_COUNT_OWNER);
    const found = files.flatMap((file) =>
      check(file, readFileSync(join(root, file), 'utf8')).map((rule) => `${rule} ${file}`),
    );
    expect(found).toEqual([]);
    const owner = readFileSync(join(root, GROUP_COUNT_OWNER), 'utf8');
    expect(
      strings(GROUP_COUNT_OWNER, owner).some((t) => WRITE.test(t) && GROUP_COUNT.test(t)),
    ).toBe(true);
  });
});
