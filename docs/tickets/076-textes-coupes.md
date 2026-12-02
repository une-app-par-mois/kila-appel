# 076 — Textes coupés : onglet « Historique » à 320 dp, nom d'une pastille de la frise

Statut : fusionné dans le groupe (PR #211) · Jalon : 5 · Zone sensible : non (mise en page de deux textes ; aucune lecture, écriture ni texte changé) · Trivial : non

Dépend de : aucun (074 fait) · Fichiers touchés (estimation de l'intégration du lot J5-5, à recompter à la séance de lancement) : `src/ui/TabBar.tsx` (106 lignes, libellé des onglets), `src/ui/SessionStrip.tsx` (178 lignes, nom d'une pastille), un nouveau `src/appTests/narrowTexts.test.tsx` (props et styles des deux textes, fenêtre simulée), cette fiche — 4 fichiers ; option 2 de (a) : `src/hooks/useStackedRow.ts` ou un hook voisin ; option 2 de (b) : `src/domain/strip.ts` (197 lignes, `stripOffset`) en plus.

Créé à l'intégration du lot J5-5 (2026-12-02), sur décision du porteur du 2026-12-02 : les deux défauts vus pendant le 074 (fiche 074, « À reporter » et « Résultats ») sont corrigés au jalon 5. Lot prévu : J5-6, seul.

## Contexte

Deux textes coupés au milieu d'un mot, contraires à NF-06 (« textes lisibles avec la taille de police agrandie du système ») et à NF-05 (téléphone et tablette). Même règle que le 074 : aucun mot coupé.

**(a) Onglet « Historique »** : sur l'émulateur à 320 dp (`wm size` 320x640, `wm density` 160), taille de texte normale, le libellé se coupe en « Historiqu / e » (capture « avant » du 074). « Paramètres » touche le bord.

- Code : `src/ui/TabBar.tsx`, cinq places de même largeur (`flex: 1`, décision du porteur du 2026-11-27), marge intérieure horizontale de 4 dp (`paddingHorizontal: theme.spacing`), libellé en Plex Sans 600 12 pt (charte §4, taille minimale), sans `numberOfLines`.
- Calcul (avance des glyphes de `assets/fonts/IBMPlexSans-SmBld.ttf`, sans crénage, même méthode que le 074) : « Historique » 58,2 dp, « Paramètres » 65,1, « Accueil » 41,0, « Stats » 29,0, « Nouvel » 39,0 et « appel » 31,3 (le rond passe sur deux lignes entre ses mots, sans défaut).
- Place du libellé : un cinquième de la largeur moins 8 dp, soit 56 dp à 320 dp et 74 dp à 411 dp. « Historique » tient à partir de 331 dp, « Paramètres » de 366 dp. À 411 dp (A55), « Paramètres » se coupe dès la taille de texte 1,14 et « Historique » dès 1,27 : le défaut existe aussi en grande taille de texte sur un téléphone courant.
- **Écart avec la capture** : par le calcul, « Paramètres » (65,1 dp) ne tient pas non plus dans 56 dp, alors que la capture le montre sur une ligne, au bord. À mesurer d'abord sur l'émulateur (`uiautomator`).

**(b) Pastille de la frise** : sur l'émulateur à 411 dp, une pastille coupe « Benjamins » en « Benjamin / s » (capture de l'essai du 074).

- Code : `src/ui/SessionStrip.tsx`, pastille de 92 dp × `max(1, fontScale)` (`PILL_WIDTH`), marge intérieure de 8 dp, bordure de 1 dp (2 pour « Maintenant », 1,5 pour « Appel manquant ») ; nom en Plex Sans 600 16 pt, `numberOfLines={2}`.
- Place du nom : 74 dp (72 pour « Maintenant »). « Benjamins » demande 78,3 dp. D'autres noms usuels aussi : « Débutants » 77,3, « Benjamines » 87,2, « Compétition » 91,2 ; « Poussins » 66,4 tient.
- **Le défaut ne dépend pas de la largeur de l'écran** : la pastille fait 92 dp à 320 comme à 411 dp, et sa largeur suit la taille de texte. Il a été vu à 411 dp parce que c'est là que la frise montrait « Benjamins ».

## Ce que dessine la maquette

