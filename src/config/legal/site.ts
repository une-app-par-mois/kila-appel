// Adresse de la version en ligne des textes légaux (ticket 094, EX-40, EX-43). Lue par les écrans
// (095 : lien ouvert dans le navigateur, décision datée du porteur au titre d'ABS-01, jalon 6 Q3)
// et par le site (096). Aucune requête n'est émise par l'appli.
import type { LegalPageId } from './types';

/** Adresse de base, en https, sans chemin ni barre finale. */
export const siteBaseUrl = 'https://kila.jitavision.com';

/** Chemin de chaque page, encadré de « / ». */
export const sitePaths: Record<LegalPageId, string> = {
  privacy: '/privacy-policy/',
  terms: '/terms-of-use/',
  notice: '/legal-notice/',
  family: '/family-notice/',
};

/** Adresse complète d'une page légale en ligne. */
export const pageUrl = (id: LegalPageId): string => `${siteBaseUrl}${sitePaths[id]}`;
