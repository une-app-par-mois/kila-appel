/**
 * @jest-environment node
 */
// Ticket 100 : le README cite l'adresse en ligne de chaque page légale, lue dans
// `src/config/legal/site.ts` (une adresse changée là casse ce test au lieu de laisser un lien
// mort), et ne garde aucune marque du modèle de dépôt (CHECKLIST-RELEASE : README complet).
const fs = require('node:fs');
const { join } = require('node:path');
const { LEGAL_PAGE_IDS } = require('../src/config/legal/types');
const { pageUrl } = require('../src/config/legal/site');

const README = fs.readFileSync(join(__dirname, '..', 'README.md'), 'utf8');

const TEMPLATE_MARKS = [
  "[Nom de l'app]",
  '[ ]',
  '[N]',
  '[X]',
  '@auteur',
  '[installer]',
  '[lancer]',
];

describe('README (ticket 100)', () => {
  it.each(LEGAL_PAGE_IDS)('cite la version en ligne de la page légale « %s »', (id) => {
    expect(README).toContain(`(${pageUrl(id)})`);
  });

  it.each(TEMPLATE_MARKS)('ne contient plus la marque du modèle « %s »', (mark) => {
    expect(README).not.toContain(mark);
  });
});
