# Changelog

Format [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [Non publié]

## [2.0.0] — date posée au tag

Ki&La remplace `presence` 1.1.3 par une mise à jour de la même appli sur Google Play, et reprend ses données au premier lancement. Android seulement.

### Ajouté

- Écrans de la reprise des anciennes données au démarrage : reprise en cours, reprise impossible avec « Réessayer » et « Commencer sans les anciennes données » — ticket 111h (PR #280).
- Commencer sans les anciennes données : l'ancienne base est mise de côté, intacte, sans rien écraser ; un renommage interrompu est terminé au lancement suivant — ticket 111b (PR #279).
- Après la reprise : relances programmées par l'ancienne version annulées, relances de Ki&La reprogrammées si elles étaient activées ; un appui sur une ancienne notification n'ouvre rien ; canal « Relances » coupé : bandeau de permission refusée — ticket 111 (PR #278).
- Au premier lancement, les données de l'ancienne version sont reprises avant l'ouverture de la base, par un adaptateur limité aux fichiers de la reprise ; écran de démarrage pendant la reprise — ticket 110b (PR #275).
- Documentation : README de Ki&La (installation par Google Play, vérification de l'AAB, vos données, pages légales en ligne) et section 2.0.0 du CHANGELOG — ticket 100 (PR #274).
- Reprise des données de l'ancienne version : étapes reprises après une interruption, ancienne base effacée seulement après la vérification et le témoin — ticket 110a (PR #272).
- Restauration d'une sauvegarde de l'ancienne version (`.jvpresence`), aussi depuis l'écran « Base illisible » — ticket 116 (PR #270).
- Reprise des anciennes données : conversion vers une base Ki&La en une seule transaction, corrigée au minimum, vérifiée (comptes, clés, intégrité, mêmes contrôles qu'une restauration) ; un seul échec annule tout — ticket 109 (PR #266).
- Reprise des anciennes données : lecture d'une copie de la base de l'ancienne version (`presence` 1.1.x, schéma 8), refusée sans message technique si elle ne correspond pas exactement, si une valeur est mal typée, abîmée ou trop grande ; aucune écriture — ticket 108 (PR #261).
- Reprise des réglages de l'ancienne version : seuil d'alerte, conservation, relance et son délai, par un lecteur MMKV maison, sans dépendance — ticket 108b (PR #259).
- Maquettes de la reprise des données de l'ancienne version : en cours, réussie, impossible, restauration d'une sauvegarde de l'ancienne version, « Reprendre les anciennes données » — ticket 105b (PR #258).
- Paramètres : pages Confidentialité, Conditions d’utilisation et Mentions légales, lisibles hors ligne, avec un lien vers leur version en ligne — ticket 095 (PR #255).
- Version en ligne des pages légales, générée depuis le même texte que l’appli, à téléverser sur le site de l’éditeur — ticket 096 (PR #253).
- Publication : l’AAB signé est construit par la CI sur tag, dans l’environnement protégé `release`, avec empreintes, attestation de provenance et release en brouillon ; certificat de la clé d’envoi épinglé — ticket 099 (PR #256).
- Pages légales : EX-43 au PRD, maquettes des écrans Confidentialité, Conditions d’utilisation, Mentions légales et Licences — ticket 093 (PR #247).
- Textes de la politique de confidentialité, des conditions d’utilisation, des mentions légales et du modèle d’information des familles — ticket 094 (PR #248).
- Licences : bibliothèques Android du binaire, avec leurs mentions obligatoires — ticket 097 (PR #250).
- Build de version : AAB signé par la clé d’envoi, numéro de version tiré du tag, audit des permissions sur l’AAB ; version 2.0.0 — ticket 098 (PR #249).
- Icône de l'appli : le cahier Ki&La sur fond Papier, icône adaptative et à thème sur Android, écran de démarrage d'Android 12+ sur fond Papier — ticket 082 (PR #218).
- Tests : campagne Maestro du jalon 5 (podium des statistiques, noms de séance du 066 dans les parcours du calendrier) — ticket 071 (PR #206).
- Statistiques d'un groupe : podium des membres par taux de présence sur la période, ex æquo sur la même marche, 3 noms au plus puis « + N » ; lu d'un bloc par le lecteur d'écran (F-14, EX-37) — ticket 070 (PR #193).
- Statistiques : classement du podium d'un groupe par taux de présence, ex æquo au même rang, calcul seul (écran au 070) (F-14, EX-37) — ticket 069 (PR #189).
- Saisons : changer les dates d'une saison est refusé si l'appel en cours en sortirait ; rien n'est effacé (EX-01, EX-14, Q18) — ticket 067 (PR #188).
- Tests : campagne Maestro du jalon 4 (stage à deux groupes, séance préparée, séance annulée puis rétablie) — ticket 061 (PR #180).
- Accueil : un appui long sur une séance à venir ou préparée de la frise propose de l'annuler (« Que s'est-il passé ? ») ; action « Annuler la séance » au lecteur d'écran (F-12, F-13, EX-38) — ticket 062b (PR #178).
- Préparation d'un appel : bouton « Annuler la séance » qui ouvre « Que s'est-il passé ? » pour une séance à venir (jusqu'à 7 jours avant), puis retour à l'accueil (EX-38) — ticket 062 (PR #177).
- Accueil : frise des séances (28 jours passés, 7 à venir), chacune marquée faite, manquante, maintenant, préparée, à venir, annulée ou non planifiée ; un appui ouvre l'appel ou la séance (F-12, EX-35) — ticket 060 (PR #175).
- Historique : annuler un appel manquant depuis sa ligne, comme sur l'accueil (F-13, EX-38) ; plus de chevron sur les lignes d'appel manquant (historique et accueil, maquette) — ticket 057b (PR #174).
- Historique : séances annulées et non planifiées affichées à part, rétablissables ; séance commune nommée par tous ses groupes (F-13, EX-16, EX-38) — ticket 057 (PR #172).
- Appel : à l'heure de début, l'appel d'une séance préparée reprend la préparation (Excusés gardés, brouillon par-dessus, inscrits depuis à Présent) ; refus du brouillon expliqués par leur texte (F-13, EX-36, EX-14) — ticket 055b (PR #171).
- Accueil : annuler une séance ou la marquer non planifiée (« Que s'est-il passé ? »), depuis la séance du moment ou un appel manquant (F-13, EX-38) — ticket 056 (PR #168).
- Appel : préparer l'appel d'une séance à venir, jusqu'à 7 jours avant (Attendu, Excusé ; F-13, EX-36) — ticket 055 (PR #167).
- Données : 2 000 statuts au plus à l'appel, à la correction et à la préparation (SEC-06), refus avant toute lecture ; contrôles d'inscription, d'état de séance et de créneau mis en commun — ticket 054b2 (PR #166).
- Appel : une séance annulée, non planifiée, ou une date du créneau hors de la saison, est refusée dès l'ouverture de l'écran d'appel, comme une séance déjà enregistrée (EX-14, EX-38, RM-05) — ticket 054b4 (PR #164).
- Appel : le brouillon refuse une date hors du créneau ou de la saison, une séance enregistrée, annulée ou non planifiée, et le statut d'un membre non inscrit aux groupes appelés (EX-14, RM-03, RM-05) — ticket 054b3 (PR #163).
- Appel : à l'ajout d'un membre dans un appel commun, choix de son groupe (F-11, EX-12) — ticket 052d (PR #162).
- Séances : une séance préparée s'enregistre comme un appel ; une séance annulée ou non planifiée refuse l'enregistrement (F-13, EX-36, EX-38) — ticket 054b (PR #161).
- Appel : la liste d'un appel à plusieurs groupes est lue en une seule requête (NF-01, EX-34) — ticket 052c2 (PR #160).
- Appel : un appel commun à plusieurs groupes, une section par groupe (par ordre alphabétique), recherche sur toutes ; titre au nom du créneau, sous-titre avec le lieu ; la carte « Maintenant » nomme tous les groupes (F-11, EX-34, EX-09) — ticket 052c (PR #158).
- Appel : une séance de créneau ne s'enregistre pas avant son heure de début (F-13, Q3) — ticket 054c (PR #157).
- Données : les confirmations de suppression d'un membre et d'une saison ne comptent que les présences des séances enregistrées (EX-01, ABS-05) — ticket 058b (PR #156).
- Données : changer les dates d'une saison est refusé si des dates de créneau ponctuel tomberaient hors des nouvelles dates (EX-01, `SLOT_DATES_OUTSIDE_SEASON`) — ticket 058b (PR #156).
- Sauvegarde : créneaux ponctuels, créneaux à plusieurs groupes et séances préparées, annulées ou non planifiées vérifiés avant toute restauration ; une sauvegarde qui contient ce que l'appli n'écrit pas est refusée en entier (SEC-10, F-10, F-13) — ticket 059 (PR #154).
- Créneaux : supprimer un créneau, ou le modifier, efface ses séances préparées, annulées ou non planifiées qui ne tombent plus sur lui, statuts compris, et le dit avant ; les séances enregistrées restent ; une modification qui empêcherait d'enregistrer l'appel en cours est refusée (F-13, EX-07, EX-14, ABS-05) — ticket 058a (PR #153).
- Appel : un créneau à plusieurs groupes appelle et crédite tous ses groupes actifs, fixés à l'ouverture ; le brouillon les garde et les reprend (RM-03, EX-14, EX-34, F-11) — ticket 052b1 (PR #152).
- Créneaux : 50 groupes au plus, comme pour un appel (`TOO_MANY_GROUPS`, « 50 groupes au plus. ») (F-11, EX-34) — ticket 052b2 (PR #151).
- Séances : préparer, annuler, non planifier et rétablir une séance, côté données (écrans aux 055 à 057) ; garde-fous contre `REPLACE INTO`, les imports de fixtures et l'écriture de `group_count` hors de l'enregistrement (F-13, EX-36, EX-38) — ticket 054a (PR #149).
- Créneaux : créer un créneau ponctuel (stage, rattrapage) à une ou plusieurs dates, et un créneau à plusieurs groupes, depuis l'écran (F-10, F-11, EX-33, EX-34) — ticket 050 (PR #148).
- Appel : l'enregistrement crédite les groupes appelés ; un groupe ajouté au créneau pendant l'appel n'est pas crédité, un groupe archivé ou retiré pendant l'appel l'est s'il est dans le brouillon (RM-03, F-11) — ticket 052a (PR #147).
- Appel : un seul appel pour un créneau à plusieurs groupes ou pour une date d'un créneau ponctuel ; chaque présence compte pour le groupe du membre ; un appel manquant nomme tous les groupes (données ; écran au 052) (F-10, F-11, EX-33, EX-34, RM-03) — ticket 051 (PR #145).
- Créneaux : créneau ponctuel à une ou plusieurs dates, dans la saison (règles et données ; écran au 050) (F-10, EX-33) — ticket 049b (PR #144).
- Données : la base refuse d'annuler une séance dont l'appel est enregistré, et d'enregistrer une séance sans son nombre de groupes (migration 3) (F-13, EX-38, RM-03) — ticket 053 (PR #142).
- Créneaux : un créneau peut réunir plusieurs groupes (règles et données ; écran au 050) (F-11, EX-34) — ticket 049 (PR #141).
- Séances : règles des créneaux ponctuels et des états de séance (préparée, annulée, non planifiée) ; une séance préparée reste due, une annulée ne réclame plus d'appel ; rien n'est encore branché à un écran (F-10, F-13, EX-33, EX-36, EX-38) — ticket 048 (PR #140).
- Statistiques : rapport PDF A4 (synthèse de la période, puis une page par groupe avec le taux de chaque membre), sur une période et un groupe, avec aperçu et avertissement « en clair », partagé par le système ; bouton « Rapport PDF » de l'onglet Stats (F-09, EX-32, SEC-09) — ticket 041 (PR #121).
- Membres : import d'une liste depuis un fichier CSV, avec aperçu, doublons et lignes invalides signalés avant d'importer (F-07, EX-30) — ticket 035 (PR #105).
- Statistiques : export des présences en CSV (une ligne par séance et par membre), sur une période et un groupe, par le partage du système (F-08, EX-31, SEC-09, SEC-10) — ticket 037 (PR #103).
- Rapport PDF : page HTML de la synthèse et des taux par groupe et par membre, chaque valeur échappée, sans script ni ressource externe ; rien n'est encore branché à un écran (F-09, EX-32, SEC-08) — ticket 039 (PR #104).
- Maquettes : écrans de l'import (liste vide, inscription des doublons, résultat à six compteurs), de l'export CSV (en cours, échec, plafond de 50 000 lignes, groupe archivé) et police du système pour le PDF dans la charte — séance de lancement du lot J3-3 (PR #102).
- Import CSV : les membres de l'aperçu sont ajoutés d'un bloc, avec leur téléphone d'urgence et leur groupe ; un doublon déjà dans l'appli est inscrit au groupe du fichier, et désarchivé ; rien n'est encore branché à un écran (F-07, EX-30, SEC-10, SEC-12) — ticket 034 (PR #99).
- Export CSV : contenu du fichier des présences (une ligne par séance et par membre, format d'Excel français, formules neutralisées dans toute cellule) ; rien n'est encore branché à un écran (F-08, EX-31, SEC-07) — ticket 036 (PR #98).
- Rapport PDF : bibliothèque d'impression d'Expo, sans permission ni réseau ; mesures d'usage de la WebView d'Android refusées (F-09, ABS-01, ABS-07, SEC-08) — ticket 038 (PR #100).
- Import CSV : lecture des fichiers d'Excel, de LibreOffice et de Google Sheets, en UTF-8 ou Windows-1252, séparés par point-virgule, virgule ou tabulation ; fichier « CSV (Macintosh) » (MacRoman) repéré et refusé ; 1 Mo et 2 000 lignes au plus ; rien n'est encore branché à un écran (F-07, EX-30, SEC-06) — ticket 031.
- Import CSV : colonnes reconnues, lignes invalides et doublons repérés avant toute écriture ; nom et prénom d'un membre de 100 caractères au plus, sans caractère invisible, à l'import et à la restauration (une sauvegarde hors règle est refusée en entier) ; rien n'est encore branché à un écran (F-07, EX-30, SEC-06, SEC-10) — ticket 032.
- Fichiers : lecture bornée d'un fichier choisi, dossier `cache/exports/` vidé au démarrage et après Tout effacer, écriture et partage bornés des CSV et PDF, verrou commun étendu à l'import et aux exports ; rien de visible (F-07 à F-09, SEC-06, SEC-10) — ticket 033.
- Tests : campagne Maestro du jalon 2 (`.maestro/`) : alerte traitée puis revenue après une absence de plus, statistiques du jeu vérifié à la main du 023 (période « Saison »), réglage de la relance avec le dialogue de permission du système (pas maintenant, autoriser, refuser), durées indicatives de NF-08 sur une sauvegarde de volume ; une sauvegarde fictive par parcours, générée à chaque lancement — ticket 030.
- Relance : notifications locales programmées pour les 7 jours à venir, annulées dès que l'appel est enregistré ; relances affichées retirées quand la séance n'est plus due ; bannière et son quand l'appli est ouverte, sans pastille (F-06, EX-28, ABS-04) — ticket 028b.
- Relance : un appui ouvre l'appel du créneau ; Tout effacer annule et retire les relances ; une restauration annule et retire les relances de l'ancienne base (F-06, EX-28, SEC-11, SEC-12) — ticket 028c.
- Paramètres : réglage de la relance (activation, délai), demande de permission seulement à l'activation, état réel affiché (F-06, EX-28, EX-29) — ticket 029.
- Relance : adaptateur des notifications locales (date fixe, heures d'été et d'hiver, annulation, retrait des relances affichées), contrôle statique d'expo-notifications en liste fermée, séances lues avec leur état ; rien n'est encore programmé (F-06, EX-28, ABS-01, ABS-04, SEC-03) — ticket 028a.
- Stats : taux de présence de chaque membre d'un groupe, séance par séance ; un appui sur un groupe de l'onglet ouvre ses statistiques (F-05, EX-27) — ticket 025.
- Effacement : accords au singulier dans la confirmation de purge (« son groupe », « leur présence ») et « Garder la dernière saison » pour une saison — ticket 020.
- Relance : calcul des relances des 7 jours à venir et réglages (désactivée par défaut, 30 min) (F-06, EX-28) — ticket 027.
- Onglet Stats : taux de présence de la période et par groupe, période au choix (F-05, EX-27) — ticket 024.
- Accueil : alertes d'assiduité, écran de l'alerte avec « Marquer comme traitée », réglage du seuil dans Paramètres (F-04, EX-25, EX-26) ; « Voir ses contacts d'urgence » ouvre la recherche d'urgence limitée au membre — ticket 022.
- Statistiques : calcul des taux de présence par groupe et par membre, sur la saison, le mois ou des dates libres (F-05, EX-27, RM-01, RM-03) — ticket 023.
- Assiduité : calcul des séries d'absences et des alertes, traitement d'une alerte et seuil réglable de 2 à 10 (F-04, EX-25, EX-26, RM-02) — ticket 021.
- Tests : campagne Maestro du jalon 1 (`scripts/e2e.sh`, `.maestro/`) : appel de 20 membres chronométré, brouillon après fermeture forcée, sauvegarde puis tout effacer puis restauration d'une sauvegarde fictive générée à chaque lancement — ticket 016.
- Écran « Base illisible » : « Restaurer une sauvegarde » (bouton principal) ; le fichier est vérifié sur l'écran même, puis résumé avec « Les données abîmées seront effacées définitivement. » ; refus ou Annuler ne touchent pas au fichier abîmé ; après la confirmation, effacement, base neuve et recopie en une transaction, puis l'accueil ; si la recopie échoue, « La restauration n'a pas abouti », base vide ouverte, « Choisir un fichier… » ou « Repartir de zéro » ; si la base neuve ne s'ouvre pas après l'effacement (restauration ou « Repartir de zéro »), « Les données abîmées ont été effacées, mais l'appli n'a pas pu préparer un nouveau fichier de données. Réessayez. », jamais « Rien n'a été effacé » ; retour Android sans effet pendant l'effacement et la recopie (EX-22, EX-20, SEC-10, SEC-11) — ticket 014f.
- Données : Tout effacer, depuis l'écran Sauvegarde ou Paramètres, après double confirmation (le bouton, puis le mot EFFACER) ; les copies du cache sont vidées juste après, puis Bienvenue recrée la saison comme à une installation neuve (EX-23, SEC-10, SEC-11) — ticket 015f.
- Base illisible au démarrage : écran de récupération au lieu d'un plantage, en trois variantes (base abîmée : « Réessayer », ou « Repartir de zéro » après confirmation, puis Bienvenue ; réglage refusé ou erreur passagère : « Réessayer », rien n'est effacé ; version plus récente : « mettez l'appli à jour », sans action) ; dossiers temporaires des sauvegardes et restaurations vidés au démarrage (EX-22, SEC-10, SEC-11) — ticket 014c.
- Données : conservation de 1 à 3 saisons (3 par défaut) et purge des anciennes saisons depuis l'écran Sauvegarde, confirmation chiffrée membres compris ; seules les saisons commencées comptent parmi les gardées ; ligne Conservation dans Paramètres (EX-24, SEC-11) — ticket 015b.
- Rappels de sauvegarde : invitation unique après le premier appel enregistré, et bandeau sur l'accueil après 30 jours sans sauvegarde (depuis la plus ancienne séance s'il n'y en a jamais eu) (EX-21) — ticket 014d.
- Écran Restauration : choix d'un fichier par le sélecteur du système, vérification sur une copie à part (« Vérification du fichier… »), résumé et appel en cours remplacé annoncés, confirmation « Remplacer mes données », puis accueil ; quatre messages de refus clairs, rien n'est modifié ; l'écran ne se quitte pas pendant la restauration ; export et restauration jamais en même temps ; copies temporaires effacées dans tous les cas (EX-20, NF-04, SEC-10) — ticket 014e.
- Écran Sauvegarde : export d'une copie datée de la base par le partage du système, avertissement complet « fichier non protégé » avant l'export, date de la dernière sauvegarde notée à la fin du partage et affichée dans l'écran et dans Paramètres ; copie effacée dès la fin du partage (EX-19, EX-21, SEC-09, ABS-06) — ticket 014b.
- Sécurité : le mode de journal de la base est fixé à `delete` et vérifié à chaque ouverture ; sinon la base n'est pas ouverte (SEC-11, ABS-05) — ticket 015c.
- Onglet Historique : séances enregistrées et appels manquants, la plus récente en haut, filtres par groupe et par période (30 derniers jours, saison active, toutes les saisons) ; détail d'une séance pour corriger les statuts et le commentaire, ou la supprimer après confirmation (EX-16 à EX-18). Après l'enregistrement d'un appel, retour à l'Historique ; le compteur compte les retards parmi les présents (« 19 présents dont 2 retards ») ; barre d'onglets à cinq places, le rond « Nouvel appel » au centre — ticket 013.
- Données : sauvegarde de la base (copie datée), vérification d'un fichier avant tout remplacement (cause précise, dont « version plus récente »), restauration en une seule transaction ; réglages de l'appli (EX-19, EX-20, NF-04) — ticket 014.
- Données : tout effacer (une transaction) et purge des anciennes saisons, membres qui ne figurent plus dans aucune saison gardée compris (EX-23, EX-24, SEC-11) — ticket 015.
- États vides de la maquette : recherche sans résultat (saisie rappelée et conseil) dans les membres, le contact d'urgence et l'appel ; carte « Aucun membre » avec « Nouveau membre » ; appel d'un groupe vide — ticket 012c.
- Bienvenue : à la première ouverture, saison créée automatiquement sur une base vide (1er septembre au 31 août, celle de la rentrée dès le 1er juillet) ; quatre étapes et un seul bouton, sur la première qui reste, tant que la mise en route n'est pas finie et qu'aucun appel n'est fait — ticket 012b.
- Barre d'onglets (Accueil, « Nouvel appel » au centre, Paramètres) ; accueil : date du jour, recherche d'un contact d'urgence, appel en cours ou séance du moment avec « Faire l'appel », appels manquants (5 au plus, « et N autres ») — ticket 012.
- Suppression d'un groupe ou d'un membre : la confirmation annonce l'appel en cours qu'elle touche ; supprimer le groupe de l'appel en cours efface ce brouillon — ticket 011b.
- Brouillon d'appel : chaque changement (statut, commentaire) écrit aussitôt dès le premier ; appel retrouvé tel quel après une fermeture forcée ; carte « Appel en cours » sur l'accueil (commencé à, absents notés), « Abandonner » confirmé ou « Reprendre l'appel » ; « Nouvel appel » ouvre le brouillon ; un autre appel est bloqué tant qu'il existe ; brouillon effacé à l'enregistrement — ticket 011.
- Appel sans créneau : groupe et date (jamais future, dans la saison), heure de l'ouverture de l'appel ; « Ajouter un membre » pendant l'appel, inscrit à la date de la séance et ajouté à Présent, statuts gardés ; « Nouvel appel » y mène sans séance à faire — ticket 010c.
- Écran d'appel : membres inscrits à la date, tous à Présent ; un appui fait passer à Absent, Retard, Excusé ; pastilles avec icône et libellé, compteur, recherche au-delà de 20 membres, commentaire, « Enregistrer l'appel » puis « Appel enregistré » ; « Nouvel appel » en tête de l'accueil, vers la séance proposée (jamais d'un jour à venir) — ticket 010b.
- Enregistrement d'un appel (données) : séance, groupe figé et présences d'un bloc ; une séance par créneau et par date ; membres inscrits à la date ; commentaire de 500 caractères au plus ; séance proposée (créneau en cours ou le plus proche) — ticket 010.
- Écrans des créneaux : liste « Mercredi 14:00 – 15:30 », création et modification (jour, début, durée « 1 h 30 », groupe, lieu et nom facultatifs), suppression après confirmation qui garde les séances ; ligne « Créneaux » dans Paramètres — ticket 009b.
- Créneaux hebdomadaires (données) : jour, début, durée, lieu et nom facultatifs, un groupe ; un nouveau jour ou une nouvelle heure prennent effet le jour même ; modifier ou supprimer un créneau ne touche à aucune séance enregistrée — ticket 009.
- Saisons : changer les dates est refusé si une inscription à l’un de ses groupes commencerait hors des nouvelles dates — ticket 006f.
- Inscription dans les dates de la saison : une date de début hors de la saison active est refusée avec un message ; la date proposée est aujourd’hui, ramené au premier ou au dernier jour de la saison — ticket 007e.
- Écrans des contacts d’urgence : section de la fiche avec poignée ≡ pour changer l’ordre (glisser, ou « Monter » et « Descendre » au lecteur d’écran), formulaire, recherche depuis l’accueil provisoire et « Appeler » vers le composeur du système ; react-native-gesture-handler, react-native-reanimated et react-native-worklets explicites aux versions du SDK — ticket 008b.
- Contacts d’urgence (données) : créer, modifier, supprimer, réordonner ; téléphone français vérifié et affiché par paires ; recherche d’un membre avec ses contacts — ticket 008.
- Écrans des inscriptions : inscrits du groupe à la date du jour (« jusqu’au » si un retrait est prévu) et section « À venir », ajout de plusieurs membres à une date, nouveau membre déjà inscrit, groupes d’un membre, retrait à une date, ajout à un groupe — ticket 007c.
- Écrans des membres : liste (recherche, filtre par groupe, archivés), création avec groupe facultatif, fiche enregistrée champ par champ, archivage, suppression avec ce qui sera effacé ; puce de filtre et champ de choix « ▾ » — ticket 007b.
- Membres et inscriptions (données) : liste avec recherche, filtre par groupe et archivés ; créer avec un groupe facultatif, modifier, archiver, supprimer avec ce qui sera effacé ; inscrire plusieurs membres, retirer à une date — ticket 007.
- Licences embarquées : écran « À propos › Licences » et texte de chaque licence, registre généré depuis le bundle exporté et les polices (`scripts/licences.js`), vérifié par la CI — ticket 006e.
- Écrans des groupes : liste de la saison active, archivés, création, fiche (archiver, désarchiver), modification et suppression avec ce qui sera effacé — ticket 006d.
- Écrans Paramètres (accueil provisoire), Saisons et formulaire de saison, avec la confirmation de suppression qui dit ce qui sera effacé — ticket 006c.
- Composants de base : bouton, carte, ligne de liste, confirmation, icônes (react-native-svg 15.16.0, lucide-react-native 1.81.0) — ticket 006b.
- Saisons et groupes (données) : créer, modifier, activer (une seule active), archiver, désarchiver, supprimer, avec ce que chaque suppression effacera — ticket 006.
- Séances calculées à la volée : dates d'un créneau, séance proposée, appels manquants ; date d'effet de l'horaire des créneaux — ticket 005.
- Builds sur la CI (APK Android de test, build iOS simulateur) et audit du binaire : une seule permission interne, sans INTERNET, sans sauvegarde système, sans lien entrant ; base ouverte et migrée au démarrage — ticket 004.
- Thème tiré de la charte, polices IBM Plex embarquées (OFL 1.1), module de journal sans donnée personnelle, contrôles automatiques (textes, couleurs, réseau, jetons de notification) — ticket 003.
- Base locale : schéma complet de la v1 (migration 1, 16 tables), suppressions en cascade (SEC-11) — ticket 002.
- Dates : années acceptées de 1900 à 2100 (RM-04).
- Socle Expo SDK 58 (React Native 0.88.1, Expo Router) et outillage de test : Biome 2.6.9, TypeScript 6.0.3, Jest (jest-expo) — ticket 001.
- Dépendances : liste et versions exactes dans `docs/ARCHITECTURE.md` §2.
- Reprise : restaurer une sauvegarde (Ki&La ou ancienne version) depuis « Reprise impossible », partie données : effacement avant le témoin, restauration en une transaction (par `kila-import.db` quand `kila.db` manque), ancienne base mise de côté intacte (111c ; l'écran viendra au 111j).
- Reprise : « Restaurer une sauvegarde » sur l'écran « Reprise impossible » (Ki&La ou ancienne version) : vérification et confirmation sur l'écran, « remplacées » et « Remplacer mes données » quand l'appareil a déjà des données (111j).

### Modifié

- Politique de confidentialité et conditions : reprise des données de l'ancienne version ; notes de version 2.0.0 — ticket 114 (PR #281).
- Tests : parcours des pages légales, délai de défilement adapté aux pages longues ; appel de 20 membres chronométré jusqu'à l'invitation qui suit l'enregistrement — ticket 107d (PR #268).
- Tests de bout en bout : nouveau paquet ; `e2e.sh` refuse de désinstaller une appli installée depuis un store, désinstallée en gardant ses données ou archivée, et s'arrête si un parcours vise un autre paquet — tickets 107a (PR #263), 107b (PR #264, avec `pages-legales`), 107c (PR #265).
- Nom de paquet `com.jitavision.presence` : Ki&La 2.0.0 est une mise à jour de l'appli publiée — ticket 106 (PR #260).
- Cadrage : Ki&La 2.0.0 reprend l’appli `presence` et ses données ; PRD révision 3 (EX-44, EX-45) ; ADR-010 — ticket 105 (PR #254).
- Accueil : le bouton « Urgence » est lu « Urgence : rechercher le contact d’un membre », pour la commande vocale — ticket 092 (PR #240).
- Créneaux et Nouvel appel : l'heure de début se tape au pavé, le « : » s'ajoute tout seul ; la durée se saisit en minutes, champ « Durée (minutes) » — ticket 090 (PR #231).
- Statistiques, départ d'un membre, Nouvel appel : les « / » des dates s'ajoutent tout seuls, au pavé numérique — ticket 089 (PR #233).
- Nouvel appel : on crée une séance ponctuelle (date, début, durée, groupes, lieu, nom), puis on fait son appel ; refusé si un autre appel est en cours (EX-39, EX-14) — ticket 085 (PR #227).
- Accueil : la carte « Appel enregistré » a un bouton « Voir la séance » ; sans séance à proposer, la carte a un bouton « Nouvel appel » (EX-09) — ticket 081b (PR #228).
- Frise de l'accueil : la pastille de la séance du moment dit « Plus tard », « En cours » ou « Terminée », comme la carte ; une séance du moment déjà préparée garde « Préparée », encadrée (EX-35) — ticket 081c (PR #229).
- Accueil : bouton « Urgence » en haut à droite, carte de l'appel en premier, titre « Séances » au-dessus de la frise (EX-06, EX-09) — ticket 080 (PR #223).
- Accueil : la carte de la séance dit où l'on en est (Plus tard aujourd'hui, En cours, Terminée, avec sa date un autre jour, Appel enregistré) ; avant le début, « Préparer » remplace « Faire l'appel » (EX-09) — ticket 081 (PR #225).
- Saisie des dates : les « / » s'ajoutent tout seuls et le pavé numérique s'ouvre (naissance, saisons, inscription, dates d'un créneau ponctuel) — ticket 088 (PR #224).
- Paramètres : Conservation a sa propre page ; Tout effacer ne s'ouvre plus que depuis Paramètres ; dans « Purger ? », seul « Purger » est grisé pendant un export ou une restauration (EX-23, EX-24, SEC-11) — ticket 084 (PR #219).
- Relance et liste des créneaux : les groupes sont rangés comme l'accueil (accents compris : « Écureuils et Poussins ») (EX-28, EX-34) — ticket 075 (PR #208).
- Restauration : le résumé range les groupes de l'appel en cours comme la carte « Appel en cours » (accents compris : « Écureuils et Poussins ») (EX-14) — ticket 073 (PR #205).
- Séances : « Que s'est-il passé ? » et « Rétablir la séance » disent « Cet appel ne peut plus être enregistré, seulement abandonné depuis l’accueil. » quand l'appel en cours de la même séance ne peut plus être repris (EX-14, Q16) — ticket 066d (PR #203).
- Appel : l'écran d'appel bloqué et la préparation disent « Cet appel ne peut plus être enregistré… » pour l'appel de la même séance qui ne peut plus être repris, et ne proposent plus de reprendre un autre appel qui ne peut plus l'être ; carte « Appel en cours » sans aucun groupe : « Cet appel ne peut plus être repris, seulement abandonné. » (EX-14, Q16) — ticket 066e (PR #202).
- Accueil : l'appel en cours porte le nom de son créneau sur la carte « Appel en cours », dans la confirmation d'abandon, le refus à l'ouverture d'un appel et la préparation ; sans nom, ses groupes joints dans l'ordre de l'appel (EX-09, EX-14, Q17) — ticket 066c (PR #198).
- Accueil : la carte « Maintenant », les appels manquants (accueil et historique) et « Que s'est-il passé ? » nomment la séance par son créneau, comme à l'appel ; sans nom, les groupes actifs joints (EX-09, EX-17, Q17) — ticket 066b (PR #194).
- Appel : texte propre quand l'appel en cours est celui de la même séance (annuler, préparer, rétablir) ou quand son brouillon ne peut plus être enregistré ; « Un autre appel est en cours. » reste pour une autre séance (EX-14, Q16) — ticket 065 (PR #192).
- Tests : le seuil du test NF-08 de l'import passe à 6 s en CI et reste à 2 s sur le poste (décision du porteur du 2026-12-02) — ticket 068 (PR #191).
- Séances : une séance d'un créneau nommé porte ce nom dans l'historique, le détail, « Rétablir la séance » et la frise, comme à l'appel ; sans nom, les groupes joints (EX-09, Q17) — ticket 066a (PR #187).
- Statistiques : saisie de la période (dates, date reçue, saison gardée) commune à l'export CSV et au rapport PDF, sans changement de comportement, sauf une date en double dans l'adresse, qui affiche désormais l'erreur sous le champ au lieu de planter (SEC-06) — ticket 045 (PR #124).
- Sauvegarde : le dossier d'export est vidé au début de chaque export, sous le verrou commun, et plus à l'ouverture de l'écran (SEC-10) — ticket 014g.
- Cadrage : contacts d'urgence facultatifs, chacun avec un nom et un téléphone obligatoires, comme EX-05 et l'appli depuis le ticket 008 ; aucun changement de l'appli (décision du porteur à la clôture du jalon 3).
- Plan : jalon 4 fait (PR #182) ; jalon 5 recalé à 5 tickets et 8 h, fiches 065 à 068 créées sur les réponses du porteur (texte du refus pour la même séance, nom du créneau d'abord, dates d'une saison sous l'appel en cours, seuil NF-08 de l'import en CI) ; aucun changement de l'appli (clôture du jalon 4).
- Plan : jalon 5 fait (PR #213), 18 tickets ; réponses du porteur à la file de questions (textes et rendus gardés, seuils NF-08 gardés, émulateur de référence à 411x914, dessins du podium gardés) ; section « Résultats » des fiches autorisée aux agents de code (`CLAUDE.md`) ; aucun changement de l'appli (clôture du jalon 5).
- Tout effacer efface aussi les fichiers de l'ancienne version (ancienne base, copie de secours, fichiers de travail, réglages, ancienne base mise de côté) ; une annexe en double ne bloque plus la mise de côté de l'ancienne base (111e).
- Tout effacer : les fichiers de l'ancienne version sont effacés d'abord ; l'écran le dit quand il en reste ; un échec dit « L'effacement n'a pas abouti. Réessayez. » sans toucher aux données de Ki&La (111i).
- Cache : les fichiers laissés par l'ancienne version à la racine du cache (sauvegardes `.jvpresence`, exports CSV et PDF) sont effacés au démarrage et par Tout effacer ; la politique de confidentialité le dit (111f).
- La copie de secours de l'ancienne version et ses réglages sont effacés après chaque sauvegarde réussie, avec un nouvel essai au démarrage tant que cet effacement n'a pas abouti (111k).

### Sécurité

- L'audit du binaire Android refuse un APK ou un AAB dont le paquet diffère de celui de `app.json` ; l'artefact APK de la CI s'appelle `presence-apk-test-jamais-sur-un-telephone-avec-presence` — ticket 106b (PR #269).
- Dépendances : `cross-spawn` 7.0.6 → 7.1.2 (outils de build et de test, absent de l'appli), avis critique GHSA-ghv9-86vm-4v8m — ticket 064, décision du porteur du 2026-12-02.
- Saisons, contacts, aperçu de l'import : les écrans saison et contact signalent dès le premier appui un nom sans caractère visible, et l'aperçu de l'import suit la même règle que le domaine (`isHiddenText`, SEC-06) — ticket 044h (PR #132).
- Validation : un nom, une saison, un contact, un lieu ou un nom de créneau sans caractère visible est refusé ; tous les caractères invisibles par défaut d'Unicode, U+2800, U+13430 à U+1343F, U+16FE4 et U+1D159 sont refusés, sauf U+200C, U+200D et U+FE0F ; un texte fait seulement de marques combinantes est refusé aussi ; à l'import, un nom suivi de U+200C ou U+200D est reconnu comme doublon, et une cellule de groupe faite de liants seuls est sans groupe (SEC-06, SEC-07, SEC-10) — ticket 044d (PR #130).
- Sauvegarde : une séance enregistrée qui a des groupes doit avoir son nombre de groupes figé ; sinon la sauvegarde est refusée en entier (SEC-10, RM-03, ticket 043d) (PR #127).
- Saisons, créneaux, contacts : un nom de saison, un lieu ou un nom de créneau, un libellé de contact avec un caractère invisible est refusé à la saisie et à la restauration ; message sous le seul champ en cause, texte propre au lieu (SEC-06, SEC-10) — ticket 044c (PR #125).
- Import et export CSV : un nom de groupe avec un caractère invisible n'est plus affiché dans l'aperçu de l'import ; l'export neutralise les formules derrière tous les caractères invisibles, sans rien retirer (SEC-06, SEC-07) — ticket 044e (PR #122).
- Noms : la liste des caractères invisibles refusés dans un nom de membre ou de groupe est élargie (trait d'union conditionnel, caractères de remplissage, tags) ; les émojis composés restent acceptés, les drapeaux faits de tags (Écosse, Angleterre, Pays de Galles) sont refusés (SEC-06, SEC-10) — ticket 044b (PR #113).
- Membres : nom et prénom limités à 100 caractères, sans caractère invisible, à la saisie comme à l'import ; le message s'affiche sous le champ, rien n'est enregistré (SEC-06) — ticket 032b (PR #109).
- Groupes : un nom de groupe avec un caractère invisible est refusé à la création, au renommage et à la restauration (SEC-06, SEC-10) — ticket 044 (PR #108).
- Permissions : notifications (demandées seulement à l'activation de la relance) et redémarrage de l'appareil (relances reprogrammées) ; aucune connexion réseau, INTERNET toujours absente ; Firebase retiré du binaire et refusé par l'audit (F-06, ABS-01, ABS-07, SEC-02) — ticket 026.
- Outillage : minimatch forcé en 11.0.9 sur la plage vulnérable (>= 7.0.0) par `overrides`, alerte Dependabot n° 2 levée ; garde-fou `scripts/minimatch.test.js` — ticket 017.
- Outillage : glob forcé en 14.0.6 sur la plage vulnérable (>= 9.0.0) par `overrides`, faille GHSA-3g3m-2fjr-6pw4 levée ; garde-fou `scripts/glob.test.js` ; comparaison de versions commune (`scripts/lock-versions.js`) et échec si une dépendance déclare glob >= 15 ou minimatch >= 12 (« ajuster l'override ») — ticket 018.
- Sécurité : nom d'auteur du registre des licences sans reste de chevron ; test sans RegExp construite (019).
- Outillage : audit de l'APK plus strict, `allowBackup` lu sur l'élément `application` seul et exigé à `false` ; espace de noms Android comparé tel quel ; plus aucune RegExp construite dans le dépôt (SEC-02, correctif de la PR du jalon 2, PR #89).
- Outillage : test exhaustif des caractères invisibles (`validationInvisible.test.ts`) sans RegExp construite, motifs constants, sans désactiver Semgrep (correctif de la PR du jalon 3, PR #137).
- Outillage : liste des tags exclus de Maestro jointe sans modifier `IFS` dans `scripts/e2e.sh`, alerte Semgrep `ifs-tampering` levée sans règle ignorée (correctif de la PR du jalon 4, PR #183).

### Corrigé

- Détail d'une séance, fiche d'un groupe, inscription, membres et statistiques : en grande taille de texte, les deux boutons du bas prennent deux moitiés, puis passent l'un sous l'autre, au lieu de couper un mot — ticket 091b (PR #236).
- Boîtes de confirmation, retrait d'un membre, restauration et Tout effacer : en grande taille de texte, les deux boutons prennent deux moitiés, puis passent l'un sous l'autre, au lieu de couper un mot — ticket 091a (PR #235).
- Retrait d'un membre : en grande taille de texte, « Annuler » et « Retirer du groupe » prennent deux moitiés, puis passent l'un sous l'autre si c'est encore trop étroit, au lieu de couper « Annuler » — ticket 089 (PR #233).
- Rapport PDF et export CSV : une date illisible reçue de l'onglet s'affiche déjà au format du champ — ticket 089 (PR #233).
- Android : l'heure, la batterie et les boutons de navigation sont de nouveau visibles sur le fond clair de l'appli, en thème système clair comme sombre — ticket 083 (PR #222).
- Clavier : le champ en cours de saisie n'est plus caché, et la page défile jusqu'en bas clavier ouvert (NF-05, NF-06) — ticket 087 (PR #220).
- Accueil : le libellé « Historique » de la barre d'onglets et le nom d'une pastille de la frise (« Benjamins ») ne se coupent plus au milieu d'un mot (NF-06) — ticket 076 (PR #211).
- Accueil : sur un écran étroit ou en grande taille de texte, « Annuler » et « Faire l'appel », comme « Abandonner » et « Reprendre l'appel », passent l'un sous l'autre au lieu de couper leur mot ; « Abandonner » et « Reprendre l'appel » se partagent la rangée en deux moitiés (NF-05, NF-06) — ticket 074 (PR #209).
- Statistiques : après minuit ou une modification de la saison active, des dates retapées égales à l'ancienne saison restent des dates libres ; l'export CSV et le rapport PDF couvrent exactement la période affichée, et leur bouton attend la fin d'une relecture (EX-31, EX-32) ; date en double dans l'adresse du rapport testée (SEC-06) — ticket 046 (PR #128).
- Alertes : le groupe affiché d'une alerte ne passe plus au groupe restant d'une séance dont un groupe a été supprimé ; jeux fictifs des tests à nombre de groupes figé rempli (RM-03, SEC-10) — ticket 043c (PR #120).
- Statistiques, export et rapport : une présence d'un groupe supprimé ne compte plus pour l'autre groupe de la séance ; le nombre de groupes d'une séance est figé à l'enregistrement de l'appel (migration 2) (RM-03) — tickets 043 et 043b (PR #114, #116).
- Fiche d'un membre : une date de naissance future en quittant l'écran ne fait plus perdre les autres champs valides — ticket 032b (PR #109).
- Fiche d’un membre : une sortie de champ juste après la frappe enregistre la nouvelle saisie, pas celle du rendu précédent — ticket 008b.
