// Politique de confidentialité (ticket 094, EX-40, CONFORMITE § 2, § 3 et notes « à reprendre dans
// la politique (jalon 6) »). Faits tirés du CONFORMITE et du code ; seule la version Android est
// décrite (iOS vérifié au jalon 7). Reprise de l'ancienne version et section minimale sur la 1.1.x
// encore installée sur iPhone : textes du porteur du 2026-12-04 (ticket 114, EX-44, EX-45).
// ABS-06 : sauvegarde et exports en clair, dit sans atténuation ; aucun chiffrement nommé (114).
// ABS-08 : aucune donnée collectée, déclarations des stores inchangées.
// « Reprendre les anciennes données » et cas `kept` : textes du porteur du 2026-12-04 et du
// 2026-12-05 (ticket 111p, ADR-010).
import { publisher } from './legalNotice';
import { type LegalDocument, list, paragraph } from './types';

export const privacy: LegalDocument = {
  id: 'privacy',
  title: 'Politique de confidentialité',
  version: '2026-12-05',
  sections: [
    {
      title: 'En bref',
      blocks: [
        paragraph(
          `Ki&La, éditée par ${publisher.brand}, enregistre les présences de vos membres sur votre téléphone et n’envoie rien nulle part. L’éditeur ne collecte aucune donnée. Vous seul, ou votre club, décidez de ces données.`,
        ),
        paragraph(
          'Ce texte décrit l’application Android ; une section dit ce qui vaut pour l’ancienne version encore installée sur iPhone. Pour l’application Android, il est le même dans l’application et dans sa version en ligne.',
        ),
      ],
    },
    {
      title: 'Aucune donnée collectée',
      blocks: [
        paragraph(
          'L’application n’émet aucune requête réseau : pas de serveur, pas de compte, pas de synchronisation, pas de mesure d’audience, pas de suivi de crash, pas de publicité, pas de notification envoyée depuis un serveur.',
        ),
        paragraph(
          'La version publiée ne demande pas la permission d’accéder à Internet (INTERNET) : elle en est techniquement incapable, et cela se vérifie dans les autorisations de l’application. Vos données ne sont donc ni collectées, ni transmises, ni consultées par l’éditeur.',
        ),
      ],
    },
    {
      title: 'Ce que l’application enregistre',
      blocks: [
        list(
          'Pour chaque membre : nom et prénom, obligatoires ; date de naissance, facultative.',
          'Contacts d’urgence, facultatifs, un ou plusieurs par membre : chacun avec un nom et un numéro de téléphone.',
          'Présences : un statut par membre et par séance (présent, absent, retard, excusé).',
          'Commentaire de séance : une note sur la séance, jamais sur un membre.',
          'Alertes traitées : le membre, la longueur de sa série d’absences et la date où l’alerte a été traitée.',
          'Données d’organisation : saisons, groupes, créneaux (créneaux ponctuels, créneaux à plusieurs groupes, date d’effet de leur horaire), séances (séances communes à plusieurs groupes, nombre de groupes d’une séance, séance préparée, annulée ou non planifiée), lieu et nom du créneau, et réglages (durée de conservation, relance, alertes, date de la dernière sauvegarde).',
          'L’appel en cours : tant qu’un appel n’est pas enregistré, son brouillon (statuts et commentaire de séance) est gardé pour être retrouvé intact.',
        ),
        paragraph(
          'Rien d’autre. Aucune donnée de santé, d’origine, d’opinion ou de biométrie, aucun courriel, aucun commentaire libre sur un membre : un contact d’urgence se limite à un nom et un numéro. Les statistiques et le podium sont calculés à l’affichage, à partir des présences, et ne sont pas enregistrés.',
        ),
      ],
    },
    {
      title: 'Où, et comment c’est protégé',
      blocks: [
        paragraph(
          'Tout est enregistré dans une base de données rangée dans l’espace privé de l’application, sur votre appareil. Les autres applications n’y ont pas accès.',
        ),
        paragraph(
          'L’application ne demande pas de code à l’ouverture et n’ajoute aucune protection à celle de votre téléphone, pour ne pas ralentir un appel qui doit prendre trente secondes. C’est le verrouillage de votre téléphone qui protège ces données : quelqu’un qui a votre téléphone déverrouillé en main y a accès. Un téléphone sans code de verrouillage ne les protège pas.',
        ),
        paragraph(
          'Pour préparer un export ou vérifier un fichier choisi, l’application écrit des copies temporaires, en clair, dans son cache privé : sauvegarde, export CSV, rapport PDF, fichier choisi pour une restauration ou un import, copie de l’ancienne base pour « Reprendre les anciennes données ». Elles sont effacées, y compris celles laissées par l’ancienne version, au démarrage de l’application et par « Tout effacer ».',
        ),
        paragraph(
          'La sauvegarde d’Android vers le compte Google est désactivée pour l’application : aucune copie de ces données ne part vers le compte Google du téléphone. En revanche, si vous passez à un nouveau téléphone avec l’outil de transfert d’Android (câble ou Wi-Fi), il peut copier les données de l’application, en clair, vers ce téléphone. Désinstaller l’application ou effacer ses données les supprime définitivement de ce téléphone.',
        ),
      ],
    },
    {
      title: 'Combien de temps',
      blocks: [
        paragraph(
          'Vous réglez la durée de conservation de 1 à 3 saisons, 3 par défaut. Au-delà, l’application propose de purger les saisons trop anciennes ; la saison active n’est jamais purgée. La purge efface aussi les membres qui ne figurent plus dans aucune saison gardée, avec leurs présences.',
        ),
        paragraph(
          'Les alertes traitées sont gardées jusqu’à la suppression du membre, purge comprise. Les données d’organisation sont gardées jusqu’à ce que vous les supprimiez, ou avec la saison purgée.',
        ),
      ],
    },
    {
      title: 'La mise à jour depuis l’ancienne version',
      blocks: [
        paragraph(
          'Ki&La 2.0.0 remplace l’application « presence » 1.1.x, du même éditeur. Au premier lancement après la mise à jour, elle reprend sur le téléphone les données de l’ancienne version, sans rien envoyer.',
        ),
        paragraph(
          'Elle fait d’abord une copie de secours de l’ancienne base dans son espace privé, puis convertit les données et vérifie le résultat. L’ancienne base est effacée dès que la reprise est vérifiée.',
        ),
        paragraph(
          'Sont repris : les membres, les contacts d’urgence, les saisons, les groupes, les créneaux, les séances, les présences, les commentaires de séance, les alertes traitées, et quatre réglages (seuil d’alerte, durée de conservation, relance et son délai). Ne sont pas repris : le lieu et le nom de chaque séance, la date de la dernière sauvegarde, le dernier dossier choisi et des données techniques. Ils restent seulement dans la copie de secours, ou dans l’ancienne base mise de côté ou restée à côté des données de Ki&La, et dans le fichier de réglages de l’ancienne version, jusqu’à leur effacement.',
        ),
        paragraph(
          'La copie de secours est effacée au premier de ces événements : votre première sauvegarde réussie dans Ki&La ; une suppression (membre, groupe, créneau, contact d’urgence, saison, séance, présence, retrait d’un membre d’un groupe, purge) ; une modification d’un membre ou d’un contact d’urgence (nom, prénom, date de naissance, téléphone) ou d’une présence ; une restauration, sauf dans les cas où elle est mise de côté, décrits ci-dessous ; « Tout effacer ». Le fichier de réglages de l’ancienne version est effacé en même temps, sauf si une ancienne base non reprise est encore là : il est alors gardé pour elle jusqu’à sa reprise ou « Tout effacer ». Dans un cas rare où la copie de secours et l’ancienne base ne concordent pas après une interruption, la copie est gardée jusqu’à « Tout effacer ».',
        ),
        paragraph(
          'L’ancienne base est mise de côté, intacte, dans l’espace privé de l’application, dans ces cas : elle ne peut pas être reprise et vous choisissez « Commencer sans les anciennes données » ; elle ne peut pas être reprise et vous restaurez une sauvegarde à la place ; la base de Ki&La est abîmée et vous choisissez « Repartir de zéro » ou restaurez une sauvegarde : c’est alors la copie de secours qui est mise de côté. La copie de secours est aussi mise de côté, au lieu d’être effacée, après une restauration depuis l’écran « Reprise impossible » si l’ancienne base a déjà disparu. Si une ancienne base est déjà mise de côté, la copie de secours, qui en est un doublon, est effacée.',
        ),
        paragraph(
          'Tant qu’elle existe, ou tant que l’ancienne base est restée à côté des données de Ki&La, « Reprendre les anciennes données », dans les Paramètres, permet de réessayer. Elle est effacée par « Tout effacer ». Après une reprise réussie depuis « Reprendre les anciennes données », l’ancienne base reprise devient la copie de secours et suit la même règle d’effacement. Si ce changement échoue, elle reste en place jusqu’à un nouvel essai ou « Tout effacer ».',
        ),
        paragraph(
          'Les relances programmées par l’ancienne version sont annulées et remplacées par celles de Ki&La.',
        ),
        paragraph(
          'Une sauvegarde faite par l’ancienne version (fichier .jvpresence) peut être restaurée dans Ki&La. Comme toute restauration, elle remplace toutes les données de l’application. Ce fichier est en clair, comme la sauvegarde de Ki&La.',
        ),
      ],
    },
    {
      title: 'L’ancienne version sur iPhone',
      blocks: [
        paragraph(
          'La version 1.1.x de « presence » reste en place sur iPhone jusqu’à la version iPhone de Ki&La. L’éditeur ne reçoit aucune de ses données. Ses sauvegardes se restaurent dans Ki&La sur Android.',
        ),
      ],
    },
    {
      title: 'Effacer',
      blocks: [
        list(
          '« Supprimer définitivement » un membre efface sa fiche, ses contacts d’urgence, ses présences et ses alertes traitées.',
          'Archiver un membre le retire des listes sans rien effacer ; supprimer et archiver sont deux opérations distinctes.',
          '« Tout effacer », dans les Paramètres, efface toutes les données de l’application sur cet appareil, après une double confirmation, y compris tous les fichiers de l’ancienne version (ancienne base, copie de secours, réglages, ancienne base mise de côté, copies laissées dans le cache). Les fichiers déjà exportés (sauvegarde, export CSV, rapport PDF) ne sont pas effacés : ils sont hors de l’application, sous votre garde.',
        ),
        paragraph(
          'Une suppression efface vraiment : les valeurs effacées sont aussi écrasées dans le fichier de la base. L’application ne garde aucune copie de ce qui est supprimé, hors l’ancienne base mise de côté ou restée à côté des données de Ki&La, effacée par « Tout effacer », ou avec la copie de secours après sa reprise. Une sauvegarde exportée, elle, garde ce qu’elle contenait.',
        ),
      ],
    },
    {
      title: 'Les notifications locales',
      blocks: [
        paragraph(
          'Si vous activez la relance, l’application affiche une notification quand un appel n’a pas été fait après le début d’un créneau. Ce sont des notifications locales : elles sont programmées sur votre appareil par l’application elle-même, aucun serveur ne les envoie et rien ne sort du téléphone.',
        ),
        paragraph(
          'La notification nomme le groupe, jamais un membre. Le nom du groupe s’affiche sur l’écran verrouillé, parfois devant d’autres personnes ; l’écran Relance le rappelle.',
        ),
        paragraph(
          'Pour les reprogrammer après un redémarrage, le système garde une copie des relances programmées dans l’espace privé de l’application : noms des groupes, heure de début, identifiant du créneau et date, jamais un nom de membre. Cette copie est retirée par « Tout effacer » et par une restauration, et n’est pas incluse dans la sauvegarde d’Android vers le compte Google.',
        ),
        paragraph(
          'La permission d’afficher des notifications n’est demandée qu’à l’activation de la relance. Vous désactivez la relance dans l’application, et retirez la permission à tout moment dans les réglages du téléphone.',
        ),
      ],
    },
    {
      title: 'Les permissions',
      blocks: [
        list(
          'Afficher des notifications (POST_NOTIFICATIONS) : pour la relance, demandée seulement quand vous l’activez.',
          'Démarrage de l’appareil (RECEIVE_BOOT_COMPLETED) : pour reprogrammer les relances après un redémarrage.',
          'Permission interne d’AndroidX (DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION) : ajoutée par AndroidX, de niveau signature : seule l’application l’utilise, pour ses récepteurs internes. Aucune boîte de dialogue, aucun accès à vos données.',
        ),
        paragraph(
          'Aucune autre permission ne vous est demandée : ni Internet, ni contacts, ni position, ni appareil photo, ni stockage partagé.',
        ),
      ],
    },
    {
      title: 'Ce qui entre et ce qui sort',
      blocks: [
        paragraph(
          'Rien n’entre ni ne sort sans votre geste, et chaque fois par le système du téléphone.',
        ),
        list(
          'Import CSV : vous choisissez un fichier dans le sélecteur du système ; l’application y lit les membres, et ignore les colonnes qu’elle ne connaît pas.',
          'Export CSV des présences, rapport PDF et sauvegarde : l’application prépare le fichier, puis le partage du système vous laisse choisir sa destination, un dossier ou une autre application.',
          'Restauration : vous choisissez une sauvegarde dans le sélecteur du système ; elle remplace toutes les données de l’application ; les fichiers déjà exportés ne sont pas touchés.',
        ),
        paragraph(
          'Ces fichiers sont en clair. Aucun n’est protégé par un mot de passe, la sauvegarde pas plus que les autres. La sauvegarde contient tout : noms, prénoms, dates de naissance, contacts d’urgence et toutes les présences. Toute personne qui obtient le fichier peut le lire.',
        ),
        paragraph(
          'Une fois enregistrés ou partagés, leur garde vous revient, y compris dans un dossier du téléphone où d’autres applications peuvent les lire. Rangez-les en lieu sûr, ne les transmettez qu’à qui doit les recevoir, et effacez-les des applications par lesquelles ils sont passés.',
        ),
      ],
    },
    {
      title: 'Ce qui ouvre une autre application',
      blocks: [
        paragraph(
          'Ces gestes ouvrent une autre application sans rien y joindre, et seulement quand vous les faites :',
        ),
        list(
          'Toucher « Appeler » sur un contact d’urgence ouvre le composeur du téléphone avec ce numéro déjà saisi. L’application ne passe pas l’appel elle-même et ne demande pas la permission de le faire.',
          'Le lien vers la version en ligne d’un texte légal ouvre votre navigateur sur la page publique. L’application n’émet aucune requête : c’est le navigateur qui charge la page.',
          '« Ouvrir les réglages du téléphone », dans l’écran Relance, ouvre les réglages du système.',
        ),
      ],
    },
    {
      title: 'Qui est responsable',
      blocks: [
        paragraph(
          'Vous, ou le club pour lequel vous tenez ces présences. C’est vous qui décidez d’enregistrer ces données, sur qui, et pour quoi faire : le club, ou l’encadrant indépendant, est le responsable de traitement au sens du RGPD. L’éditeur ne reçoit aucune donnée et n’y a jamais accès.',
        ),
        paragraph(
          'Informer les membres et, pour les mineurs, leurs représentants légaux relève du club. Un modèle de mention d’information à remettre aux familles accompagne ce texte.',
        ),
      ],
    },
    {
      title: 'Les droits des personnes',
      blocks: [
        list(
          'Accès : les statistiques d’un membre montrent ses présences ; l’export CSV des présences, filtré par période et par groupe, permet de répondre à une famille.',
          'Rectification : la fiche d’un membre et ses contacts d’urgence sont modifiables.',
          'Effacement : « Supprimer définitivement » efface un membre et toutes ses présences.',
          'Portabilité : l’export CSV des présences.',
        ),
        paragraph(
          'Pour exercer ces droits, une personne suivie s’adresse au club qui tient ses données : lui seul les a. L’éditeur ne détient aucune de ces données et ne peut pas y donner suite.',
        ),
      ],
    },
    {
      title: 'Nous contacter',
      blocks: [
        paragraph(
          `Pour une question sur l’application ou sur ce texte : ${publisher.brand}, courriel ${publisher.email}, téléphone ${publisher.phone}. Ce contact concerne l’application, pas les données, que l’éditeur ne reçoit jamais.`,
        ),
      ],
    },
  ],
};
