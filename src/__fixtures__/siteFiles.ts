// Pages légales du site (ticket 096, EX-40) : écriture et comparaison de `site/` avec le rendu de
// `src/config/legal/siteHtml.ts`. Utilisé par `siteHtml.test.ts`, lancé par `scripts/site.mjs`.
// Les écarts ne citent que des chemins relatifs à `site/`, jamais le contenu des pages.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

export type SitePage = { file: string; html: string };

/** Chemins relatifs (séparateur « / ») de tous les fichiers sous `dir`, triés. */
const listFiles = (dir: string, root: string = dir): string[] =>
  readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(path, root);
      return [relative(root, path).replace(/\\/g, '/')];
    })
    .sort();

/** Écarts entre `dir` et les pages attendues : fichier manquant, différent, ou en trop. */
export const siteDiff = (dir: string, pages: readonly SitePage[]): string[] => {
  const present = existsSync(dir) ? listFiles(dir) : [];
  const expected = new Set(pages.map((p) => p.file));
  const problems: string[] = [];
  for (const page of pages) {
    const path = join(dir, page.file);
    if (!present.includes(page.file)) problems.push(`manquant : ${page.file}`);
    else if (readFileSync(path, 'utf8') !== page.html) problems.push(`différent : ${page.file}`);
  }
  for (const file of present) {
    if (!expected.has(file)) problems.push(`en trop : ${file}`);
  }
  return problems;
};

/** Écrit chaque page sous `dir` (dossiers créés au besoin) ; ne supprime rien. */
export const writeSite = (dir: string, pages: readonly SitePage[]): void => {
  for (const page of pages) {
    const path = join(dir, page.file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, page.html);
  }
};
