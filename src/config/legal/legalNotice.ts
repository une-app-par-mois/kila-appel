// Mentions légales (ticket 094, EX-43). Valeurs de l'éditeur reprises de sa page publique de
// mentions légales et données par le porteur le 2026-12-04 (contact) : données de l'éditeur, déjà
// publiques, écrites ici seulement (privacy.ts les importe). L'appli n'héberge aucune donnée ;
// l'hébergeur nommé est celui de la version en ligne.
import type { LegalDocument } from './types';

/** Éditeur de Ki&La, entrepreneur individuel (jalon 6, Q1 c) ; contact : adresse de l'éditeur, qui remplace
 * Q2 (a) (réponse du porteur du 2026-12-04). */
export const publisher = {
  name: 'Dimitri Lefebvre',
  brand: 'JitaVision',
  siren: '941 666 836',
  address: '3 rue Saint-Fiacre, 60200 Compiègne, France',
  email: 'contact@jitavision.com',
  phone: '06 83 32 25 93',
} as const;

/** Hébergeur de la version en ligne (site chez OVH, réponse du porteur du 2026-12-04). */
const host = {
  name: 'OVH SAS',
  address: '2 rue Kellermann, 59100 Roubaix, France',
  phone: '1007',
} as const;

export const legalNotice: LegalDocument = {
  id: 'notice',
  title: 'Mentions légales',
  version: '2026-12-04',
  sections: [
    {
      title: 'Éditeur',
      blocks: [
        {
          kind: 'paragraph',
          text: `Ki&La est éditée par ${publisher.name}, entrepreneur individuel (EI), sous le nom ${publisher.brand}.`,
        },
        {
          kind: 'list',
          items: [
            `SIREN : ${publisher.siren}`,
            'TVA non applicable, article 293 B du Code général des impôts',
            `Adresse : ${publisher.address}`,
            `Courriel : ${publisher.email}`,
            `Téléphone : ${publisher.phone}`,
          ],
        },
      ],
    },
    {
      title: 'Directeur de la publication',
      blocks: [{ kind: 'paragraph', text: publisher.name }],
    },
    {
      title: 'Hébergement',
      blocks: [
        {
          kind: 'paragraph',
          text: 'L’application n’héberge aucune donnée chez l’éditeur ni chez un tiers : tout ce que vous saisissez reste sur votre appareil. L’éditeur ne reçoit, ne stocke et ne consulte aucune donnée de l’application.',
        },
        {
          kind: 'paragraph',
          text: `La version en ligne de ces textes est hébergée par ${host.name}, ${host.address}, téléphone ${host.phone}.`,
        },
      ],
    },
    {
      title: 'Propriété',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Le nom Ki&La et son identité visuelle appartiennent à l’éditeur. Le code de l’application est publié sous licence MIT. Les composants tiers incorporés à l’application restent sous leurs propres licences, dont la liste est dans l’écran « Licences ».',
        },
      ],
    },
  ],
};
