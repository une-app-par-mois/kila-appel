// Conditions d'utilisation (ticket 094, EX-41) : données sur l'appareil seulement, la sauvegarde est
// le seul moyen que l'appli fournit pour les retrouver (transfert d'Android décrit, 2026-12-04) ; appli gratuite, fournie telle quelle ; public de 16 ans et plus
// (CONFORMITE § 3) ; droit français. Seule la version Android est décrite (iOS au jalon 7) ; la
// 1.1.x encore sur iPhone suit ces conditions, et la 2.0.0 reprend ses données (ticket 114).
import { publisher } from './legalNotice';
import { type LegalDocument, list, paragraph } from './types';

export const terms: LegalDocument = {
  id: 'terms',
  title: 'Conditions d’utilisation',
  version: '2026-12-04',
  sections: [
    {
      title: 'En bref',
      blocks: [
        paragraph(
          'L’application est gratuite, sans compte et sans serveur : vos données restent sur votre téléphone, et personne ne peut les retrouver à votre place, pas même l’éditeur. La sauvegarde que vous exportez est le seul moyen que l’application fournit pour les retrouver ; l’outil de transfert d’Android peut aussi copier les données vers un nouveau téléphone.',
        ),
        paragraph(
          'Ces conditions décrivent l’application Android. L’ancienne version 1.1.x encore installée sur iPhone suit ces mêmes conditions jusqu’à la version iPhone de Ki&La, sauf les passages propres à Android.',
        ),
      ],
    },
    {
      title: 'Ce que vous acceptez',
      blocks: [
        paragraph(
          `Ces conditions règlent l’usage de Ki&La, application de relevé de présence éditée par ${publisher.brand}. L’installer et s’en servir vaut acceptation. Si vous n’en acceptez pas les termes, n’utilisez pas l’application : la désinstaller efface les données qu’elle contient.`,
        ),
        paragraph(
          'L’application s’adresse aux encadrants de 16 ans et plus. Elle est fournie gratuitement : ni compte, ni abonnement, ni achat, ni publicité, et aucune donnée n’est vendue, puisque rien ne sort de votre appareil.',
        ),
      ],
    },
    {
      title: 'Ce que fait l’application',
      blocks: [
        paragraph(
          'Elle enregistre sur votre téléphone les présences des membres d’un groupe : des saisons, des groupes, des créneaux, des séances, et pour chaque membre un statut (présent, absent, retard, excusé). Elle en tire des statistiques, des alertes d’assiduité, des exports et des relances locales.',
        ),
        paragraph(
          'Elle n’est ni un registre officiel, ni un outil de sécurité, ni un dispositif de contrôle des personnes. Ce qu’elle produit, export ou rapport, vaut ce que vaut la saisie qui l’a alimenté.',
        ),
      ],
    },
    {
      title: 'Vos données restent sur votre appareil',
      blocks: [
        paragraph(
          'Tout est enregistré sur l’appareil, dans l’espace privé de l’application. L’application n’émet aucune requête réseau : l’éditeur ne reçoit rien, ne peut rien lire et ne peut rien vous restituer. Le détail est dans la politique de confidentialité, qui fait partie de ces conditions.',
        ),
        paragraph(
          'L’application n’envoie rien elle-même. Les fichiers que vous exportez sortent par votre geste, et vous en choisissez la destination ; à partir de cet instant, leur garde vous revient. Si vous passez à un nouveau téléphone avec l’outil de transfert d’Android (câble ou Wi-Fi), il peut aussi copier les données de l’application, en clair, vers ce téléphone.',
        ),
      ],
    },
    {
      title: 'La sauvegarde est le seul moyen que l’application fournit pour retrouver vos données',
      blocks: [
        paragraph(
          'C’est le point le plus important de ce texte. Vos données ne vivent que sur votre appareil, et la sauvegarde d’Android vers le compte Google est désactivée pour l’application. Désinstaller l’application, réinitialiser le téléphone, effacer les données de l’application ou perdre le téléphone les fait disparaître définitivement de ce téléphone, y compris pour l’éditeur, qui n’en a aucune copie.',
        ),
        paragraph(
          'La sauvegarde que vous exportez est le seul moyen que l’application fournit pour les retrouver ; l’outil de transfert d’Android peut aussi copier les données vers un nouveau téléphone, mais l’application ne s’y engage pas. Il vous revient de sauvegarder régulièrement et de garder le fichier ailleurs que sur le seul téléphone.',
        ),
        paragraph(
          'Ce fichier est en clair : il n’est protégé par aucun mot de passe. Il contient les noms, les prénoms, les dates de naissance et les contacts d’urgence de vos membres, et toutes leurs présences ; toute personne qui l’obtient peut le lire. Sa garde vous revient entièrement.',
        ),
        paragraph(
          `L’éditeur ne peut restaurer aucune donnée. Ce n’est pas une clause de style : personne chez ${publisher.brand} n’en a les moyens techniques, et c’est précisément ce qui protège vos membres.`,
        ),
      ],
    },
    {
      title: 'Ce que vous enregistrez vous engage',
      blocks: [
        paragraph(
          'Vous, ou le club pour lequel vous tenez ces présences, décidez d’enregistrer ces données, sur qui, et pour quoi faire. Vous en êtes le responsable de traitement au sens du RGPD ; l’éditeur n’en est ni responsable, ni sous-traitant, puisqu’il n’y a jamais accès.',
        ),
        list(
          'Informer les membres et, pour les mineurs, leurs représentants légaux.',
          'Ne saisir que ce qui est nécessaire.',
          'Régler la durée de conservation et purger les saisons trop anciennes.',
          'Répondre aux demandes d’accès, de rectification et d’effacement.',
        ),
        paragraph(
          'L’application vous en donne les moyens (fiche par membre, export, suppression réelle, purge des saisons anciennes), mais la décision et la réponse vous appartiennent. N’enregistrez aucune donnée sensible, comme la santé, l’origine, les opinions, les croyances ou la biométrie : l’application n’offre volontairement aucun champ libre par membre.',
        ),
      ],
    },
    {
      title: 'Fournie en l’état',
      blocks: [
        paragraph(
          'L’application est fournie telle quelle, sans garantie qu’elle soit exempte de défaut, ni qu’elle convienne à un usage particulier.',
        ),
        paragraph(
          'Les relances dépendent du système du téléphone, qui peut les retarder, les regrouper ou les supprimer (économie d’énergie, permission refusée). Ne comptez pas dessus comme sur une alarme : faire l’appel reste votre geste.',
        ),
        paragraph(
          'L’application ne demande pas de code à l’ouverture et n’ajoute aucune protection à celle de votre téléphone. C’est à vous de verrouiller votre téléphone : sans code, ces données ne sont protégées par rien.',
        ),
      ],
    },
    {
      title: 'Limites de responsabilité',
      blocks: [
        paragraph(
          'Dans les limites permises par le droit applicable, la responsabilité de l’éditeur ne peut être engagée pour la perte ou l’altération de données, un préjudice indirect, une perte d’exploitation, ni pour les conséquences d’une saisie inexacte ou d’un appel non fait.',
        ),
        paragraph(
          'Rien dans ces conditions ne limite la responsabilité de l’éditeur en cas de dol, de faute lourde, de dommage corporel, ni dans les autres cas où la loi l’interdit. Si vous utilisez l’application en tant que consommateur, les droits impératifs de votre pays de résidence vous restent acquis.',
        ),
      ],
    },
    {
      title: 'Propriété et composants tiers',
      blocks: [
        paragraph(
          'Le nom Ki&La et son identité visuelle appartiennent à l’éditeur. Le code de l’application est publié sous licence MIT. Elle incorpore des composants tiers sous licences libres, dont la liste et les textes sont dans l’écran « Licences » ; ces licences s’appliquent à ces composants.',
        ),
        paragraph(
          'Les données que vous saisissez sont les vôtres : l’éditeur n’y revendique aucun droit.',
        ),
      ],
    },
    {
      title: 'Évolutions et arrêt',
      blocks: [
        paragraph(
          'L’éditeur peut faire évoluer l’application, en modifier des fonctions ou cesser de la distribuer. Une mise à jour garde les données déjà enregistrées sur l’appareil. La version 2.0.0 reprend sur l’appareil les données de l’ancienne version « presence » 1.1.x ; la politique de confidentialité en donne le détail. Si l’application cessait d’être distribuée, celle qui est installée continuerait de fonctionner hors ligne, et l’export CSV comme la sauvegarde vous permettent d’emporter vos données.',
        ),
        paragraph(
          'Ces conditions portent une date de version, lisible dans l’application et dans leur version en ligne. Continuer à utiliser l’application après une mise à jour vaut acceptation de la version en vigueur.',
        ),
      ],
    },
    {
      title: 'Droit applicable et contact',
      blocks: [
        paragraph(
          'Ces conditions sont régies par le droit français. En cas de différend, une solution amiable sera recherchée en premier lieu ; à défaut, les tribunaux compétents seront saisis selon les règles de droit commun.',
        ),
        paragraph(
          'Les coordonnées de l’éditeur sont dans les mentions légales. Pour une demande concernant les données d’un membre, adressez-vous au club qui utilise l’application : c’est lui le responsable de traitement, et l’éditeur n’en détient aucune.',
        ),
      ],
    },
  ],
};
