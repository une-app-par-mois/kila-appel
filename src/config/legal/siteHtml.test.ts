// Pages légales en ligne (ticket 096 ; EX-40, EX-41, EX-43, SEC-08, ABS-01). Ce test compare aussi
// `site/` au rendu : `SITE_WRITE=1` (lancé par `node scripts/site.mjs`) écrit d'abord les pages.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { siteDiff, writeSite } from '@/__fixtures__/siteFiles';
import { theme } from '@/config/theme';
import { escapeHtml } from '@/domain/safeHtml';
import { familyNotice } from './familyNotice';
import { legalNotice } from './legalNotice';
import { privacy } from './privacy';
import { sitePaths } from './site';
import { renderLegalPage, SITE_CSP, siteCss, sitePages } from './siteHtml';
import { terms } from './terms';
import type { LegalDocument } from './types';

const ROOT = join(__dirname, '..', '..', '..');
const SITE = join(ROOT, 'site');
const PAYLOAD = '<script>alert(1)</script> Ki&La';
const ESCAPED = '&lt;script&gt;alert(1)&lt;/script&gt; Ki&amp;La';

const fictive = (over: Partial<Record<'title' | 'section' | 'para' | 'item', string>>) =>
  ({
    id: 'terms',
    title: over.title ?? 'Titre',
    version: '2026-12-04',
    sections: [
      {
        title: over.section ?? 'Section',
        blocks: [
          { kind: 'paragraph', text: over.para ?? 'Paragraphe' },
          { kind: 'list', items: ['Premier', over.item ?? 'Second'] },
        ],
      },
    ],
  }) satisfies LegalDocument;

const real: LegalDocument[] = [privacy, terms, legalNotice, familyNotice];

describe('SEC-08 chaque champ est échappé', () => {
  it.each([
    ['titre', { title: PAYLOAD }],
    ['titre de section', { section: PAYLOAD }],
    ['paragraphe', { para: PAYLOAD }],
    ['élément de liste', { item: PAYLOAD }],
  ] as const)('SEC-08 %s : <script> et & échappés', (_, over) => {
    const page = renderLegalPage(fictive(over));
    expect(page).not.toMatch(/<script/i);
    expect(page).toContain(ESCAPED);
  });

  it('SEC-08 tous les champs à la fois : aucune balise <script', () => {
    const page = renderLegalPage(
      fictive({ title: PAYLOAD, section: PAYLOAD, para: PAYLOAD, item: PAYLOAD }),
    );
    expect(page).not.toMatch(/<script/i);
    // Titre : dans <title> et <h1>.
    expect(page.split(ESCAPED)).toHaveLength(6);
  });

  it('SEC-08 version hors AAAA-MM-JJ refusée, sans la valeur dans le message (ABS-04)', () => {
    const doc = { ...fictive({}), version: PAYLOAD };
    expect(() => renderLegalPage(doc)).toThrow(/RM-04/);
    expect(() => renderLegalPage(doc)).not.toThrow(/script/);
  });
});

describe('EX-40 EX-41 EX-43 une page par document', () => {
  it.each(real.map((d) => [d.id, d]))('%s : titre, h1 et date de version', (_, doc) => {
    const page = renderLegalPage(doc);
    const [year, month, day] = doc.version.split('-');
    expect(page).toContain(`<title>${escapeHtml(doc.title)}</title>`);
    expect(page).toContain(`<h1>${escapeHtml(doc.title)}</h1>`);
    expect(page).toContain(`Version du ${day}/${month}/${year}`);
    for (const section of doc.sections)
      expect(page).toContain(`<h2>${escapeHtml(section.title)}</h2>`);
  });

  it('structure : h1, h2, p et ul seulement dans le corps', () => {
    const page = renderLegalPage(fictive({}));
    expect(page).toContain('<h2>Section</h2>');
    expect(page).toContain('<p>Paragraphe</p>');
    expect(page).toContain('<ul><li>Premier</li><li>Second</li></ul>');
  });

  it('les quatre pages suivent les chemins de site.ts, chacune dans un index.html', () => {
    const files = sitePages().map((p) => p.file);
    expect(files).toEqual(Object.values(sitePaths).map((path) => `${path.slice(1)}index.html`));
    expect(files).not.toContain('index.html');
  });

  it('EX-43 les mentions légales nomment OVH, jamais GitHub', () => {
    const page = renderLegalPage(legalNotice);
    expect(page).toContain('OVH');
    expect(page).not.toMatch(/github/i);
  });
});

