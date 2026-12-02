# Plan de projet — Ki&La (appel)

Statut : ✅ validé le 2026-11-26

Dans quel ordre, en combien de temps, et quand c'est prêt. S'appuie sur tous les documents validés. Le détail des tickets est dans `docs/tickets/` ; seuls les jalons 0 et 1 sont rédigés en détail, les suivants le seront au début du jalon précédent.

## 1. Contraintes (décisions du porteur du 2026-11-26)

- **Disponibilité** : 6 à 10 h par semaine (valider les plans, tester sur appareil, relire).
- **Date cible** : publication **Android** fin janvier 2027. **iOS ensuite**, après un test sur un vrai iPhone (aucun appareil Apple ni Mac disponible).
- **Arbitrage** : jalons dans l'ordre de valeur ; si un jalon glisse, le porteur décide à ce moment-là de publier sans les derniers ou de décaler. Rien n'est retiré d'avance.
- **Appareils** : téléphone et tablette Android. **Testeur** : le porteur seul.
- **Mode de CI** : par jalon (une PR `groupe/jalon-<n>-…` vers `main`, CI complète à la fin).

## 2. Jalons

Le plus gros risque technique d'abord (jalon 0). Chaque jalon se termine par un **prétest sur appareil Android réel** et une réévaluation du calendrier.

