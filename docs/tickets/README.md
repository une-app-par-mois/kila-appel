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
| 4 | Calendrier complet (F-10, F-11, F-12, F-13) | Voir `docs/PLAN.md` §2 | `groupe/jalon-4-calendrier-complet` | découpé (15 tickets : 048 à 061, avec 049b ; 14 validés par le porteur le 2026-11-30, le 049 coupé en 049 et 049b) ; branche partie de `main` à `4b1bddc` (2026-11-29) ; lot J4-1 (048, 049, 053), lot J4-2 (049b, 051), lot J4-3 (052a, 050, 054a), lot J4-4 (052b2, 052b1, 058a, 059), lot J4-5 (058b, 054c, 052c) lot J4-6 (052c2, 054b, 052d, 054b3, 054b4) fusionnés dans le groupe le 2026-11-30, lot J4-7 (054b2, 055, 056), lot J4-8 (054b5, 055b, 057), lot J4-9 (057b, 060), lot J4-10 (062, 062b) et lot J4-11 (061) le 2026-12-01 ; 052 découpé en 052a à 052d et 054 en 054a, 054c, 054b, puis 052b en 052b1 et 052b2, 058 en 058a et 058b, 054b en 054b, 054b2 et 054b3, et 054b4 sorti du 054b3 (décisions du porteur du 2026-11-30) ; 052c2 découpé du 052c à l'intégration du lot J4-5 (décision automatique) ; 055b découpé du 055 et 054b5 créé à l'intégration du lot J4-7 (décisions automatiques) ; 054b5 réduit à la conversion du jour (décision du porteur du 2026-12-01) ; 057b découpé du 057 (décision automatique, lot J4-8) ; fiche 062 (annuler une séance d'un jour à venir) créée à l'intégration du lot J4-9, placée au jalon 4 avant le 061 (décision du porteur du 2026-12-01), découpée en 062 et 062b (décision automatique, lot J4-10) : **31 tickets sur 31** ; tickets faits, PR vers `main` à ouvrir (campagne Maestro sur l'APK de la CI suffisante, prétest sur l'A55 non bloquant : décision du porteur du 2026-12-01) |
| 5 | Confort (F-14 seul : F-12 avancé au jalon 4, décision du porteur du 2026-11-30) | `docs/PLAN.md` §2 | — | à faire, détaillé au début du jalon 4 |
| 6 et 7 | Détaillés au début du jalon précédent | `docs/PLAN.md` §2 | — | à faire |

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
| 048 | [Domaine : séances des créneaux ponctuels et états de séance](048-domaine-ponctuels-etats.md) | 4 | F-10, F-13 | oui | fusionné dans le groupe (PR #140) |
| 049 | [Créneaux à plusieurs groupes : règles et dépôt](049-creneaux-plusieurs-groupes.md) | 4 | F-11 | non | fusionné dans le groupe (PR #141) |
| 049b | [Créneaux ponctuels : règles et dépôt](049b-creneaux-ponctuels.md) (dépend du 048 et du 049) | 4 | F-10 | non | fusionné dans le groupe (PR #144) |
| 050 | [Écran : créneau ponctuel et plusieurs groupes](050-ecran-creneau-ponctuel.md) | 4 | F-10, F-11 | non | fusionné dans le groupe (PR #148, 9 fichiers) |
| 051 | [Appel d'un créneau ponctuel ou à plusieurs groupes : enregistrement et brouillon](051-appel-commun-donnees.md) | 4 | F-10, F-11, RM-03 | oui | fusionné dans le groupe (PR #145) |
| 052 | [Écran : appel de plusieurs groupes](052-ecran-appel-plusieurs-groupes.md) | 4 | F-11 | — | découpé en 052a, 052b, 052c, 052d (décision du porteur du 2026-11-30) |
| 052a | [L'enregistrement crédite les groupes appelés](052a-groupes-appeles.md) | 4 | F-11, RM-03 | oui | fusionné dans le groupe (PR #147, 11 fichiers) |
| 052b | [Brouillon et cible : groupes appelés fixés à l'ouverture](052b-brouillon-cible-groupes-appeles.md) (dépend du 052a) | 4 | F-11, RM-03, EX-14 | — | découpé en 052b1 et 052b2 (décision du porteur du 2026-11-30), une seule fiche |
| 052b1 | [Brouillon et cible : groupes appelés, brouillon seule source](052b-brouillon-cible-groupes-appeles.md) | 4 | F-11, RM-03, EX-14 | oui | fusionné dans le groupe (PR #152) |
| 052b2 | [Créneaux : 50 groupes au plus, validation partagée](052b-brouillon-cible-groupes-appeles.md#052b2) | 4 | F-11, EX-34 | non | fusionné dans le groupe (PR #151) |
| 052c | [Écran : sections, titre, recherche, carte « Maintenant »](052c-ecran-appel-sections.md) (dépend du 052b) | 4 | F-11 | non | fusionné dans le groupe (PR #158) |
| 052c2 | [Liste de l'appel lue en une seule requête](052c2-lecture-liste-une-requete.md) (dépend du 052c) | 4 | EX-34, NF-01 | non | fusionné dans le groupe (PR #160) |
| 052d | [Ajout d'un membre avec choix du groupe](052d-ajout-membre-choix-groupe.md) (dépend du 052c) | 4 | F-11 | non | fusionné dans le groupe (PR #162) |
| 053 | [Migration 3 : la base refuse d'annuler une séance enregistrée](053-migration-3-seance-enregistree.md) | 4 | F-13 | oui | fusionné dans le groupe (PR #142) |
| 054 | [Préparer, annuler, rétablir : dépôt](054-preparer-annuler-retablir-depot.md) | 4 | F-13, RM-03 | — | découpé en 054a, 054c, 054b, puis 054b en 054b, 054b2, 054b3, puis 054b4 du 054b3 (décisions du porteur du 2026-11-30) |
| 054a | [Dépôt des états de séance et garde-fous](054a-depot-etats-seance.md) | 4 | F-13, EX-36, EX-38 | oui | fusionné dans le groupe (PR #149, 9 fichiers) |
| 054c | [Pas d'enregistrement avant le début de la séance](054c-canrecord-enregistrement.md) (dépend du 054a) | 4 | F-13 | oui | fusionné dans le groupe (PR #157, 16 fichiers) |
| 054b | [Enregistrer une séance préparée](054b-enregistrer-seance-preparee.md) (dépend du 054c) | 4 | F-13, RM-03 | oui | fusionné dans le groupe (PR #161) |
| 054b2 | [Borne du nombre de statuts et contrôle d'inscription commun](054b2-borne-statuts-inscription-commune.md) (dépend du 054b et du 054b3) | 4 | F-13, RM-03, SEC-06 | oui | fusionné dans le groupe (PR #166) |
| 054b3 | [Contrôles du brouillon d'appel](054b3-controles-brouillon.md) (dépend du 054c) | 4 | EX-14, RM-03, RM-05 | oui | fusionné dans le groupe (PR #163) |
| 054b4 | [Refus à l'ouverture d'une séance annulée, non planifiée ou hors saison](054b4-refus-ouverture-appel.md) (dépend du 054b et du 054b3) | 4 | EX-14, EX-38, RM-05 | non | fusionné dans le groupe (PR #164) |
| 054b5 | [Conversion du jour de la semaine partagée](054b5-groups-max-weekday.md) (dépend du 054b2 ; renommage `GROUPS_MAX` reporté, décision du porteur du 2026-12-01) | 4 | EX-34 | non | fusionné dans le groupe (PR #170, 7 fichiers) |
| 055 | [Écran : préparation d'un appel](055-ecran-preparation.md) | 4 | F-13 | non | fusionné dans le groupe (PR #167) |
| 055b | [Appel : reprise de la préparation à l'heure de début](055b-reprise-preparation.md) (dépend du 055 ; requis avant la PR du jalon vers `main`) | 4 | F-13, EX-36, EX-14 | non | fusionné dans le groupe (PR #171, 8 fichiers) |
| 056 | [Écran : « Que s'est-il passé ? »](056-ecran-que-s-est-il-passe.md) | 4 | F-13 | non | fusionné dans le groupe (PR #168, 11 fichiers) |
| 057 | [Historique : séances annulées et non planifiées, rétablir](057-historique-annulees-retablir.md) | 4 | F-13 | non | fusionné dans le groupe (PR #172, 10 fichiers) |
| 057b | [Historique : « Annuler » sur un appel manquant](057b-historique-annuler-appel-manquant.md) (dépend du 057 ; requis avant la PR du jalon vers `main`) | 4 | F-13, EX-38, EX-14 | non | fusionné dans le groupe (PR #174, 9 fichiers) |
| 058 | [Créneau modifié ou supprimé : sort des séances non enregistrées](058-creneau-modifie-seances.md) | 4 | F-10, F-13 | — | découpé en 058a et 058b (décision du porteur du 2026-11-30) |
| 058a | [Créneau modifié ou supprimé : séances non enregistrées effacées](058-creneau-modifie-seances.md) | 4 | F-10, F-13, ABS-05 | oui | fusionné dans le groupe (PR #153) |
| 058b | [Confirmations de membre et de saison, dates de ponctuel hors saison](058b-comptes-confirmations-saison.md) (dépend du 058a) | 4 | F-13, ABS-05 | oui | fusionné dans le groupe (PR #156) |
| 059 | [Sauvegarde : contrôles des créneaux ponctuels et des séances préparées](059-sauvegarde-ponctuels-preparees.md) | 4 | F-10, F-13, SEC-10 | oui | fusionné dans le groupe (PR #154, 14 fichiers) |
| 060 | [Frise des séances sur l'accueil](060-frise-semaine.md) | 4 | F-12 | non | fusionné dans le groupe (PR #175, 11 fichiers) |
| 061 | [Campagne Maestro du jalon 4](061-maestro-jalon-4.md) | 4 | F-10 à F-13 | non | fusionné dans le groupe (PR #180, 10 fichiers) |
| 062 | [Annuler une séance d'un jour à venir](062-annuler-seance-a-venir.md) (bouton de la préparation et maquette ; découpé en 062 et 062b) | 4 | F-13, EX-38 | non | fusionné dans le groupe (PR #177, 7 fichiers) |
| 062b | [Frise : appui long pour annuler une séance à venir](062b-frise-appui-long-annuler.md) | 4 | F-12, F-13, EX-38 | non | fusionné dans le groupe (PR #178, 4 fichiers) |