describe('SEC-08 ABS-01 en-tête et ressources', () => {
  const pages = [renderLegalPage(fictive({})), ...sitePages().map((p) => p.html)];

  it('SEC-08 CSP exacte', () => {
    expect(SITE_CSP).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
    );
    for (const page of pages) {
      expect(page).toContain(`<meta http-equiv="Content-Security-Policy" content="${SITE_CSP}">`);
    }
  });

  it('en-tête : doctype, lang, charset, viewport, thème clair seul, police système', () => {
    for (const page of pages) {
      expect(page.startsWith('<!DOCTYPE html>\n<html lang="fr">')).toBe(true);
      expect(page).toContain('<meta charset="utf-8">');
      expect(page).toContain(
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
      );
      expect(page).toContain('<meta name="color-scheme" content="light">');
      expect(page).toContain('font-family:system-ui,sans-serif');
      expect(page).not.toMatch(/prefers-color-scheme/);
    }
  });

  it.each([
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
  ])('ABS-01 aucune ressource ni lien : %s absent', (pattern) => {
    for (const page of pages) expect(page).not.toMatch(pattern);
  });

  it('SEC-08 couleurs du thème vérifiées au format #RRGGBB', () => {
    const css = siteCss(theme.colors);
    expect(css).toContain(theme.colors.papier);
    expect(css).toContain(theme.colors.encre);
    expect(() => siteCss({ ...theme.colors, encre: 'red;}</style><script>' })).toThrow('SEC-08');
    expect(() => siteCss({ ...theme.colors, papier: '#FFF' })).toThrow('SEC-08');
  });
});

describe('EX-40 contrôle de site/ (scripts/site.mjs --check)', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'site-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('dossier fidèle : aucun écart', () => {
    writeSite(dir, sitePages());
    expect(siteDiff(dir, sitePages())).toEqual([]);
  });

  it('fichier manquant, différent et en trop signalés', () => {
    const pages = sitePages();
    writeSite(dir, pages);
    rmSync(join(dir, 'terms-of-use'), { recursive: true });
    writeFileSync(join(dir, 'legal-notice/index.html'), 'texte modifié');
    writeFileSync(join(dir, 'index.html'), 'vitrine');
    mkdirSync(join(dir, 'privacy-policy/img'));
    writeFileSync(join(dir, 'privacy-policy/img/logo.png'), 'x');
    expect(siteDiff(dir, pages)).toEqual([
      'manquant : terms-of-use/index.html',
      'différent : legal-notice/index.html',
      'en trop : index.html',
      'en trop : privacy-policy/img/logo.png',
    ]);
  });

  it('dossier absent : les quatre pages manquent', () => {
    expect(siteDiff(join(dir, 'absent'), sitePages())).toHaveLength(4);
  });

  it('scripts/site.mjs refuse un argument inconnu (code 2)', () => {
    const run = spawnSync(process.execPath, [join(ROOT, 'scripts/site.mjs'), '--inconnu'], {
      encoding: 'utf8',
    });
    expect(run.status).toBe(2);
  });

  it('EX-40 site/ est identique au rendu des textes de l’appli', () => {
    if (process.env.SITE_WRITE === '1') writeSite(SITE, sitePages());
    expect(siteDiff(SITE, sitePages())).toEqual([]);
  });
});