| Jalon | Objectif | Fonctionnalités | Critère de sortie | Tickets | Heures porteur |
| --- | --- | --- | --- | --- | --- |
| 0 | Outillage et risques techniques | — | CI verte avec un premier test du domaine et un test de données sur `node:sqlite` ; APK de développement construit par la CI et installé sur le téléphone ; build iOS de test réussi sur le runner macOS (non signé) | 4 | 6 |
| 1 | Organiser, appeler, retrouver | F-01, F-02, F-03, EX-39 | Prétest : appel de 20 membres en moins de 30 s ; appel retrouvé après fermeture forcée ; sauvegarde → tout effacer → restauration identique ; campagne Maestro verte | 12 | 19 |
| 2 | Suivre l'assiduité | F-04, F-05, F-06 | Prétest : alerte levée puis traitée ; taux exacts sur un jeu fictif vérifié à la main ; relance reçue sur le téléphone, sans nom de membre | 13 | 18 |
| 3 | Entrer et sortir les données | F-07, F-08, F-09 | Prétest : import d'un CSV fictif Excel (UTF-8 et Windows-1252) ; CSV et PDF ouverts sur l'ordinateur | 27 (découpé le 2026-11-28 : 031 à 042, avec 032b et 039b ; 043, 044 et 044b ajoutés le 2026-11-28 ; 040b, 043b et 044c découpés le 2026-11-28 ; 043c et 044d ajoutés le 2026-11-28 ; 043d et 044e découpés le 2026-11-28 ; 045 et 046 ajoutés le 2026-11-28 ; 044h ajouté le 2026-11-29) | 6 |
| 4 | Calendrier complet | F-10, F-11, F-12, F-13 | Prétest : stage sur 3 dates à 2 groupes ; séance préparée puis enregistrée ; séance annulée puis rétablie ; frise conforme à la maquette | 31 (découpé le 2026-11-30 : 048 à 061, avec 049b ; F-12 avancé du jalon 5 ; 052 découpé en 052a à 052d et 054 en 054a, 054c, 054b à la séance de lancement du lot J4-3 ; 052b en 052b1 et 052b2, 058 en 058a et 058b à celle du lot J4-4 ; 052c2 découpé du 052c à l'intégration du lot J4-5 ; 054b en 054b, 054b2 et 054b3 à la séance de lancement du lot J4-6, puis 054b4 sorti du 054b3 à sa relecture ; 055b découpé du 055 et 054b5 créé à l'intégration du lot J4-7 ; 057b découpé du 057 pendant le lot J4-8 ; 062 ajouté le 2026-12-01 et découpé en 062 et 062b au lot J4-10) | 24 |
| 5 | Confort | F-14 | Prétest : podium conforme à la maquette | 18 (065 à 068 ajoutés le 2026-12-02 à la clôture du jalon 4 : réponses du porteur à Q16, Q17, Q18 et au seuil NF-08 en CI ; F-14 découpé le 2026-12-02 en 069, classement, et 070, écran ; 071 campagne Maestro ; 066 découpé en 066a, 066b, 066c ; lots J5-1 : 066a, 067, 069 ; J5-2 : 065, 068, 070, puis 066b ; J5-3 : 066c, puis 071 ; 072, 072b et 072c ajoutés à l'intégration du lot J5-2 : renommage `groupName` → `sessionName` et fonctions pures du nom dans `domain` ; 066c découpé en 066c et 066d à la séance de lancement du lot J5-3, puis 066d en 066d et 066e, décisions du porteur du 2026-12-02 ; 073 ajouté à l'intégration du lot J5-3 : ordre des groupes du résumé de restauration, garde de la frise, type exact du 057b ; 074 (bouton « Annuler » coupé à 320 dp, NF-05) et 075 (ordre des groupes de la relance et de la liste des créneaux) ajoutés à l'intégration du lot J5-4, décisions du porteur du 2026-12-02 ; lot J5-5 : 074, 075 ; 076 (onglet « Historique » coupé à 320 dp, « Benjamin / s » dans une pastille de la frise, NF-06) ajouté à l'intégration du lot J5-5, décision du porteur du 2026-12-02 ; lot J5-6 : 076, fusionné (PR #211) ; 18 tickets sur 18 faits ; défauts du prétest sur l'A55 à ajouter) | 29 |
| 6 | Publication Android | EX-40 à EX-42 | Pages légales et GitHub Pages en ligne ; audit adverse sans problème critique ou élevé ouvert ; `CHECKLIST-RELEASE.md` coché ; AAB signé par la CI déposé en test interne puis en production | 4 | 10 |
| 7 | Publication iOS | — | Test sur un vrai iPhone ; IPA signé par la CI sur TestFlight puis en production | 2 | 5 |

Total jusqu'à la publication Android (jalons 0 à 6) : **109 tickets, environ 112 h de porteur**, hors marge (total recompté le 2026-12-02 à l'intégration du lot J5-5, après l'ajout du 076 : 4 + 12 + 13 + 27 + 31 + 18 + 4 tickets ; 6 + 19 + 18 + 6 + 24 + 29 + 10 heures ; jalon 5 recalé comme au jalon 4, 1,6 h par ticket : 18 × 1,6 = 28,8, arrondi à 29 h ; la fiche 066, découpée, n'est pas comptée ; les branches 047, 063 et 064, sans fiche, ne sont pas comptées).

**Jalon 5 : tickets faits (2026-12-02, intégration du lot J5-6)** : **18 tickets sur 18** fusionnés dans `groupe/jalon-5-confort` (lot J5-1 : 066a, 067, 069, PR #187 à #189, 067 et 069 en zone sensible, relus par le porteur le 2026-12-02 ; lot J5-2 : 068, 065, 070, 066b, PR #191 à #194, hors zone sensible ; lot J5-3 : 072, 066c, 072b, 072c, 066e, 066d, PR #197 à #199 et #201 à #203, 066d en zone sensible, relu par le porteur le 2026-12-02 ; lot J5-4 : 073, puis 071, PR #205 et #206, hors zone sensible ; lot J5-5 : 075, puis 074, PR #208 et #209, 075 en zone sensible légère, relu par le porteur le 2026-12-02 ; lot J5-6 : 076, PR #211, hors zone sensible). Campagne Maestro du 071 : **13/13 verts** sur l'émulateur seul, réglé à 320 dp et laissé tel quel ; podium vérifié. 076 (onglet « Historique » coupé à 320 dp, « Benjamin / s » dans une pastille de la frise, défauts vus au 074) créé à l'intégration du lot J5-5 (décision du porteur du 2026-12-02). Étape suivante : la PR du jalon 5 vers `main` (CI, dont le seuil NF-08 de 6 s ; APK de la CI, SHA-256, audit SEC-02, campagne Maestro complète rejouée sur l'émulateur seul ; accord du porteur), puis la séance de clôture ; les défauts du prétest sur l'A55 s'ajoutent s'il en apparaît.

**Jalon 4 fait (2026-12-02)** : PR #182 fusionnée dans `main` en squash (`6e7b72e`), avec l'accord du porteur, **31 tickets** (048 à 062b, avec 049b, 052a, 052b1, 052b2, 052c, 052c2, 052d, 054a, 054b, 054b2 à 054b5, 054c, 055b, 057b, 058a, 058b ; 052, 052b, 054 et 058 découpés ; PR #140 à #180 dans le groupe, lots J4-1 à J4-11 ; 048, 053, 051, 052a, 054a, 052b1, 058a, 059, 058b, 054c, 054b, 054b3 et 054b2 en zone sensible, relus par le porteur). CI 9/9 verte sur le dernier commit (`4b70de4`), après deux correctifs fusionnés dans le groupe sans fiche : PR #183 (Semgrep `ifs-tampering`, `scripts/e2e.sh`) et PR #184 (`cross-spawn` 7.1.2). Le test NF-08 de l'import a échoué deux fois en CI (2 027 et 2 110 ms pour 2 000), vert à la troisième relance, environ 480 ms en local : seuil de 6 s en CI décidé par le porteur (ticket 068). Campagne Maestro sur l'APK de la CI : **13 parcours sur 13** en 24 min 4 s sur l'émulateur seul, SHA-256 identique au journal de la CI, audit SEC-02 conforme. Décision du porteur du 2026-12-01 : cette campagne suffit à la fusion ; le prétest sur l'A55 est **non bloquant** et ses défauts deviennent des tickets du jalon 5. Critère de sortie en face de ce qui est vérifié :

| Critère de sortie | Vérifié | Reste à vérifier sur l'A55 (prétest) |
| --- | --- | --- |
| Stage sur 3 dates à 2 groupes | Campagne Maestro sur l'émulateur, APK de la CI (`stage-plusieurs-groupes` : créneau ponctuel saisi à l'écran, trois dates, deux groupes, appel commun, appel manquant) | Relance d'un créneau ponctuel reçue à l'heure, sans nom ; séance commune et sections sur le téléphone et la tablette |
| Séance préparée puis enregistrée | Campagne (`seance-preparee`) ; tests de la reprise à l'heure de début (055b) | Préparation la veille puis appel le jour venu ; reprise d'une séance préparée à l'heure de début ; TalkBack sur l'écran de préparation |
| Séance annulée puis rétablie | Campagne (`seance-annulee`) ; tests de l'historique et de « Rétablir la séance » (057, 057b) | Aucune relance pour une séance annulée ; appui long de 800 ms sur la frise et action « Annuler la séance » de TalkBack (062b) ; retour système pendant l'écriture |
| Frise conforme à la maquette | Tests d'écran de la frise (060, 062b) ; parcours de la campagne qui la font défiler | Centrage au changement de jour (ni Jest ni Maestro ne le mesurent) ; grande taille de texte, téléphone et tablette (NF-05) ; temps de lecture (NF-08) |

**Jalon 3 fait (2026-11-29)** : PR #136 fusionnée dans `main` en squash (`4b1bddc`), **27 tickets** (031 à 046, avec 032b, 039b, 040a, 040b, 043b à 043d, 044b à 044e, 044h ; PR #93 à #134 dans le groupe), CI 9/9 verte sur le dernier commit (`3d1395b`) après le correctif Semgrep de la PR #137, campagne Maestro sur l'APK de la CI 10 parcours sur 10. Contrôle bloquant du porteur fait (décision du 2026-11-29) : un PDF produit par l'appli sur l'émulateur, réimprimé par Impression > Enregistrer en PDF, a été ouvert sur l'ordinateur et jugé correct ; l'ouverture d'un CSV et l'orientation des pages du PDF sont reportées au prétest sur l'A55, **non bloquant**, comme le reste du prétest. Critère de sortie en face de ce qui est vérifié :

| Critère de sortie | Vérifié | Reste à vérifier sur l'A55 (prétest) |
| --- | --- | --- |
| Import d'un CSV fictif Excel (UTF-8 et Windows-1252) | Campagne Maestro sur l'émulateur, APK de la CI (`import-csv` : UTF-8 avec BOM puis Windows-1252, mêmes membres et mêmes accents) | CSV d'Excel venu de Drive et de Gmail ; CSV réenregistré par Excel (« CSV UTF-8 », puis « CSV (séparateur : point-virgule) ») et importé |
| CSV ouvert sur l'ordinateur | Campagne sur l'émulateur jusqu'à la feuille de partage (`export-csv`) ; contenu et SEC-07 vérifiés par les tests | CSV envoyé à soi-même et ouvert dans Excel ou LibreOffice (aucune cible locale sur l'émulateur sans compte) |
| PDF ouvert sur l'ordinateur | PDF de l'émulateur, réimprimé en A4 portrait, ouvert et jugé correct par le porteur ; `adb logcat` sans tentative de connexion pendant la création ; campagne `rapport-pdf` jusqu'à la feuille de partage | Orientation des pages (synthèse en portrait, grille en paysage) sur le fichier d'origine ; partage par Gmail, Drive et WhatsApp ; plafond du rapport (NF-08) |

