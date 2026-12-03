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
| Signature des masques | (a) `maskDate(previous, next)` et `maskTime(previous, next)` : texte affiché avant la saisie et texte proposé par le clavier ; (b) la nouvelle valeur seule, sans règle d'effacement | (a) | Seule façon de reconnaître l'effacement d'un séparateur (chiffres inchangés, texte plus court) et d'effacer le chiffre qui le précède, comme le veut la décision du porteur | à relire |
| Saisie au-delà de 8 chiffres (collage long, chiffre inséré au milieu d'une date complète) | (a) les 8 premiers chiffres sont gardés, la suite est ignorée ; `maxLength` 10 (5 pour l'heure) sur le champ ; (b) refuser la saisie et garder l'ancienne valeur | (a) | Un collage plus long reste utilisable ; le champ borné empêche déjà la frappe au-delà de 10 caractères | à relire |
| Lettres, espaces, « / », « . » ou « - » tapés ou collés | (a) ignorés : seuls les chiffres comptent, les séparateurs sont remis par le masque (« 27.12.2026 » → « 27/12/2026 ») ; (b) refuser la saisie | (a) | Un parcours ou un collage qui tape déjà les « / » donne le même texte, sans « / » doublé ; un collage « 2026-12-27 » devient « 20/26/1227 », refusé par la validation inchangée (RM-04) | à relire |
| Effacement d'une date complète par le dernier chiffre | (a) le « / » devenu final disparaît avec le chiffre (« 12/3 » → « 12 ») ; (b) garder « 12/ » | (a) | Même règle qu'à la frappe : le « / » n'existe qu'avec un chiffre après lui | à relire |
| Tests d'écran par formulaire | (a) pas de nouveau test d'écran : le masque est testé sur `TextField` et `DateChips` (frappe chiffre par chiffre, clavier, longueur), les formulaires passent seulement `format="date"`, vus sur l'émulateur ; (b) un test par formulaire (4 fichiers de plus) | (a) | 10 fichiers au plus ; les tests existants des formulaires (dates collées entières) passent tels quels | à relire |
| Test « erreurs sous les dates » du créneau ponctuel (`slotsOneOff.test.tsx`), qui tapait « 2026-12-27 » et vérifiait que le texte restait dans le champ | (a) taper « 27/12/26 » (date incomplète) : même erreur `DATE_INVALID`, même vérification que le texte reste ; (b) garder « 2026-12-27 » et attendre « 20/26/1227 » | (a) | Le masque remet en forme l'ancien texte ; (a) garde l'intention (erreur de format, saisie conservée) sans affaiblir l'assertion. Les tests de `TextField` ont rejoint `src/ui/choices.test.tsx` (section `TextField`) pour rester à 10 fichiers | à relire |
| Position du curseur après le masque | (a) laissée à Android, sans `selection` contrôlée ; (b) recalculer et imposer la position à chaque saisie | (a) | Vu sur l'émulateur : en fin de texte, le curseur reste en fin ; au milieu d'une date préremplie, effacer puis retaper un chiffre le garde à sa place (« 31/08/2027 » → « 31/08/027 » → « 31/08/2027 ») ; (b) ajouterait un état et du code sans cas qui le demande. À revoir au prétest sur l'A55 (clavier Samsung) | à relire |
| 11 fichiers au lieu de 10 : `src/appTests/slotsOneOff.test.tsx` doit changer (ligne ci-dessus), non prévu dans « Fichiers touchés » | (a) garder le changement dans le 088 (une ligne de test, imposée par le masque) ; (b) découper (un ticket pour une ligne de test, et un 088 rouge entre les deux) | (a) | Le test casse dès que `DateChips` reçoit le masque : il ne peut pas être reporté ; le découpage n'a de sens que pour un ticket plus gros en travail, pas pour une ligne. `src/ui/components.test.tsx`, prévu, n'est pas touché (tests dans `choices.test.tsx`) | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Saisie des dates : les « / » s'ajoutent tout seuls et le pavé numérique s'ouvre (088). »
- Architecture : `src/domain/inputMasks.ts`.

## Résultats

- Jest, vus en échec d'abord : `src/domain/inputMasks.test.ts` (module absent) et les tests `TextField` / `DateChips` (5 en échec sur l'ancien `TextField` et l'ancien `DateChips`), puis verts ; `./scripts/test.sh` vert (233 suites, 4639 tests).
- APK de version construit en local (`expo prebuild` puis `assembleRelease`), audit du binaire conforme (SEC-02), installé par `adb install -r` sur l'émulateur (411x914, densité 160, texte 1.0).
- Parcours Maestro propres au ticket (hors dépôt) : nouveau membre (frappe « 271 » → « 27/1 », « 27122026 » → « 27/12/2026 », effacements jusqu'à « 27 », « 27/12/2026 » tapé avec ses « / » sans doublement), fiche d'un membre (« 03042015 » → « 03/04/2015 »), saison préremplie (effacer et retaper au milieu), inscription (« 01092026 » → « 01/09/2026 ») : tous passés, pavé numérique ouvert, champ visible au-dessus du clavier.
- `.maestro/stage-plusieurs-groupes.yaml` (seul parcours du dépôt qui tape une date, dans `DateChips`, avec ses « / ») : passé sans modification.
- Non vérifié : clavier Samsung et collage sur l'A55 (prétest du porteur) ; iOS.
