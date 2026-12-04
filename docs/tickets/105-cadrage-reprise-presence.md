# 105 — Cadrage, PRD, ADR-010 et plan : Ki&La 2.0.0 reprend `com.jitavision.presence` et ses données

Statut : à faire · Jalon : 6 · Zone sensible : non, mais **contredit des documents validés** (cadrage, plan) : relu et validé par le porteur avant la fusion · Trivial : non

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Cadrage : Ki&La 2.0.0 reprend l'appli `presence` et ses données ; EX-44, EX-45 ; ADR-010 (105). »
- Architecture : renvoi vers ADR-010 (module `src/data/legacy/`).

## Actions du porteur hors du dépôt

- Relire et valider le cadrage, le PRD, l'ADR-010 et le plan avant la fusion.

## Résultats
