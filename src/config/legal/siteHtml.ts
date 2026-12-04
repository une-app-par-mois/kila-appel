// Pages légales en ligne (ticket 096 ; EX-40, EX-41, EX-43, SEC-08, ABS-01) : une page HTML
// autonome par document, rendue depuis la même source que les écrans de l'appli. Tout texte passe
// par le gabarit balisé `html` (échappement de SEC-08) ; la feuille de style, écrite ici, ne reçoit
// que les couleurs du thème vérifiées au format #RRGGBB. Aucune ressource chargée : ni script, ni
// lien, ni image, ni police (CSP `default-src 'none'`). Thème clair seul (CHARTE § 8).
// Les fichiers de `site/` sont écrits et contrôlés par `siteHtml.test.ts` (`scripts/site.mjs`).
import { theme } from '@/config/theme';
import { toDisplayDate } from '@/domain/formats';
import { html, joinHtml, type SafeHtml, safeHtmlText } from '@/domain/safeHtml';
import { familyNotice } from './familyNotice';
import { legalNotice } from './legalNotice';
import { privacy } from './privacy';
import { sitePaths } from './site';
import { terms } from './terms';
import { LEGAL_PAGE_IDS, type LegalBlock, type LegalDocument, type LegalPageId } from './types';

/** SEC-08 : CSP de chaque page, première balise de `<head>` après le jeu de caractères. */
export const SITE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

/** Les quatre documents, un par page du site. */
const documents: Record<LegalPageId, LegalDocument> = {
  privacy,
  terms,
  notice: legalNotice,
  family: familyNotice,
};

/** Couleurs lues par la feuille de style (jetons de la charte). */
export type SitePalette = Pick<
  typeof theme.colors,
  'encre' | 'marge' | 'papier' | 'texte' | 'texteSecondaire'
>;

const COLOR = /^#[0-9A-Fa-f]{6}$/;

const checkWidth = (width: number): number => {
  if (!Number.isInteger(width) || width <= 0) {
    throw new Error('Largeur refusée dans la page légale (SEC-08)');
  }
  return width;
};

const checkColor = (color: string): string => {
  if (!COLOR.test(color)) throw new Error('Couleur refusée dans la page légale (SEC-08)');
  return color;
};

/**
 * Feuille de style de l'en-tête de confiance : texte fixe écrit ici, couleurs vérifiées une à une,
 * aucun texte des documents. Largeur fluide, limitée à la largeur de contenu de la charte.
 */
export const siteCss = (p: SitePalette, width: number = theme.maxContentWidth): string =>
  [
    ':root{color-scheme:light}',
    `body{margin:0;background:${checkColor(p.papier)};color:${checkColor(p.texte)};font-family:system-ui,sans-serif;font-size:16px;line-height:1.5}`,
    `main{box-sizing:border-box;max-width:${checkWidth(width)}px;margin:0 auto;padding:24px 16px 48px}`,
    `h1{color:${checkColor(p.encre)};font-size:1.6em;line-height:1.25;margin:0 0 4px}`,
    `.version{color:${checkColor(p.texteSecondaire)};margin:0 0 24px}`,
    `h2{font-size:1.15em;margin:28px 0 8px;padding-bottom:4px;border-bottom:2px solid ${checkColor(p.marge)}}`,
    'p,li{overflow-wrap:anywhere}',
    'p{margin:0 0 12px}',
    'ul{margin:0 0 12px;padding-left:1.25em}',
  ].join('\n');

const block = (b: LegalBlock): SafeHtml =>
  b.kind === 'paragraph'
    ? html`<p>${b.text}</p>`
    : html`<ul>${joinHtml(b.items.map((item) => html`<li>${item}</li>`))}</ul>`;

const section = (title: string, blocks: readonly LegalBlock[]): SafeHtml =>
  html`<h2>${title}</h2>
${joinHtml(
  blocks.map(
    (b) => html`${block(b)}
`,
  ),
)}`;

/** SEC-08 : début exact de chaque page, CSP comprise, avant la feuille de style et le titre. */
const HEAD_START = [
  '<!DOCTYPE html>',
  '<html lang="fr">',
  '<head>',
  '<meta charset="utf-8">',
  `<meta http-equiv="Content-Security-Policy" content="${SITE_CSP}">`,
  '',
].join('\n');

/** Page HTML complète d'un document légal. Une date de version invalide lève une erreur (RM-04). */
export const renderLegalPage = (doc: LegalDocument): string => {
  const version = `Version du ${toDisplayDate(doc.version)}`;
  const head = [
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light">',
    `<style>\n${siteCss(theme.colors)}\n</style>`,
  ].join('\n');
  const rest = html`<title>${doc.title}</title>
</head>
<body>
<main>
<h1>${doc.title}</h1>
<p class="version">${version}</p>
${joinHtml(doc.sections.map((s) => section(s.title, s.blocks)))}</main>
</body>
</html>
`;
  return `${HEAD_START}${head}\n${safeHtmlText(rest)}`;
};

/** ABS-01 : balises, attributs et règles qui chargent une ressource ou font un lien. */
const FORBIDDEN = [
  /<a[\s>]/i,
  /<script/i,
  /<link/i,
  /<img/i,
  /<base/i,
  /<form/i,
  /<iframe/i,
  /@import/i,
  /url\(/i,
  /http:\/\//i,
  /\ssrc=/i,
  /\shref=/i,
  /@font-face/i,
];

/**
 * SEC-08 ABS-01 : écarts d'une page rendue (vide si elle est sûre) : début d'en-tête exact, CSP
 * comprise, un seul `</head>`, aucun motif de FORBIDDEN. Les écarts ne citent pas le texte.
 */
export const checkLegalPage = (page: string): string[] => {
  const problems: string[] = [];
  if (!page.startsWith(HEAD_START)) problems.push('en-tête ou CSP absente ou déplacée');
  if (page.split('</head>').length !== 2) problems.push('fin d’en-tête absente ou répétée');
  for (const pattern of FORBIDDEN) {
    if (pattern.test(page)) problems.push(`motif interdit ${pattern.source}`);
  }
  return problems;
};

/** Fichier de `site/` : chemin relatif, contenu. */
export type SitePage = { file: string; html: string };

/** Lève une erreur si une page est refusée par `checkLegalPage`, avant toute écriture. */
export const assertSafePages = (pages: readonly SitePage[]): void => {
  const refused = pages.filter((p) => checkLegalPage(p.html).length > 0).map((p) => p.file);
  if (refused.length > 0) throw new Error(`Page légale refusée (SEC-08) : ${refused.join(', ')}`);
};

/** Fichiers de `site/` : `<chemin de site.ts>index.html` par document, rendus puis vérifiés. */
export const sitePages = (): SitePage[] => {
  const pages = LEGAL_PAGE_IDS.map((id) => ({
    file: `${sitePaths[id].slice(1)}index.html`,
    html: renderLegalPage(documents[id]),
  }));
  assertSafePages(pages);
  return pages;
};