- **Barre d'onglets** (`scripts/maquettes.mjs` l. 706-708 et 720-725) : `.onglet` en 12 px, 600, centré, largeur minimale 44, **sans marge intérieure horizontale** ; barre en `space-around`, téléphone de 390 px. Aucun écran étroit ni grande taille de texte dessiné. Charte §4 : libellé d'onglet 12 pt, 600, taille minimale 12 pt, « les tailles suivent le réglage de taille de texte du système (NF-06) » ; §7 : cinq onglets, rond central de 58 pt.
- **Frise** (`scripts/maquettes.mjs` l. 397-400 et 694-695) : `.pastel` de 92 px, marge intérieure 8, `box-sizing: border-box`, nom en `.l-titre` (16 px, 600). Place du nom : 74 px, comme l'appli. La maquette affiche « Benjamins » : le navigateur ne coupe pas un mot sans point de coupure, il le **laisse déborder dans la marge intérieure**. Le rendu de la maquette, c'est donc le mot entier sur une ligne, qui mord sur la marge.

## Options

Toutes sont à poser au porteur à la séance de lancement du lot J5-6 : chacune s'écarte de la maquette ou de la charte, au moins en partie.

### (a) Onglet « Historique »

1. **(recommandée) Libellé sur une ligne, à la pleine largeur de son onglet.**
   - Le libellé ne garde plus la marge intérieure de l'onglet et peut mordre de 4 dp de chaque côté (marge négative du texte). La place passe de 56 à 72 dp à 320 dp : « Historique » et « Paramètres » tiennent, avec environ 2 dp d'écart entre les deux libellés voisins. Les zones d'appui et les cinq places égales ne changent pas.
   - En grande taille de texte, le libellé est ramené jusqu'à 12 pt au plus petit s'il ne tient pas (`numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale` = 1 / `fontScale`), jamais sous la taille minimale de la charte.
   - **Écart à la maquette : non** en taille de texte normale (la maquette n'a pas de marge intérieure horizontale). **Écart à la charte §4 : oui, en grande taille de texte seulement** (le libellé d'onglet grandit jusqu'à la place qu'il a, pas au-delà).
   - Limite : sous 320 dp en taille normale, « Paramètres » se couperait de nouveau (aucun téléphone visé n'est aussi étroit).
2. **Icônes seules quand le plus long libellé ne tient pas** (seuil calculé comme `useStackedRow` : un cinquième de la largeur contre le plus long libellé multiplié par `max(1, fontScale)`). Le nom de chaque onglet reste lu par le lecteur d'écran (`accessibilityLabel`, déjà là).
   - **Écart à la maquette : oui, sur un écran étroit ou en grande taille de texte** (libellés absents ; à 320 dp en taille normale, tous les libellés disparaissent). Ailleurs, rendu identique à la maquette.
3. **Places de largeurs inégales** : chaque onglet prend la largeur de son libellé, le rond garde au moins 58 dp. À 320 dp : 41 + 29 + 58 + 58,2 + 65,1 = 251 dp, il reste environ 13 dp par onglet.
   - **Écart à la maquette : oui, partout** (onglets répartis autrement), et contraire à la décision du porteur du 2026-11-27 (cinq places de même largeur, le rond au centre ne bouge pas).

Écartée : libellé réduit sous 12 pt sur un écran étroit (contraire à la charte §4, taille minimale), ou coupé par une césure (« Histori- / que » : le mot reste coupé).

### (b) Nom d'une pastille de la frise

1. **(recommandée) Nom autorisé à mordre sur la marge intérieure de la pastille, comme dans la maquette.**
   - Seul le nom passe de 8 à 4 dp de marge de chaque côté (marge négative du texte), la date et l'état ne bougent pas. La place passe de 74 à 82 dp (80 pour « Maintenant ») : « Benjamins » et « Débutants » tiennent. La pastille garde 92 dp × taille de texte, le centrage (`stripOffset`) ne change pas, et la coupure reste permise entre les mots (deux lignes).
   - **Écart à la maquette : non au rendu** (le navigateur fait déborder le mot dans la marge, l'appli lui laisse 4 dp de marge).
   - Limite : un mot de plus de 80 dp × taille de texte se coupe encore (« Benjamines », « Compétition »).
2. **Pastilles plus larges quand un mot ne tient pas.** Une largeur commune à toutes les pastilles de la frise, pour garder le centrage : le maximum entre 92 dp et le plus long mot des noms mesuré, plus les marges, multiplié par la taille de texte. Le mot est mesuré à l'affichage (`onTextLayout` d'un texte caché). Une borne haute (par exemple 160 dp) reste, au-delà le mot se coupe.
   - **Écart à la maquette : oui, dès qu'un nom a un mot long** (pastilles plus larges que 92, moins de séances visibles d'un coup).
   - Coût : plus de code, mesure asynchrone (premier rendu à 92, puis élargi), centrage recalculé ; Jest ne mesure pas le texte.
