# 091 — Rangées un tiers / deux tiers : deux moitiés en grande taille de texte

Statut : à faire · Jalon : 5b · Zone sensible : non (mise en page de boutons ; aucune donnée, aucune règle) · Trivial : non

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

## Questions pour le porteur

## À reporter

## Résultats
