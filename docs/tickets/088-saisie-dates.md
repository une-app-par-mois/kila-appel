# 088 — Saisie des dates : « / » automatiques, pavé numérique (formulaires)

Statut : à faire · Jalon : 5b · Zone sensible : non (mise en forme d'une saisie ; la validation des dates ne change pas) · Trivial : non

Dépend de : aucun ; après le 087 (clavier) pour les essais sur l'émulateur · Fichiers touchés : `src/domain/inputMasks.ts` (nouveau), `src/domain/inputMasks.test.ts` (nouveau), `src/ui/TextField.tsx` (120 lignes, option `format`), `src/ui/DateChips.tsx` (137 lignes), `src/app/membres/nouveau.tsx` (222 lignes, naissance), `src/app/membres/[id].tsx` (281 lignes, naissance sur la fiche), `src/app/saisons/[id].tsx` (221 lignes, début et fin), `src/app/groupes/[id]/inscrire.tsx` (169 lignes, début de l'inscription), `src/ui/components.test.tsx` (ou un nouveau test de `TextField`), cette fiche — 10 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-3, avec le 081 et le 085. **Découpage** (décision automatique de la séance de lancement) : le champ de départ de `WithdrawDialog` et la date du Nouvel appel passent au 089 (10 fichiers au plus ; `WithdrawDialog` est aussi touché par le 087, `appel-libre.tsx` par le 085 du même lot).

## Contexte

Les dates se tapent en « JJ/MM/AAAA » avec le clavier complet, barres obliques comprises (vérifié : `TextField` n'a que `phone` pour changer de clavier, `src/ui/TextField.tsx` l. 55 ; `DateChips` a son propre `TextInput`, l. 82-94, clavier par défaut). Le pavé numérique n'a pas de « / ».

Champs de date des formulaires (vérifiés, lus par `parseDisplayDate`) :

- naissance d'un nouveau membre (`src/app/membres/nouveau.tsx` l. 146-149) et de la fiche (`src/app/membres/[id].tsx` l. 215-218, enregistrée en quittant le champ) ;
- début et fin d'une saison (`src/app/saisons/[id].tsx` l. 161-175) ;
- début de l'inscription (`src/app/groupes/[id]/inscrire.tsx` l. 120) ;
- dates d'un créneau ponctuel (`src/ui/DateChips.tsx` l. 82-94, utilisé par `SlotForm`).

## À lire

- `src/ui/TextField.tsx`, `src/ui/DateChips.tsx`, `src/domain/formats.ts` (`parseDisplayDate`, `toDisplayDate`)
- `docs/PRD.md` NF-06 ; `docs/CONVENTIONS.md` (CONV-10 : le domaine sans React)

## Ce qui change

- **`src/domain/inputMasks.ts`**, fonctions pures :
  - `maskDate` : ne garde que les chiffres (8 au plus) ; le « / » apparaît à l'arrivée du chiffre suivant (« 12 » reste « 12 », « 123 » devient « 12/3 ») ; effacer un séparateur efface aussi le chiffre qui le précède (la fonction reçoit l'ancienne et la nouvelle valeur) ; un collage « 27/12/2026 » donne le même texte ;
  - `maskTime` (pour le 090, écrit ici avec ses tests) : « : » à l'arrivée du chiffre suivant ; un 0 ajouté devant un premier chiffre de 3 à 9 (« 9 » devient « 09 ») ; 4 chiffres au plus ; même règle d'effacement.
- **`TextField`** : option `format` (`'date'` ou `'time'`) : masque appliqué à chaque saisie, pavé numérique (`number-pad`), longueur bornée.
- **`DateChips`** : même masque de date et même pavé.
- Les quatre formulaires ci-dessus passent `format="date"`.
- La validation ne change pas : une date incomplète ou impossible est refusée comme avant, avec le même message.

## Critères d'acceptation

- [ ] Taper « 27122026 » affiche « 27/12/2026 » dans chaque champ de date listé ; le « / » n'apparaît qu'avec le chiffre suivant (NF-06).
- [ ] Effacer après un « / » efface le « / » et le chiffre qui le précède.
- [ ] Le pavé numérique s'ouvre sur chaque champ de date listé.
- [ ] Une valeur préremplie (fiche d'un membre, saison existante) s'affiche telle quelle et se modifie normalement.
- [ ] Les messages d'erreur et la validation sont inchangés (dates fausses refusées : RM-04) ; aucune saisie dans un journal (ABS-04).
- [ ] `maskTime` couvert par ses tests, prêt pour le 090.

## Tests attendus

- **Jest** (vus en échec d'abord) : `inputMasks.test.ts`, table de cas pour `maskDate` et `maskTime` (frappe chiffre par chiffre, effacement d'un séparateur, collage, lettres et espaces ignorés, longueur maximale) ; `TextField` avec `format` (texte affiché, `keyboardType`) ; un test d'écran par formulaire touché si les existants ne couvrent pas la saisie chiffre par chiffre.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : saisie au pavé dans chaque champ, captures lues.
- **Prétest sur l'A55** : clavier Samsung, collage.
- `./scripts/test.sh` vert.

## Hors périmètre

- Dates des statistiques (période, rapport, export), date de départ (`WithdrawDialog`) et date du Nouvel appel (089).
- Heure et durée d'un créneau (090).

## Questions prévues

- Position du curseur après un « / » ajouté (Android le garde en fin de texte ; une saisie au milieu du texte peut le déplacer) : comportement vu sur l'émulateur, décision automatique notée.
- Signature de `maskDate` (ancienne et nouvelle valeur) : choix d'architecture interne, décision automatique.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Dates : « / » automatiques (`maskDate`), pavé numérique ; séparateur à l'arrivée du chiffre suivant ; effacer un séparateur efface le chiffre qui le précède ; fonctions pures dans `src/domain/inputMasks.ts`, option `format` dans `TextField` et `DateChips` | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Découpage des champs de date entre le 088 et le 089 | (a) 088 : formulaires sans `WithdrawDialog` ni Nouvel appel, qui vont au 089 avec les statistiques ; (b) tout au 088 (12 fichiers) | (a) | 10 fichiers au plus par ticket ; `WithdrawDialog` est touché par le 087, `appel-libre.tsx` par le 085 (même lot que le 088) | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Saisie des dates : les « / » s'ajoutent tout seuls et le pavé numérique s'ouvre (088). »
- Architecture : `src/domain/inputMasks.ts`.

## Résultats
