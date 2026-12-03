# 089 — Saisie des dates : statistiques, départ d'un membre, Nouvel appel

Statut : à faire · Jalon : 5b · Zone sensible : non (mise en forme d'une saisie ; la validation et les périodes ne changent pas) · Trivial : non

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Statistiques, départ d'un membre, Nouvel appel : les « / » des dates s'ajoutent tout seuls (089). »

## Résultats