3. **Nom de la pastille en 14 pt au lieu de 16.** « Benjamins » 68,5 dp et « Débutants » tiennent dans 74 dp ; « Compétition » (79,8) se coupe encore.
   - **Écart à la maquette : oui, partout** (`.l-titre` en 16).

Écartée : nom réduit pour tenir (`adjustsFontSizeToFit` : tailles différentes d'une pastille à l'autre, et Android coupe encore le mot sur deux lignes), ou coupé par des points de suspension (le nom ne se lit plus).

## À lire

- Fiche 074 (« Décisions » : calcul du seuil, mot plus 3 dp ; « Résultats » : mesures `uiautomator` ; « À reporter »)
- `src/ui/TabBar.tsx`, `src/ui/SessionStrip.tsx`, `src/hooks/useStackedRow.ts`, `src/domain/strip.ts` (`stripOffset`)
- `design/CHARTE.md` §4 (libellé d'onglet, taille minimale, taille de texte du système), §7 (barre d'onglets) ; maquette (`scripts/maquettes.mjs` l. 397-400, 694-695, 706-708, 720-725)
- `docs/PRD.md` NF-05, NF-06

## Ce qui change

- Libellé des onglets de `TabBar.tsx` et nom des pastilles de `SessionStrip.tsx`, selon les options retenues par le porteur.
- Aucun texte, aucune lecture, aucune écriture ne change.

## Critères d'acceptation

