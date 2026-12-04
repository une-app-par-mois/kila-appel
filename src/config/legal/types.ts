// Type commun des textes légaux (ticket 094, EX-40, EX-41, EX-43, CONFORMITE § 8) : source unique
// de l'appli (écrans du 095) et du site (pages du 096). Texte brut seulement : aucune balise, aucun
// lien, aucun HTML ; le site échappe le texte, l'adresse en ligne vit dans `site.ts`.

/** Pages légales, dans l'ordre de Paramètres : une page de l'appli, une page du site. */
export const LEGAL_PAGE_IDS = ['privacy', 'terms', 'notice', 'family'] as const;
export type LegalPageId = (typeof LEGAL_PAGE_IDS)[number];

export type LegalBlock = { kind: 'paragraph'; text: string } | { kind: 'list'; items: string[] };

export type LegalSection = { title: string; blocks: LegalBlock[] };

export type LegalDocument = {
  id: LegalPageId;
  title: string;
  /** Date de version, AAAA-MM-JJ, affichée dans l'appli et sur le site. */
  version: string;
  sections: LegalSection[];
};

/** Aides de rédaction : un paragraphe, une liste. */
export const paragraph = (text: string): LegalBlock => ({ kind: 'paragraph', text });
export const list = (...items: string[]): LegalBlock => ({ kind: 'list', items });

/** Tout le texte d'un document, une ligne par titre, paragraphe ou élément de liste. */
export const documentText = (doc: LegalDocument): string =>
  [
    doc.title,
    ...doc.sections.flatMap((s) => [
      s.title,
      ...s.blocks.flatMap((b) => (b.kind === 'paragraph' ? [b.text] : b.items)),
    ]),
  ].join('\n');
