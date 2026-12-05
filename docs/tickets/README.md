# Tickets

Un ticket = une intention, réalisable et vérifiable en une session, touchant idéalement moins de 10 fichiers. Un ticket trop gros est découpé **avant** de commencer.

Fichiers `NNN-intitule-court.md`, numérotés dans l'ordre de création, à partir de `000-modele.md`. Le statut est tenu dans le ticket et dans le tableau ci-dessous.

Statuts : à faire, en cours, fusionné dans le groupe (mode par groupe ou par jalon, en attendant la CI du groupe), fait (dans `main`).

## Jalons

Un jalon = un objectif vérifiable et son critère de sortie. En mode par jalon, une branche `groupe/jalon-<n>-<intitulé>` et une seule CI à la fin.

| Jalon | Objectif | Critère de sortie | Branche | Statut |
| --- | --- | --- | --- | --- |
| 0 | Outillage et risques techniques | Voir `docs/PLAN.md` §2 | `groupe/jalon-0-outillage` | fait (PR #7) |
| 1 | Organiser, appeler, retrouver | Voir `docs/PLAN.md` §2 | `groupe/jalon-1-organiser-appeler-retrouver` | fait (PR #63) |
| 2 | Suivre l'assiduité (F-04, F-05, F-06) | Voir `docs/PLAN.md` §2 | `groupe/jalon-2-suivre-assiduite` | fait (PR #88), sans le prétest sur l'A55 (décision du porteur du 2026-11-28) |
| 3 | Entrer et sortir les données (F-07, F-08, F-09) | Voir `docs/PLAN.md` §2 | `groupe/jalon-3-entrer-sortir-donnees` | fait (PR #136), 27 tickets (031 à 046, avec 032b, 039b, 040a, 040b, 043b à 043d, 044b à 044e, 044h) ; contrôle bloquant du porteur fait (PDF ouvert sur l'ordinateur, 2026-11-29) ; CSV ouvert sur l'ordinateur, orientation du PDF et reste du prétest sur l'A55 à faire, non bloquant |
| 4 | Calendrier complet (F-10, F-11, F-12, F-13) | Voir `docs/PLAN.md` §2 | `groupe/jalon-4-calendrier-complet` | fait (PR #182), 31 tickets (048 à 062b, avec 049b, 052a, 052b1, 052b2, 052c, 052c2, 052d, 054a, 054b, 054b2 à 054b5, 054c, 055b, 057b, 058a, 058b ; 052, 052b, 054 et 058 découpés) ; campagne Maestro sur l'APK de la CI 13/13 (2026-12-02) ; prétest sur l'A55 à faire, non bloquant (décision du porteur du 2026-12-01), ses défauts deviennent des tickets du jalon 5 |
| 5 | Confort (F-14 seul : F-12 avancé au jalon 4, décision du porteur du 2026-11-30) | Voir `docs/PLAN.md` §2 | `groupe/jalon-5-confort` | fait (PR #213, 2026-12-02), 18 tickets (065, 066a à 066e, 067 à 072, 072b, 072c, 073 à 076 ; 066 découpé ; lots J5-1 à J5-6, PR #187 à #211 dans le groupe ; 067, 069, 066d et 075 relus par le porteur) ; CI 9/9 verte sur `02aa85f` ; campagne Maestro sur l'APK de la CI 13/13 à 411x914 (2026-12-02) ; prétest sur l'A55 à faire, non bloquant |
| 5b | Corrections avant publication (décision du porteur du 2026-12-03) | Voir `docs/PLAN.md` §2 | `groupe/jalon-5b-corrections` | fait (PR #242), 18 tickets (077 à 092, avec 081b, 081c, 091a, 091b) |
| 6 | Publication Android (EX-40 à EX-45) | Voir `docs/PLAN.md` §2 | `groupe/jalon-6-publication-android` | en cours, 49 tickets (093 à 116, avec 099b, 105b, 106b, 107a à 107d, 108b, 110a, 110b, 111b à 111r ; le 110 est découpé) ; lots J6-1 (093, 094, 097, 098), J6-2 (095, 096, 099, 105), J6-3 (105b, 106, 108, 108b), J6-4 (107a, 107b, 107c, 109 ; correctif 107d) J6-5 (110a, 116, 101, 106b), J6-5b (110b, 100) et J6-6 (111, 111b, 111h, 114), J6-6b (111e, 111i, 111c) , J6-6c (111j, 111f, 111k) , J6-6d (111l, 111g, 111d) et J6-6e (111o, 111m, 111p) et J6-6f (111n, 111q) fusionnés ; J6-6d : 111l, 111d, 111g ; J6-7 : 112, 102 ; J6-8 : 113, 115 ; J6-9 : 103, 104 |
| 7 | Détaillé au début du jalon précédent | `docs/PLAN.md` §2 | — | à faire |

## Tickets

| N° | Ticket | Jalon | Fonctionnalités | Zone sensible | Statut |
| --- | --- | --- | --- | --- | --- |
| 001 | [Socle Expo SDK 58 et scripts de test](001-socle-expo.md) | 0 | — | non | fait |
| 002 | [Couche données testable et migration 1](002-couche-donnees.md) | 0 | F-01 à F-14 (schéma) | oui | fait |
| 003 | [Garde-fous automatiques, thème et polices](003-garde-fous-theme.md) | 0 | — | non | fait |
| 004 | [Builds sur la CI et audit des permissions](004-builds-ci.md) | 0 | — | oui | fait |
| 005 | [Domaine : occurrences des créneaux et appels manquants](005-domaine-occurrences.md) | 1 | F-02, F-03 | oui | fait |
| 006 | [Saisons et groupes : dépôts et hooks](006-saisons-groupes.md) | 1 | F-01 | oui | fait |
| 006b | [Composants de base](006b-composants-base.md) | 1 | F-01 | non | fait |
| 006c | [Écrans des saisons](006c-ecrans-saisons-groupes.md) | 1 | F-01 | oui | fait |
| 006d | [Écrans des groupes](006d-ecrans-groupes.md) | 1 | F-01 | oui | fait |
| 006e | [Licences embarquées](006e-licences.md) | 1 | — | non | fait |
| 006f | [Saison modifiée sans inscription hors dates](006f-saison-inscriptions.md) | 1 | F-01 | oui | fait |
| 007 | [Membres et inscriptions : données](007-membres-inscriptions.md) | 1 | F-01 | oui | fait |
| 007b | [Écrans des membres](007b-ecrans-membres.md) | 1 | F-01 | oui | fait |
| 007c | [Écrans des inscriptions](007c-inscriptions.md) | 1 | F-01 | non | fait |
| 007d | [Effacement dans le fichier](007d-effacement-securise.md) | 1 | — | oui | fait |
| 007e | [Inscription dans les dates de la saison](007e-dates-inscription.md) | 1 | F-01 | non | fait |
| 008 | [Contacts d'urgence : données](008-contacts-urgence.md) | 1 | F-01 | non | fait |
| 008b | [Contacts d'urgence : écrans](008b-ecrans-contacts.md) | 1 | F-01 | non | fait |
| 009 | [Créneaux récurrents : données](009-creneaux-donnees.md) | 1 | F-02 | non | fait |
| 009b | [Créneaux récurrents : écrans](009b-creneaux-ecrans.md) | 1 | F-02 | non | fait |
| 010 | [Appel : données](010-appel-donnees.md) | 1 | F-02 | non | fait |
| 010b | [Écran d'appel](010b-ecran-appel.md) | 1 | F-02 | non | fait |
| 010c | [Appel sans créneau, ajout pendant l'appel](010c-appel-libre-ajout.md) | 1 | F-02 | non | fait |
| 011 | [Brouillon d'appel](011-brouillon-appel.md) | 1 | F-02 | oui | fait |
| 011b | [Suppressions et appel en cours](011b-suppressions-appel-en-cours.md) | 1 | F-02 | oui | fait |
| 012 | [Onglets et accueil](012-accueil-navigation.md) | 1 | F-01, F-02, F-03 | non | fait |
| 012b | [Bienvenue](012b-bienvenue.md) | 1 | F-01 | non | fait |
| 012c | [États vides](012c-etats-vides.md) | 1 | F-01, F-02, F-03 | non | fait |
| 013 | [Historique et correction des appels](013-historique.md) | 1 | F-03 | non | fait |
| 014 | [Sauvegarde et restauration : données](014-sauvegarde-restauration.md) | 1 | F-03 | oui | fait |
| 014b | [Écran Sauvegarde : export](014b-ecrans-sauvegarde.md) | 1 | F-03 | oui | fait |
| 014f | [Restaurer depuis l'écran de récupération](014f-restauration-recuperation.md) | 1 | F-03 | oui | fait |
| 014e | [Écran Restauration](014e-ecran-restauration.md) | 1 | F-03 | oui | fait |
| 014c | [Base illisible au démarrage](014c-base-illisible.md) | 1 | F-03 | oui | fait |
| 014d | [Invitation et bandeau de sauvegarde](014d-rappels-sauvegarde.md) | 1 | F-03 | non | fait |
| 014g | [Vidage du dossier d'export sous le verrou commun](014g-export-vidage-verrou.md) | 1 | F-03 | oui | fait |
| 015 | [Tout effacer et purge : données](015-effacement-purge.md) | 1 | F-03 | oui | fait |
| 015b | [Conservation et purge des anciennes saisons](015b-ecrans-effacement.md) | 1 | F-03 | oui | fait |
| 015f | [Tout effacer](015f-tout-effacer.md) | 1 | F-03 | oui | fait |
| 015c | [Mode de journal de la base fixé à l'ouverture](015c-mode-journal.md) | 1 | F-03 | oui | fait |
| 016 | [Campagne Maestro du jalon 1](016-maestro-jalon-1.md) | 1 | F-01 à F-03 | non | fait |
| 017 | [minimatch 11 forcé (Dependabot n° 2)](017-minimatch-overrides.md) | 1 | — | non | fait |
| 018 | [Faille modérée de glob (GHSA-3g3m-2fjr-6pw4) dans l'outillage](018-glob-ghsa-3g3m.md) | 1 | — | non | fait |
| 019 | [Alertes Semgrep et CodeQL de la PR du jalon 1](019-alertes-ci-jalon-1.md) | 1 | SEC | non | fait |
| 020 | [Accords au singulier : purge et conservation](020-accords-singulier.md) | 2 | F-03 | non | fait |
| 021 | [Alertes d'assiduité : calcul et données](021-alertes-calcul.md) | 2 | F-04 | oui | fait |
| 022 | [Alertes d'assiduité : écrans](022-alertes-ecrans.md) | 2 | F-04 | non | fait |
| 023 | [Statistiques : calcul et données](023-statistiques-calcul.md) | 2 | F-05 | oui | fait |
| 024 | [Statistiques : onglet et période](024-statistiques-onglet.md) | 2 | F-05 | non | fait |
| 025 | [Statistiques d'un groupe et d'un membre](025-statistiques-groupe-membre.md) | 2 | F-05 | non | fait |
| 026 | [Relance : expo-notifications et garde-fous du binaire](026-relance-dependance.md) | 2 | F-06 | oui | fait |
| 027 | [Relance : calcul des relances et réglages](027-relance-calcul.md) | 2 | F-06 | oui | fait |
| 028 | [Relance : programmation sur l'appareil](028-relance-programmation.md) (028a : adaptateur et garde-fous) | 2 | F-06 | oui | fait |
| 028b | [Relance : programmation](028b-relance-reprogrammation.md) | 2 | F-06 | oui | fait |
| 028c | [Relance : appui et effacement](028c-relance-appui-effacement.md) | 2 | F-06 | oui | fait |
| 029 | [Relance : réglage et demande de permission](029-relance-reglage.md) | 2 | F-06 | oui | fait |
| 030 | [Campagne Maestro du jalon 2](030-maestro-jalon-2.md) | 2 | F-04 à F-06 | non | fait |
| 031 | [Import CSV : décodage et lecture du fichier](031-csv-lecture.md) | 3 | F-07 | oui | fait |
| 032 | [Import CSV : règles de l'import et aperçu](032-import-regles.md) | 3 | F-07 | oui | fait |
| 032b | [Fiche membre : nom et prénom de 100 caractères au plus](032b-saisie-longueur-nom.md) | 3 | F-01, SEC-06 | non | fait |
| 033 | [Fichiers des échanges : adaptateur, verrou et nettoyage](033-fichiers-echanges.md) | 3 | F-07 à F-09 | oui | fait |
| 034 | [Import CSV : enregistrement et parcours](034-import-enregistrement.md) | 3 | F-07 | oui | fait |
| 035 | [Import CSV : écrans](035-import-ecrans.md) | 3 | F-07 | non | fait |
| 036 | [Export CSV des présences : contenu](036-export-csv-contenu.md) | 3 | F-08 | oui | fait |
| 037 | [Export CSV des présences : écran et partage](037-export-csv-ecran.md) | 3 | F-08 | oui | fait |
| 038 | [Rapport PDF : expo-print et garde-fous du binaire](038-rapport-dependance.md) | 3 | F-09 | oui | fait |
| 039 | [Rapport PDF : synthèse et taux (HTML)](039-rapport-contenu.md) | 3 | F-09 | oui | fait |
| 039b | [Rapport PDF : grille séance par séance](039b-rapport-grille.md) | 3 | F-09 | oui | fait |
| 040a | [Rapport PDF : adaptateur expo-print et nettoyage](040-rapport-production.md) (ancien 040, redécoupé le 2026-11-28) | 3 | F-09 | oui | fait |
| 040b | [Rapport PDF : cycle du rapport (verrou, grille, plafond, orientation)](040b-rapport-cycle.md) | 3 | F-09 | oui | fait |
| 041 | [Rapport PDF : écran](041-rapport-ecran.md) | 3 | F-09 | non | fait |
| 042 | [Campagne Maestro du jalon 3](042-maestro-jalon-3.md) | 3 | F-07 à F-09 | non | fait |
| 043 | [Trace des groupes d'une séance : schéma, écriture et sauvegarde](043-trace-groupes-seance.md) | 3 | F-05, F-08, RM-03 | oui | fait |
| 043b | [Trace des groupes d'une séance : règle RM-03](043b-regle-rm03-groupes.md) | 3 | F-05, F-08, RM-03 | oui | fait |
| 043c | [Trace des groupes d'une séance : jeux fictifs et libellé des alertes](043c-group-count-regle-stricte.md) | 3 | F-04, F-05, RM-03, SEC-10 | oui | fait |
| 043d | [Trace des groupes d'une séance : règle stricte à la restauration](043d-regle-stricte-group-count.md) (dépend du 043c et du 044c) | 3 | F-05, F-08, RM-03, SEC-10 | oui | fait |
| 044 | [Noms de groupe : refuser les caractères invisibles](044-groupe-caracteres-invisibles.md) | 3 | F-01, SEC-06 | oui | fait |
| 044b | [Noms : liste SEC-06 des caractères invisibles élargie](044b-noms-caracteres-invisibles.md) | 3 | F-01, SEC-06 | oui | fait |
| 044c | [Saison, créneau, contact : refuser les caractères invisibles](044c-saison-creneau-contact-invisibles.md) | 3 | F-01, SEC-06, SEC-10 | oui | fait |
| 044d | [Noms : un caractère visible exigé, doublons invisibles à l'import](044d-noms-visibles-doublons.md) (dépend du 044c et du 044e) | 3 | F-01, F-07, SEC-06 | oui | fait |
| 044e | [Aperçu de l'import et export CSV : caractères invisibles](044e-apercu-import-csv-invisibles.md) (dépend du 044b) | 3 | F-07, F-08, SEC-06, SEC-07 | oui | fait |
| 044h | [Aperçu de l'import, saison et contact : la règle du caractère visible à l'écran](044h-apercu-ecrans-caractere-visible.md) (dépend du 044d) | 3 | F-01, F-07, SEC-06 | oui | fait |
| 045 | [Saisie de la période : code commun à l'export CSV et au rapport PDF](045-periode-saisie-commune.md) | 3 | F-08, F-09 | légère | fait |
| 046 | [Période des statistiques : saison mémorisée périmée](046-saison-memorisee-perimee.md) (dépend du 045) | 3 | F-08, F-09, SEC-06 | oui | fait |
| 047 | Correctif de l'alerte Semgrep de la PR du jalon 3 (sans fiche, PR #137) | 3 | SEC | non | fait |
| 048 | [Domaine : séances des créneaux ponctuels et états de séance](048-domaine-ponctuels-etats.md) | 4 | F-10, F-13 | oui | fait |
| 049 | [Créneaux à plusieurs groupes : règles et dépôt](049-creneaux-plusieurs-groupes.md) | 4 | F-11 | non | fait |
| 049b | [Créneaux ponctuels : règles et dépôt](049b-creneaux-ponctuels.md) (dépend du 048 et du 049) | 4 | F-10 | non | fait |
| 050 | [Écran : créneau ponctuel et plusieurs groupes](050-ecran-creneau-ponctuel.md) | 4 | F-10, F-11 | non | fait |
| 051 | [Appel d'un créneau ponctuel ou à plusieurs groupes : enregistrement et brouillon](051-appel-commun-donnees.md) | 4 | F-10, F-11, RM-03 | oui | fait |
| 052 | [Écran : appel de plusieurs groupes](052-ecran-appel-plusieurs-groupes.md) | 4 | F-11 | — | découpé en 052a, 052b, 052c, 052d (décision du porteur du 2026-11-30), faits |
| 052a | [L'enregistrement crédite les groupes appelés](052a-groupes-appeles.md) | 4 | F-11, RM-03 | oui | fait |
| 052b | [Brouillon et cible : groupes appelés fixés à l'ouverture](052b-brouillon-cible-groupes-appeles.md) (dépend du 052a) | 4 | F-11, RM-03, EX-14 | — | découpé en 052b1 et 052b2 (décision du porteur du 2026-11-30), une seule fiche ; faits |
| 052b1 | [Brouillon et cible : groupes appelés, brouillon seule source](052b-brouillon-cible-groupes-appeles.md) | 4 | F-11, RM-03, EX-14 | oui | fait |
| 052b2 | [Créneaux : 50 groupes au plus, validation partagée](052b-brouillon-cible-groupes-appeles.md#052b2) | 4 | F-11, EX-34 | non | fait |
| 052c | [Écran : sections, titre, recherche, carte « Maintenant »](052c-ecran-appel-sections.md) (dépend du 052b) | 4 | F-11 | non | fait |
| 052c2 | [Liste de l'appel lue en une seule requête](052c2-lecture-liste-une-requete.md) (dépend du 052c) | 4 | EX-34, NF-01 | non | fait |
| 052d | [Ajout d'un membre avec choix du groupe](052d-ajout-membre-choix-groupe.md) (dépend du 052c) | 4 | F-11 | non | fait |
| 053 | [Migration 3 : la base refuse d'annuler une séance enregistrée](053-migration-3-seance-enregistree.md) | 4 | F-13 | oui | fait |
| 054 | [Préparer, annuler, rétablir : dépôt](054-preparer-annuler-retablir-depot.md) | 4 | F-13, RM-03 | — | découpé en 054a, 054c, 054b, puis 054b en 054b, 054b2, 054b3, puis 054b4 du 054b3 (décisions du porteur du 2026-11-30) ; faits |
| 054a | [Dépôt des états de séance et garde-fous](054a-depot-etats-seance.md) | 4 | F-13, EX-36, EX-38 | oui | fait |
| 054c | [Pas d'enregistrement avant le début de la séance](054c-canrecord-enregistrement.md) (dépend du 054a) | 4 | F-13 | oui | fait |
| 054b | [Enregistrer une séance préparée](054b-enregistrer-seance-preparee.md) (dépend du 054c) | 4 | F-13, RM-03 | oui | fait |
| 054b2 | [Borne du nombre de statuts et contrôle d'inscription commun](054b2-borne-statuts-inscription-commune.md) (dépend du 054b et du 054b3) | 4 | F-13, RM-03, SEC-06 | oui | fait |
| 054b3 | [Contrôles du brouillon d'appel](054b3-controles-brouillon.md) (dépend du 054c) | 4 | EX-14, RM-03, RM-05 | oui | fait |
| 054b4 | [Refus à l'ouverture d'une séance annulée, non planifiée ou hors saison](054b4-refus-ouverture-appel.md) (dépend du 054b et du 054b3) | 4 | EX-14, EX-38, RM-05 | non | fait |
| 054b5 | [Conversion du jour de la semaine partagée](054b5-groups-max-weekday.md) (dépend du 054b2 ; renommage `GROUPS_MAX` reporté, décision du porteur du 2026-12-01) | 4 | EX-34 | non | fait |
| 055 | [Écran : préparation d'un appel](055-ecran-preparation.md) | 4 | F-13 | non | fait |
| 055b | [Appel : reprise de la préparation à l'heure de début](055b-reprise-preparation.md) (dépend du 055 ; requis avant la PR du jalon vers `main`) | 4 | F-13, EX-36, EX-14 | non | fait |
| 056 | [Écran : « Que s'est-il passé ? »](056-ecran-que-s-est-il-passe.md) | 4 | F-13 | non | fait |
| 057 | [Historique : séances annulées et non planifiées, rétablir](057-historique-annulees-retablir.md) | 4 | F-13 | non | fait |
| 057b | [Historique : « Annuler » sur un appel manquant](057b-historique-annuler-appel-manquant.md) (dépend du 057 ; requis avant la PR du jalon vers `main`) | 4 | F-13, EX-38, EX-14 | non | fait |
| 058 | [Créneau modifié ou supprimé : sort des séances non enregistrées](058-creneau-modifie-seances.md) | 4 | F-10, F-13 | — | découpé en 058a et 058b (décision du porteur du 2026-11-30), faits |
| 058a | [Créneau modifié ou supprimé : séances non enregistrées effacées](058-creneau-modifie-seances.md) | 4 | F-10, F-13, ABS-05 | oui | fait |
| 058b | [Confirmations de membre et de saison, dates de ponctuel hors saison](058b-comptes-confirmations-saison.md) (dépend du 058a) | 4 | F-13, ABS-05 | oui | fait |
| 059 | [Sauvegarde : contrôles des créneaux ponctuels et des séances préparées](059-sauvegarde-ponctuels-preparees.md) | 4 | F-10, F-13, SEC-10 | oui | fait |
| 060 | [Frise des séances sur l'accueil](060-frise-semaine.md) | 4 | F-12 | non | fait |
| 061 | [Campagne Maestro du jalon 4](061-maestro-jalon-4.md) | 4 | F-10 à F-13 | non | fait |
| 062 | [Annuler une séance d'un jour à venir](062-annuler-seance-a-venir.md) (bouton de la préparation et maquette ; découpé en 062 et 062b) | 4 | F-13, EX-38 | non | fait |
| 062b | [Frise : appui long pour annuler une séance à venir](062b-frise-appui-long-annuler.md) | 4 | F-12, F-13, EX-38 | non | fait |
| 063 | Correctif de l'alerte Semgrep `ifs-tampering` de la PR du jalon 4, `scripts/e2e.sh` (sans fiche, PR #183) | 4 | SEC | non | fait |
| 064 | `cross-spawn` 7.0.6 → 7.1.2, avis GHSA-ghv9-86vm-4v8m (sans fiche, PR #184 ; décision du porteur du 2026-12-02) | 4 | SEC | non | fait |
| 065 | [Texte du refus quand l'appel en cours est celui de la même séance](065-texte-appel-meme-seance.md) | 5 | F-13, EX-14 | non | fait |
| 066 | [Nom d'une séance : nom du créneau d'abord, sinon les groupes joints](066-nom-creneau-d-abord.md) | 5 | F-10, F-11, F-12, F-13, EX-09 | — | découpé en 066a, 066b et 066c (décision automatique du 2026-12-02), faits |
| 066a | [Nom d'une séance (1/3) : dépôts, historique, détail, frise](066a-noms-depots-historique-frise.md) | 5 | F-10, F-11, F-12, F-13, EX-09 | non | fait |
| 066b | [Nom d'une séance (2/3) : accueil, appels manquants, « Que s'est-il passé ? »](066b-noms-accueil-appels-manquants.md) (dépend du 066a ; après le 065) | 5 | F-13, EX-09, EX-17 | non | fait |
| 066c | [Nom d'une séance (3/3) : noms du brouillon](066c-noms-brouillon.md) (dépend du 066a ; après le 065 et le 066b) | 5 | EX-09, EX-14 | non | fait |
| 066d | [Texte « ne peut plus être enregistré » : annuler et rétablir](066d-texte-brouillon-non-repris.md) (après le 072c) | 5 | EX-14, Q16 | **oui** (hook de lecture, liste EX-14) | fait |
| 066e | [Texte « ne peut plus être enregistré » : appel bloqué, préparation, carte sans groupe](066e-texte-appel-bloque.md) | 5 | EX-14, Q16 | non | fait |
| 067 | [Saison : refuser des dates qui laisseraient l'appel en cours dehors](067-saison-dates-appel-en-cours.md) | 5 | EX-01, EX-14 | oui | fait |
| 068 | [Test NF-08 de l'import : seuil de 6 s en CI seulement](068-seuil-nf08-ci.md) | 5 | NF-08 | non | fait |
| 069 | [Domaine : classement du podium d'un groupe](069-podium-classement.md) | 5 | F-14, EX-37, RM-01 | oui | fait |
| 070 | [Écran : podium d'un groupe](070-ecran-podium.md) (dépend du 069) | 5 | F-14, EX-37 | non | fait |
| 071 | [Campagne Maestro du jalon 5](071-maestro-jalon-5.md) (dépend de tous les tickets du jalon 5, dont le 066c) | 5 | F-14 | non | fait |
| 072 | [Nom d'une séance : champ `sessionName` (1/3), historique et détail](072-nom-seance-renommage.md) | 5 | EX-09, CONV-01 | non | fait |
| 072b | [Nom d'une séance : champ `sessionName` (2/3), appels manquants](072b-nom-seance-appels-manquants.md) (après le 072) | 5 | EX-09, EX-17, CONV-01 | non | fait |
| 072c | [Nom d'une séance (3/3) : fonctions pures dans `domain`, frise](072c-nom-seance-domaine.md) (après le 072b) | 5 | EX-09, CONV-10 | non | fait |
| 073 | [Ordre des groupes du résumé de restauration, garde de la frise, type exact du 057b](073-ordre-groupes-restauration.md) (après le 066d) | 5 | EX-14, EX-09, F-12 | non | fait |
| 074 | [Bouton « Annuler » coupé sur la carte « Maintenant » (320 dp)](074-bouton-annuler-coupe.md) | 5 | NF-05, NF-06 | non | fait |
| 075 | [Ordre des groupes de la relance et de la liste des créneaux](075-ordre-groupes-relance-creneaux.md) | 5 | F-06, EX-28, EX-07 | oui, légère (relance) | fait |
| 076 | [Textes coupés : onglet « Historique » à 320 dp, nom d'une pastille de la frise](076-textes-coupes.md) | 5 | NF-05, NF-06, F-12 | non | fait |
| 077 | [Campagne Maestro du jalon 5b](077-maestro-jalon-5b.md) (dépend des 079 à 090) | 5b | — | non | fait (PR #238, #244) |
| 078 | [Test des 51 groupes dépendant du jour](078-test-date-brouillon.md) | 5b | — | non | fait (PR #215) |
| 079 | [Maquettes et PRD du jalon 5b : accueil, Conservation, Nouvel appel, Durée](079-maquettes-jalon-5b.md) (validés par le porteur avant les 080, 081, 084, 085 et 090) | 5b | EX-09, EX-39, EX-06, EX-24 | non (document validé, relu par le porteur) | fusionné dans le groupe (PR #217) |
| 080 | [Accueil : bouton « Urgence », carte d'appel en premier, titre « Séances »](080-accueil-entete-ordre.md) (dépend du 079) | 5b | EX-06, EX-09, EX-35, NF-06 | non | fusionné dans le groupe (PR #223) |
| 081 | [Carte de séance : titre selon le moment, boutons Préparer, Faire l'appel, Voir la séance](081-carte-titres-boutons.md) (dépend du 079 et du 080) | 5b | EX-09, EX-35, EX-36, EX-38 | non | fusionné dans le groupe (PR #225) |
| 081b | [Carte de séance : « Voir la séance » et « Nouvel appel » sur la carte sans séance](081b-carte-voir-nouvel-appel.md) (dépend du 081 ; la PR du jalon vers `main` l'attend) | 5b | EX-09, EX-16 | non | fusionné dans le groupe (PR #228) |
| 081c | [Frise : libellé de la pastille du moment](081c-pastille-moment.md) (dépend du 081 ; la PR du jalon vers `main` l'attend) | 5b | EX-35, EX-09 | non | fusionné dans le groupe (PR #229) |
| 082 | [Icône de l'appli](082-icone-appli.md) | 5b | — | non | fusionné dans le groupe (PR #218) |
| 083 | [Barres système lisibles sur fond clair](083-barres-systeme.md) | 5b | NF-06 | non | fusionné dans le groupe (PR #222) |
| 084 | [Page Conservation à part, « Tout effacer… » retiré de Sauvegarde](084-page-conservation.md) (dépend du 079) | 5b | EX-23, EX-24, SEC-09, SEC-11, ABS-05 | **oui** (plan validé par le porteur) | fusionné dans le groupe (PR #219) |
| 085 | [Nouvel appel : créneau ponctuel d'une seule date, puis son appel](085-nouvel-appel-creneau.md) (dépend du 079) | 5b | EX-39, EX-33, EX-36, EX-38 | non | fusionné dans le groupe (PR #227) |
| 086 | [Parcours Maestro du Nouvel appel par créneau ponctuel](086-maestro-nouvel-appel.md) (dépend du 085) | 5b | EX-39, NF-01 | non | fusionné dans le groupe (PR #232) |
| 087 | [Clavier : champ jamais masqué, page qui défile jusqu'en bas](087-clavier.md) (dépendance `react-native-keyboard-controller` acceptée par le porteur) | 5b | NF-05, NF-06, ABS-01, SEC-02 | **oui** (dépendance) | fusionné dans le groupe (PR #220) |
| 088 | [Saisie des dates : « / » automatiques, pavé numérique (formulaires)](088-saisie-dates.md) | 5b | NF-06 | non | fusionné dans le groupe (PR #224) |
| 089 | [Saisie des dates : statistiques, départ d'un membre, Nouvel appel](089-saisie-dates-stats.md) (dépend du 088 et du 085) | 5b | NF-06, EX-31, EX-32 | non | fusionné dans le groupe (PR #233) |
| 090 | [Créneau : heure avec « : » automatique, durée en minutes](090-heure-duree-creneau.md) (dépend du 088 et du 079) | 5b | EX-07, EX-33, NF-06 | non | fusionné dans le groupe (PR #231) |
| 091 | [Rangées un tiers / deux tiers : deux moitiés en grande taille de texte](091-rangees-deux-moities.md) (dépend du 089 ; à découper au lancement) | 5b | NF-05, NF-06 | non | fusionné dans le groupe (091a #235, 091b #236) |
| 092 | [Bouton « Urgence » : libellé lu qui commence par le mot affiché](092-libelle-urgence.md) (séance de clôture) | 5b | NF-06 | non | fusionné dans le groupe (PR #240) |
| 093 | [PRD EX-43 et maquettes des pages légales](093-prd-maquettes-pages-legales.md) (lot J6-1) | 6 | EX-40, EX-41, EX-43 | non | fusionné dans le groupe (PR #247) |
| 094 | [Textes légaux, source unique pour l’appli et le site](094-textes-legaux.md) (lot J6-1) | 6 | EX-40, EX-41, EX-43 | oui | fusionné dans le groupe (PR #248) |
| 095 | [Écrans Confidentialité, Conditions d’utilisation, Mentions légales](095-ecrans-pages-legales.md) (lot J6-2 ; dépend du 093 et du 094) | 6 | EX-40, EX-41, EX-43 | oui | fusionné dans le groupe (PR #255) |
| 096 | [Pages légales en ligne : `site/` généré par le dépôt, téléversé chez OVH](096-pages-legales-ovh.md) (lot J6-2 ; dépend du 094) | 6 | EX-40, EX-41, EX-43, SEC-08 | oui | fusionné dans le groupe (PR #253) |
| 097 | [Licences des bibliothèques natives (EX-42 complet)](097-licences-natives.md) (lot J6-1) | 6 | EX-42 | oui | fusionné dans le groupe (PR #250) |
| 098 | [Build de version : AAB signé, `versionCode`, audit sur l’AAB](098-build-version-signe.md) (lot J6-1) | 6 | SEC-02, SEC-13 | oui | fusionné dans le groupe (PR #249) |
| 099 | [Workflow `release.yml` : AAB signé par la CI sur tag](099-workflow-release.md) (lot J6-2 ; dépend du 098) | 6 | SEC-13 | oui | fusionné dans le groupe (PR #256) |
| 100 | [README et CHANGELOG de la version 2.0.0](100-readme-changelog.md) (lot J6-5b ; dépend du 099) | 6 | — | non | fait (#274) |
| 101 | [Fiche Google Play : textes, notes de revue, captures, visuel](101-fiche-play.md) (lot J6-5 ; dépend du 095) | 6 | — | non | fusionné dans le groupe (PR #271) |
| 102 | [`CHECKLIST-RELEASE.md` adaptée à Android et Google Play](102-checklist-release-android.md) (lot J6-7) | 6 | — | non | à faire |
| 103 | [Campagne Maestro du jalon 6 et audit SEC-02 du binaire de version](103-maestro-jalon-6.md) (lot J6-9 ; dépend des 095 à 116) | 6 | SEC-02 | non | à faire |
| 104 | [Audit adverse avant la version 2.0.0](104-audit-adverse.md) (lot J6-9 ; dépend des 093 à 116) | 6 | — | oui | à faire |
| 099b | [Empreinte de la clé d'envoi dans `config/upload-cert-sha256.txt`](099b-empreinte-cle-envoi.md) (avant le tag `v2.0.0` ; dépend du 099 et de l'empreinte donnée par le porteur) | 6 | SEC-15 | oui | à faire |
| 105 | [Cadrage, PRD, ADR-010 et plan : Ki&La 2.0.0 reprend `com.jitavision.presence` et ses données](105-cadrage-reprise-presence.md) (lot J6-2 ; contredit des documents validés, relu par le porteur) | 6 | EX-44, EX-45 | non (documents validés, relus par le porteur) | fusionné dans le groupe (PR #254) |
| 105b | [Maquettes et libellés de la reprise de `presence`](105b-maquettes-reprise-presence.md) (lot J6-3 ; dépend du 105 ; validée avant les 111b et 116) | 6 | EX-44, EX-45, EX-22, EX-23 | non (maquette validée par le porteur) | fusionné dans le groupe (PR #258) |
| 106 | [Nom de paquet `com.jitavision.presence` (Android et iOS)](106-paquet-presence.md) (lot J6-3 ; dépend du 105) | 6 | EX-44, SEC-02, SEC-10 | oui | fusionné dans le groupe (PR #260) |
| 106b | [Audit du nom de paquet dans le binaire, artefact de test renommé](106b-audit-paquet-artefact.md) (lot J6-5 ; dépend du 106 ; décisions du porteur du 2026-12-04) | 6 | EX-44, SEC-02 | oui | fusionné dans le groupe (PR #269) |
| 107a | [Tests de bout en bout (1/3) : `e2e.sh` au nouveau paquet, garde contre une appli installée depuis un store ; 7 parcours](107a-e2e-paquet-garde.md) (lot J6-4 ; dépend du 106) | 6 | ABS-05 | oui | fusionné dans le groupe (PR #263) |
| 107b | [Tests de bout en bout (2/3) : 6 parcours au nouveau paquet](107b-maestro-paquet-parcours.md) (lot J6-4 ; dépend du 106) | 6 | — | non | fusionné dans le groupe (PR #264) |
| 107c | [Tests de bout en bout (3/3) : 6 sous-parcours au nouveau paquet](107c-maestro-paquet-sous-parcours.md) (lot J6-4 ; dépend du 106) | 6 | — | non | fusionné dans le groupe (PR #265) |
| 107d | [Campagne du lot J6-4 : parcours `pages-legales` et `appel-20-membres` en échec](107d-campagne-j6-4.md) (lot J6-4 ; correctif) | 6 | — | non | fusionné dans le groupe (PR #268) |
| 108 | [Lecture d'une base `presence` : reconnaissance du schéma 8 et lignes typées](108-lecture-base-presence.md) (lot J6-3 ; dépend du 105) | 6 | EX-44, EX-45, EX-22 | oui | fusionné dans le groupe (PR #261) |
| 108b | [Lecteur MMKV maison : 4 réglages de `presence`](108b-lecteur-mmkv.md) (lot J6-3 ; dépend du 105) | 6 | EX-44, EX-28, ABS-07 | oui | fusionné dans le groupe (PR #259) |
| 109 | [Conversion des lignes `presence` vers une base kila, vérifiée](109-conversion-presence.md) (lot J6-4 ; dépend des 108 et 108b) | 6 | EX-44, EX-45, SEC-06, RM-04 | oui | fusionné dans le groupe (PR #266) |
| 110 | [Reprise au premier lancement : copie de secours, conversion, renommage, reprise après interruption](110-reprise-premier-lancement.md) (lot J6-5 ; dépend du 109) | 6 | EX-44, EX-22, ABS-05 | oui | découpé en 110a et 110b (décision du porteur du 2026-12-04) |
| 110a | [Reprise au premier lancement (1/2) : étapes 1 à 6, témoin, nouvel essai après interruption](110a-reprise-etapes.md) (lot J6-5 ; dépend du 109) | 6 | EX-44, EX-22, ABS-05 | oui | fusionné dans le groupe (PR #272) |
| 110b | [Reprise au premier lancement (2/2) : adaptateur expo, chemins, démarrage](110b-reprise-demarrage.md) (lot J6-5b ; dépend du 110a) | 6 | EX-44, EX-22, ABS-01, ABS-05 | oui | fait (#275) |
| 111 | [Après la reprise : relances héritées et état du canal](111-apres-reprise-nettoyage.md) (lot J6-6 ; dépend du 110b ; découpé : 111f, 111g) | 6 | EX-44, EX-28, ABS-05 | oui | fait (#278) |
| 111b | [Mise de côté de l'ancienne base, verrou commun](111b-effacer-recuperation-reprise.md) (lot J6-6 ; dépend des 110b et 105b ; découpé : 111c, 111d, 111e) | 6 | EX-22, EX-23, EX-44, ABS-05 | oui | fait (#279) |
| 111h | [Écrans « Reprise en cours » et « Reprise impossible », Commencer sans](111h-ecrans-reprise.md) (lot J6-6 ; dépend du 111b) | 6 | EX-22, EX-44, ABS-05 | oui | fait (#280) |
| 111c | [Restaurer une sauvegarde depuis « Reprise impossible »](111c-restaurer-depuis-echec.md) (lot J6-6b ; dépend du 111b ; découpé : 111j) | 6 | EX-22, EX-20, EX-45, ABS-05 | oui | fait (#285) |
| 111j | [Écran « Restaurer une sauvegarde » depuis « Reprise impossible »](111j-restaurer-ecran.md) (lot J6-6c ; dépend du 111c) | 6 | EX-22, EX-20, EX-45, ABS-05 | oui | fait (#288) |
| 111d | [Message « Vos données ont été reprises »](111d-message-reprise-reprendre.md) (lot J6-6d ; dépend des 111b, 111c, 111j) | 6 | EX-44, EX-22 | oui | fait (#294) |
| 111e | [Tout effacer : fichiers de l'ancienne version](111e-tout-effacer-heritage.md) (lot J6-6b ; dépend du 111b, 111 ; découpé : 111i) | 6 | EX-23, ABS-05, SEC-11 | oui | fait (#283) |
| 111i | [Tout effacer : écran et fichiers de l'ancienne version](111i-tout-effacer-ecran.md) (lot J6-6b ; dépend du 111e) | 6 | EX-23, ABS-04, ABS-05, SEC-11 | oui | fait (#284) |
| 111f | [Cache laissé par l'ancienne version](111f-cache-copie-sauvegarde.md) (lot J6-6c ; dépend du 111e ; découpé : 111k, 111l) | 6 | EX-44, ABS-05, ABS-08 | oui | fait (#289) |
| 111k | [Copie de secours effacée après une sauvegarde, nouvel essai au démarrage](111k-copie-apres-sauvegarde.md) (lot J6-6c ; dépend du 111e) | 6 | EX-44, EX-21, ABS-05 | oui | fait (#290) |
| 111l | [Copie de secours après une restauration, dernière copie et cas `kept`](111l-copie-apres-restauration.md) (lot J6-6d ; dépend des 111k, 111j) | 6 | EX-44, EX-20, ABS-05, ABS-08 | oui | fait (#295) |
| 111g | [Copie de secours effacée après une suppression ou une correction (organisation)](111g-copie-suppression-correction.md) (lot J6-6d ; dépend du 111k) | 6 | ABS-05, EX-44 | oui | fait (#293) |
| 111m | [Séquence de « Reprendre les anciennes données »](111m-reprendre-sequence.md) (lot J6-6e ; dépend des 111l, 111d) | 6 | EX-44, EX-22, EX-45, ABS-05 | oui | fait (#299) |
| 111p | [Politique de confidentialité : « Reprendre » et cas `kept`](111p-politique-reprendre.md) (lot J6-6e ; fusion juste après le 111m) | 6 | ABS-08, EX-44, EX-22 | oui | fait (#300) |
| 111q | [Promotion coupée détectée au démarrage](111q-promotion-coupee.md) (lot J6-6f ; suivi du 111m) | 6 | ABS-05, EX-44 | oui | fait (#303) |
| 111n | [Écran « Reprendre ? » et ligne des Paramètres](111n-reprendre-ecran.md) (lot J6-6f ; dépend du 111m) | 6 | EX-44, EX-22, EX-45 | oui | fait (#302) |
| 111r | [Marque « promotion en cours »](111r-marque-promotion.md) (suivi du 111q) | 6 | ABS-05, EX-44 | oui | à faire |
| 111o | [Copie de secours effacée après une suppression ou une correction (séances et présences)](111o-copie-seances-presences.md) (lot J6-6e ; dépend du 111g) | 6 | ABS-05, EX-44 | oui | fait (#298) |
| 112 | [Jeux de bases `presence` fictives et aller-retour complet](112-jeux-presence-aller-retour.md) (lot J6-7 ; dépend des 111 à 111g) | 6 | EX-44, RM-01, NF-08 | oui | à faire |
| 113 | [Mise à jour réelle sur l'émulateur : `presence` 1.1.3 puis Ki&La 2.0.0](113-maestro-mise-a-jour.md) (lot J6-8 ; dépend des 106, 107a à 107c, 112) | 6 | EX-44 | oui | à faire |
| 114 | [Textes légaux et notes de version de la 2.0.0 (reprise de `presence`)](114-textes-reprise-presence.md) (lot J6-6 ; dépend des 094, 096, 105, 110b) | 6 | EX-40, EX-41, ABS-08 | oui | fait (#281) |
| 115 | [Exigence de sécurité de la reprise, checklist de mise à jour, périmètre de l'audit](115-securite-checklist-mise-a-jour.md) (lot J6-8 ; dépend des 102 et 110) | 6 | SEC-15 | oui | à faire |
| 116 | [Restaurer une sauvegarde `.jvpresence` de l'ancienne version](116-restauration-jvpresence.md) (lot J6-5 ; dépend des 109 et 105b) | 6 | EX-45, EX-20, SEC-10 | oui | fusionné dans le groupe (PR #270) |
