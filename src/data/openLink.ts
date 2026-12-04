// Version en ligne d'une page légale (ticket 095, EX-40, EX-41, EX-43). Décision datée du porteur
// du 2026-12-03 au titre d'ABS-01 : le navigateur du système s'ouvre par un intent ; l'appli
// n'émet elle-même aucune requête et la permission INTERNET reste absente. Forme contrôlée par
// src/staticChecksLinks.test.ts : l'adresse vient de `pageUrl` (site.ts), jamais d'un paramètre.
// Aucun `canOpenURL` : il exigerait une déclaration `<queries>` de plus dans le binaire (SEC-02).
import { Linking } from 'react-native';
import { pageUrl } from '@/config/legal/site';
import { LEGAL_PAGE_IDS, type LegalPageId } from '@/config/legal/types';
import { log } from '@/data/log';

/**
 * Ouvre la version en ligne du document ; rend false si le système refuse (aucun navigateur).
 * Le journal reçoit le code et la position du document, jamais l'adresse.
 */
export const openOnlinePage = async (id: LegalPageId): Promise<boolean> => {
  try {
    await Linking.openURL(pageUrl(id));
    return true;
  } catch {
    log('LINK_OPEN_FAILED', { pageId: LEGAL_PAGE_IDS.indexOf(id) });
    return false;
  }
};
