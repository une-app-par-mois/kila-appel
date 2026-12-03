# 091 — Rangées un tiers / deux tiers : deux moitiés en grande taille de texte

Statut : fusionné dans le groupe (091a : PR #235 ; 091b : PR #236) · Jalon : 5b · Zone sensible : non (mise en page de boutons ; aucune donnée, aucune règle) · Trivial : non

Dépend de : 089 (fusionné, PR #233 : règle appliquée à `WithdrawDialog`) · Fichiers touchés (estimation) : un composant commun de rangée (par exemple `src/ui/DuoRow.tsx`, logique sortie de `src/ui/WithdrawDialog.tsx`) et son test, `src/ui/WithdrawDialog.tsx`, `src/ui/ConfirmDialog.tsx`, `src/ui/RestoreSummary.tsx`, `src/app/tout-effacer.tsx`, `src/app/seances/[id].tsx`, `src/app/groupes/[id]/index.tsx`, `src/app/groupes/[id]/inscrire.tsx`, `src/app/membres/index.tsx`, `src/app/(tabs)/stats.tsx`, cette fiche — **plus de 10 : à découper au lancement** (par exemple 091a : composant, `WithdrawDialog`, `ConfirmDialog`, `RestoreSummary`, `tout-effacer` ; 091b : les écrans).

Créé à l'intégration du lot J5b-4 (2026-12-03), sur la décision du porteur du même jour (089) : « deux moitiés », et « même règle pour toutes les boîtes de confirmation plus tard ».

## Contexte

La maquette utilise partout le même gabarit de rangée `.duo` (bouton secondaire au tiers, bouton principal aux deux tiers, `scripts/maquettes.mjs`). En très grande taille de texte, le mot du bouton au tiers (« Annuler », « Archiver »…) se coupe au milieu. Au 089, le porteur a choisi pour `WithdrawDialog` : un tiers et deux tiers en taille normale ; **deux moitiés** côte à côte quand le plus long mot du tiers ne tient plus ; empilées (bouton secondaire d'abord) seulement si un mot ne tient plus dans sa moitié. La carte de la séance de l'accueil garde sa règle à elle (074 : empilée sous le seuil, décision du porteur du 2026-12-02).

## À lire

- Fiches 089 (décisions, mesures), 074 et 076 ; `src/hooks/useStackedRow.ts` ; `src/ui/WithdrawDialog.tsx`
- `docs/PRD.md` NF-05, NF-06 ; `design/CHARTE.md`

## Ce qui change

- La logique de `WithdrawDialog` (deux appels de `useStackedRow`, marges latérales de la zone sûre) devient un composant commun de rangée.
- Toutes les rangées un tiers / deux tiers de l'appli l'utilisent (liste ci-dessus). La carte de la séance de l'accueil (`RollCallEntry`) n'est pas touchée.
- Rendu inchangé en taille de texte normale.

## Critères d'acceptation

- [ ] Aucun mot de bouton coupé à 320 dp ni à 411 dp, en taille de texte 1,0, 1,3 et 2,0 (NF-05, NF-06).
- [ ] En taille normale, chaque rangée reste au tiers et aux deux tiers (maquette).
- [ ] L'ordre lu par le lecteur d'écran ne change pas (bouton secondaire d'abord).

## Tests attendus

- Jest (vus en échec d'abord) : le composant commun (tiers, moitiés, empilé, marges) ; un cas par écran qui l'adopte, ou un contrôle statique qu'aucune rangée `flex={2}` ne reste hors du composant.
- Émulateur seul (`emulator-5554`, 411x914, `adb install -r`) : captures en 1,0 et 2,0 de quelques boîtes, `font_scale` remis à 1.0.
- `./scripts/test.sh` vert.

## Hors périmètre

- La carte de la séance de l'accueil (074) ; les pastilles de la frise (076).

## Questions prévues

- Découpage : décision automatique au lancement.
- Une rangée dont le bouton secondaire est destructif (« Supprimer la séance ») : même règle (recommandé).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage (plus de 10 fichiers) | (a) 091a : composant commun et son test, `WithdrawDialog`, `ConfirmDialog`, `RestoreSummary`, `tout-effacer` ; 091b : `seances/[id]`, `groupes/[id]/index`, `groupes/[id]/inscrire`, `membres/index`, `(tabs)/stats` ; (b) un ticket par écran | (a) | Proposition de la fiche, appliquée au lancement du lot ; 091a d'abord, les écrans s'appuient ensuite sur le composant | à relire |
| Mesure des mots des boutons, quand les libellés changent d'une boîte à l'autre (`ConfirmDialog` en reçoit une dizaine) | (a) table des avances de glyphes d'IBM Plex Sans SemiBold, lue dans `assets/fonts/IBMPlexSans-SmBld.ttf` (`hmtx`, 1000 unités), dans `src/ui/textWidth.ts`, et le plus long mot calculé sur le libellé, plus 3 dp comme au 089 ; (b) mots mesurés à la main et passés par chaque appelant ; (c) un mot le plus long supposé | (a) | Même méthode qu'aux 074 et 089 (« Annuler » 55,2 en 15 pt, « groupe » 55,2 en 17 pt, retrouvés par le test), sans constante à tenir à jour à chaque libellé. Sans crénage. Un signe absent de la table compte un cadratin entier (plus large que tout glyphe de la police) : la rangée change trop tôt plutôt que de couper un mot. Les mots ne se coupent qu'aux espaces ordinaires (l'espace insécable lie ses voisins) | à relire |
| Composant commun | — | `src/ui/DuoRow.tsx` : l'écran donne ses marges fixes (`fixed`, ici `SCREEN_SIDES` = retraits de `Screen`, 64), ses deux boutons (libellé, variante, état) et l'espace au-dessus ; le composant ajoute l'écart (10) et les marges latérales de la zone sûre (lues dans `SafeAreaInsetsContext`, voir plus bas), mesure les mots et appelle `useStackedRow` sur les tiers puis sur les moitiés. Taille du texte et bordures des variantes recopiées de `Button` (`DUO_TEXT`), vérifiées par un test contre `Button` | `Button` n'est pas modifié (10 fichiers au plus) ; si ses tailles changent, le test échoue | à relire |
| Ordre des trois formes, et mot du bouton principal qui ne tient plus | (a) un tiers et deux tiers tant que les deux mots y tiennent ; sinon deux moitiés si les deux mots y tiennent ; sinon l'un sous l'autre (`stacked` = ni les tiers ni les moitiés) ; (b) empilée dès qu'un mot ne tient pas dans sa moitié, même si les tiers tiennent (premier code) | (a) | Règle du porteur du 089, dans l'ordre. Le premier code empilait « Supprimer définitivement » dès la taille de texte 1,21 à 411 dp et dès 1,0 à 320 dp, contre la maquette (revue). Désormais, à 411 dp : tiers jusqu'à 1,61, puis l'un sous l'autre (« définitivement » ne tient pas non plus dans sa moitié) ; à 320 dp : tiers jusqu'à 1,10 | changée après revue |
| Seuils de `WithdrawDialog` | — | Mots mesurés par la table : 58,2 au lieu de 58 (arrondi du 089). À 411 dp : moitiés au-delà du texte 1,64 (inchangé), empilée au-delà de 2,46 (au lieu de 2,47) ; en 2,0, empilée sous 358 dp (au lieu de 357). Tests du 089 inchangés et verts | Écart sous le dixième de dp | à relire |
| Zone sûre absente (`SafeAreaProvider` manquant) | (a) le composant lit `SafeAreaInsetsContext` et prend des marges nulles sans lui ; (b) le test de l'écran de récupération rendu dans un `SafeAreaProvider` (premier choix) | (a) | L'écran de récupération ne doit jamais planter ; `useSafeAreaInsets` lève une erreur sans fournisseur. `recovery.test.tsx` est inchangé et passe ; les tests du 089 et du 091a simulent les marges en fournissant le contexte (`SafeAreaProvider` imité) | changée après contradiction |
| Boîtes de confirmation de la carte de l'accueil (`RollCallEntry` : « Revenir » / « Abandonner », « Garder la séance »…) | — | Elles passent par `ConfirmDialog`, donc par la règle commune ; la rangée de la carte elle-même garde la règle du 074 | La fiche ne réserve que la carte (074) | à relire |
| Bouton secondaire destructif (`destructiveSecondary`, « Supprimer la séance ») | — | Accepté par `DuoRow`, même règle (bordure et taille du texte d'un bouton secondaire) ; servira au 091b | Recommandation de la fiche | à relire |
| « Annuler » de `WithdrawDialog` pendant le retrait | — | Désactivé (`disabled: busy`), comme dans `ConfirmDialog`, la restauration et Tout effacer | Revue | à relire |
| 091b Contrôle des écrans | (a) un test d'écran par rangée et un contrôle statique : aucune part de 2 (`flex={2}`, `flex: 2` dans un style, valeur conditionnelle) hors d'une liste d'exceptions explicite, `DuoRow.tsx` et `RollCallEntry.tsx` ; (b) l'un des deux | (a) | Le contrôle statique attrape une rangée oubliée ou ajoutée plus tard (motif vérifié sur des faux cas, et sur un `flex: 2` ajouté pour l'essai dans un style des statistiques) ; les tests d'écran vérifient les marges données par chaque écran. `RollCallEntry` garde sa règle (074) | changée après revue |
| 091b Fiche d'un groupe : « Archiver » sans « Ajouter des membres » (saison non active), « Désarchiver » | (a) seul sur toute la largeur, hors `DuoRow`, comme avant ; (b) `DuoRow` accepterait un seul bouton | (a) | Un bouton seul n'a pas de part à partager ; `DuoRow` reste à deux boutons | à relire |
| 091b Membres, aucun membre : la rangée est dans la carte (maquette) | (a) marges de la carte comptées (retraits de l'écran + `CARD_SIDES`, exporté par `Card.tsx` : 2 × (14 + 1), 94 dp en tout) ; (b) retraits de l'écran seuls | (a) | Sinon la rangée garderait les tiers alors que le mot ne tient plus : à 411 dp en 1,3, moitiés dans la carte, tiers sous la liste (testé). Constante dans `Card.tsx` pour ne pas recopier ses marges (revue) | à relire |
| 091b Statistiques : écart entre « Exporter (CSV) » et « Rapport PDF » | (a) 10 dp, celui de `DuoRow` et de la maquette (`.duo{gap:10px}`) ; (b) 8 dp comme avant | (a) | Retour à la maquette ; seul écart de rendu en taille normale, 2 dp. Les deux boutons restent secondaires (maquette `btn-s deuxtiers`) | à relire (contradicteur d'accord, maintenue) |
| 091b 320 dp en taille de texte 1,0 : le critère « en taille normale, chaque rangée reste au tiers » ne tient plus pour deux rangées | (a) la règle du porteur s'applique aussi à la largeur : deux moitiés dès que le mot ne tient pas au tiers ; (b) garder le tiers à 320 dp, au prix d'un mot coupé | (a), appliqué | À 320 dp, « Supprimer » (« Supprimer la séance ») demande 76,6 dp au tiers pour 65 disponibles ; « Importer (CSV) » bascule de justesse (seuil de taille de texte 0,99). Ces deux rangées passent en deux moitiés dès la taille 1,0. À 411 dp, toutes restent au tiers et aux deux tiers en 1,0 ; la maquette (411 dp) est inchangée. Facile à défaire (file du porteur : ajuste un critère de la fiche) | en attente du porteur |
| 091b `accessibilityLabel` des boutons | — | Aucune des rangées reprises n'en a : `DuoRow` n'est pas modifié | Consigne : l'ajouter seulement si un écran en a un | à relire |
| 091b Inscription : libellé du bouton principal qui change avec la sélection (« Inscrire », « Inscrire 1 membre », « Inscrire 2 membres ») | (a) mesuré sur sa forme la plus longue, `t.submit(2)` (nouveau champ `measure` de `DuoRow`) : la rangée garde la même forme pendant toute la sélection ; (b) mesuré sur le libellé du moment | (a) | En (b), la rangée changeait de forme en cochant un deuxième membre en taille 2,0 (moitiés puis l'un sous l'autre) | à relire |
| 091b Marges de la zone sûre sur tablette (défaut du 091a) | — | Retirées de la fenêtre avant le plafond de la colonne de contenu (640 dp) : min(fenêtre − marges, 640). `useStackedRow` n'est pas modifié : `DuoRow` ne compte que la part des marges qui dépasse le plafond | Revue | à relire |

## Questions pour le porteur

## À reporter

- 091b CHANGELOG (Corrigé) : « Détail d'une séance, fiche d'un groupe, inscription, membres et statistiques : en grande taille de texte, les deux boutons du bas prennent deux moitiés, puis passent l'un sous l'autre, au lieu de couper un mot (091b). »
- 091b Architecture : `DuoRow` est aussi utilisé par `seances/[id]`, `groupes/[id]/index`, `groupes/[id]/inscrire`, `membres/index` (marges de la carte quand la liste est vide) et `(tabs)/stats` ; plus aucune rangée `flex={2}` hors de `DuoRow` (contrôle statique `src/appTests/duoRowScreens.test.tsx`) ; `CARD_SIDES` exporté par `src/ui/Card.tsx` ; champ `measure` de `DuoRow` (forme la plus longue d'un libellé).

- CHANGELOG (Corrigé) : « Boîtes de confirmation, retrait d'un membre, restauration et Tout effacer : en grande taille de texte, les deux boutons prennent deux moitiés, puis passent l'un sous l'autre, au lieu de couper un mot (091a). »
- Architecture : `src/ui/DuoRow.tsx`, rangée un tiers / deux tiers commune (`WithdrawDialog`, `ConfirmDialog`, `RestoreActions`, Tout effacer) : `useStackedRow` appelé sur les tiers puis sur les moitiés, écart et marges latérales de la zone sûre comptés ; mots mesurés par `src/ui/textWidth.ts` (avances des glyphes d'IBM Plex Sans SemiBold). Ligne du 074 et du 089 à compléter ; le 091b l'étend aux écrans.
- Prétest sur l'A55 : une boîte de confirmation (« Supprimer définitivement ») et Tout effacer en grande taille de texte.

## Résultats

- Jest, vus en échec d'abord :
  - `src/ui/DuoRow.test.tsx` sans le composant : suite en échec (`@/ui/DuoRow` introuvable) ;
  - cas des boîtes (`DuoRow.test.tsx` : `ConfirmDialog` « Faire un autre appel » en moitiés et « Supprimer définitivement » empilée, restauration empilée en 2,0 et au tiers en 1,0 ; `eraseAllEdges.test.tsx` : Tout effacer en moitiés en 2,0) : 5 cas en échec sur l'ancien code de `ConfirmDialog`, `RestoreSummary` et `tout-effacer`, verts après ;
  - composant : tiers à 411 et 320 dp en 1,0, moitiés à 320 dp en 1,3 et à 411 dp en 2,0, empilée à 320 dp en 2,0, marges fixes (texte 1,6 : tiers avec les retraits de l'écran, moitiés avec 40 dp de plus), marges latérales de la zone sûre ; mesure des mots (« Annuler », « groupe ») ; tailles et bordures des variantes comparées à `Button` ;
  - tests du 089 (`WithdrawDialog.test.tsx`) verts, leurs assertions inchangées ; les marges de la zone sûre y sont maintenant simulées par le contexte de `SafeAreaProvider` (voir « Décisions ») ; `recovery.test.tsx` inchangé et vert.
  - corrections de la revue, 6 cas en échec avant le code : « Supprimer définitivement » au tiers à 411 dp en 1,3 et à 320 dp en 1,0 ; écran de récupération sans fournisseur de zone sûre (3 cas de `recovery.test.tsx`) ; « Annuler » désactivé pendant le retrait. Puis « Supprimer définitivement » empilée à 411 dp en 2,0 et rangée sans fournisseur au tiers, verts.
- `./scripts/test.sh` vert (244 suites, 4757 tests, après la revue).
- APK de version construit en local, audit du binaire conforme (SEC-02), installé par `adb install -r` sur l'émulateur (411x914, densité 160) avant chaque série, sous le verrou ; jeu fictif du 023 poussé puis restauré par le sélecteur ; aucune désinstallation ; « Tout effacer » ouvert puis « Garder », rien d'effacé. Captures lues :
  - taille de texte 1,0 : restauration, suppression d'un membre (`ConfirmDialog`) et Tout effacer au tiers et aux deux tiers, comme avant ;
  - taille de texte 2,0 : Tout effacer en deux moitiés (« Garder », « Tout / effacer » entre ses mots) ; suppression d'un membre et restauration l'une sous l'autre, le bouton secondaire d'abord, aucun mot coupé.
  - `font_scale` remis à 1.0 et relu (1.0) ; 411x914 et densité 160 relus.
- Après les corrections de la revue : APK reconstruit, audit conforme, `adb install -r` sous le verrou, jeu fictif restauré ; suppression d'un membre en taille de texte 1,3 : « Garder » au tiers et « Supprimer définitivement » aux deux tiers, aucun mot coupé (capture lue). `font_scale` remis à 1.0 et relu ; 411x914 et densité 160 relus.
- Constat, rien changé : empilé, le bouton secondaire est moins haut que le principal (hauteurs de `Button`, déjà ainsi au 089).
- Non vérifié : rangée à 320 dp sur l'émulateur (seulement en Jest) ; taille de texte 1,3 sur l'émulateur ; marges latérales de la zone sûre sur un vrai appareil (paysage, encoche) ; écran de récupération sur l'appareil ; iOS.
- 091b Jest, vus en échec d'abord (`src/appTests/duoRowScreens.test.tsx`, 8 cas en échec sur l'ancien code : 7 rangées introuvables, et le contrôle statique qui trouvait `flex={2}` dans les cinq écrans), verts après :
  - contrôle statique : aucun `flex={2}` dans le code hors tests ;
  - détail d'une séance : tiers en 1,0, l'un sous l'autre en 2,0 (« Supprimer la séance » d'abord), moitiés à 320 dp en 1,0 ;
  - fiche d'un groupe : tiers en 1,0, moitiés en 1,6, l'un sous l'autre en 2,0 ;
  - inscription : en 2,0, l'un sous l'autre avec 0, 1 et 2 membres cochés (mesure sur « Inscrire 2 membres », revue) ;
  - membres : tiers en 1,3 sous la liste, moitiés en 1,3 dans la carte (aucun membre), l'un sous l'autre en 2,0 ;
  - statistiques : tiers en 1,0, moitiés en 2,0.
- 091b `./scripts/test.sh` vert (245 suites, 4765 tests). Tests existants des écrans inchangés et verts.
- 091b APK de version construit en local, audit du binaire conforme (SEC-02), `adb install -r` sous le verrou (`emulator-5554`, 411x914, densité 160) ; jeu fictif du 023 (`kila-e2e-statistiques.db`) restauré par le sous-parcours `restaurer.yaml` ; aucune désinstallation. Captures lues :
  - taille de texte 1,0 : statistiques, détail d'une séance et fiche d'un groupe au tiers et aux deux tiers, comme la maquette (« Exporter (CSV) » et « Supprimer la séance » sur deux lignes entre leurs mots, comme avant) ;
  - taille de texte 2,0 : statistiques en deux moitiés ; détail d'une séance et fiche d'un groupe l'un sous l'autre, le bouton secondaire d'abord ; aucun mot coupé ;
  - `font_scale` remis à 1.0 et relu (1.0) ; 411x914 et densité 160 relus ; dossier `android/` supprimé.
- 091b Corrections de la revue, vues en échec d'abord (4 cas) : tablette 1000 dp, texte 2,8, marges de 30 dp (tiers attendus, moitiés avant) ; `measure` (« Inscrire 1 membre » mesuré sur « Inscrire 2 membres ») ; `CARD_SIDES` comparé au style de `Card` (absent avant) ; inscription en 2,0 de la même forme avec 0, 1 et 2 membres cochés. Motif du contrôle statique : 11 cas, vrais et faux ; un `flex: 2` ajouté pour l'essai dans `stats.tsx` est trouvé, puis retiré. Rendu à 411 dp en 1,0 inchangé : pas de nouveau passage sur l'émulateur.
- 091b Non vérifié : inscription et membres sur l'émulateur (seulement en Jest) ; 320 dp et taille 1,3 sur l'émulateur ; iOS.
