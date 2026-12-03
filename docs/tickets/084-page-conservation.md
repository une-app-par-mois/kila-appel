# 084 — Paramètres, Données : page Conservation à part, « Tout effacer… » retiré de Sauvegarde

Statut : fusionné dans le groupe (PR #219) · Jalon : 5b · Zone sensible : **oui** (écrans de la purge et de l'effacement : EX-23, EX-24, ABS-05, SEC-09, SEC-11 ; **plan validé par le porteur le 2026-12-03**) · Trivial : non

Dépend de : 079 (maquette validée) · Fichiers touchés : `src/app/conservation.tsx` (nouveau, la section Conservation déplacée), `src/app/donnees.tsx` (227 lignes), `src/app/(tabs)/parametres.tsx` (136 lignes), `src/app/tout-effacer.tsx` (118 lignes, commentaire d'en-tête seulement), `src/config/libelles/effacement.ts` (libellés `eraseAll.intro` et `eraseAll.open` retirés s'ils ne servent plus), `src/appTests/purge.test.tsx` (190 lignes), `src/appTests/purgeEdges.test.tsx` (113 lignes), `src/appTests/eraseAll.test.tsx` (275 lignes), `src/appTests/eraseAllEdges.test.tsx` (98 lignes), cette fiche — 10 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-2, avec le 080 et le 083.

## Contexte

Vérifié dans le code :

- dans Paramètres, section Données, les lignes « Sauvegarde et restauration » et « Conservation » mènent toutes deux à `/donnees` (`src/app/(tabs)/parametres.tsx` l. 116-127) ; la ligne « Tout effacer » mène directement à `/tout-effacer` (l. 128) ;
- `/donnees` (`src/app/donnees.tsx`) porte, dans l'ordre : l'avertissement de la sauvegarde en clair (l. 144-151, SEC-09, ABS-06), l'export, la section Restaurer (l. 155-167), la section Conservation (`Retention`, l. 37-127 et 169-170) et la section Tout effacer avec le bouton « Tout effacer… » (l. 171-180) ;
- le verrou commun (`useFileLock`, l. 135) désactive export, restauration, purge et « Tout effacer… » pendant une opération ;
- double confirmation d'EX-23 (`src/app/tout-effacer.tsx` l. 1-7) : le bouton (ou la ligne de Paramètres) qui ouvre l'écran, puis le mot EFFACER et le bouton rouge.

Le porteur veut une page par ligne de Paramètres : « Conservation » ouvre sa propre page, et Sauvegarde ne propose plus d'effacer.

## À lire

- Maquette validée du 079 (Paramètres, Sauvegarde, Conservation)
- `src/app/donnees.tsx`, `src/app/(tabs)/parametres.tsx`, `src/app/tout-effacer.tsx`, `src/hooks/useErase.ts`, `src/hooks/fileLock.ts`
- `docs/SECURITE.md` SEC-09, SEC-11 ; `docs/PRD.md` EX-19, EX-23, EX-24 ; fiches 015b, 015f, 020

## Ce qui change

- Nouvelle page `/conservation` (`src/app/conservation.tsx`) : **le même contenu** que la section Conservation d'aujourd'hui (choix « Garder les [3 ▾] dernières saisons », saisons au-delà, purge après la confirmation chiffrée), sous le **même verrou commun** (`useFileLock`) ; titre « Conservation » ; retour vers Paramètres.
- Paramètres : la ligne « Conservation » mène à `/conservation`.
- `/donnees` : sections Conservation et Tout effacer retirées ; l'avertissement SEC-09 / ABS-06, l'export et la restauration **inchangés au caractère près**.
- La ligne « Tout effacer » de Paramètres reste la seule entrée de « Tout effacer ? » (double confirmation EX-23 inchangée).
- Libellés devenus inutiles retirés ; commentaires d'en-tête mis à jour (pas de code mort).
- Les tests de la purge et de l'effacement partent des nouvelles entrées.

## Critères d'acceptation

- [ ] « Conservation » (Paramètres) ouvre `/conservation`, qui fait exactement ce que faisait la section : réglage enregistré, purge confirmée avec les nombres, saison active jamais purgée (EX-24, SEC-11, ABS-05).
- [ ] Purge désactivée pendant un export, une restauration ou un effacement, et l'inverse (verrou commun, `useFileLock`), comme avant.
- [ ] `/donnees` n'a plus de bouton « Tout effacer… » ; son avertissement est identique au caractère près et reste avant le bouton d'export (SEC-09, ABS-06 : jamais réduit).
- [ ] « Tout effacer » de Paramètres mène à « Tout effacer ? » ; le mot EFFACER puis le bouton rouge effacent tout, puis Bienvenue (EX-23, SEC-11) ; aucun autre chemin vers l'effacement.
- [ ] Aucun test de purge ni d'effacement retiré sans son équivalent sur la nouvelle entrée ; aucun contrôle affaibli.
- [ ] `/security-review` lancé ; **relecture du porteur avant la fusion dans le groupe**.

## Tests attendus

- **Jest** (vus en échec d'abord) : `purge.test.tsx` et `purgeEdges.test.tsx` sur `/conservation` (et l'arrivée depuis Paramètres) ; `eraseAll.test.tsx` et `eraseAllEdges.test.tsx` depuis la ligne de Paramètres ; un test qui vérifie que `/donnees` n'affiche plus « Tout effacer… » et que l'avertissement SEC-09 est entier et avant le bouton ; verrou commun sur la nouvelle page.
- **Maestro** : `sauvegarde-restauration.yaml` passe déjà par la ligne de Paramètres (« Tout effacer », l. 36-46) ; le rejouer sur l'émulateur seul (`ANDROID_SERIAL=emulator-5554`, 411x914). Aucun parcours ne passe par la section Conservation (vérifié : aucune occurrence dans `.maestro/`).
- **Prétest sur l'A55** : Paramètres › Conservation, Paramètres › Sauvegarde, sans effacer de vraies données.
- `./scripts/test.sh` vert.

## Hors périmètre

- Le contenu de la purge, de la sauvegarde, de la restauration et de « Tout effacer ? ».
- Le bandeau de sauvegarde de l'accueil et l'invitation à sauvegarder (`/donnees` reste leur cible).
- Les pages légales (jalon 6).

## Questions prévues

- Retour après une purge : la confirmation se ferme sur la page rechargée (aujourd'hui « retour à Sauvegarde », `donnees.tsx` l. 63) ; reste sur Conservation. Décision automatique.
- Libellés « Tout effacer… » et l'intro de la section : retirés s'ils ne servent plus (recommandé) ; un autre usage trouvé est noté.
- Note de la maquette « Tout effacer » (`scripts/maquettes.mjs` l. 365) : mise à jour au 079.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Conservation à part (`/conservation`, même contenu), « Tout effacer… » retiré de Sauvegarde ; SEC-09 / ABS-06 et verrou commun identiques ; plan de zone sensible validé ; `/security-review` puis relecture du porteur | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Retour de « Tout effacer ? » ouvert sans écran précédent (lien direct, reprise) | Sauvegarde (`/donnees`, comme avant) ; Paramètres | Paramètres | La maquette validée mène « Garder » et le retour à Paramètres, seule entrée restante ; `router.back()` y ramène déjà dans le cas normal | à relire |
| Retour de la page Conservation sans écran précédent | Paramètres ; Sauvegarde | Paramètres | Maquette « conservation » (retour vers Paramètres), comme Sauvegarde | à relire |
| Verrou commun sur la page Conservation : tâches vérifiées | export et effacement seulement (test d'avant) ; les quatre tâches du verrou | Les quatre (export, restauration, nettoyage, effacement), plus un test qui garde la preuve de l'inverse sur Sauvegarde (export et restauration désactivés pendant une purge) | Même force de preuve qu'avant, au moins, maintenant que les boutons sont sur deux pages | à relire |
| Test « Sauvegarde : section Tout effacer » et test « Tout effacer… désactivé sous le verrou » | Les supprimer ; les remplacer | Remplacés : `/donnees` n'affiche plus rien qui contienne « effacer » ni la conservation, avertissement SEC-09 entier, « en clair » en gras, et avant l'export ; « Tout effacer ? » ouvert seul revient à Paramètres. Les autres tests de l'effacement partent de la ligne de Paramètres | Le bouton n'existe plus ; le verrou de l'écran lui-même reste testé (quatre tâches) | à relire |
| Fichiers touchés au-delà des 10 prévus (corrections de revue) | Rester à 10 ; ajouter les 2 fichiers | `src/hooks/useErase.ts` et `src/config/libelles/donnees.ts` ajoutés : dépassement de 2 fichiers, commentaires seuls ; puis `src/ui/ConfirmDialog.tsx` (13e fichier, prop `confirmDisabled` pour la décision du porteur du 2026-12-03 : seul Purger grisé sous le verrou) | Commentaires d'en-tête qui citaient encore l'écran Sauvegarde ou l'ancien nom de la maquette ; demandé par l'IA principale | à relire |
| « Purger » de la confirmation sous le verrou commun (revue) | `busy={purging \|\| locked}` (tout grisé) ; seul « Purger » grisé | Seul « Purger » est grisé pendant un export, une restauration ou un effacement (`confirmDisabled={locked}`, prop ajoutée à `ConfirmDialog`, sans effet sur les autres boîtes) ; « Garder » et le retour restent actifs ; pendant une purge en cours, tout reste grisé | Relecture du porteur ; test SEC-11 vu en échec d'abord | décidée par le porteur le 2026-12-03 : seul Purger est grisé |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Paramètres : Conservation a sa propre page ; Tout effacer ne s'ouvre plus que depuis Paramètres (084). »
- Architecture : écran `/conservation` (`src/app/conservation.tsx`, page Conservation et purge, verrou commun) ; `/donnees` ne porte plus que l'export et la restauration.
- ABS-08 : aucune donnée nouvelle, aucune déclaration à changer.

## Résultats

- Jest : tests écrits d'abord et vus en échec (suites de la purge : module `@/app/conservation` absent ; `eraseAll.test.tsx` : « Tout effacer… » encore présent sur Sauvegarde, retour vers `/donnees`), puis verts ; `./scripts/test.sh` vert (228 suites, 4 582 tests).
- Maestro, sur l'émulateur seul (`emulator-5554`, 411x914), avec l'APK de version construit depuis la branche : `sauvegarde-restauration.yaml` réussi (Tout effacer depuis la ligne de Paramètres). Un parcours ponctuel, non versionné (limite de 10 fichiers), réussi aussi : Paramètres › Conservation (« Garder les 3 dernières saisons », « Aucune saison ne dépasse cette durée. »), puis retour ; Sauvegarde sans « Tout effacer… » ni « Garder les… » ; « Tout effacer ? » puis « Garder » ramène à Paramètres. Aucun parcours de `.maestro/` ne passe par la section Conservation ni par le bouton retiré.
- Pas vérifié : la purge réelle à l'écran sur un appareil (couverte par Jest seulement), le prétest sur l'A55, iOS.
