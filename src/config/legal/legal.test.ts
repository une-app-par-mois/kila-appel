// Textes légaux (ticket 094, EX-40, EX-41, EX-43, CONFORMITE § 8) : source unique de l'appli et du
// site. Les tests vérifient la forme des valeurs de l'éditeur, jamais leur valeur.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { walkSources } from '@/__fixtures__/sourceFiles';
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
    'nom et prénom',
    'date de naissance',
    "contacts d'urgence",
    'numéro de téléphone',
    'présences',
    'commentaire de séance',
    'alertes traitées',
    'saisons',
    'groupes',
    'créneaux',
    "date d'effet de leur horaire",
    "nombre de groupes d'une séance",
    'réglages',
    'date de la dernière sauvegarde',
    'lieu et nom du créneau',
    "l'appel en cours",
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

describe('Retours de la revue du ticket 094', () => {
  it('les valeurs de l’éditeur ne sont écrites en dur que dans legalNotice.ts (tout src/)', () => {
    const src = join(__dirname, '..', '..');
    const numbersOnly = (v: string) => v.replace(/\D/g, '');
    const needles = [
      publisher.brand,
      publisher.email,
      publisher.phone,
      numbersOnly(publisher.phone),
      publisher.siren,
      numbersOnly(publisher.siren),
      publisher.address,
    ];
    const offenders = walkSources(src)
      .filter((path) => !path.endsWith(join('legal', 'legalNotice.ts')))
      .filter((path) => !path.endsWith(join('legal', 'legal.test.ts')))
      .filter((path) => {
        const source = readFileSync(path, 'utf8');
        return needles.some((v) => source.includes(v)) || /Jita ?Vision/.test(source);
      });
    expect(offenders).toEqual([]);
    expect(documentText(terms)).toContain(publisher.brand);
  });

  it('les conditions disent qu’elles décrivent l’application Android', () => {
    expect(plain(terms)).toContain("décrivent l'application android");
  });

  it('modèle pour les familles : base légale avec un exemple, purge proposée, alertes', () => {
    const text = plain(familyNotice);
    expect(text).toContain('[base légale, par exemple');
    expect(text).toContain("l'application propose de les effacer");
    expect(text).toContain('après confirmation');
    expect(text).toContain("alertes d'absences répétées traitées");
  });

  it('trois permissions, dont la permission interne d’AndroidX', () => {
    const permissions = privacy.sections.find((s) => s.title === 'Les permissions');
    const items = permissions?.blocks.find((b) => b.kind === 'list');
    expect(items?.kind === 'list' && items.items.length).toBe(3);
    expect(plain(privacy)).toContain('niveau signature');
  });

  it('Tout effacer et la restauration portent sur les données de l’application', () => {
    const text = plain(privacy);
    expect(text).toContain("toutes les données de l'application");
    expect(text).not.toContain("données de l'appareil");
    expect(text).toContain('fichiers déjà exportés');
  });

  it('copies temporaires en clair dans le cache privé, et quand elles sont effacées', () => {
    const text = plain(privacy);
    expect(text).toContain('copies temporaires');
    expect(text).toContain('au démarrage');
  });

  it('données d’organisation gardées jusqu’à leur suppression ou avec la saison purgée', () => {
    expect(plain(privacy)).toContain('ou avec la saison purgée');
  });

  it('contenu de la copie des relances', () => {
    expect(plain(privacy)).toContain(
      'noms des groupes, heure de début, identifiant du créneau et date',
    );
  });
});

describe('Revue de sécurité du ticket 094 (décisions du porteur du 2026-12-04)', () => {
  it('E1 EX-41 : la sauvegarde est le seul moyen que l’application fournit ; transfert décrit', () => {
    const text = plain(terms);
    expect(text).toContain("le seul moyen que l'application fournit");
    expect(text).toContain("l'outil de transfert d'android");
    expect(text).not.toContain('les seuls fichiers qui sortent');
    expect(plain(privacy)).toContain("l'outil de transfert d'android");
  });

  it('M1 : aucune phrase qui promet qu’une suppression est irrécupérable partout', () => {
    const text = plain(privacy);
    expect(text).not.toContain('sans sauvegarde, rien ne peut être retrouvé');
    expect(text).toContain("l'application ne garde aucune copie de ce qui est supprimé");
  });
});
