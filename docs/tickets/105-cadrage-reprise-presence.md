# 105 — Cadrage, PRD, ADR-010 et plan : Ki&La 2.0.0 reprend `com.jitavision.presence` et ses données

Statut : en attente du porteur (relecture des documents validés ; palier du § 5 dans la file) · Jalon : 6 · Zone sensible : non, mais **contredit des documents validés** (cadrage, plan) : relu et validé par le porteur avant la fusion · Trivial : non

Dépend de : aucun · Lot : J6-2 · Fichiers touchés : `docs/CADRAGE.md`, `docs/PRD.md`, `docs/PLAN.md`, `docs/adr/ADR-010-reprise-presence.md` (nouveau), `docs/adr/README.md`, `docs/tickets/101-fiche-play.md`, `docs/tickets/102-checklist-release-android.md`, `docs/tickets/103-maestro-jalon-6.md`, `docs/tickets/104-audit-adverse.md`, cette fiche — 10 fichiers.

Exigences : nouvelles EX-44 (reprise des données de `presence` au premier lancement) et EX-45 (restauration d'une sauvegarde `.jvpresence`) ; ABS-03, ABS-05, ABS-08 relues.

Créé le 2026-12-04 après les décisions du porteur du même jour (`docs/DECISIONS.md`) : kila-appel sort en **2.0.0 en mise à jour de `com.jitavision.presence`** (publiée sur Play depuis le 2026-09-24), avec migration de ses données ; réponses Q1 (a) à Q6 (a) de l'analyse `migration-presence.md`.

## But et contexte

La décision du 2026-12-04 contredit des documents validés :

- `docs/CADRAGE.md` l. 109 : « nouvelle appli, avec un nouveau nom de paquet et des fiches de store neuves ; elle ne remplace pas l'ancienne version […] et n'en reprend pas les données (décision du 2026-11-26) » ;
- `docs/CADRAGE.md` l. 137 : paquet `com.jitavision.kila` ;
- `docs/PLAN.md` § 4 : « Créer la fiche Play (nouvelle appli) », « Créer la clé de signature Android » ; § 2, jalon 6 à 12 tickets ;
- tickets 101 (fiche neuve), 102 (version 1.0.0), 103 (dépendances), 104 (« version 1.0.0 », `pages.yml`).

Ce ticket met ces documents d'accord avec la décision, **sans code**. Le porteur relit chaque changement (contradiction avec un document validé). Les tickets 105b à 116 s'appuient sur ce qui est écrit ici.

## À lire

- `docs/DECISIONS.md` — lignes du 2026-12-04 (« jalon 6 » et « migration presence (Q1) » à « (Q6) »)
- L'analyse `migration-presence.md` (scratchpad de la session du 2026-12-04 ; à recopier dans l'ADR-010 pour ce qui fait foi, l'analyse n'est pas dans le dépôt)
- `docs/CADRAGE.md` (Plateforme et stack, Données manipulées, Zones sensibles, Questions ouvertes), `docs/PRD.md` (EX-20, EX-22, EX-23, EX-28), `docs/adr/ADR-002`, `ADR-005`, `ADR-008`, `ADR-009`
- `docs/PLAN.md` § 2 à § 5 ; tickets 098 (version 2.0.0, `versionCode` 20000, décisions), 101 à 104

## Ce qui change