- [x] À 320 dp en taille de texte normale, chaque libellé de la barre d'onglets tient sans mot coupé (NF-06), vérifié sur l'émulateur (mesures à l'encre : quatre libellés sur une ligne en 12 pt, « Nouvel / appel » entre ses mots ; `narrowTexts.test.tsx`).
- [x] Une pastille de la frise nommée « Benjamins » affiche le mot entier, à 320 et à 411 dp (NF-06), vérifié sur l'émulateur (captures à 320, 360, 390 et 411 dp ; `narrowTexts.test.tsx`).
- [x] À 390 dp ou plus en taille normale, la barre d'onglets et la frise restent conformes à la maquette (sauf écart décidé par le porteur) (captures à 390 et 411 dp ; nom de pastille aligné sur la date et l'état, débord à droite seulement, décision du porteur du 2026-12-02).
- [x] Zones d'appui d'au moins 44 × 44 inchangées ; libellés lus par le lecteur d'écran inchangés (`pointerEvents="none"` sur les libellés et `accessibilityLabel` inchangés, vérifiés par Jest ; lecteur d'écran non écouté).
- [x] Taille minimale de 12 pt respectée (charte §4) (plancher vérifié par Jest de 0,85 à 2 ; à 0,85 sur l'émulateur, rendu identique à 1,0).

## Tests attendus

- **Jest** (vu en échec d'abord) : `useWindowDimensions` simulé comme dans `src/appTests/homeNarrow.test.tsx` (320 dp et 1 ; 411 dp et 1 ; 411 dp et 2). On vérifie les props et les styles qui portent la correction (libellé d'onglet, nom d'une pastille « Benjamins »), selon l'option retenue. Jest ne calcule pas la mise en page : ce test ne prouve pas que le mot tient.
- **Captures sur l'émulateur** (`ANDROID_SERIAL=emulator-5554`), lues à la main : à 320x640 (réglage actuel), barre d'onglets et frise ; puis à 411 dp (`wm size 411x914`, taille native), la frise avec « Benjamins » ; **réglage remis à 320x640** à la fin, vérifié. Mesures `uiautomator` des libellés (d'abord « Paramètres », voir l'écart avec la capture).
- **A55** (prétest du porteur) : grande taille de texte et taille maximale, barre d'onglets et frise.
- `./scripts/test.sh` vert.

## Hors périmètre

- Les autres rangées de boutons en parts 1 et 2 (`ConfirmDialog`, `WithdrawDialog`, `RestoreSummary`…), non regardées à 320 dp (fiche 074) : à regarder pendant ce ticket, un défaut vu devient une ligne « À reporter ».
- Remettre l'émulateur à 411 dp pour la campagne de la PR du jalon (décision de la PR du jalon).
- Le parcours Maestro `restaurer` à 411x822 (fiche 074, « Résultats ») : sans rapport avec ce ticket.

## Questions prévues

- **Réservées au porteur (écart de maquette ou de charte)** : option de (a) et option de (b). À poser à la séance de lancement du lot J5-6.
- Seuil de l'option 2 de (a), ou borne haute de l'option 2 de (b) : fixés sur l'émulateur, décision automatique notée.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| (a) Libellé des onglets « Historique » et « Paramètres » coupés à 320 dp | 1. pleine largeur de l'onglet, une ligne ; 2. icônes seules ; 3. places inégales | 1 : libellé à toute la largeur de son onglet (débord de 4 dp de chaque côté, 72 dp au lieu de 56 à 320 dp), une ligne (`numberOfLines={1}`) ; en grande taille de texte, réduit jusqu'à 12 pt au plus petit, jamais en dessous (mise en œuvre : voir plus bas) ; rendu identique à la maquette en taille normale ; cinq places de même largeur ; nom complet lu par le lecteur d'écran (`accessibilityLabel` inchangé) | Seule option sans écart à la maquette en taille normale ; écart à la charte §4 limité à la grande taille de texte | décidée par le porteur (2026-12-02) |
| (b) Nom « Benjamins » coupé dans une pastille de la frise | 1. nom qui mord sur la marge intérieure ; 2. pastilles plus larges ; 3. nom en 14 pt | 1 : seul le nom passe à 4 dp de marge de chaque côté (82 dp au lieu de 74, 80 pour « Maintenant »), comme le mot qui déborde dans la maquette ; date, état, largeur de la pastille et centrage inchangés. **Limite connue** : un mot plus long encore (« Benjamines » 87,2 dp, « Compétition » 91,2 dp en 16 pt) peut toujours se couper | Rendu de la maquette, sans élargir la pastille | décidée par le porteur (2026-12-02) |
| Libellé du rond « Nouvel appel » : même traitement que les onglets ? | 1. inchangé (deux lignes entre ses mots) ; 2. une ligne réduite comme les onglets | 1 : inchangé. « Nouvel appel » (environ 74 dp) ne tiendrait pas sur une ligne dans 72 dp : Android le terminerait par des points de suspension en taille normale. La coupure entre les mots n'est pas un défaut (fiche, Contexte) | Aucun mot coupé, rendu de la maquette | annulée (réponse du porteur du 2026-12-02, ligne « Nouvel appel » ci-dessous) |
| (a) Mise en œuvre de « réduit jusqu'à 12 pt, jamais en dessous » | 1. multiplicateur calculé (`maxFontSizeMultiplier` = largeur de l'onglet / mot mesuré, au moins 1) ; 2. `adjustsFontSizeToFit` avec `minimumFontScale` (fiche, option 1) ; 3. `adjustsFontSizeToFit` avec la prop non documentée `minimumFontSize` | 1 : mots mesurés sur la police plus 3 dp, comme au 074 (« Accueil » 44, « Stats » 32, « Historique » 62, « Paramètres » 69) ; `numberOfLines={1}` reste en filet (points de suspension plutôt qu'un mot coupé si la mesure se trompait) | Vu sur l'émulateur : avec React Native 0.88, `minimumFontScale` est ignoré (prop iOS de l'ancienne architecture) et `adjustsFontSizeToFit` réduisait « Paramètres » sous 12 pt dès la taille normale. La prop `minimumFontSize` n'est pas typée, et Android la lit en pixels, pas en dp | à relire |
| (a) Jusqu'où le libellé grandit en grande taille de texte | 1. jusqu'à la largeur de son onglet (64 dp à 320 dp) ; 2. jusqu'à la boîte de l'onglet plus 4 dp de chaque côté (72 dp) | 1, resserré après les réponses du porteur : à 12 pt, le libellé garde son débord ; grandi, il reste dans son onglet moins les 4 dp qu'un voisin peut y prendre de chaque côté (« Nouvel appel » déborde aussi), soit l'onglet moins 8 dp, et moins 12 dp au bord (boîte décalée de 2 dp vers le voisin). Chaque libellé grandit seul (« s'il ne tient pas », fiche) | Avec 2, vu sur l'émulateur à 320 dp et texte à 1,3 : « Historique » et « Paramètres » se touchaient. Le test refait la géométrie de la barre et vérifie qu'aucun voisin ne se touche (320, 360, 390, 411 dp ; texte de 0,85 à 2) | à relire |
| (a) Place du libellé : 72 dp à 320 dp (fiche) | — | La boîte du libellé fait bien 72 dp : l'onglet (64 dp, un cinquième de 320) plus 4 dp de chaque côté, soit une marge de -8 dp sur la marge intérieure de 4 dp. Une marge de -4 dp ne donnait que 64 dp (mesuré : « Paramètres » encore réduit) | Lecture de la décision du porteur (« toute la largeur de son onglet, au plus 4 dp de débord de chaque côté ») et du calcul de la fiche (environ 2 dp entre deux libellés voisins) | à relire |
| Frise : de quel côté le nom déborde | 1. à droite seulement ; 2. des deux côtés (4 dp chacun) | 1 : `marginRight: -8 dp`, aucune marge à gauche ; le nom reste aligné sur la date et l'état (maquette) et garde 82 dp | Réponse du porteur | décidée par le porteur (2026-12-02) |
| Onglets du bord : débord vers l'écran | 1. « Accueil » et « Paramètres » ne débordent que du côté de leur voisin ; 2. débord des deux côtés | 1 : -4 dp côté écran (la boîte s'arrête au bord de l'onglet, donc de l'écran), -8 dp côté voisin ; boîte de 68 dp à 320 dp | Réponse du porteur | décidée par le porteur (2026-12-02) |
| « Nouvel appel » | 1. même débord que les autres, sans `numberOfLines` ; 2. inchangé | 1 : boîte de l'onglet plus 4 dp de chaque côté, plusieurs lignes permises : une ligne à 360 et 390 dp (73,1 dp de texte dans 80 et 86), deux lignes entre ses mots à 320 dp (72) | Réponse du porteur | décidée par le porteur (2026-12-02) |
| Plancher de 12 pt avec un texte réduit par le système (`fontScale` < 1) | 1. taille de départ 12 / `fontScale` sous 1, rendu à 12 pt ; 2. `allowFontScaling={false}` sous 1 | 1, pour les cinq libellés de la barre (celui du rond compris) : à 0,85, rendu identique à 1,0 sur l'émulateur | Charte §4 (taille minimale 12 pt) ; 1 garde la croissance normale au-dessus de 1 | à relire |
| Débord sans appui | — | `pointerEvents="none"` sur les cinq libellés : les zones de toucher restent exactement celles des onglets | Revue du code | à relire |
| Libellé du rond centré | 1. `textAlign: 'center'` comme les autres ; 2. aligné à gauche comme avant | 1 : sur deux lignes, « Nouvel » et « appel » sont centrés l'un sous l'autre | Maquette : `.onglet` centré | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Corrigé) : « Accueil : le libellé « Historique » de la barre d'onglets et le nom d'une pastille de la frise (« Benjamins ») ne se coupent plus au milieu d'un mot (NF-06) (076). »
- Architecture : rien (options 1).
- `docs/DECISIONS.md` : les lignes de « Décisions » ci-dessus (cinq décidées par le porteur, six à relire, une annulée).
- Limite connue (b) : un mot de plus de 80 dp × taille de texte en 16 pt se coupe encore dans une pastille (« Benjamines » 87,2 dp, « Compétition » 91,2 dp).
- Limite (a) : à 320 dp, « Historique » et « Paramètres » ne sont séparés que de 3 dp d'encre (0,4 dp d'avance calculée) : sans débord vers l'écran, « Paramètres » se décale de 2 dp vers son voisin. Lisible, mais serré : à montrer au porteur à la séance de clôture. Sous 320 dp en taille normale, « Paramètres » se terminerait par des points de suspension.
- Non regardé pendant ce ticket : les autres rangées de boutons en parts 1 et 2 (`ConfirmDialog`, `WithdrawDialog`, `RestoreSummary`…) à 320 dp (Hors périmètre de la fiche).

## Résultats

Émulateur `emulator-5554`, APK de version construit en local, données fictives déjà présentes (groupes Poussins et Benjamins). Captures lues à la main.

- **Mesure d'abord (avant, 320x640, densité 160, texte 1,0)** : `uiautomator` donne « Historique » [196,583][252,616] et « Paramètres » [260,583][316,616], soit 56 dp de large sur 33 dp de haut, deux lignes. La capture montre « Historiqu / e » **et « Paramètr / es »** : le calcul de la fiche était juste (65,1 dp ne tient pas dans 56), la capture du 074 était l'exception.
- **Avant, frise à 320 dp** : pastille « Mer. 09, Benjamins » coupée en « Benjamin / s ».
- **Premier essai (marge de -4 dp, `adjustsFontSizeToFit`, `minimumFontScale`)** : boîte du libellé de 64 dp ; « Paramètres » sur une ligne mais visiblement réduit sous 12 pt. Cause trouvée dans React Native 0.88 : `minimumFontScale` n'est lu par aucune plateforme dans la nouvelle architecture ; Android réduit jusqu'à 4 dp. D'où les décisions « Mise en œuvre » et « Place du libellé ».
- **Après, 320 dp, texte 1,0** : les quatre libellés sur une ligne en 12 pt (18 dp de haut). Encre de « Historique » de 196 à 251 et de « Paramètres » de 257 à 319 : 5 dp d'écart, « Paramètres » au bord droit. « Nouvel appel » sur deux lignes entre ses mots, inchangé. Frise : « Benjamins » entier sur une ligne ([159,180][233,204]).
- **Après, 320 dp, texte 1,3 (essai, puis remis à 1,0)** : « Accueil » et « Stats » grandis ; « Historique » à peine grandi, « Paramètres » en 12 pt, une ligne chacun, 2 dp d'écart (encre de 194 à 254, puis à partir de 257). Le second essai à 72 dp de croissance les faisait se toucher.
- **Après, 411x914 (essai)** : frise avec « Benjamins » entier sur une ligne ([253,180][327,204]), « Poussins » et « Stage » inchangés ; barre d'onglets conforme à la maquette, « Nouvel appel » sur une ligne comme avant.
- **Corrections du 2026-12-02 (réponses du porteur, revue du code)** : APK reconstruit, mêmes données. Mesures à l'encre (colonnes de pixels sombres, 1 px = 1 dp) :
  - 320 dp, texte 1,0 : « Accueil » 14-53, « Stats » 83-109, « Nouvel / appel » 146-175 (deux lignes centrées), « Historique » 196-251, « Paramètres » 255-317. Écart « Historique »-« Paramètres » : **3 dp** ; « Paramètres » à **2 dp** du bord droit, « Accueil » à 14 dp du bord gauche. Libellés à 12 pt, une ligne.
  - 320 dp, texte 1,3 : « Accueil », « Stats » et « Nouvel appel » grandis ; « Historique » et « Paramètres » restent à 12 pt (pas de place pour grandir), mêmes 3 dp d'écart et 2 dp du bord.
  - 320 dp, texte 0,85 : rendu identique au pixel près à 1,0 (plancher de 12 pt).
  - 360 dp, texte 1,0 : « Nouvel appel » sur une ligne (145-216) ; 23 dp jusqu'à « Stats », **7 dp** jusqu'à « Historique » ; « Historique »-« Paramètres » 11 dp ; « Paramètres » à 6 dp du bord.
  - 390 dp : « Nouvel appel » sur une ligne (160-231), 29 et 13 dp de ses voisins ; « Historique »-« Paramètres » 17 dp ; bord droit 9 dp. Conforme à la maquette.
  - 411 dp : « Nouvel appel » sur une ligne, 33 et 18 dp ; « Historique »-« Paramètres » 21 dp ; bord droit 11 dp.
  - Frise à 320 dp : « Benjamins » entier, encre de 161 à 235, aligné sur la date (160) et l'état (160) ; 5 dp avant la bordure droite de la pastille (241). À 360, 390 et 411 dp : « Benjamins » entier.
- **Réglages remis et vérifiés** : `wm size` 320x640, `wm density` 160, `font_scale` 1.0.
- Non vérifié : iOS (le multiplicateur et le plancher sont le même calcul, mais le rendu n'a pas été vu) ; A55 en grande taille et en taille maximale (prétest du porteur) ; tablette ; lecteur d'écran (libellés inchangés, non écoutés).
