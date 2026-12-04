// Textes légaux (ticket 094, EX-40, EX-41, EX-43, CONFORMITE § 8) : source unique de l'appli et du
// site. Les tests vérifient la forme des valeurs de l'éditeur, jamais leur valeur.
import { familyNotice } from './familyNotice';
import { legalNotice, publisher } from './legalNotice';
import { privacy } from './privacy';
import { pageUrl, siteBaseUrl, sitePaths } from './site';
import { terms } from './terms';
import { documentText, LEGAL_PAGE_IDS, type LegalDocument } from './types';

const documents: LegalDocument[] = [privacy, terms, legalNotice, familyNotice];

/** Texte comparable : apostrophe typographique ramenée à l'apostrophe droite, minuscules. */
const plain = (doc: LegalDocument) => documentText(doc).replace(/’/g, "'").toLowerCase();

describe('EX-40 EX-41 EX-43 structure des quatre documents', () => {
  it.each(documents.map((d) => [d.id, d]))('%s : titre, date de version, sections', (_, doc) => {
    expect(doc.title.trim()).not.toBe('');
    expect(doc.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(`${doc.version}T00:00:00Z`))).toBe(false);
    expect(new Date(`${doc.version}T00:00:00Z`).toISOString().slice(0, 10)).toBe(doc.version);
    expect(doc.sections.length).toBeGreaterThan(0);
    for (const section of doc.sections) {
      expect(section.title.trim()).not.toBe('');
      expect(section.blocks.length).toBeGreaterThan(0);
      for (const block of section.blocks) {
        if (block.kind === 'list') expect(block.items.length).toBeGreaterThan(0);
      }
    }
  });

  it('un document par page du site, chacun avec son identifiant', () => {
    expect(documents.map((d) => d.id).sort()).toEqual([...LEGAL_PAGE_IDS].sort());
  });

  it.each(documents.map((d) => [d.id, d]))('%s : texte brut, sans balise ni lien', (_, doc) => {
    const text = documentText(doc);
    expect(text).not.toMatch(/[<>]/);
    expect(text).not.toMatch(/http/i);
    expect(text).not.toMatch(/www/i);
    expect(text).not.toMatch(/\]\(|&[a-z]+;/i);
  });

  it('documentText reprend titre, sections, paragraphes et éléments de liste', () => {
    const doc: LegalDocument = {
      id: 'terms',
      title: 'T',
      version: '2026-12-04',
      sections: [
        {
          title: 'S',
          blocks: [
            { kind: 'paragraph', text: 'P' },
            { kind: 'list', items: ['A', 'B'] },
          ],
        },
      ],
    };
    expect(documentText(doc)).toBe('T\nS\nP\nA\nB');
  });
});

describe('EX-40 EX-43 adresse du site', () => {
  it('adresse de base en https, sans chemin', () => {
    expect(siteBaseUrl).toMatch(/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  });

  it('un chemin par page, encadré de « / »', () => {
    expect(Object.keys(sitePaths).sort()).toEqual([...LEGAL_PAGE_IDS].sort());
    for (const path of Object.values(sitePaths)) expect(path).toMatch(/^\/[a-z0-9-]+\/$/);
  });

  it('pageUrl joint l’adresse de base et le chemin', () => {
    expect(pageUrl('privacy')).toBe(`${siteBaseUrl}${sitePaths.privacy}`);
  });
});

describe('ABS-03 la politique cite chaque donnée de la table « Données manipulées »', () => {
  const fields = [
    'nom',
    'prénom',
    'date de naissance',
    "contacts d'urgence",
    'téléphone',
    'présences',
    'commentaire de séance',
    'alertes traitées',
    'saisons',
    'groupes',
    'créneaux',
    "date d'effet",
    'nombre de groupes',
    'réglages',
    'sauvegarde',
  ];
  it.each(fields)('« %s »', (field) => {
    expect(plain(privacy)).toContain(field);
  });

  it('notes « à reprendre dans la politique » du CONFORMITE', () => {
    for (const note of [
      'notifications locales',
      'écran verrouillé',
      'copie',
      'import',
      'export csv',
      'rapport pdf',
      'séances communes',
      'créneaux ponctuels',
      'annulée',
      'internet',
      'responsable de traitement',
    ]) {
      expect(plain(privacy)).toContain(note);
    }
  });
});

describe('ABS-06 sauvegarde et exports en clair, sans atténuation', () => {
  it('la politique dit « en clair » et ne dit jamais « chiffrée »', () => {
    expect(plain(privacy)).toContain('en clair');
    expect(plain(privacy)).not.toContain('chiffrée');
  });

  it('aucun document ne parle de base chiffrée', () => {
    for (const doc of documents) expect(plain(doc)).not.toContain('chiffrée');
  });
});

describe('EX-41 conditions d’utilisation', () => {
  it('données sur l’appareil seulement, sauvegarde seul moyen de les retrouver', () => {
    expect(plain(terms)).toContain('seul moyen');
    expect(plain(terms)).toContain('16 ans');
    expect(plain(terms)).toContain('droit français');
  });
});

describe('EX-43 mentions légales : forme des valeurs de l’éditeur', () => {
  it('SIREN de 9 chiffres, groupés par 3', () => {
    expect(publisher.siren).toMatch(/^\d{3} \d{3} \d{3}$/);
  });

  it('courriel, téléphone français, adresse avec code postal', () => {
    expect(publisher.email).toMatch(/^[a-z0-9.-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/);
    expect(publisher.phone).toMatch(/^0\d( \d{2}){4}$/);
    expect(publisher.address).toMatch(/\b\d{5}\b/);
    expect(publisher.name.trim()).not.toBe('');
  });

  it('les valeurs de l’éditeur figurent dans les mentions légales', () => {
    const text = documentText(legalNotice);
    for (const value of [publisher.name, publisher.siren, publisher.address, publisher.email]) {
      expect(text).toContain(value);
    }
    expect(text).toContain(publisher.phone);
    expect(text).toContain('OVH SAS');
  });

  it('la politique donne le contact de l’éditeur', () => {
    const text = documentText(privacy);
    expect(text).toContain(publisher.email);
    expect(text).toContain(publisher.phone);
  });
});

describe('CONFORMITE § 2.2 modèle de mention pour les familles', () => {
  it('champs à remplir entre crochets', () => {
    expect(documentText(familyNotice)).toMatch(/\[[^\]]+\]/);
  });
});
