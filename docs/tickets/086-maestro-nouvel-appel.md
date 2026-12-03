# 086 — Parcours Maestro du Nouvel appel par créneau ponctuel

Statut : fusionné dans le groupe (PR #232) · Jalon : 5b · Zone sensible : non (parcours de test ; une ligne de code de l'appli, `testID` de l'onglet « Nouvel appel », ajoutée au ticket) · Trivial : non

Dépend de : 085 · Fichiers touchés (plus `src/ui/TabBar.tsx` et `src/appTests/home.test.tsx`, ajoutés au ticket) : `.maestro/appel-20-membres.yaml` (mesure NF-01), `.maestro/alerte-traitee.yaml`, `.maestro/brouillon-fermeture-forcee.yaml`, éventuellement `src/__fixtures__/e2eBackup.ts` (281 lignes) ou `scripts/e2e.sh` si un parcours a besoin d'une donnée de départ, cette fiche — 4 à 5 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-4, avec le 089 et le 090.

## Contexte

Trois parcours passent par l'ancien écran « Nouvel appel » (groupe, puis date ; vérifié) :

- `appel-20-membres.yaml` : « Nouvel appel » (l. 8), « Groupe E2E » (l. 16), puis l'appel chronométré (NF-01, l. 42) ; le chronomètre part de la liste des groupes (fiche 016) ;
- `brouillon-fermeture-forcee.yaml` : « Nouvel appel » (l. 6), « Groupe E2E » (l. 10) ;
- `alerte-traitee.yaml` : « Nouvel appel » (l. 42), « Minimes jeudi » (l. 46).

Après le 085, l'écran demande un début, une durée et des groupes, puis crée un créneau ponctuel : ces trois parcours doivent remplir le formulaire.

## À lire

- Fiches 016, 061, 071, 085 ; `scripts/e2e.sh`, `.maestro/config.yaml`, les trois parcours
- Fiche 090 (même lot) : libellé « Durée (minutes) », saisie « 90 »

## Ce qui change

- Les trois parcours remplissent le nouveau formulaire (groupes, début, durée), puis font leur appel comme avant.
- Sélecteurs qui marchent **avant et après le 090** (lancé en parallèle) : la durée tapée « 90 » (lue par l'ancien analyseur comme par le nouveau), le champ trouvé par une expression qui couvre « Durée » et « Durée (minutes) » ; le début tapé en « HH:MM » complet.
- NF-01 : le point de départ du chronomètre est revu (ouverture du formulaire, ou liste des groupes comme avant) et noté ; le seuil ne change pas.
- Le début saisi est toujours avant l'heure de l'appareil (refus du début futur, 085), y compris peu après minuit : la valeur est calculée ou le parcours est limité à une fenêtre horaire, comme le tag `calendrier`.

## Critères d'acceptation

- [ ] Les trois parcours sont verts sur l'émulateur seul (`ANDROID_SERIAL=emulator-5554`, 411x914, densité 160, `font_scale` 1.0).
- [ ] La mesure NF-01 reste dans le parcours, avec son point de départ noté (NF-01).
- [ ] Les autres parcours de la campagne ne sont pas touchés ; aucune sauvegarde ni jeu de données nouveau, sauf si `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).
- [ ] Aucun parcours sur le téléphone réel.

## Tests attendus

- `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh` limité aux trois parcours, puis la campagne complète si le temps le permet (sinon au 077).
- `./scripts/test.sh` vert.

## Hors périmètre

- `stage-plusieurs-groupes.yaml` (durée tapée « 90 » : 090).
- La campagne complète de fin de jalon (077).

## Questions prévues

- Point de départ du chronomètre NF-01 : décision automatique notée (le cadrage dit « de l'ouverture à l'enregistrement » ; la fiche 016 avait noté l'écart).
- Heure de début à saisir près de minuit : fenêtre horaire ou calcul, décision automatique.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Parcours Maestro qui passent par le Nouvel appel repris dans un ticket à part | — | Ticket 086, après le 085 | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Point de départ du chronomètre NF-01 | formulaire affiché, juste avant l'appui sur le groupe ; appui sur l'onglet ; liste des groupes (n'existe plus) | Formulaire affiché, juste avant l'appui sur le groupe ; « Faire l'appel » est compté en plus | Même point qu'avant le 085 (fiche 016 : le groupe choisi, la date du jour) ; la mesure garde tous les appuis de l'appel, plus celui qui crée le créneau ; seuil inchangé (30 s) | à relire |
| Heure de début près de minuit, et saisie du 090 | taper une heure calculée ; limiter à une fenêtre horaire (tag) ; garder le début et la durée préremplis | Début (heure actuelle) et durée (90) préremplis gardés, aucune saisie | Le début prérempli n'est jamais futur, à toute heure ; rien ne dépend du nouvel analyseur du 090 ; le parcours reste lancé à toute heure | à relire |
| Viser l'onglet « Nouvel appel » sans ambiguïté avec le bouton de la carte du 081b | `childOf` de la barre « Navigation » ; `rightOf`/`leftOf` ; identifiant sur l'onglet | Identifiant `tab-new-roll-call` sur l'onglet (`src/ui/TabBar.tsx`, test dans `home.test.tsx`), un sous-parcours `sous-parcours/nouvel-appel.yaml` commun aux trois | `childOf` essayé : la barre est aplatie par Android (aucun enfant dans la hiérarchie) ; les filtres de position couvriraient le bouton pleine largeur de la carte ; un identifiant ne change ni l'écran ni le lecteur d'écran | contestée, maintenue : l'essai d'avant ne contenait pas le 081b, un texte ambigu laisse Maestro choisir, et l'identifiant est sans effet visible (précédents : `stats-rate`, `history-row`) |
| Vérifier que le groupe est coché avant « Faire l'appel » | sans ; `checked: true` | `checked: true` dans `alerte-traitee` et `brouillon-fermeture-forcee`, pas dans la mesure NF-01 | Assertion de plus sans fausser NF-01 ; dans NF-01, l'appel qui s'ouvre sur le bon groupe le prouve déjà | à relire |
| Fichiers touchés hors de la liste prévue | — | `src/ui/TabBar.tsx` (identifiant de l'onglet) et `src/appTests/home.test.tsx` (son test), en plus du sous-parcours `nouvel-appel.yaml` | Conséquence de la décision sur l'onglet ; 7 fichiers en tout | à relire |
| Boutons désactivés au moment de l'appui (revue du 086) | appui direct ; `enabled: true` | `enabled: true` sur l'onglet et sur « Faire l'appel », et le sous-parcours attend « Faire l'appel » actif (groupes chargés, brouillon lu) avant le départ du chronomètre NF-01 | Un appui sur un bouton encore désactivé est perdu sans erreur | à relire |
| « Appel déjà fait ce jour-là » dans `alerte-traitee` le jour où la saison commence (préexistant) | ignorer ; `runFlow when visible` | « Faire un autre appel » touché si l'avertissement est visible | Les séances de la sauvegarde sont ramenées au début de la saison (`startInSeason`) | à relire |

## Questions pour le porteur

- Information (NF-01, revue du 086) : la mesure ne porte plus que sur le chemin du Nouvel appel (formulaire affiché jusqu'à « Appel enregistré », point de départ du 016 gardé) ; l'appel par la carte de la séance proposée n'est pas chronométré. Options : (a) garder (recommandé) ; (b) ajouter une mesure du chemin par la carte au 077.

## À reporter

- CHANGELOG : rien, aucun changement visible.
- Architecture : rien (un identifiant de test sur l'onglet « Nouvel appel », `tab-new-roll-call`).
- 090 : aucun des trois parcours ne tape d'heure ni de durée (valeurs préremplies gardées) ; rien à reprendre.
- 081b : les parcours visent l'onglet par `id: 'tab-new-roll-call'`, pas par son texte ; un autre parcours qui touche « Nouvel appel » par son texte sur un accueil sans séance deviendra ambigu après le 081b (aucun dans la campagne actuelle, vérifié par `grep`).

## Résultats

Émulateur seul (`emulator-5554`, 411x914, densité 160, `font_scale` 1.0), APK de version de la branche, installé par `adb install -r` (sans désinstallation), le 2026-12-03 :

- Avant (parcours d'origine) : 3/3 en échec, tous à l'ouverture de l'appel : `appel-20-membres` et `brouillon-fermeture-forcee` (« Membre 01, Présent » absent), `alerte-traitee` (« Rémi Exemple, Présent » absent) : toucher le groupe le coche.
- Premier essai (`childOf: 'Navigation'`) : 3/3 en échec, onglet introuvable (barre aplatie dans la hiérarchie Android).
- Après (identifiant de l'onglet) : 3/3 verts, `appel-20-membres` (6 min 10 s), `alerte-traitee` (51 s), `brouillon-fermeture-forcee` (5 min 40 s).
- NF-01 sur l'émulateur : 22,9 s, du formulaire affiché à « Appel enregistré » (seuil 30 s, garde-fou ; NF-01 se mesure sur le téléphone).
- `./scripts/test.sh` vert (4 696 tests). Campagne complète non relancée (077).

Corrections de la revue (branche fusionnée avec `groupe/jalon-5b-corrections`, donc avec le 081b ; APK reconstruit, `adb install -r`), le 2026-12-03 :

- Premier tour : `alerte-traitee` et `brouillon-fermeture-forcee` verts ; `appel-20-membres` en échec sur NF-01 à 30,6 s, hôte chargé (charge moyenne sur 15 min : 13,2) : tous les appuis ralentis, membres compris (4,1 s au lieu de 2,1 à 2,4 s).
- Rejoué seul, hôte moins chargé (2,6 au départ) : `appel-20-membres` vert, NF-01 à 23,3 s.
- `./scripts/test.sh` vert (4 714 tests).
- Constat : sur l'émulateur, la marge de NF-01 (environ 7 s) ne tient pas quand l'hôte est chargé ; à garder en tête pour la campagne du 077.
