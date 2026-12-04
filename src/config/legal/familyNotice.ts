// Modèle de mention d'information pour les familles (ticket 094, CONFORMITE § 2.2 et § 8) : texte
// que le club copie et remet aux membres ou à leurs représentants légaux. Champs à remplir entre
// crochets ; rien dans l'appli ne l'envoie (affiché au 095, publié au 096).
import { type LegalDocument, list, paragraph } from './types';

export const familyNotice: LegalDocument = {
  id: 'family',
  title: 'Modèle d’information des familles',
  version: '2026-12-04',
  sections: [
    {
      title: 'Mode d’emploi',
      blocks: [
        paragraph(
          'Ce modèle est destiné au club, ou à l’encadrant indépendant, qui utilise Ki&La : c’est lui le responsable de traitement, et c’est à lui d’informer les membres et, pour les mineurs, leurs représentants légaux. Copiez le texte ci-dessous, remplacez chaque champ entre crochets, et remettez-le à l’inscription, par exemple avec la fiche d’adhésion.',
        ),
        paragraph(
          'Ce modèle n’est pas un avis juridique : adaptez-le à la situation de votre club.',
        ),
      ],
    },
    {
      title: 'Information sur le suivi des présences',
      blocks: [
        paragraph(
          '[Nom du club], [adresse du club], tient le relevé des présences de ses membres avec l’application Ki&La, sur le téléphone de ses encadrants. Le responsable de ce traitement est [nom du club], représenté par [nom ou fonction du représentant].',
        ),
      ],
    },
    {
      title: 'Les données enregistrées',
      blocks: [
        list(
          'Nom et prénom du membre.',
          'Sa date de naissance, si vous la donnez.',
          'Un ou plusieurs contacts à joindre en cas d’urgence pendant une séance : un nom et un numéro de téléphone, si vous les donnez.',
          'Ses présences à chaque séance : présent, absent, retard ou excusé.',
          'Les alertes d’absences répétées traitées par l’encadrant : le nombre d’absences consécutives et la date.',
        ),
        paragraph('Aucune donnée de santé ni aucun commentaire sur le membre n’est enregistré.'),
      ],
    },
    {
      title: 'Pourquoi',
      blocks: [
        paragraph(
          'Pour savoir qui est présent à chaque séance, suivre l’assiduité, et pouvoir joindre rapidement un contact en cas d’urgence. Base légale : [base légale, par exemple l’exécution de l’adhésion au club].',
        ),
      ],
    },
    {
      title: 'Où, et qui y a accès',
      blocks: [
        paragraph(
          'Les données restent sur le téléphone des encadrants du club. L’application n’envoie rien sur Internet : son éditeur ne reçoit aucune donnée. Seuls [encadrants ou fonctions qui ont accès] les consultent. Le club peut en exporter une copie (sauvegarde, tableau des présences, rapport) pour [usage des exports, par exemple le bilan de saison] ; il en assure la garde.',
        ),
      ],
    },
    {
      title: 'Combien de temps',
      blocks: [
        paragraph(
          'Les données sont rangées par saison. Au-delà de [nombre, de 1 à 3] saisons, l’application propose de les effacer ; le club les efface après confirmation.',
        ),
      ],
    },
    {
      title: 'Vos droits',
      blocks: [
        paragraph(
          'Vous pouvez demander l’accès à ces données, leur rectification ou leur effacement, en écrivant à [contact du club : courriel ou adresse postale]. Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL.',
        ),
      ],
    },
  ],
};