**Jalon 2 fait (2026-11-28)** : PR #88 fusionnée dans `main` en squash (`40d70bb`), CI toute verte sur le dernier commit, campagne Maestro sur l'APK de la CI 7 parcours sur 7. **Fusionné sans le prétest sur l'A55**, sur décision du porteur du 2026-11-28 : le prétest reste à faire, et tout défaut trouvé devient un ticket corrigé au jalon 3, classé selon le §5. Critère de sortie en face de ce qui est vérifié :

| Critère de sortie | Vérifié | Reste à vérifier sur l'A55 (prétest) |
| --- | --- | --- |
| Alerte levée puis traitée | Campagne Maestro sur l'émulateur, APK de la CI (`alerte-traitee` : alerte levée, traitée, revenue après une absence de plus ; retour Android) | Écran d'alerte sur le téléphone : focus, retour Android |
| Taux exacts sur un jeu fictif vérifié à la main | Tests sur `node:sqlite` et campagne sur l'émulateur (`statistiques` : 87 %, 88 %, 78 %, 64 %, tableau du 023) | Requêtes des statistiques par expo-sqlite sur le téléphone ; NF-08 jugé à l'œil sur la sauvegarde de volume (indicatif sur l'émulateur : accueil 1,07 s, Stats 2,95 s) |
| Relance reçue sur le téléphone, sans nom de membre | Réglage et dialogue de permission pilotés sur l'émulateur (`relance-reglage` : pas maintenant, autoriser, refuser) | Relance reçue à l'heure, écran verrouillé sans nom de membre, appui vers l'appel, après redémarrage, en mode avion (liste de recette de `ETAT.md`) |

## 3. Calendrier estimé

| Semaine | Jalon |
| --- | --- |
| 30 nov. – 6 déc. 2026 | 0 |
| 7 – 20 déc. | 1 |
| 21 déc. – 3 janv. 2027 (vacances : rythme réduit) | 2 |
| 4 – 10 janv. | 3 |
| 11 – 17 janv. | 4 |
| 18 – 22 janv. | 5 |
| 23 – 31 janv. | 6 : publication Android |
| Février | 7 : iOS, dès qu'un iPhone est disponible |

**Ce calendrier n'a pas la marge de 30 %** recommandée : avec elle, la publication Android tomberait vers la mi-février. Arbitrage de fin de jalon 3 (décision du porteur du 2026-11-29) : les jalons 4 et 5 **restent en version 1.0** ; le jalon 3 fini le 29 nov. au lieu du 4 au 10 janv. donne environ 5 semaines d'avance, qui couvrent la marge manquante. À revoir à la fin du jalon 4 si un retard apparaît. Fin du jalon 4 (2026-12-02) : aucun retard, le jalon 4 est fini le 2 déc. au lieu du 11 au 17 janv. (environ 6 semaines d'avance) ; le jalon 5 passe de 1 à 5 tickets (8 h), puis à 9 tickets (14 h) au découpage du 2026-12-02, puis à 12 tickets (19 h) à l'intégration du lot J5-2, à 14 tickets (22 h) aux découpages du lot J5-3, à 15 tickets (24 h) à son intégration, à 17 tickets (27 h) à l'intégration du lot J5-4, et à 18 tickets (29 h) à celle du lot J5-5, ce qui tient dans cette avance.

## 4. Piste du porteur

Démarches hors code, à lancer tôt à cause des délais.

| Action | Pour quel jalon | Avant le |
| --- | --- | --- |
| Lancer Claude Code depuis `kila-appel/` pour que les garde-fous de `.claude/settings.json` s'appliquent | 0 | Prochaine session |
| Installer Node 22 (déjà là), Android Studio ou les outils de plateforme Android, et Maestro sur le poste | 0, 1 | 6 déc. |
| Choisir le nom de paquet (Android et iOS) | 0 | 6 déc. |
| Créer la clé de signature Android (upload key) et la poser en secret GitHub ; activer la signature par Google Play | 6 | 15 janv. |
| Activer GitHub Pages sur le dépôt | 6 | 15 janv. |
| Déclarer Jita Vision commerçant (DSA) sur Play Console et App Store Connect | 6, 7 | 31 janv. (date limite Google : 1er févr. 2027) |
| Créer la fiche Play (nouvelle appli), public 16+ | 6 | 20 janv. |
| Certificats et profils iOS dans le compte Apple de Jita Vision, posés en secrets GitHub | 7 | Février |
| Trouver un iPhone pour le test iOS | 7 | Février |

## 5. Recette et lancement

- **Prétest de fin de jalon** : le porteur déroule le critère de sortie sur son téléphone Android (et la tablette pour la mise en page) ; chaque défaut devient un ticket, classé :
  - **bloquant** (perte ou fuite de données, plantage, appel impossible) : corrigé avant de fermer le jalon ;
  - **majeur** (fonction fausse ou inutilisable) : corrigé dans le jalon ou le suivant ;
  - **mineur** (aspect, texte) : planifié.
- **Bêta** : le porteur seul, sur la piste de test interne de Play, pendant au moins une semaine de vrais appels avant la production.
- **Critères de publication Android** : aucun défaut bloquant ou majeur ouvert ; critères de réussite du cadrage vérifiés (sauf iOS) ; audit adverse consigné dans `AUDIT.md` ; permissions du binaire conformes (SEC-02).
- **Lancement progressif** : déploiement Play par paliers (par exemple 20 %, puis 100 %) ; retour arrière = arrêt du déploiement et nouvelle version corrective (une version publiée ne se retire pas des appareils).

## 6. Réévaluation

À la fin de chaque jalon : heures réellement passées, calendrier recalculé, décision du porteur si la date est menacée. Noté dans `ETAT.md`.

- 2026-11-28 (fin du jalon 2) : jalon 2 fait le 28 nov., prévu sur la période du 21 déc. au 3 janv. ; heures réellement passées par le porteur **non mesurées** (18 h prévues) ; calendrier non recalculé faute de mesure, avance de plusieurs semaines sur le §3 ; prétest sur l'A55 reporté (décision du porteur du 2026-11-28). Décisions automatiques du jalon 2 : 204, dont 11 changées après contradiction, 0 contestée maintenue, **0 annulée** par le porteur ; 2 annulées depuis le début du projet (015b).

- 2026-11-29 (fin du jalon 3) : jalon 3 fait le 29 nov., prévu du 4 au 10 janv. : environ 5 semaines d'avance ; heures réellement passées par le porteur **non mesurées** (6 h prévues) ; calendrier non recalculé faute de mesure ; jalons 4 et 5 gardés en version 1.0 (décision du porteur du 2026-11-29, §3) ; prétest sur l'A55 des jalons 2 et 3 à faire, non bloquant. Décisions du jalon 3 : 511 lignes de `docs/DECISIONS.md`, dont 121 décidées par le porteur ; 47 changées après contradiction, 0 contestée maintenue, **0 annulée** par le porteur ; 2 annulées depuis le début du projet (015b).

- 2026-12-02 (fin du jalon 4) : jalon 4 fait le 2 déc., prévu du 11 au 17 janv. : environ 6 semaines d'avance ; heures réellement passées par le porteur **non mesurées** (24 h prévues) ; calendrier non recalculé faute de mesure ; jalon 5 recalé à 5 tickets et 8 h (065 à 068, plus les défauts du prétest à venir) ; prétest sur l'A55 des jalons 2, 3 et 4 à faire, non bloquant. Décisions du jalon 4 : 617 lignes de `docs/DECISIONS.md`, dont 100 décidées par le porteur ; 27 changées après contradiction, 46 changées après revue, 2 contestées maintenues (054a, 058b), **0 annulée** par le porteur, 1 remplacée par le porteur (Q17, choix sans recommandation de la file) ; 2 annulées depuis le début du projet (015b).

## Décisions du porteur

- 2026-12-02 (lot J5-6) : 076 : libellés d'onglet à la pleine largeur de leur onglet, une ligne, jamais sous 12 pt ; pas de débord vers l'écran pour « Accueil » et « Paramètres » ; « Nouvel appel » avec le même débord, sans limite de lignes ; nom d'une pastille de la frise qui déborde à droite seulement ; jalon 5 à 18 tickets sur 18.
- 2026-12-02 (lot J5-5) : 075 classé en zone sensible légère, plan validé, relu et fusionné ; 074 : boutons empilés sur un écran étroit, « Annuler » d'abord, carte « Appel en cours » en deux moitiés empilées sur un écran étroit, « Reprendre l'appel » sur deux lignes entre ses mots accepté (332 à 441 dp) ; onglet « Historique » coupé à 320 dp et « Benjamin / s » dans une pastille de la frise corrigés au jalon 5 (ticket 076) ; jalon 5 à 17 tickets sur 18.
- 2026-12-02 (intégration du lot J5-4) : le défaut NF-05 « Annule / r » (bouton « Annuler » de la carte « Maintenant » à 320 dp) est corrigé au jalon 5 (ticket 074) ; l'ordre des groupes de la relance et de la liste des créneaux est corrigé dans le même lot (ticket 075) ; jalon 5 à 15 tickets sur 17.
- 2026-12-02 (relecture du lot J5-3) : 066d relu et fusionné dans le groupe ; lecture complète du brouillon par `useDraft()` derrière `useDraftInProgress` acceptée, au niveau du 057b ; jalon 5 à 13 tickets sur 15.
- 2026-12-02 (relectures du lot J5-1) : 067 et 069 relus et fusionnés dans le groupe ; podium : un membre passé dans un autre groupe reste classé sur ses séances dans ce groupe, un membre à 0 % peut monter sur une marche (EX-37, aucun seuil) ; jalon 5 à 3 tickets sur 9.
- 2026-12-02 (plan du 066d) : lecture du brouillon par un nouveau hook en lecture seule ; tests EX-14 du brouillon déplacés dans `staticChecksDraft.test.ts` avec une contre-épreuve durable ; 066d découpé en 066d (annuler, rétablir, zone sensible) et 066e (appel bloqué, préparation, carte sans groupe) ; carte sans groupe : « Cet appel ne peut plus être repris, seulement abandonné. ».
- 2026-12-02 (séance de lancement du lot J5-3) : 066c découpé en 066c (noms du brouillon) et 066d (texte « ne peut plus être enregistré » pour annuler, rétablir et l'appel bloqué) ; 066d par la liste du contrôle EX-14 élargie (annuler, rétablir), sans toucher de dépôt (zone sensible, plan à valider au lancement du 066d) ; 072, 072b et 072c gardés au jalon 5.
- 2026-12-02 (séance de découpage du jalon 5) : recommandation retenue partout ; podium : archivés exclus (Q1), rangs qui se suivent (Q2), aucun seuil (Q4), ABS-08 sans changement de la politique ni des stores (Q6), 3 noms puis « + N » (Q7), 3 marches toujours (Q8), section absente sans membre classé (Q9), mention des ex æquo seulement s'il y en a (Q10) ; plans de zone sensible du 067 et du 069 validés ; 065 sans code d'erreur nouveau, deux textes ; 066 : portée « liste de Q17 + accueil », découpé en 066a, 066b, 066c ; 067 : code `DRAFT_OUTSIDE_SEASON` ; jalon 5 à 9 tickets, 14 h ; total jusqu'au jalon 6 : 100 tickets et environ 97 h.

- 2026-12-02 (fin du jalon 4) : jalon 4 fusionné dans `main` (PR #182) ; questions de la file répondues : Q11 à Q15, 059 et 055 confirmées ; Q16 texte propre (065), Q17 nom du créneau d'abord (066), Q18 refus du changement des dates d'une saison sous l'appel en cours (067) ; test NF-08 de l'import : 2 s sur le poste, 6 s en CI (068) ; jalon 5 à 5 tickets, 8 h ; total jusqu'au jalon 6 : 96 tickets et environ 91 h.

- 2026-12-01 (lot J4-11) : la campagne Maestro verte sur l'APK de la CI de la PR du jalon suffit à la fusion du jalon 4 dans `main` ; prétest sur l'A55 non bloquant, ses défauts deviennent des tickets du jalon 5 ; jalon 4 à 31 tickets sur 31.
- 2026-12-01 (séance de lancement du lot J4-10) : 062 placé au jalon 4, avant le 061 ; deux entrées pour annuler une séance à venir (bouton « Annuler la séance » de la préparation, appui long sur la pastille de la frise, sans indice visuel) ; EX-38 précisée au PRD ; 062 découpé en 062 et 062b (décision automatique, lot J4-10) : jalon 4 à 31 tickets, total jusqu'au jalon 6 : 92 tickets ; heures inchangées.
- 2026-12-01 (séance du lot J4-9) : lot 057b, 060 ; chevron retiré des lignes d'appel manquant (historique et accueil) ; pastilles de la frise datées « Mer. 26 », rangées par date et heure ; annuler une séance d'un jour à venir hors du 060, ticket à suivre (fiche 062, jalon à placer) ; jalon 4 inchangé à 29 tickets, total jusqu'au jalon 6 : 90 tickets ; heures inchangées.
- 2026-12-01 (séance de lancement et cours du lot J4-8) : lot 054b5, 055b, 057 ; 054b5 réduit à la conversion du jour, renommage `GROUPS_MAX` reporté ; `useRollCallStatuses.ts` (055b) puis `historique.tsx` (057b) ajoutés à la liste du contrôle EX-14 ; après « Rétablir la séance », retour à l'écran précédent sans message (écart de maquette) ; à l'intégration, 057b découpé du 057 (décision automatique) : jalon 4 à 29 tickets, total jusqu'au jalon 6 : 90 tickets ; heures inchangées.
- 2026-12-01 (séance de lancement et relecture du lot J4-7) : lot 054b2, 055, 056 ; plan du 054b2 validé en un seul ticket, mise en commun étendue à la lecture de l'état de séance du brouillon, fusion acceptée à la relecture ; écran de préparation avec lieu, « N groupes », sections et recherche ; 056 : variante « choix », « Mer. », « Annuler » caché sur la ligne de l'appel en cours ; à l'intégration, 055b et 054b5 ajoutés (décisions automatiques) : jalon 4 à 28 tickets, total jusqu'au jalon 6 : 89 tickets ; heures inchangées.
- 2026-11-30 (séance de lancement et relectures du lot J4-6) : lot 052c2, 054b, 052d, puis 054b3 et 054b4 ; 054b découpé en 054b, 054b2 (lot suivant) et 054b3 ; 054b4 sorti du 054b3 à sa relecture ; 055 requis avant la PR du jalon vers `main` : jalon 4 à 26 tickets, total jusqu'au jalon 6 : 87 tickets ; heures inchangées.
- 2026-11-30 (séance de lancement du lot J4-5) : lot 054c, 058b, 052c ; 054c gardé en un seul ticket de 16 fichiers ; refus `SLOT_DATES_OUTSIDE_SEASON` (PRD EX-01) ; 052c2 découpé du 052c à l'intégration (décision automatique, à relire) : jalon 4 à 23 tickets, total jusqu'au jalon 6 : 84 tickets ; heures inchangées.
- 2026-11-30 (séance de lancement du lot J4-4) : 052b découpé en 052b1 et 052b2, 058 en 058a et 058b ; 052b2 ajouté au lot J4-4 ; jalon 4 à 22 tickets au lieu de 20, total jusqu'au jalon 6 : 83 tickets ; heures inchangées (décision automatique de l'intégration, à relire).
- 2026-11-30 (séance de lancement du lot J4-3) : 052 découpé en 052a, 052b, 052c, 052d et 054 en 054a, 054c, 054b, dans cet ordre ; jalon 4 à 20 tickets au lieu de 15, total jusqu'au jalon 6 : 81 tickets ; heures inchangées (décision automatique de l'intégration, à relire).
- 2026-11-30 (séance de découpage du jalon 4) : découpage validé, 14 tickets (048 à 061) au lieu de 4 (Q10) ; le 049 (17 fichiers) coupé en 049 (plusieurs groupes) et 049b (ponctuels), décision automatique : 15 tickets ; frise F-12 avancée du jalon 5 au jalon 4 (Q1), le jalon 5 ne garde que F-14 ; heures du porteur recalées comme au jalon 2 (1,6 h par ticket) : jalon 4, 24 h au lieu de 7 (environ 22 h annoncées pour 14 tickets) ; jalon 5, 2 h au lieu de 3 ; total jusqu'au jalon 6 : 76 tickets et environ 85 h.
- 2026-11-29 (fin du jalon 3) : contrôle « CSV et PDF ouverts sur l'ordinateur » accepté avec le PDF de l'émulateur réimprimé ; CSV ouvert sur l'ordinateur et orientation du PDF reportés au prétest sur l'A55, non bloquant ; jalon 3 fusionné dans `main` (PR #136) ; jalons 4 et 5 gardés en version 1.0, à revoir à la fin du jalon 4.
- 2026-11-29 (lot J3-9, 044d) : ticket 044h créé (aperçu de l'import hors du 044d, Q4 ; contrôles locaux des écrans saison et contact ajoutés, en attente du porteur) ; jalon 3 : 27 tickets au lieu de 26, total jusqu'au jalon 6 : 66 tickets ; heures du porteur inchangées (6 h pour le jalon 3).
- 2026-11-28 (séance de lancement du lot J3-6) : découpages validés par le porteur : 043c en 043c (jeux fictifs, libellé des alertes) et 043d (règle stricte de `backupRows.ts`, après le 043c et le 044c) ; 044c en 044c (saison, créneau, contact) et 044e (aperçu de l'import et SEC-07 de `csvWrite.ts`) ; 044d dépend aussi du 044e ; jalon 3 : 24 tickets au lieu de 22, total jusqu'au jalon 6 : 63 tickets ; heures du porteur inchangées (6 h pour le jalon 3).
- 2026-11-28 (intégration du lot J3-5) : tickets 043c (règle stricte de `group_count` et jeux fictifs, après le 043b) et 044d (nom sans caractère visible, doublons invisibles à l'import, autres invisibles refusés par défaut, après le 044c) ajoutés ; jalon 3 : 22 tickets au lieu de 20, total jusqu'au jalon 6 : 61 tickets ; heures du porteur inchangées (6 h pour le jalon 3).
- 2026-11-28 (séance de lancement du lot J3-5) : découpages validés par le porteur, plus de 10 fichiers en zone sensible : 040 en 040a (adaptateur et nettoyage) et 040b (cycle du rapport) ; 043 en 043 (schéma, écriture, sauvegarde) et 043b (règle RM-03) ; 044b en 044b (liste SEC-06 élargie) et 044c (saison, créneau, contact, après le 043) ; jalon 3 : 20 tickets au lieu de 17, total jusqu'au jalon 6 : 59 tickets ; heures du porteur inchangées (6 h pour le jalon 3).
- 2026-11-28 (séance de lancement du lot J3-4) : ticket 044b créé (saison, créneau, libellé de contact : même règle SEC-06 que les noms de groupe du 044) ; jalon 3 : 17 tickets au lieu de 16, total jusqu'au jalon 6 : 56 tickets ; heures du porteur inchangées (6 h pour le jalon 3).
- 2026-11-28 (fin du jalon 2) : jalon 2 fusionné dans `main` (PR #88) sans le prétest sur l'A55 ; le prétest reste à faire, tout défaut trouvé devient un ticket corrigé au jalon 3 (classement du §5).
- 2026-11-27 (séance de lancement du lot J2-4) : ticket 028b découpé en 028b (programmation) et 028c (appui sur la notification, Tout effacer, restauration), plus de 10 fichiers en zone sensible ; jalon 2 : 13 tickets au lieu de 12, total jusqu'au jalon 6 : 43 tickets ; heures du porteur inchangées (18 h pour le jalon 2).
- 2026-11-27 (séance de lancement du lot J2-3) : ticket 028 découpé en 028a (adaptateur et garde-fous) et 028b (reprogrammation, appui sur la notification, Tout effacer) ; jalon 2 : 12 tickets au lieu de 11, total jusqu'au jalon 6 : 42 tickets ; heures du porteur inchangées (18 h pour le jalon 2), le 028b reprenant une partie du travail prévu au 028.
- 2026-11-27 (séance de découpage du jalon 2) : découpage accepté, 11 tickets (020 à 030) au lieu de 5, chacun sous 10 fichiers ; heures du porteur recalées en proportion de l'estimation du plan (8 h pour 5 tickets, soit 1,6 h par ticket : 11 × 1,6 = 17,6, arrondi à 18 h) ; total jusqu'au jalon 6 : 41 tickets et environ 69 h (59 + 10).
- 2026-11-26 (fin du jalon 0) : jalon 0 terminé le 26 nov. au lieu du 6 déc., en moins de 2 h de porteur pour 6 h prévues ; estimation de 1,5 h par ticket **gardée** (jalon d'outillage, peu représentatif), l'avance d'une semaine devient de la marge ; recalage à la fin du jalon 1.
- 2026-11-26 : ordre des jalons gardé (4 et 5 premiers candidats au report) ; estimation de 1,5 h par ticket, recalée au jalon 0 ; bêta d'une semaine par le porteur seul.
