# 080 — Accueil : bouton « Urgence », carte d'appel en premier, titre « Séances »

Statut : fusionné dans le groupe (PR #223) · Jalon : 5b · Zone sensible : non (mise en page de l'accueil ; aucune lecture ni écriture nouvelle) · Trivial : non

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
| Nom et forme de l'emplacement de `Screen` | (a) `headerAction?: ReactNode`, rendu après le titre dans la rangée de l'en-tête ; (b) un `headerRight` qui reçoit libellé et action | (a) | Le plus simple ; les autres écrans ne le passent pas et ne changent pas ; le bouton garde ses styles dans l'accueil | à relire |
| Où vit le titre « Séances » | (a) dans `SessionStrip`, à côté de ses cas (rien sans saison, carte vide, rien sans pastille) ; (b) dans `index.tsx`, en recopiant ces cas | (a) | Un seul endroit décide de ce que la frise affiche ; frise illisible : `index.tsx` ne la rend pas, donc pas de titre | à relire |
| Alignement vertical du bouton | (a) bouton en haut de la rangée (`alignSelf: 'flex-start'`, comme `.entete.accueil` de la maquette), date centrée sur ses 44 dp quand elle tient sur une ligne ; (b) date et bouton tous deux en haut | (a) | La maquette aligne la date et le bouton en haut (`.entete.accueil { align-items: flex-start }`) : centrer la date sur les 44 dp du bouton s'en écarte de 3 à 4 dp quand elle tient sur une ligne (date plus basse) ; sur plusieurs lignes, le bouton reste en haut comme la maquette ; la rangée des autres écrans (retour, titre) reste centrée et ne change pas | à relire (contradicteur : non contestée) |
| Texte du bouton | — | Police semi-grasse 15, une ligne (`numberOfLines={1}`), rembourrage 14 dp, rayon `bouton`, fond Blanc (maquette `.btn-urgence`) ; jamais rétréci (`flexShrink: 0`) | Maquette validée | à relire |
| Tests existants qui cherchaient le texte de la ligne de recherche (`welcome.test.tsx`, `home.test.tsx`) | (a) chercher le bouton par ce qu'il annonce (`findByRole('button', { name: labels.emergency.entry })`) ; (b) chercher « Urgence » | (a) | Même intention (l'accueil est affiché, ou ne l'est pas sur un autre onglet) ; le texte n'est plus affiché, l'annonce reste | à relire |

## Questions pour le porteur

**Q1 — Écran étroit et grande taille de texte : un mot de la date qui ne tient plus à côté du bouton** (écart possible avec la maquette).

**Décidée par le porteur le 2026-12-03 : garder la maquette** (option b) : date et bouton toujours sur la même ligne, même en très grand texte ; un mot de la date peut se couper au-delà d'environ 1,7 à 411 dp.

Constat (mesuré sur l'émulateur à la taille de texte 1.0, extrapolé au-delà : l'émulateur reste à 1.0) : la date prend la place que le bouton laisse et passe à la ligne entre ses mots (vu à 320 dp : « Jeudi 3 / déc. »), mais un mot seul trop large serait coupé par Android. Mesures : bouton 89 × 44 dp (texte 58 dp, 31 dp de cadre et de rembourrage), écart 8 dp, colonne utile 256 dp à 320 dp et 347 dp à 411 dp ; « Jeudi 3 » ≈ 96 dp, d'où « Mercredi » ≈ 120 dp. Le texte et le bouton grandissant ensemble, « Mercredi » (ou « Vendredi », « Dimanche ») ne tient plus à côté du bouton au-delà d'environ **1,2 à 320 dp** et **1,7 à 411 dp** (A55). Avant le 080, la date seule tenait jusqu'à environ 2,1 à 320 dp et 2,9 à 411 dp.

- (a) recommandé par l'agent : quand le plus long mot de la date ne tient plus à côté du bouton (calcul de la fiche 074, `useStackedRow`), le bouton passe sous la date, ferré à droite ; sinon, la maquette ;
- **(b) choisie par le porteur** : garder la maquette dans tous les cas : un mot de la date peut être coupé en très grande taille de texte ;
- (c) le bouton passe au-dessus de la date, ferré à droite.

## À reporter

- CHANGELOG (Modifié) : « Accueil : bouton « Urgence » en haut à droite, carte de l'appel en premier, titre « Séances » au-dessus de la frise (080). »
- Architecture : `Screen` reçoit `headerAction` (facultatif), rendu à droite du titre sur la ligne de l'en-tête ; utilisé par l'accueil pour « Urgence » (080).

## Résultats

Q1 décidée par le porteur le 2026-12-03 (garder la maquette) : plus rien n'attend le porteur. Contradicteur : 0 décision contestée sur 5.

Corrections de l'intégration : `emergency` construit avant les retours anticipés, passé aussi à l'en-tête de chargement (le bouton ne surgit plus après coup ; test « pendant le chargement », vu rouge d'abord) ; test des réglages de mise en page renommé ; raison de la décision d'alignement corrigée. `eraseAllEdges.test.tsx` cherchait « Urgence » comme marque de l'accueil chargé : il cherche désormais « Alertes d'assiduité », tirée des données (même intention : l'ancien état n'est jamais montré). APK local rebâti (SHA-256 `e9dea52f…0b2a7`) ; Maestro, frise désormais sous la carte : `stage-plusieurs-groupes` (pastille Stage vérifiée sans défilement), `export-csv`, `rapport-pdf`, `sauvegarde-restauration` : **4/4** en 4 min 28 s, aucun parcours modifié.

- **Jest** : `src/appTests/homeHeader.test.tsx` (13 tests), vus en échec d'abord (10 sur 13 rouges avant le code ; les 3 verts vérifient une absence) ; l'ordre de l'accueil revu rouge en inversant carte et frise, puis remis. `welcome.test.tsx` et `home.test.tsx` : le bouton est cherché par ce qu'il annonce. `./scripts/test.sh` vert : 232 suites, 4610 tests.
- **Émulateur** (`emulator-5554`, APK de version local de `93735f2`, SHA-256 `626ad54c…08d7f`, installé par `adb install -r`) :
  - 411x914 : date « Jeudi 3 déc. » à gauche, « Urgence » à droite sur la même ligne (89 × 44 dp, cadre et texte Marge, fond Blanc), date centrée sur ses 44 dp ; puis carte de la séance (titre « Maintenant », inchangé jusqu'au 081), « Séances » et la frise, « Alertes d'assiduité » : conforme à la maquette `accueil-complet` (hors titre de la carte, 081) ;
  - 320x640 (puis remis à 411x914, densité 160, texte 1.0, vérifiés) : la date passe à la ligne entre ses mots (« Jeudi 3 / déc. »), le bouton reste entier en haut à droite, aucun mot coupé ;
  - le lecteur d'écran trouve le bouton sous « Contact d'urgence : rechercher un membre » (arbre d'accessibilité).
- **Maestro** (sans désinstallation, sauvegardes fictives déposées comme `scripts/e2e.sh`) : `appel-20-membres`, `brouillon-fermeture-forcee`, `alerte-traitee`, `seance-preparee`, `seance-annulee` : **5/5** en 15 min 9 s. Aucun parcours ne cherchait le texte de l'ancienne ligne de recherche.
- Non vérifié : grande taille de texte (Q1, calcul seulement), TalkBack réel, tablette, iOS.
