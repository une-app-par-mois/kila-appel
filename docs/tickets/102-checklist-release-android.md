# 102 — `CHECKLIST-RELEASE.md` adaptée à Android et Google Play

Statut : fait, à relire · Jalon : 6 · Zone sensible : non · Trivial : oui

Dépend de : aucun (contenu tiré des réponses du 2026-12-03) · Lot : J6-7 · Fichiers touchés : `CHECKLIST-RELEASE.md`, cette fiche — 2 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur Q6 (a), Q7 (a), Q8 (a), Q11 (b). Repris le 2026-12-04 (ticket 105, ADR-010) : version **2.0.0**, mise à jour de `com.jitavision.presence` (Q1 a, Q6 a) ; les étapes propres à la mise à jour (reprise des données) sont ajoutées par le 115.

## Contexte

La checklist est générique (template) : rien sur Play, un tag qui « publie », une démo vidéo. Le critère de sortie du jalon 6 exige qu'elle soit cochée. Q11 (b) : le porteur seul en test interne ; le critère du cadrage « un encadrant non technique installe l'appli et fait son premier appel seul » est vérifié **après** la production.

## À lire

- `CHECKLIST-RELEASE.md`, `docs/PLAN.md` § 5, `docs/CONFORMITE.md` § 8, `docs/CADRAGE.md` « Critères de réussite »

## Ce qui change

- Sections ajoutées : **Google Play** (fiche existante de `com.jitavision.presence` mise à jour, aucune création ; URL de la politique en https sur `kila.jitavision.com`, chez OVH, Sécurité des données « aucune donnée collectée », public 16+ et politique Familles non déclenchée, classification du contenu, accès à l'appli, publicité : aucune, déclaration de commerçant DSA avant le 1er février 2027) ; **Binaire** (AAB de la release du tag `v2.0.0`, `versionCode` 20000 supérieur au dernier de Play, signataire de l'AAB égal à l'empreinte SHA-256 de la clé d'envoi téléchargée depuis EAS et au certificat de la clé d'importation de la Console, audit SEC-02 sur l'AAB, SHA-256 identique au journal, attestation) ; **Lancement** (piste interne : mise à jour réelle sur l'A55 du porteur par Play, jamais par un APK de test, au moins une semaine ; aucun défaut bloquant ou majeur ouvert ; production à 10 %, puis 100 % après 7 jours sans signalement d'utilisateur, Android Vitals observé seulement, sans condition, `docs/PLAN.md` § 5 ; retour en arrière : arrêt du déploiement puis version 2.0.x).
- Lignes iOS et démo vidéo marquées « jalon 7 » ou « après la production » ; critère « encadrant non technique » marqué « après la production (Q11 b) ».

## Critères d'acceptation

- [ ] Chaque action du CONFORMITE § 8 pour Android a sa case.
- [ ] Aucune case ne demande une donnée personnelle à écrire dans le dépôt.

## Tests attendus

- Relecture ; `./scripts/test.sh` vert.

## Hors périmètre

