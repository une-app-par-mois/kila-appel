# 080 — Accueil : bouton « Urgence », carte d'appel en premier, titre « Séances »

Statut : à faire · Jalon : 5b · Zone sensible : non (mise en page de l'accueil ; aucune lecture ni écriture nouvelle) · Trivial : non

Dépend de : 079 (maquette validée par le porteur) ; après le 087 (`src/ui/Screen.tsx` commun) · Fichiers touchés : `src/app/(tabs)/index.tsx` (126 lignes), `src/ui/Screen.tsx` (132 lignes, emplacement à droite du titre), `src/config/libelles/accueil.ts` (142 lignes, « Urgence », « Séances »), `src/ui/SessionStrip.tsx` (186 lignes) si le titre y vit, `src/appTests/home.test.tsx` (247 lignes), `src/appTests/homeStrip.test.tsx` (220 lignes), `src/appTests/homeNarrow.test.tsx` (156 lignes), cette fiche — 7 à 8 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décisions du porteur du 2026-12-03. Lot prévu : J5b-2, avec le 083 et le 084.

## Contexte

Retours du porteur sur l'accueil (prétest) :

- la recherche du contact d'urgence occupe une ligne pleine largeur en haut (`src/app/(tabs)/index.tsx` l. 72-80, `Pressable` avec l'icône `search` et `labels.emergency.entry`) ;
- la carte de l'appel vient après la frise (l. 81 frise, l. 82 `RollCallEntry`) ;
- la frise n'a pas de titre de section.

Le titre de l'écran (la date) est rendu par `Screen` (`src/ui/Screen.tsx` l. 59-73 : retour facultatif, puis `Text` en `flex: 1`) : il n'y a pas aujourd'hui d'emplacement à droite du titre.

Le texte lu par le lecteur d'écran existe déjà : `labels.emergency.entry` vaut « Contact d’urgence : rechercher un membre » (`src/config/libelles/membres.ts` l. 94).

## À lire

- Maquette validée du 079 (écrans `accueil` et `accueil-complet`)
- `src/app/(tabs)/index.tsx`, `src/ui/Screen.tsx`, `src/ui/SessionStrip.tsx` (l. 75-85 : rien sans saison active, carte « Aucun créneau déclaré » sans créneau, rien si aucune pastille)
- `design/CHARTE.md` §4 (taille de texte du système), §6, §7 ; `docs/PRD.md` EX-06, EX-35, NF-05, NF-06
- Fiches 074 et 076 (écran étroit, aucun mot coupé)

## Ce qui change

- **En-tête** : `Screen` reçoit un emplacement facultatif à droite du titre (nom à choisir, par exemple `headerAction`), sur la même ligne ; la date reste ferrée à gauche et passe à la ligne **entre ses mots** sur un écran étroit, sans couper de mot.
- **Bouton « Urgence »** : 44 dp de haut (même hauteur que la rangée de l'en-tête), sans icône, cadre et texte en couleur Marge ; `accessibilityRole="button"`, `accessibilityLabel` = `labels.emergency.entry` ; ouvre `/urgence` comme aujourd'hui. La ligne de recherche est retirée.
- **Ordre** : en-tête, carte d'appel (`RollCallEntry` : « Appel en cours » ou la carte de séance), frise, appels manquants, alertes, bandeau de sauvegarde.
- **Titre « Séances »** au-dessus de la frise (`Section`), seulement quand la frise affiche quelque chose.
- Le titre de la carte (« Maintenant ») et ses boutons ne changent pas ici (081).

## Critères d'acceptation

- [ ] Le bouton « Urgence » est sur la ligne de la date, à droite ; il ouvre la recherche du contact d'urgence (EX-06, toujours en 2 appuis au plus après la saisie).
- [ ] Le lecteur d'écran lit « Contact d’urgence : rechercher un membre » et le rôle bouton ; zone d'appui d'au moins 44 × 44 (NF-06).
- [ ] Ordre des sections conforme à la maquette validée, avec et sans appel en cours (EX-09, EX-14, EX-17, EX-25, EX-21).
- [ ] « Séances » affiché quand la frise affiche des pastilles ou sa carte vide ; absent quand elle n'affiche rien (sans saison active, aucune pastille, frise illisible) (EX-35).
- [ ] À 320 dp et en grande taille de texte, la date passe à la ligne entre ses mots, aucun mot coupé, le bouton reste entier (NF-05, NF-06).
- [ ] Couleur du bouton : jeton `marge` ; aucune couleur en dur (CONV-16).

## Tests attendus

- **Jest** (vus en échec d'abord) : ordre des sections dans le rendu (avec et sans brouillon) ; bouton « Urgence » trouvé par son `accessibilityLabel`, appui vers `/urgence` ; « Séances » présent ou absent selon les cas de la frise ; `useWindowDimensions` simulé comme dans `homeNarrow.test.tsx` (320 dp et 1 ; 411 dp et 2) pour les props de mise en page de l'en-tête. Jest ne mesure pas le texte.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : captures de l'accueil lues à la main ; puis 320x640 pour l'en-tête, **réglage remis à 411x914** et vérifié.
- **Prétest sur l'A55** : grande taille de texte, TalkBack sur le bouton.
- `./scripts/test.sh` vert.

## Hors périmètre

- Titres et boutons de la carte, pastille `now` de la frise (081).
- L'écran de recherche `/urgence` lui-même.
- Les autres écrans qui utilisent `Screen` : l'emplacement est facultatif, leur rendu ne change pas.

## Questions prévues

- Nom et forme de l'emplacement de `Screen` : choix d'architecture interne, décision automatique.
- Titre « Séances » dans `index.tsx` ou dans `SessionStrip` : décision automatique (le plus simple qui suit les cas de la frise).
- Bouton et titre sur un écran très étroit en grande taille de texte (la date sur trois lignes ?) : rendu vu sur l'émulateur, décision automatique notée ; un écart visible à la maquette va au porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Bouton « Urgence » en haut à droite, ordre de l'accueil, titre « Séances » | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Accueil : bouton « Urgence » en haut à droite, carte de l'appel en premier, titre « Séances » au-dessus de la frise (080). »
- Architecture : l'emplacement à droite du titre de `Screen`, s'il est ajouté.

## Résultats
