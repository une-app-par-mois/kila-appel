# 071 — Campagne Maestro du jalon 5

Statut : fusionné dans le groupe (PR #206) · Jalon : 5 · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : tous les tickets du jalon 5 (065, 066a, 066b, 066c, 067 à 070, et les tickets des défauts du prétest sur l'A55 placés au jalon 5) · Fichiers touchés : `.maestro/statistiques.yaml` (podium de Poussins), `.maestro/stage-plusieurs-groupes.yaml`, `.maestro/seance-annulee.yaml` et `.maestro/seance-preparee.yaml` (noms des séances après le 066, textes après le 065, si leurs assertions changent), cette fiche — 2 à 5 fichiers

Découpé le 2026-12-02 (séance de découpage du jalon 5). Lot prévu : J5-3, le dernier du jalon, après la fusion du 066c.

## Contexte

Parcours de bout en bout de fin de jalon (`docs/CONVENTIONS.md` §5.2), sur l'émulateur puis l'APK de la CI de la PR du jalon, comme les 016, 030, 042 et 061. Critère de sortie (`docs/PLAN.md` §2) : « podium conforme à la maquette ». Le jeu fictif des statistiques (`statsSeed`, sauvegarde `kila-e2e-statistiques.db`) suffit : son groupe Poussins a deux membres ex æquo à 100 %.

## À lire

- Tickets 030, 042 et 061 (émulateur seul, sauvegardes fictives générées au lancement et jamais versionnées, `--appareil-reel`, fenêtres des tags `statistiques` et `calendrier`) ; `scripts/e2e.sh`, `.maestro/`
- Fiches 065, 066a à 066c, 067 à 070 ; `src/__fixtures__/statsSeed.ts` (tableau des statuts de Poussins)

## Ce qui change

- `statistiques.yaml` : après « Poussins, 88 % », la section « Podium » : rang 1 « Léa M. · Zoé B. » à 100 %, rang 2 « Hugo M. » à 64 % ; 3e marche vide (Q8). Jules Lefebvre, archivé (92 %), n'est pas sur le podium (Q1) ; Emma Durand, que des excusés, n'est pas classée. « Ex æquo au même rang. » visible (Q10). Annonces du lecteur d'écran vérifiées par leur texte.
- Parcours du jalon 4 retouchés là où le 065 ou le 066 change un texte qu'ils attendent. Après le 066 (Q17 du jalon 4 : nom du créneau d'abord), le stage du jeu du calendrier, nommé « Stage », ne s'appelle plus « Benjamins et Poussins » : `seance-annulee.yaml` l. 74 à 102 (historique, « Annuler », « Annulée ») ; `stage-plusieurs-groupes.yaml` l. 90 et 100 (liste des créneaux, pastille de la frise) selon le rendu retenu au 066. Le 066a (historique, frise) ou le 066b (appels manquants) peuvent aussi retoucher ces parcours eux-mêmes : à voir à leur séance de lancement.
- Les parcours des jalons 1 à 4 restent verts (13 parcours).

## Critères d'acceptation