- **CADRAGE** :
  - l. 109 remplacée : « Publication : **mise à jour** de l'appli `com.jitavision.presence` de Jita Vision (version 2.0.0), qui reprend ses données au premier lancement ; fiches de store existantes reprises (décision du porteur du 2026-12-04, remplace celle du 2026-11-26) » ;
  - l. 137 : nom de paquet `com.jitavision.presence`, Android et iOS (décision du 2026-12-04) ;
  - tableau « Données manipulées » : une ligne **« Ancienne base de `presence` et sa copie de secours »** (personnelles, sur l'appareil ; `presence.db` effacée dès la reprise vérifiée ; copie de secours effacée à la première sauvegarde faite dans Ki&La, ou par Tout effacer ; jamais exportée), réponse Q4 (a) ;
  - zones sensibles : la reprise des données de `presence` (lecture d'un fichier extérieur, effacement) ;
  - « Décisions du porteur » : ligne datée du 2026-12-04.
- **PRD** :
  - **EX-44** Reprendre les données de `presence` : au premier lancement de la 2.0.0, si l'ancienne base existe, l'appli la reprend avant toute autre ouverture ; l'ancienne base n'est jamais modifiée tant que la reprise n'est pas vérifiée ; un échec garde tout et mène à l'écran de récupération (EX-22) ; corrections minimales comptées sans nom (Q3 a) ; 4 réglages repris (seuil, conservation, relance et son délai, Q2 a) ;
  - **EX-45** Restaurer une sauvegarde `.jvpresence` de la 1.1.x par le même convertisseur, avec les mêmes garanties qu'EX-20 (Q5 a) ;
  - EX-22 et EX-23 précisées (fichiers hérités : écran de récupération, Tout effacer).
- **ADR-010** (nouveau) : paquet repris ; module `src/data/legacy/` ; ordre du démarrage (détection de `presence.db` **avant** toute ouverture de `kila.db`) ; copie de secours brute puis copie de travail ; conversion dans `kila-import.db` puis renommage ; reprise après interruption décidée par les fichiers présents ; lecteur MMKV maison sans dépendance ; correspondance des tables (§ 3 de l'analyse) ; ce qui est abandonné (lieu et nom de séance, horodatages : gardés dans la copie de secours jusqu'à son effacement, Q2 a + Q4 a) ; clé d'envoi téléchargée depuis EAS (Q1 a), ADR-009 inchangé ; `docs/adr/README.md` (index).
- **PLAN** : jalon 6 à 29 tickets (093 à 104, plus 105, 105b, 106, 107a à 107c, 108, 108b, 109, 110, 111, 111b, 112 à 116), lots J6-2 à J6-9, heures recalculées (1,6 h par ticket) ; § 4 : « Télécharger la clé d'envoi de `presence` depuis EAS et la poser dans l'environnement `release` » remplace « Créer la clé » ; « Mettre à jour la fiche Play existante » remplace « Créer la fiche Play » ; § 5 : piste interne (mise à jour réelle sur l'A55) puis déploiement progressif 10 % puis 100 % (Q6 a) ; critère de sortie du jalon 6 : reprise vérifiée (112, 113).
- **Tickets** : 101 (mise à jour de la fiche existante, pas de création ; public à comparer avec la fiche actuelle) ; 102 (2.0.0, `versionCode` 20000 supérieur à celui de Play, empreinte de la clé d'envoi EAS, piste interne puis progressif) ; 103 (dépend aussi des 106 à 116 ; campagne sur l'APK `com.jitavision.presence`) ; 104 (version 2.0.0, plus de `pages.yml`, périmètre étendu par le 115 ; « chaque problème devient un ticket » sans numéro réservé).

## Critères d'acceptation

- [ ] Plus aucune phrase du cadrage, du PRD ou du plan ne dit que Ki&La est une nouvelle appli qui ne reprend pas les données ; `git grep -n "n'en reprend pas"` ne trouve plus que l'historique daté.
- [ ] Chaque réponse Q1 à Q6 du 2026-12-04 est citée à l'endroit qu'elle change, avec sa date.
- [ ] EX-44 et EX-45 sont vérifiables (chacune a un critère mesurable) et citent les zones sensibles.
- [ ] ADR-010 au format des ADR existants (contexte, décision, conséquences, options écartées).
- [ ] Le porteur a relu et validé les changements du cadrage, du PRD et du plan (noté dans la PR).

## Tests attendus

- Aucun test de code (documents). `./scripts/test.sh` vert (liens et contrôles de documents s'il y en a).

## Hors périmètre

- Tout code, `app.json` compris (106 et suivants). Textes légaux (114). `docs/SECURITE.md` (106, 115). `docs/CONFORMITE.md` (114). `README.md`, `ETAT.md`, `docs/DECISIONS.md`, `docs/tickets/README.md` (intégration).

## Questions prévues

- Aucune : les réponses du porteur du 2026-12-04 tranchent. Toute phrase de document validé que la décision ne couvre pas clairement est posée au porteur, pas écrite d'office.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Termes du glossaire | (a) « ancienne appli » ; (b) « ancienne version » | (b) : « ancienne version » (`legacy`, `src/data/legacy/`), « ancienne appli » aux mots à éviter ; « reprise des anciennes données » (`legacyImport`), « copie de secours » (`legacySafetyCopy`) ; « reprise » jamais seul ; l'autre sens est écrit « nouvel essai après interruption » | Contradicteur : « ancienne version » est déjà le mot du cadrage l. 11 et des fiches 108b, 111 et 114 (d'abord (a)) | changée après contradiction |
| Cadrage l. 11 | (a) ajouter à la phrase ; (b) la réécrire | (b) : « L'ancienne version (Expo, `com.jitavision.presence` 1.1.3, en production sur Google Play depuis le 2026-09-24) sert de référence fonctionnelle ; aucun code n'en est repris, ses données le sont (EX-44). », puis le renvoi à l'ADR-010 | Contradicteur : « publiée en test » était faux (d'abord (a)) | changée après contradiction |
| Ligne des données manipulées | (a) une ligne pour l'ancienne base, la copie de secours, les réglages MMKV et la base mise de côté ; (b) une ligne par fichier | (a), avec le contenu en plus des données de Ki&La (lieu et nom de séance, couleur, actif, horodatages, réglages dont l'URI du dernier dossier) et la durée de chacun | Même nature (données de l'ancienne version, jamais exportées) ; réglages : voir Q1 | à relire |
| Critère de réussite ajouté | — | « La 2.0.0 reprend toutes les données que Ki&La affiche (membres, séances, présences, contacts, taux de présence) ; le lieu et le nom de séance ne sont pas repris (Q2 a) » ; « mêmes statistiques » retiré | Contradicteur : les séries d'absences peuvent différer (RM-02), et le lieu et le nom de séance ne sont pas repris | changée après contradiction |
| Risque ajouté | — | « Perte à la reprise des anciennes données », ses parades, et l'interdiction d'un APK de test de `com.jitavision.presence` sur l'A55 | Décision automatique prévue ; réponse du porteur (A55) | à relire |
| Statut de l'ADR-010 | (a) « proposé », accepté à la validation du porteur ; (b) « accepté » | (a) | Le ticket contredit des documents validés : rien n'est acquis avant la relecture | à relire |
| Contenu de l'ADR-010 | — | Schéma décrit en prose (aucun SQL recopié) ; étapes de la reprise des tickets 110 et 111b ; correspondance résumée (analyse § 3) ; retour en arrière = arrêt du déploiement puis 2.0.x ; options écartées : réinitialisation de la clé par Google, build EAS, autres options Q2 à Q4, avec une raison de Q4 c qui ne contredit plus l'exception de `presence-illisible.db` (point 5) ; ADR-009 inchangé | Décisions automatiques prévues ; contradicteur (raison de Q4 c) | changée après contradiction |
| Total du plan | — | 152 tickets, environ 170 h (5b : 18 tickets faits, ses 22 h prévues gardées ; jalon 6 : 29 × 1,6 = 46 h) ; ligne du jalon 6 non touchée | Décision automatique prévue ; le 5b n'a pas été recalé à sa clôture, je n'invente pas ses heures | à relire |
| Plan § 4 | — | Clé téléchargée depuis EAS ; fiche Play existante mise à jour ; ligne « nom de paquet » complétée ; nouvelle ligne : aucun APK de test de `com.jitavision.presence` sur l'A55 | Décisions automatiques prévues ; réponse du porteur (A55) | à relire |
| Palier du déploiement progressif (plan § 5) | (a) 7 jours à 10 % sans signalement ni alerte Android Vitals ; (b) 7 jours à 10 % sans signalement d'utilisateur, la piste interne étant la vraie garantie | (b) : « avec peu d'utilisateurs, Android Vitals n'affiche rien : la vraie garantie est la piste interne (mise à jour réelle sur l'A55) » | Contradicteur : Android Vitals ne montre rien sous un seuil d'utilisateurs ; reste à confirmer à la séance de clôture | changée après contradiction, en attente du porteur |
| Plan § 5, critères de publication | (a) dans le § 5 ; (b) dans la ligne du jalon 6 | (a) : reprise vérifiée (112, 113, piste interne) et ticket 114 fusionné avant toute publication (ABS-08 au niveau du jalon) | La ligne du jalon 6 ne devait pas être touchée | à relire |
| Critères mesurables d'EX-44 et EX-45 | — | EX-44 : comptes par table égaux, taux par membre et par groupe identiques (RM-01), SHA-256 de l'ancienne base identique jusqu'à la vérification, interruption puis nouvel essai = même résultat ; EX-45 : mêmes comptes que la reprise de la même base, fichier étranger refusé sans toucher la base | Critère d'acceptation du ticket (« chacune a un critère mesurable ») ; mesures déjà prévues aux 110, 112, 116 | à relire |
| EX-22 et EX-23 | — | EX-22 : trois choix, dont « Commencer sans les anciennes données » (réponse du porteur) ; EX-23 : tous les fichiers de l'ancienne version et de la reprise effacés, sans nommer de fichier | Textes de la maquette laissés au 105b | à relire |
| Contact d'EX-43 | — | Adresse de contact de l'éditeur | Décision du porteur du 2026-12-04 | décidée par le porteur le 2026-12-04 |
| Fiches 101 à 104 | — | Lots alignés sur `docs/tickets/README.md` (101 J6-5, 102 J6-7, 103 et 104 J6-9) ; 103 dépend aussi des 106 à 116 ; 104 dépend des 093 à 102 et 105 à 116, aucun numéro réservé aux corrections ; 102 : URL de la politique sur `kila.jitavision.com` (OVH, décision du 2026-12-04) | Décisions automatiques prévues | à relire |
| Fiches 099 et 100 | (a) dans ce ticket ; (b) dans « À reporter » | (b) | Limite de 10 fichiers ; pour le 099, l'agent de ce ticket corrige lui-même ses « Actions du porteur » dans le même lot | contestée, maintenue : l'agent du 099 corrige sa fiche dans le même lot, et ce ticket n'a pas de place |
| Effacement de la copie de secours et de `jvp.preferences` (Q1) | — | Effacés ensemble au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer ; cadrage, EX-44 et ADR-010 (point 8) à jour | Réponse du porteur : Q1 (a), étendue à toute suppression et à toute correction d'un nom ou d'un téléphone | décidée par le porteur le 2026-12-04 |
| `presence-illisible.db` gardée jusqu'à Tout effacer | — | Exception écrite dans l'ADR-010 (point 5) et le cadrage : choix explicite de l'utilisateur, base qui ne peut pas être lue pour être triée | Réponse du porteur | décidée par le porteur le 2026-12-04 |
| Réessayer la reprise des anciennes données depuis l'ancienne base mise de côté | — | Tant que `presence-illisible.db` existe, une ligne « Reprendre les anciennes données » apparaît dans Paramètres et permet de réessayer la reprise des anciennes données depuis cette base ; écrit dans EX-22 et l'ADR-010 | Réponse du porteur | décidée par le porteur le 2026-12-04 |
| Mot pour l'autre sens de « reprise » | (a) « relance après interruption », « relancer la reprise » ; (b) « nouvel essai après interruption », « réessayer la reprise des anciennes données » | (b), dans le cadrage, EX-22, EX-44 et l'ADR-010 | « Relance » est réservé à la notification (glossaire, `Reminder`) ; même mot que le bouton « Réessayer » d'EX-22 (d'abord (a), consigne de l'intégration) | changée après contradiction (relance réservée à la notification) |

## Questions pour le porteur

- Aucune question ouverte. Q1 (fichier MMKV `jvp.preferences`) : répondue par le porteur le 2026-12-04, (a), effacé avec la copie de secours (voir « Décisions »).

## À reporter

- CHANGELOG (Modifié) : « Cadrage : Ki&La 2.0.0 reprend l'appli `presence` et ses données ; EX-44, EX-45 ; ADR-010 (105). »
- Architecture : « Ancienne version : `src/data/legacy/` seul connaît `com.jitavision.presence` ; reprise des anciennes données au premier lancement, avant toute ouverture de `kila.db` (ADR-010). »
- `docs/adr/ADR-010-reprise-presence.md` : statut « accepté le … » après la validation du porteur.
- **Règle d'effacement de la copie de secours et de `jvp.preferences`** (décision du porteur du 2026-12-04, ABS-05 entière) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. À reprendre dans les fiches **105b** (texte de la maquette), **110** (l. 7 et l. 30), **111** (titre, « Ce qui change », critères, ligne du CHANGELOG) et **114** (texte de la politique, ABS-08). `presence-illisible.db` reste une exception, jusqu'à Tout effacer.
- **Reprendre les anciennes données** (décision du porteur du 2026-12-04, EX-22) : tant que `presence-illisible.db` existe, une ligne « Reprendre les anciennes données » dans Paramètres permet de réessayer la reprise des anciennes données depuis cette base. Ajout à la maquette du **105b**, code au **111b**.
- **Fiche 115** l. 28 : « 7 jours » au lieu de « quelques jours » (palier du `docs/PLAN.md` § 5).
- **Ticket 099** (contestée, maintenue : l'agent du 099 corrige lui-même ses « Actions du porteur » dans son ticket, dans le même lot), « Actions du porteur hors du dépôt » : remplacer « appli `com.jitavision.kila` créée, signature par Google Play activée » et « créer la clé d'envoi (`keytool`) » par : clé d'envoi de `com.jitavision.presence` **téléchargée depuis EAS** (profil production), copie EAS gardée jusqu'à l'acceptation de la 2.0.0 ; **empreinte SHA-256 du certificat de la clé d'importation** de la Console (Intégrité de l'appli) à donner, pour la comparer à la clé et au signataire de l'AAB ; « Tests attendus » : essai réel au tag **`v2.0.0`** (au lieu de `v1.0.0`).
- **Ticket 100** : lot **J6-6** (au lieu de J6-3) ; titre et texte « version 1.0.0 » à passer en **2.0.0** ; installation par la mise à jour de la fiche Play existante.
- `docs/tickets/README.md` : lignes 099 à 104 (titres « 1.0.0 » du 100 et du 104 en 2.0.0 ; lots 100 J6-6, 101 J6-5, 102 J6-7, 103 et 104 J6-9) ; 105 en attente du porteur.
- `docs/DECISIONS.md` : lignes de la section « Décisions » ci-dessus (palier en attente du porteur).
- **Ticket 114** : section sur la 1.1.x dans la politique de la 2.0.0 (décision du porteur du 2026-12-04, déjà dans sa fiche) ; politique et déclarations mises à jour avant toute publication (ABS-08 tenue au niveau du jalon).
- **Tickets 105b et 111b** : libellé du troisième bouton fixé par le porteur le 2026-12-04 : « Commencer sans les anciennes données » (EX-22).
- PR du jalon 6 vers `main` : vérifier que le 114 est fusionné (ABS-08, décision du porteur du 2026-12-04).

## Actions du porteur hors du dépôt

- Relire et valider le cadrage, le PRD, l'ADR-010 et le plan avant la fusion.

## Résultats

- 10 fichiers : `docs/CADRAGE.md`, `docs/PRD.md`, `docs/PLAN.md`, `docs/adr/ADR-010-reprise-presence.md` (nouveau), `docs/adr/README.md`, fiches 101 à 104, cette fiche.
- La recherche de « n'en reprend pas » dans le dépôt ne trouve plus que cette fiche (citation de l'ancien texte).
- Faits de l'ancienne version revus dans son dépôt (lecture seule, `33e19ac`) : `presence.db`, version 1.1.3, paquet `com.jitavision.presence`, `eas.json` (`appVersionSource: remote`, `autoIncrement`, aucune `credentialsSource: local`).
- Non vérifié : public déclaré sur la fiche Play actuelle ; présence du keystore dans EAS ; dernier `versionCode` de Play (vérifié par le porteur, pas par l'IA). Cadrage l. 11 corrigé après contradiction (« en production sur Google Play depuis le 2026-09-24 »).
