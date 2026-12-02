# 074 — Bouton « Annuler » coupé sur la carte « Maintenant » (écran étroit)

Statut : fusionné dans le groupe (PR #209) · Jalon : 5 · Zone sensible : non (mise en page d'une rangée de boutons ; aucune lecture, écriture ni texte changé) · Trivial : non

Dépend de : aucun (071 fait) · Fichiers touchés (estimation de l'intégration du lot J5-4, à recompter à la séance de lancement) : `src/ui/RollCallEntry.tsx` (rangée des boutons), `src/appTests/home.test.tsx` (255 lignes) ou un nouveau `src/appTests/homeNarrow.test.tsx` (test de la rangée à 320 dp), un parcours `.maestro/` (boutons de la carte à 320 dp, à choisir au lancement), cette fiche — 3 à 4 fichiers. Aucun fichier commun avec le 075.

Créé à l'intégration du lot J5-4 (2026-12-02), sur décision du porteur du 2026-12-02 : le défaut est corrigé au jalon 5. Lot prévu : J5-5, avec le 075.

## Contexte

- **Défaut vu par la campagne Maestro du 071** (capture d'un échec, émulateur forcé à 320 dp, `wm size` 320x640 et `wm density` 160, taille de texte normale) : le bouton « Annuler » de la carte « Maintenant » coupe son mot sur deux lignes, « Annule » puis « r ». Contraire à NF-06 (« textes lisibles avec la taille de police agrandie du système ») et à la règle de la charte §1 (« gros boutons ») ; la fiche du 071 le classe sous NF-05 (téléphone et tablette). Inchangé depuis le jalon 4.
- **Code** : `src/ui/RollCallEntry.tsx` l. 126-147, rangée `styles.actions` (`flexDirection: 'row'`, écart 8) : « Annuler » `variant="secondary"` `flex={1}`, « Faire l'appel » `flex={2}`. Le bouton (`src/ui/Button.tsx`) a une marge intérieure de 12 de chaque côté et une bordure de 1,5 ; son texte n'a ni `numberOfLines` ni réduction.
- **Largeur disponible, estimée** : à 320 dp, contenu de l'écran 320 − 44 − 20 = 256 ; carte (marge 14, bordure 1) : environ 226 ; moins l'écart : 218 ; un tiers : environ 73 ; texte : environ 46 dp pour « Annuler » en Plex Sans 600 15 pt, qui en demande davantage. À 411 dp (A55, Pixel), environ 76 dp de texte : le mot tient en taille normale, sans doute plus en très grande taille de texte (non mesuré).
- **Même rangée sur la carte « Appel en cours »** (`RollCallEntry.tsx` l. 76-84) : « Abandonner » (`flex={1}`, 10 lettres) et « Reprendre l'appel » (`flex={2}`). Non vu sur une capture : à vérifier d'abord sur l'émulateur à 320 dp ; s'il est coupé aussi, même correction dans ce ticket (même fichier, même règle).

## Ce que dessine la maquette

- `design/maquettes/index.html`, écran « Accueil » (`scripts/maquettes.mjs` l. 51-60) : carte « Maintenant » avec `<div class="duo">` : « Annuler » `btn-s tiers` (`flex: 1`), « Faire l'appel » `btn-p deuxtiers` (`flex: 2`), écart 10 px, sur un téléphone de 390 px de large. **Un seul cas dessiné : côte à côte, un tiers et deux tiers.** Aucun écran étroit ni grande taille de texte n'est dessiné.
- `design/CHARTE.md` §7 : « Bouton secondaire […] toujours plus petit que le principal (« Annuler » occupe un tiers de la carte de séance, « Faire l'appel » les deux tiers) » ; bouton principal Plex Sans 600 17 pt, hauteur 54 ; secondaire 15 pt. §4 : les tailles suivent le réglage de taille de texte du système (NF-06), taille minimale 12 pt.

## Options de mise en page (à poser au porteur : toutes s'écartent de la maquette ou de la charte)

1. **(recommandée) Boutons empilés quand la rangée ne tient pas.** Côte à côte (un tiers, deux tiers) comme la maquette tant que la largeur le permet ; en dessous d'un seuil (largeur de la fenêtre divisée par `fontScale`, lus par `useWindowDimensions`, comme `SessionStrip.tsx`), les deux boutons passent l'un sous l'autre, pleine largeur. Seuil à fixer au ticket sur l'émulateur (estimation : vers 360 à 380 dp en taille normale pour « Annuler », davantage pour « Abandonner »). Sous-question : ordre empilé, « Annuler » puis « Faire l'appel » (même ordre de lecture qu'en rangée, recommandé) ou le bouton principal en haut.
   - **Écart à la maquette : oui, seulement sur un écran étroit ou en grande taille de texte** (cas que la maquette ne dessine pas : rien d'absent n'est ajouté sans validation). Sur un écran de 390 dp ou plus en taille normale, rendu identique à la maquette.
   - Test sans mesure possible : `useWindowDimensions` simulé (320 et 1 ; 411 et 1 ; 411 et 2), on vérifie la direction de la rangée dans le rendu.
2. **Rangée qui passe à la ligne d'elle-même** (`flexWrap: 'wrap'`, chaque bouton à la largeur de son texte puis grandi en 1 pour 2). Aucun seuil : la mise en page suit seule la largeur et la taille de texte.
   - **Écart à la maquette : oui, partout.** Même en largeur normale, les parts ne sont plus exactement un tiers et deux tiers (environ 38 % et 62 % à 411 dp, estimé), contre la lettre de la charte §7.
   - Test sans mesure : style de la rangée (`flexWrap`) seulement ; le passage à la ligne lui-même n'est vu que sur l'émulateur.
3. **Parts égales (1 et 1), toujours côte à côte.**
   - **Écart à la maquette : oui, partout** (charte §7 : un tiers, deux tiers ; le secondaire n'est plus « plus petit que le principal »).
   - Correction partielle : à 320 dp, environ 78 dp de texte, le mot tient en taille normale mais se coupe de nouveau en grande taille de texte (NF-06).

Écartée : texte réduit pour tenir (`numberOfLines={1}` avec `adjustsFontSizeToFit`, ou marges du bouton réduites) : contraire à NF-06 et à la charte (15 pt, taille de texte du système), et « Annuler » n'a pas de libellé plus court.

## À lire

- `src/ui/RollCallEntry.tsx`, `src/ui/Button.tsx`, `src/ui/SessionStrip.tsx` (`useWindowDimensions`, `fontScale`)
- `design/CHARTE.md` §1, §4 (taille de texte du système), §6 (marges, tablette à 640 pt), §7 ; maquette « Accueil » (`scripts/maquettes.mjs` l. 51-60)
- Fiche 071 (« Résultats de la campagne », « À reporter »)

## Ce qui change

- La rangée « Annuler » / « Faire l'appel » de la carte « Maintenant » suit l'option retenue par le porteur ; la rangée « Abandonner » / « Reprendre l'appel » aussi, si elle est coupée à 320 dp.
- Aucun texte, aucune lecture, aucune écriture ne change.

## Critères d'acceptation

- [x] À 320 dp en taille de texte normale, « Annuler » tient sur une ligne (NF-06), vérifié sur l'émulateur.
- [x] À 390 dp ou plus en taille normale, la carte « Maintenant » reste conforme à la maquette (option 1) ; la carte « Appel en cours » : proportions 1/2 au lieu de 1/3, décision du porteur (2026-12-02).
- [x] Zones d'appui d'au moins 44 × 44 (NF-06) dans les deux dispositions (mesures `uiautomator` à 320 et 411 dp).
- [x] Ordre de lecture du lecteur d'écran inchangé (« Annuler » puis « Faire l'appel »), sauf autre choix du porteur (ordre de l'arbre vérifié par Jest ; TalkBack non joué).
- [x] Tablette : colonne de contenu limitée à 640 pt (charte §6), rangée côte à côte (Jest à 1000 dp ; aucune tablette réelle).

## Tests attendus

- **Jest** (vu en échec d'abord) : rendu de l'accueil avec `useWindowDimensions` simulé, 320 dp et `fontScale` 1 → boutons empilés ; 411 dp et 1 → côte à côte, parts 1 et 2 ; 411 dp et un grand `fontScale` → empilés. Vérification sans mesure (Jest ne calcule pas la mise en page).
- **Maestro à 320 dp sur l'émulateur** (réglage laissé par le 071) : « Faire l'appel » sous « Annuler » (`below:`), ou à sa droite à 411 dp ; capture regardée à la main (le mot entier).
- **A55** (prétest du porteur) : grande taille de texte et taille maximale, carte « Maintenant » et carte « Appel en cours ».

## Hors périmètre

- Les autres rangées de boutons en parts 1 et 2 (`ConfirmDialog`, `WithdrawDialog`, `RestoreSummary`, écran d'un groupe, Stats, inscription, détail d'une séance) : à regarder à 320 dp pendant ce ticket ; un défaut vu devient une ligne « À reporter », pas une correction ici.
- Remettre l'émulateur à 411 dp (décision de la PR du jalon).

## Questions prévues

- **Réservée au porteur (écart de maquette)** : choix de l'option (1, 2 ou 3) et, pour l'option 1, ordre des boutons empilés. Posée avant le lancement du lot J5-5.
- Seuil de l'option 1 : fixé sur l'émulateur, décision automatique notée.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Mise en page sur un écran étroit | 1. boutons empilés sous un seuil ; 2. rangée qui passe à la ligne ; 3. parts égales | 1 : sous le seuil (largeur utile divisée par la taille de texte, `useWindowDimensions`), pleine largeur l'un sous l'autre ; au-dessus, un tiers et deux tiers comme la maquette | Rendu de la maquette gardé partout où le texte tient | décidée par le porteur (2026-12-02) |
| Ordre des boutons empilés | « Annuler » puis « Faire l'appel » ; le principal en haut | « Annuler » puis « Faire l'appel » | Même ordre de lecture qu'en rangée | décidée par le porteur (2026-12-02) |
| Carte « Appel en cours » | même traitement si coupée à 320 dp ; rien | Même traitement : coupée à 320 dp (« Abando / nner » et « Reprendre / l'appel », capture avant) | Décision du porteur, sous condition vérifiée sur l'émulateur | décidée par le porteur (2026-12-02) |
| Calcul du seuil (après la revue du code) | largeur divisée par la taille de texte, comparée à un seuil fixe ; place libre (largeur utile moins les marges fixes) partagée selon les `flex`, comparée au plus long mot de chaque bouton grandi par `max(1, fontScale)` | Le second, dans `useStackedRow(fixed, parts)` | Les marges ne grossissent pas avec le texte : à 390 dp et 1,1, « Annuler » tient dans son tiers et reste côte à côte (l'ancien calcul l'empilait). Partage mesuré à 411 dp : boutons de 113 et 196 dp, soit (317 − 8 − 27 − 24) partagé 1 pour 2 plus les marges intérieures et bordures ; à 320 dp, même modèle : 55,7 dp de texte pour « Annuler », ce que montrait `uiautomator` (55 dp), et non 45,7 (calcul d'un tiers de la largeur entière, faux) ; l'ancien « 444 dp » venait du même calcul faux (441 en le refaisant) | à relire |
| Seuils et marge | mot mesuré seul ; mot plus 3 dp (arrondi du rendu) | Mot plus 3 dp : « Annuler » 58, « l’appel » 57, « Abandonner » 89, « Reprendre » 87. En texte normal : « Maintenant » empilée sous 327 dp, « Appel en cours » sous 332 dp | À 320 dp, 55,7 dp de texte ne logeaient pas « Annuler » (55,2 calculé) : il faut une marge ; 390 dp reste côte à côte pour les deux cartes | à relire |
| Carte « Appel en cours » | empilée sous 450 dp ; deux moitiés au-dessus du seuil de la carte, empilée en dessous | Deux moitiés (`flex` 1 et 1) côte à côte ; empilée si étroit ou en grande taille de texte | décidée par le porteur (2026-12-02) : moitié-moitié, empilé si étroit |
| Largeur utile | la fenêtre ; la fenêtre limitée à la colonne de contenu (`theme.maxContentWidth`, charte §6) | la colonne | Sur tablette, la carte ne dépasse pas la colonne : la fenêtre surestimerait la place | à relire |
| Texte réduit sous 1 | `fontScale` tel quel ; `Math.max(1, fontScale)` | `Math.max(1, fontScale)` | Comme la frise : un texte réduit ne fait pas gagner de place aux marges | à relire |
| Critère « tient » | libellé entier sur une ligne ; aucun mot coupé (plus long mot) | Aucun mot coupé | Le défaut du ticket est un mot coupé ; « Reprendre l'appel » (141,9 dp) ne tient en entier dans une moitié qu'à partir de 442 dp environ : avec le libellé entier, la décision du porteur (moitiés à 390 et 411 dp) serait impossible. De 332 à 441 dp, il passe donc sur deux lignes entre « Reprendre » et « l'appel » (capture à 411 dp) | décidée par le porteur (2026-12-02) |
| Test des parts un tiers, deux tiers | le garder dans `home.test.tsx` ; le déplacer | Déplacé dans `homeNarrow.test.tsx` (390 et 411 dp) | La fenêtre par défaut de Jest a un `fontScale` de 2 : l'ancien test voyait désormais les boutons empilés | à relire |
| Parcours Maestro `seance-annulee` | assertion à 320 dp seule ; assertion selon la disposition | `runFlow` conditionnel : si « Annuler » n'est pas à gauche de « Faire l'appel », « Faire l'appel » doit être dessous ; appui sur le « Annuler » au-dessus des appels manquants (au lieu de `leftOf`) | Le parcours reste juste à 320 et à 411 dp (l'émulateur sera peut-être remis à 411 dp à la PR du jalon) | à relire |

## Questions pour le porteur

- Option de mise en page : répondue le 2026-12-02 (option 1, « Annuler » d'abord).
- Aucune question réservée nouvelle. File du porteur : « Reprendre l'appel » sur deux lignes, entre ses mots, dans sa moitié de 332 à 441 dp en texte normal (dont l'A55 à 411 dp), conséquence des moitiés ; autres options : empiler la carte sous 442 dp, ou garder la rangée d'un tiers et deux tiers (voir « Décisions »).

## À reporter

- CHANGELOG (Corrigé) : « Accueil : sur un écran étroit ou en grande taille de texte, « Annuler » et « Faire l'appel », comme « Abandonner » et « Reprendre l'appel », passent l'un sous l'autre au lieu de couper leur mot ; « Abandonner » et « Reprendre l'appel » se partagent la rangée en deux moitiés (074). »
- Architecture : `src/hooks/useStackedRow.ts`, hook « la rangée de boutons ne tient plus » : place libre de la colonne (sans marges fixes) partagée selon les `flex`, comparée au plus long mot de chaque bouton grandi par la taille de texte ; utilisé par `RollCallEntry`.
- Hors périmètre, vu à 320 dp sur la capture avant : le libellé « Historique » de la barre d'onglets se coupe aussi (« Historiqu / e »), « Paramètres » touche le bord. Défaut à classer (ticket à créer, NF-06).
- Hors périmètre, vu à 411 dp sur la capture de l'essai : « Benjamins » coupé en « Benjamin / s » dans une pastille de la frise (NF-06, à classer).
- Hors périmètre, non regardé à 320 dp dans ce ticket : les autres rangées en parts 1 et 2 (`ConfirmDialog`, `WithdrawDialog`, `RestoreSummary`, écran d'un groupe, Stats, inscription, détail d'une séance). `useStackedRow` peut leur servir.

## Résultats

Émulateur seul (`emulator-5554`, densité 160, taille de texte 1,0), APK de version construit en local depuis la branche (`./gradlew assembleRelease`).

- **Avant** (APK du 071, 320x640) : carte « Maintenant », « Annule / r » sur deux lignes ; carte « Appel en cours », « Abando / nner » et « Reprendre / l'appel ».
- **Après, 320x640** : carte « Maintenant », « Annuler » (bouton de 226 × 44 dp) puis « Faire l'appel » dessous ; carte « Appel en cours », « Abandonner » (226 × 44) puis « Reprendre l'appel » (226 × 54), chacun sur une ligne. Captures lues à la main.
- **Après, 411 dp (essai, puis retour à 320x640)** : carte « Appel en cours » en deux moitiés, boutons de 155 et 153 dp ; « Abandonner » sur une ligne ; « Reprendre / l'appel » sur deux lignes entre ses mots (bouton de 63 dp de haut), comme prévu par le calcul (voir « Décisions », critère « tient »). Capture lue à la main.
- **Mesures** (`uiautomator`, 1 px = 1 dp) : à 411 dp, « Annuler » 113 dp et « Faire l'appel » 196 dp pour 317 dp de carte : la rangée retire écart, marges intérieures et bordures, puis partage 1 pour 2. Mots calculés sur la police (avance des glyphes de `IBMPlexSans-SmBld.ttf`) : « Annuler » 55,2, « Abandonner » 85,6, « l’appel » 54,3, « Reprendre » 83,5, « Reprendre l'appel » 141,9 dp. Seuils en texte normal : 327 dp (« Maintenant »), 332 dp (« Appel en cours »).
- **Maestro** :
  - campagne complète sur la première version : 12/13, `seance-annulee` en échec sur une assertion mal ancrée, corrigée ;
  - `seance-annulee` seul, nouvel APK, 320x640 : vert, branche empilée jouée, branche côte à côte sautée ;
  - `seance-annulee` seul, 411 dp : vert, branche côte à côte jouée (« Annuler » à gauche de « Faire l'appel »), branche empilée sautée. Joué en 411x914 (taille native de l'émulateur, celle des campagnes d'avant) : en 411x822, le sous-parcours `restaurer` échoue avant la carte (l'appui sur « Sauvegarde et restauration » tombe sur le bouton « Nouvel appel » de la barre d'onglets), sans rapport avec ce ticket ;
  - émulateur remis à `wm size` 320x640, vérifié.
  - Ce parcours n'est pas une garde du 074 : la garde, ce sont les tests Jest et les captures.
- **Vu en passant** : `ConfirmDialog` « Revenir » / « Abandonner » tient à 320 dp ; libellé « Historique » de la barre d'onglets coupé à 320 dp ; à 411 dp, le nom « Benjamins » d'une pastille de la frise coupé en « Benjamin / s » (voir « À reporter »).
