# 089 — Saisie des dates : statistiques, départ d'un membre, Nouvel appel

Statut : fusionné dans le groupe (PR #233) · Jalon : 5b · Zone sensible : non (mise en forme d'une saisie ; la validation et les périodes ne changent pas) · Trivial : non

Dépend de : 088 (`maskDate`, option `format`), 085 (formulaire du Nouvel appel) · Fichiers touchés : `src/app/stats/periode.tsx` (87 lignes), `src/app/stats/rapport.tsx` (261 lignes), `src/app/stats/export.tsx` (166 lignes), `src/ui/WithdrawDialog.tsx` (88 lignes), `src/app/appel-libre.tsx` (après le 085), un ou deux tests d'écran si les existants ne couvrent pas la saisie (`src/appTests/stats.test.tsx`, `report.test.tsx`, `attendanceExport.test.tsx`, `enrollments.test.tsx`, `freeRollCall.test.tsx`), cette fiche — 7 à 9 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03 ; `WithdrawDialog` et la date du Nouvel appel ajoutés par le découpage du 088 (décision automatique, à relire). Lot prévu : J5b-4, avec le 086 et le 090.

## Contexte

Mêmes défauts que le 088 (clavier complet, « / » à taper). Champs vérifiés :

- période des statistiques : « Du » et « Au » (`src/app/stats/periode.tsx` l. 58 et 68) ;
- rapport PDF : dates de la période (`src/app/stats/rapport.tsx` l. 209) ;
- export CSV : « Du » et « Au » (`src/app/stats/export.tsx` l. 121-123) ;
- date de départ d'un membre retiré d'un groupe (`src/ui/WithdrawDialog.tsx` l. 63, dans une `Modal`) ;
- date du Nouvel appel (`src/app/appel-libre.tsx`, réécrit par le 085).

## À lire

- Fiche 088 (`maskDate`, option `format`) ; fiche 085
- Fiche 046 (dates retapées comparées à la saison et au jour de la lecture, SEC-09) ; `src/domain/statsPeriod.ts`

## Ce qui change

- Chaque champ ci-dessus passe `format="date"` : « / » automatiques, pavé numérique.
- Bouton « Annuler » de `WithdrawDialog` : il se coupe en « Annule / r » à `font_scale` 2.0 (vu au 087, capture `23-retrait-fs20-molette-bas.png`) ; le libellé tient sur une ligne ou passe entre deux mots, comme au 076 (ajouté à l'intégration du lot J5b-1, même fichier).
- Rien d'autre : périodes, comparaisons à la saison (046), messages et bandeaux SEC-09 inchangés.

## Critères d'acceptation

- [ ] Taper « 01092026 » affiche « 01/09/2026 » dans chaque champ listé, au pavé numérique (NF-06).
- [ ] Les dates reçues de l'onglet ou d'un écran précédent (« Dates… », paramètres du rapport) s'affichent telles quelles.
- [ ] Période exportée égale à la période affichée (EX-31, EX-32, fiche 046) ; bandeau SEC-09 entier et avant le bouton dans tous les états, inchangé.
- [ ] Départ d'un membre : même date enregistrée qu'avant pour une même saisie (EX-04).
- [ ] Nouvel appel : la date préremplie à aujourd'hui garde ses contrôles du 085 (EX-39).

## Tests attendus

- **Jest** (vus en échec d'abord) : saisie chiffre par chiffre dans un champ de chaque écran (texte affiché, `keyboardType`) ; tests SEC-09 et 046 existants verts sans changement de leurs assertions.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : saisie au pavé sur chaque écran, `WithdrawDialog` clavier ouvert (après le 087), captures lues.
- **Prétest sur l'A55**.
- `./scripts/test.sh` vert.

## Hors périmètre

- Heure et durée d'un créneau (090).
- Le comportement des périodes (046) et des exports.

## Questions prévues

- Aucune réservée. Un écart de comportement entre écrans (par exemple une date reçue incomplète) est noté et décidé automatiquement.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Dates des statistiques avec le même masque que le 088 | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| « Annuler » de `WithdrawDialog` coupé à la taille de texte 2,0 | (a) rangée empilée (« Annuler » puis « Retirer du groupe », pleine largeur) quand le plus long mot d'un bouton ne tient plus dans sa part, par `useStackedRow` comme l'accueil (074) ; (b) libellé réduit (`adjustsFontSizeToFit`, comme les onglets du 076) ; (c) deux moitiés | (c) deux moitiés, règle de la carte « Appel en cours » (`docs/DECISIONS.md` l. 1757) : un tiers et deux tiers comme la maquette tant que « Annuler » tient dans son tiers ; sinon deux moitiés côte à côte ; l'un sous l'autre, « Annuler » d'abord, seulement quand un mot ne tient plus dans sa moitié (`useStackedRow` appelé deux fois, sur les tiers puis sur les moitiés). D'abord (a), empilée dès que « Annuler » ne tenait plus dans son tiers | Réponse du porteur. À 411 dp : moitiés au-delà de la taille de texte 1,64, empilée au-delà de 2,47 ; en 2,0, empilée sous 357 dp ; « Retirer du groupe » peut passer sur deux lignes entre ses mots dans sa moitié | décidée par le porteur le 2026-12-03 : deux moitiés |
| Mesures de la rangée de `WithdrawDialog` | — | Marges fixes : retraits de l'écran (64), écart (10) et marges latérales de la zone sûre (`SafeAreaView` de `Screen` : `useSafeAreaInsets`, nulles sur un téléphone en portrait ; ajoutées après la revue), la rangée est hors de la carte ; boutons : marges intérieures (24), bordure du secondaire (3) ; mots : « Annuler » 55,2 en 15 pt, « Retirer » 54,7 et « groupe » 55,2 en 17 pt (avance des glyphes de Plex Sans 600, même méthode que le 074), plus 3 dp | Mêmes constantes que `RollCallEntry` ; vérifié sur l'émulateur (Résultats). Limite : les marges lues sont celles de la fenêtre de l'appli, pas celles de la `Modal` (même écran entier) | à relire |
| Tests d'écran | (a) un nouveau fichier `src/appTests/dateFieldsStats.test.tsx` (période, rapport, export, Nouvel appel) et un test du composant `src/ui/WithdrawDialog.test.tsx` (date et rangée) ; (b) un cas dans chacun des cinq tests d'écran cités | (a) | 10 fichiers en tout avec les corrections de la revue ; chaque champ a son cas, qui échoue sans son `format="date"` (vu avant le code) ; les tests SEC-09 et 046 existants ne changent pas | à relire |
| Date reçue illisible dans l'adresse du rapport ou de l'export (`du=2026-02-30`), affichée brute puis mélangée par le masque à la première frappe (« 20/26/023 ») — revue | (a) passée par le masque dès l'affichage (`maskDate('', …)`, dans chaque écran) : « 20/26/0230 », « abc » donne un champ vide ; (b) champ vide, comme `periode.tsx` ; (c) masquer dans `received` (`statsPeriod.ts`) | (a), dans les deux écrans | Le plus simple qui garde la décision du 046 (« reprises dans les champs », l'erreur s'affiche dessous, rien ne part) ; (c) toucherait le domaine des périodes, hors périmètre, et un onzième fichier. Deux assertions existantes changent de valeur attendue, sans perdre leur vérification (erreur sous le champ, bouton désactivé) : `report.test.tsx` (« 20/26/1301 ») et `attendanceExportEdges.test.tsx` (« abc » donne un champ vide) | à relire |
| Identifiants cités dans les tests et le code | — | RM-04 (format JJ/MM/AAAA, `docs/PRD.md` l. 112) pour les champs de date, avec 089 ; NF-06 pour la rangée de boutons | Revue | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Statistiques, départ d'un membre, Nouvel appel : les « / » des dates s'ajoutent tout seuls (089). »
- CHANGELOG (Corrigé) : « Retrait d'un membre : en grande taille de texte, « Annuler » et « Retirer du groupe » prennent deux moitiés, puis passent l'un sous l'autre si c'est encore trop étroit, au lieu de couper « Annuler » (089). »
- CHANGELOG (Corrigé) : « Rapport PDF et export CSV : une date illisible reçue de l'onglet s'affiche déjà au format du champ (089). »
- Architecture : `useStackedRow` sert aussi à `WithdrawDialog`, appelé deux fois (tiers puis moitiés), marges latérales de la zone sûre comptées (ligne du 074 à compléter).
- Prétest sur l'A55 : boîte « Date de départ » en grande taille de texte (deux moitiés, puis rangée empilée) et saisie au clavier Samsung.

## Résultats

- Jest, vus en échec d'abord :
  - premier passage (11 cas sur 15 avant le code : « 010 » au lieu de « 01/0 », clavier `default`, rangée absente) : `src/appTests/dateFieldsStats.test.tsx` (période, rapport, export, Nouvel appel : frappe chiffre par chiffre, pavé, dates reçues telles quelles) et `src/ui/WithdrawDialog.test.tsx` (date, même date enregistrée, rangée) ;
  - corrections (décision du porteur et revue), 3 cas en échec avant le code : deux moitiés à 411 dp en 2,0 ; date reçue illisible déjà masquée (rapport, export). Empilée à 320 dp en 2,0 ; marges latérales de la zone sûre : le cas échoue quand on retire les marges du calcul (vérifié) ;
  - tests SEC-09, 046 et EX-04 existants verts ; deux valeurs attendues changées (date reçue illisible, voir « Décisions »).
- `./scripts/test.sh` vert (243 suites, 4726 tests).
- APK de version reconstruit après les corrections, audit du binaire conforme (SEC-02), installé par `adb install -r` sur l'émulateur (411x914, densité 160) juste avant chaque série, sous le verrou ; jeu fictif du 023 poussé puis restauré à chaque série ; aucune désinstallation.
- « 27122026 » tapé au pavé numérique donne « 27/12/2026 », captures lues :
  - période des statistiques (« 271 » donne d'abord « 27/1 ») ;
  - départ d'un membre : la rangée en taille de texte 1,0 est un tiers et deux tiers, comme la maquette ;
  - Nouvel appel.
- `WithdrawDialog` à `font_scale` 2,0 : deux moitiés côte à côte, « Annuler » entier sur une ligne, « Retirer du / groupe » sur deux lignes entre ses mots (capture lue). `font_scale` remis à 1,0 et relu (1.0), 411x914 et densité 160 relus.
- Non vérifié : rangée empilée sur l'émulateur (seulement en Jest, à 320 dp) ; marges latérales de la zone sûre sur un vrai appareil (paysage, encoche) ; clavier Samsung (A55) ; iOS.