- [ ] Podium vérifié sur l'émulateur, puis sur l'APK de la CI de la PR du jalon (SHA-256 identique au journal de la CI, audit SEC-02).
- [ ] Les 13 parcours des jalons 1 à 4 restent verts.
- [ ] Pas de sauvegarde ni de jeu nouveau si `statsSeed` suffit ; sinon `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).

## Tests attendus

- La campagne elle-même : `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh`.
- **À la main sur l'A55** (prétest du porteur, non automatisable) : podium conforme à la maquette ; grande taille de texte ; TalkBack (ordre 1, 2, 3, noms complets) ; tablette (NF-05).

## Hors périmètre

- Parcours iOS (jalon 7).
- Contrôles de mise en page (hauteurs, centrage) : ni Jest ni Maestro ne les mesurent ; prétest.

## Questions prévues

- Aucune réservée : mêmes réponses du porteur que les 016, 030, 042 et 061 (émulateur, sauvegarde fictive générée, A55 « non vérifié » s'il n'est pas disponible).
- Séance de découpage du jalon 5 (2026-12-02) : classement attendu fixé par les réponses du porteur au 069 et au 070 (Q1, Q2, Q8, Q10).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Où vérifier le podium | Parcours à part ; `statistiques.yaml` | `statistiques.yaml` (même jeu `statsSeed`, même fenêtre du tag) | Pas de jeu ni de fichier de plus | à relire |
| Attendu du podium, périmé depuis le 070 (« Léa M. · Zoé B. » sur une ligne) | Garder l'attendu de la fiche ; suivre le rendu du 070 | Rendu du 070 : rang « 1 », « Léa M. » et « Zoé B. » séparés, 100 % dans la marche 1 (`podium-step-1`) ; rang « 2 », « Hugo M. » et 64 % dans la marche 2 ; marche 3 présente et sans texte (Q8) ; ordre visuel 2, 1, 3 (`leftOf`, `rightOf`) ; annonce unique du bloc `podium` vérifiée en entier, « Ex æquo au même rang. » visible, ni « Jules L. » ni « Emma D. » | Consigne de l'IA principale ; le 070 est fusionné et validé | à relire |
| Ligne de l'appel manquant hors de l'écran à la fin de `seance-annulee` (1re campagne) | Défiler jusqu'au titre « Appels manquants » ; défiler jusqu'à la ligne `missing-call` | La ligne, puis le titre, puis « Stage » dans la ligne même : son libellé « Stage, … · 10:00 » et celui de son bouton « Annuler, Stage, … · 10:00 » (`childOf: missing-call` ne trouve rien : `missing-call` n'est pas le parent de la ligne pressable dans la hiérarchie d'Android) | Sur l'écran de 320 dp de l'émulateur, le titre rogné en bas comptait déjà pour visible ; défaut du parcours, pas de l'appli | changée après revue (« Stage » sous le titre ne visait pas la ligne) |
| Stage du jeu du calendrier, nommé « Stage » | Garder « Benjamins et Poussins » ; « Stage » | « Stage » partout où le parcours attendait les groupes joints (Historique, « Annuler », « Annulée », « Que s'est-il passé ? », pastille de la frise) ; la liste des créneaux garde « dates · groupes ». Les deux groupes restent vérifiés : sections de l'appel commun, et détail de la séance dans l'Historique (membres des deux groupes : Alix Exemple, Sam Fictif, Lou Modèle ; Noa Essai, Eden Témoin) | Nom du créneau d'abord (066, Q17 du jalon 4) ; « Stage » seul ne prouve plus que la séance réunit les deux groupes | changée après contradiction (vérification des deux groupes ajoutée) |

## Questions pour le porteur

Aucune.

## Résultats de la campagne (émulateur, 2026-12-02)

APK de version construit en local depuis `6dea63b` (`groupe/jalon-5-confort`, sans les retouches de `.maestro/`, qui ne sont pas dans l'APK), SHA-256 `90290e424ce1780f85ef0ebaae215dd80326684bda3763f22652179e3ca5b5da` ; `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh`, émulateur seul, API 36, jour de l'appareil 2026-12-02. L'émulateur avait une taille forcée (`wm size` 320x640, `wm density` 160 : écran de 320 dp), trouvée ainsi et laissée telle quelle.

- 1re campagne, de 15:56 à 16:22 : 12/13 verts ; `seance-annulee` en échec à sa dernière étape (ligne `missing-call` hors de l'écran, voir « Décisions »). Corrigée, puis rejouée seule : verte.
- Contre-épreuve : l'ancien `seance-annulee.yaml` (avant retouche), rejoué seul sur le même APK, échoue sur « Benjamins et Poussins · .* · 10:00 » (le stage s'appelle « Stage » depuis le 066).
- **Campagne finale, de 16:26 à 16:50 : 13/13 verts en 24 min 7 s.**

| Parcours | Résultat | Durée |
| --- | --- | --- |
| appel-20-membres | vert | 5 min 46 s |
| brouillon-fermeture-forcee | vert | 5 min 54 s |
| sauvegarde-restauration | vert | 1 min 14 s |
| alerte-traitee | vert | 56 s |
| statistiques (podium compris) | vert | 1 min 2 s |
| relance-reglage | vert | 41 s |
| volume-nf08 | vert | 33 s |
| import-csv | vert | 1 min 38 s |
| export-csv | vert | 49 s |
| rapport-pdf | vert | 51 s |
| stage-plusieurs-groupes | vert | 1 min 47 s |
| seance-preparee | vert | 1 min 24 s |
| seance-annulee | vert | 1 min 26 s |

- Appel de 20 membres : 24,3 s (temps de Maestro compris). NF-08, indicatif : accueil après un lancement à froid 1,50 s ; onglet Stats 2,51 s.
- Podium vérifié : marche 1 « Léa M. », « Zoé B. », 100 % ; marche 2 « Hugo M. », 64 % ; marche 3 sans texte ; annonce du bloc `podium` « Rang 1, Léa Michel, Zoé Blanc, 100 % ; Rang 2, Hugo Moreau, 64 % ; Ex æquo au même rang. » ; mention « Ex æquo au même rang. » visible ; ni « Jules L. » ni « Emma D. ».
- Aucun parcours instable : aucune relance sans correction.
- **Défaut d'affichage vu sur la capture de l'échec** (reporté plus bas, « À reporter ») (écran de 320 dp, taille de texte normale) : le bouton « Annuler » de la carte « Maintenant » coupe le mot sur deux lignes (« Annule » puis « r »), à côté de « Faire l'appel » (`flex` 1 et 2, `src/ui/RollCallEntry.tsx`, inchangé depuis le jalon 4). Contraire à NF-05 (aucun texte coupé). Non corrigé ici (aucun code de l'appli dans ce ticket) : à classer en ticket.

### Après la revue et le contradicteur (2026-12-02)

Branche du groupe fusionnée (073, `8a529bf`). APK de version reconstruit depuis la fusion `5f0c03a`, SHA-256 `53e49cc983caa06d80792c1f12415b7292900d712372e93451aa2b2da09c6745`.

- Podium : rangs « 1 » et « 2 » dans leurs marches, marche 3 présente avant la vérification de son vide, ordre visuel 2, 1, 3 ; accents en clair et points échappés dans `statistiques.yaml`.
- `seance-annulee` : « Stage » visé dans la ligne de l'appel manquant (libellé de la ligne et de son bouton).
- `stage-plusieurs-groupes` : détail de la séance dans l'Historique, membres des deux groupes avec leur statut.
- Contre-épreuves (copies des parcours hors du dépôt, mêmes étapes plus des assertions inversées, sur le même APK) : toutes conformes. Podium : ni « 2 » ni « Hugo M. » dans la marche 1, ni « 1 » ni « Léa M. » dans la marche 2, un texte trouvé par `.+` dans la marche 2 (le sélecteur de la marche vide sait trouver un texte), pas de `podium-step-4`, marche 2 pas à droite de la 1, marche 3 pas à gauche, « Hugo M. » pas à droite de « Léa M. », annonce aux noms inversés absente. Appel manquant : ni « Benjamins et Poussins, … · 10:00 » ni « Annuler, Benjamins et Poussins, … », ni « Poussins, … · 00:00 » alors que « Poussins » est à l'écran. Détail du stage : ni « Eden Témoin, Absent », ni « Noa Essai, Absent », ni « Sam Fictif, Présent ». Un premier essai de « Stage » par `childOf: missing-call` a échoué sur l'appli (hiérarchie), d'où le choix du libellé.
- Campagne complète : **de 17:04 à 17:28, 13/13 verts en 24 min 9 s** (APK `53e49cc9…`, émulateur seul) : appel-20-membres 5 min 44 s, brouillon-fermeture-forcee 5 min 59 s, sauvegarde-restauration 1 min 13 s, alerte-traitee 54 s, statistiques 1 min, relance-reglage 40 s, volume-nf08 34 s, import-csv 1 min 40 s, export-csv 52 s, rapport-pdf 54 s, stage-plusieurs-groupes 1 min 50 s, seance-preparee 1 min 21 s, seance-annulee 1 min 21 s. Appel de 20 membres : 24,6 s ; NF-08, indicatif : accueil 1,61 s, onglet Stats 2,62 s. Aucune relance.

- **Non vérifié** : l'APK de la CI de la PR du jalon 5 vers `main` (SHA-256 identique au journal de la CI, audit SEC-02, campagne rejouée dessus) ; **l'émulateur sans taille forcée** : il a été trouvé avec `wm size` 320x640 et `wm density` 160 (écran de 320 dp), laissé tel quel, alors que les campagnes précédentes tournaient sur 411 dp ; l'A55 (prétest du porteur : maquette, grande taille de texte, TalkBack, tablette) ; les hauteurs des marches (ni Jest ni Maestro ne les mesurent).

## À reporter

- CHANGELOG : Tests : campagne Maestro du jalon 5 (podium des statistiques, noms de séance du 066 dans les parcours du calendrier) — ticket 071.
- Architecture : rien.
- **Défaut à mettre en ticket (NF-05)** : sur un écran de 320 dp, en taille de texte normale, le bouton « Annuler » de la carte « Maintenant » coupe le mot sur deux lignes (« Annule » puis « r »), à côté de « Faire l'appel » (`flex` 1 et 2, `src/ui/RollCallEntry.tsx`, inchangé depuis le jalon 4). Vu sur la capture d'un échec de la campagne.