- Cocher la checklist (PR de version, à l'intégration).

## Questions prévues

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Condition du passage à 100 % | (a) 7 jours à 10 % sans signalement d'utilisateur, Android Vitals observé seulement ; (b) Android Vitals sans alerte exigé | (a) | `docs/PLAN.md` § 5 ; avec peu d'utilisateurs, Android Vitals n'affiche rien (décision prévue) | à relire |
| Pages légales | (a) une case pour téléverser `privacy-policy` et `terms-of-use` chez OVH juste avant l'envoi en production, les 4 pages vérifiées en ligne ; URL de la fiche sur `kila.jitavision.com` ; (b) téléversement plus tôt | (a) | Décision du 2026-12-04 (096) : la page en ligne décrit encore `presence` 1.1.3 (décision prévue) | à relire |
| Revue des stores | (a) une case « jeu de données fictif » (notes de revue de Q10 a) et une case « accès à l'appli : aucun compte » ; (b) une seule case | (a) | CONFORMITE § 8 a sa ligne ; la Console pose les deux questions à part (décision prévue). Contradicteur : Play n'a pas de champ libre pour des notes au relecteur. Nouvelle forme : « Accès à l'application : toutes les fonctionnalités sont disponibles sans accès spécial ; aucune note nécessaire » ; le jeu de données fictif se résume à « le relecteur crée ses données, captures fictives » ; les notes de `review-notes.txt` passent au jalon 7 (relecteur d'Apple) ; intitulés à vérifier dans la Console | changée après contradiction |
| Reports des lots J6-2 et J6-5b | Cases ; notes en tête | Cases : brouillon en double supprimé, nouveau tag `v2.0.x` jamais un tag déplacé, SHA de `main` à l'approbation (sections 7 et 8) ; « Non publié » déplacé dans la section de la version (section 4) ; 111b, 111e et 111i fusionnés avant toute construction sur la piste interne (section 5) | Chaque report se vérifie au moment où il sert (décision prévue) | à relire |
| Formulations | — | « Machine déconnectée » devient « A55 en mode avion », avec la version reçue de la piste interne, case placée dans « Lancement » (section 8) puisque la piste interne vient après le tag ; DSA et coordonnées dans la Console, rien dans le dépôt | Décision prévue ; critère d'acceptation « aucune donnée personnelle dans le dépôt ». Contradicteur : l'A55 porte les vraies données du club ; « test complet » devient « parcours en mode avion : appel, historique, export, sauvegarde ; aucun Tout effacer ni aucune restauration sur l'A55 », note d'`AUDIT.md` sans aucun nom (ABS-04) | changée après contradiction |
| Lignes du jalon 7 et d'après la production | — | Section 10 « Jalon 7 (iOS) » : App Privacy, questionnaire d'âge, DSA App Store, audit du binaire iOS, cycle sur simulateur, démo vidéo ; critère « encadrant non technique » en section 9, « après la production (Q11 b) » | Décision prévue ; ces cases ne bloquent pas la version Android | à relire |
| Moment où l'on coche les sections d'après le tag | (a) sections 1 à 6 dans la PR de version avant fusion, 7 à 9 dans la description de la même PR après fusion ; (b) une issue de suivi ; (c) le brouillon de release | (a) | Le tag part d'un commit de `main`, donc après la fusion ; la description d'une PR fusionnée reste modifiable ; aucun outil de plus. Argument de plus : la fiche Play se fait en deux temps (préparée sans envoi en section 6, avant le tag ; envoyée avec la version de production en section 8), donc une partie des gestes de la Console se coche forcément après la fusion | en attente du porteur |
| Fiche Google Play en deux temps | (a) section 6 avant le tag : « Publication gérée » activée, fiche et déclarations enregistrées sans envoi ; section 8 : textes, captures et version de production envoyés ensemble en revue et publiés ensemble ; (b) fiche envoyée avant le tag | (a) | Contradicteur : les textes validés de la fiche sont publiés dès l'envoi, quelle que soit la piste ; la fiche de la 2.0.0 ne doit pas paraître pendant la piste interne. « Publication gérée » placée dès la section 6, avant tout enregistrement, sinon l'envoi de la piste interne pourrait emporter les modifications de la fiche (comportement à vérifier dans la Console) | changée après contradiction |
| Cases manquantes (contradicteur) | — | Ajoutées : index des SDK de Play (avertissement absent ou réponse « aucune donnée collectée, aucun composant actif », SEC-02, risque Firebase Messaging de CONFORMITE § 3) ; « Contenu de l'application : aucune déclaration en attente » ; niveau d'API cible exigé par Play pour une mise à jour (section 7) ; tranche 16-17 vérifiée dans la Console, sinon arrêt et question au porteur | Risques réels d'un refus ou d'un blocage de la Console | changée après contradiction |
| Partage avec le 115 (`versionCode`, signataire de l'AAB) | (a) cases générales au 102 (section 7), le 115 n'ajoute que ce qui est propre à la reprise ; (b) tout au 115 | (a) | La fiche 102 les place dans « Binaire » et ces contrôles valent pour chaque version ; les cases de la reprise (tests 108 à 113, mise à jour depuis la 1.1.3, copie EAS gardée, SEC de la reprise) restent au 115 | à relire |
| Prérequis avant le premier tag | (a) section 5 qui reprend les actions du porteur d'`ETAT.md` (`eas credentials`, environnement `release`, ruleset, `main` protégée, 099b, 114) ; (b) laissés à `ETAT.md` | (a) | Sans eux le workflow échoue ou publie sans garde ; la checklist est le seul endroit coché avant le tag | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (checklist interne, rien de visible dans l'appli).
- Architecture : rien.
- Pour le 115 : `versionCode` et signataire de l'AAB sont déjà dans la section 7 de `CHECKLIST-RELEASE.md` ; le 115 n'y ajoute que les cases propres à la reprise (tests 108 à 113 sur le commit de la version, mise à jour réelle depuis la 1.1.3, copie EAS gardée jusqu'à l'acceptation, exigence de sécurité de la reprise). La fiche 115 dit « données fictives » pour la mise à jour réelle sur l'A55, alors que `docs/PLAN.md` § 5 dit « vraies données » (Q6 a du 2026-12-04) : à trancher au 115. Attention : l'identifiant SEC-15 est déjà pris par la chaîne de publication (099) dans `docs/SECURITE.md` ; la nouvelle exigence du 115 devra prendre un autre numéro.

## Actions du porteur hors du dépôt

- Valider la checklist.

## Résultats

- `CHECKLIST-RELEASE.md` réécrite en 10 sections : Code, Sécurité, 100 % local, Documentation, Prérequis de la version, Fiche Google Play, Tag et binaire, Lancement, Après la production, Jalon 7 (iOS).
- Chaque action Android du CONFORMITE § 8 a sa case : DSA (section 6), politique publiée (sections 6 et 8), Sécurité des données et public 16+ (section 6), audit des permissions (section 7, SEC-02), jeu de données fictif (section 6) ; registre des licences et inventaire natif (section 2, contrôles `--check` de `builds.yml`).
- Aucune case ne demande d'écrire une donnée personnelle dans le dépôt.
- Aucun test de code (document) ; `./scripts/test.sh` vert.

## Reports du lot J6-2 (intégration du 2026-12-04)

- Une relance de la tâche `publish` de `release.yml` crée un second brouillon de release, à supprimer à la main (revue du 099, F4).
- Un échec de la release se corrige par un nouveau tag (`v2.0.1`), jamais en déplaçant le tag (099).
- Geste d'approbation de l'environnement `release` : vérifier que le SHA affiché est celui de `main` (099, SECURITE §5).

## Reports du lot J6-5b (intégration du 2026-12-04)

- `CHECKLIST-RELEASE.md` (100) : au tag, déplacer dans la section 2.0.0 du CHANGELOG toutes les entrées de « Non publié », puis poser la date.
- Aucune construction du jalon sur la piste interne avant la fusion du 111b (`upgradeFailed` bloquant jusque-là).
