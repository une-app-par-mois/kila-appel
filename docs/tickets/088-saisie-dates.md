# 088 — Saisie des dates : « / » automatiques, pavé numérique (formulaires)

Statut : fusionné dans le groupe (PR #224) · Jalon : 5b · Zone sensible : non (mise en forme d'une saisie ; la validation des dates ne change pas) · Trivial : non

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
- `docs/CONVENTIONS.md` (CONV-10 : le domaine sans React)

## Ce qui change

- **`src/domain/inputMasks.ts`**, fonctions pures :
  - `maskDate` : ne garde que les chiffres (8 au plus) ; le « / » apparaît à l'arrivée du chiffre suivant (« 12 » reste « 12 », « 123 » devient « 12/3 ») ; effacer un séparateur efface aussi le chiffre qui le précède (la fonction reçoit l'ancienne et la nouvelle valeur) ; un collage « 27/12/2026 » donne le même texte ;
  - `maskTime` (pour le 090, écrit ici avec ses tests) : « : » à l'arrivée du chiffre suivant ; un 0 ajouté devant un premier chiffre de 3 à 9 (« 9 » devient « 09 ») ; 4 chiffres au plus ; même règle d'effacement.
- **`TextField`** : option `format` (`'date'` ou `'time'`) : masque appliqué à chaque saisie, pavé numérique (`number-pad`), longueur bornée.
- **`DateChips`** : même masque de date et même pavé.
- Les quatre formulaires ci-dessus passent `format="date"`.
- La validation ne change pas : une date incomplète ou impossible est refusée comme avant, avec le même message.

## Critères d'acceptation

- [ ] Taper « 27122026 » affiche « 27/12/2026 » dans chaque champ de date listé ; le « / » n'apparaît qu'avec le chiffre suivant (ticket 088 ; NF-06 porte sur l'accessibilité, corrigé à l'intégration).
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
| Saisie au-delà de 8 chiffres (collage long, collage entouré de texte, chiffre inséré au milieu d'une date complète) | (a) le masque garde les 8 premiers chiffres (4 pour l'heure), sans `maxLength` natif ; (b) `maxLength` 10 (5) sur le champ en plus du masque ; (c) refuser la saisie et garder l'ancienne valeur | (a) (d'abord (b)) | Le `maxLength` natif d'Android coupe le texte collé avant le masque : « Le 27/12/2026 » devenait « 27/12/2 » (contradicteur et revue). Le masque seul borne la saisie ; collage « Le 27/12/2026 » vu sur l'émulateur : « 27/12/2026 » | changée après contradiction |
| Lettres, espaces, « / », « . » ou « - » tapés ou collés | (a) ignorés : seuls les chiffres comptent, les séparateurs sont remis par le masque (« 27.12.2026 » → « 27/12/2026 ») ; (b) refuser la saisie | (a) | Un parcours ou un collage qui tape déjà les « / » donne le même texte, sans « / » doublé ; un collage « 2026-12-27 » devient « 20/26/1227 », refusé par la validation inchangée (RM-04) | à relire |
| Effacement d'une date complète par le dernier chiffre | (a) le « / » devenu final disparaît avec le chiffre (« 12/3 » → « 12 ») ; (b) garder « 12/ » | (a) | Même règle qu'à la frappe : le « / » n'existe qu'avec un chiffre après lui | à relire |
| Tests d'écran par formulaire | (a) un seul nouveau fichier, `src/appTests/dateFields.test.tsx` : pour la naissance (nouveau membre, fiche), la saison (début, fin) et l'inscription, pavé `number-pad` et frappe chiffre par chiffre jusqu'à « 27/12/2026 » ; (b) aucun test d'écran (masque testé sur `TextField` et `DateChips` seulement) | (a) (d'abord (b)) | Sans eux, retirer un `format="date"` d'un formulaire ne cassait aucun test (contradicteur) ; vérifié : chaque retrait fait échouer son cas | changée après contradiction |
| Test « erreurs sous les dates » du créneau ponctuel (`slotsOneOff.test.tsx`), qui tapait « 2026-12-27 » et vérifiait que le texte restait dans le champ | (a) taper « 27/12/26 » (date incomplète) : même erreur `DATE_INVALID`, même vérification que le texte reste ; (b) garder « 2026-12-27 » et attendre « 20/26/1227 » | (a) | Le masque remet en forme l'ancien texte ; (a) garde l'intention (erreur de format, saisie conservée) sans affaiblir l'assertion. Les tests de `TextField` ont rejoint `src/ui/choices.test.tsx` (section `TextField`) pour rester à 10 fichiers | à relire |
| Position du curseur après le masque | (a) laissée à Android, sans `selection` contrôlée ; (b) recalculer et imposer la position à chaque saisie | (a) | Vu sur l'émulateur : en fin de texte, le curseur reste en fin ; au milieu d'une date préremplie, effacer puis retaper un chiffre le garde à sa place (« 31/08/2027 » → « 31/08/027 » → « 31/08/2027 ») ; (b) ajouterait un état et du code sans cas qui le demande. À revoir au prétest sur l'A55 (clavier Samsung) | à relire |
| 12 fichiers au lieu de 10 : `src/appTests/slotsOneOff.test.tsx` (ligne plus haut) et `src/appTests/dateFields.test.tsx`, non prévus dans « Fichiers touchés » | (a) garder les deux dans le 088 ; (b) découper | (a) | `slotsOneOff` casse dès que `DateChips` reçoit le masque, il ne peut pas être reporté ; `dateFields` : tests d'écran demandés par la contradiction, un seul fichier. `src/ui/components.test.tsx`, prévu, n'est pas touché (tests de `TextField` dans `choices.test.tsx`) | à relire |
| `maskTime` : 0 ajouté devant un premier chiffre de 3 à 9 | (a) seulement quand le champ était vide (frappe ou collage) : ensuite le 0 s'efface comme un autre chiffre, « 09:30 » sans son 0 donne « 93:0 » (refusé par la validation), « 09 » effacé une fois donne « 0 », puis vide ; (b) à chaque saisie (le 0 effacé revenait aussitôt) | (a) (d'abord (b)) | Un caractère affiché doit pouvoir s'effacer (contradicteur) ; « 0 » après un effacement est cohérent : on ne peut pas savoir si le 0 a été tapé ou ajouté. Le collage « 930 » dans un champ vide donne toujours « 09:30 » | changée après contradiction |
| Identifiant cité dans le code et les noms des tests | (a) le ticket 088 ; (b) NF-06 ; (c) NF-01 | (a) | NF-06 porte sur l'accessibilité et NF-01 sur la durée d'un appel de 20 membres (PRD §NF) : aucune exigence ne couvre la saisie d'une date dans un formulaire. Les mentions de NF-06 dans « À lire » et les critères de la fiche, hors des sections que l'agent peut modifier, sont à corriger à l'intégration | à relire |
| Sans `maxLength` natif, un chiffre tapé au bout d'une date complète s'affiche une image avant d'être retiré (vu sur l'émulateur : « 27/12/20268 » pendant environ 16 ms, puis « 27/12/2026 ») | (a) l'accepter : le collage reste juste dans tous les cas ; (b) `maxLength` 10 seulement quand la date est complète : plus de clignotement, mais un collage sur une date complète sélectionnée est coupé (« Le 27/12/2 ») ; (c) sélection contrôlée et refus natif, plus de code | (a) | Une image, sans effet sur la valeur, contre une saisie fausse en (b) ; facile à défaire (une ligne dans `TextField` et `DateChips`) | en attente du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Saisie des dates : les « / » s'ajoutent tout seuls et le pavé numérique s'ouvre (088). »
- Architecture : `src/domain/inputMasks.ts`.
- Fiche : « À lire » et le premier critère citent NF-06 (accessibilité) : à remplacer par le ticket 088 (décision ci-dessus).
- Jalon 7 (iOS) : le pavé numérique n'a pas de touche Retour, `onSubmitEditing` de `DateChips` n'y sert plus ; vérifier que le bouton « + » et l'appui hors du champ suffisent.
- Prétest sur l'A55 : effacer un « / » ou un chiffre au milieu d'une date complète (les chiffres se décalent), position du curseur, collage d'une date entourée de texte.

## Résultats

- Jest, vus en échec d'abord : `src/domain/inputMasks.test.ts` (module absent) et les tests `TextField` / `DateChips` (5 en échec sur l'ancien code), puis verts.
- Corrections après revue et contradiction, vues en échec d'abord : 5 tests (`maxLength` natif absent, collage « Le 27/12/2026 », 0 ajouté de `maskTime` qui s'efface) ; `src/appTests/dateFields.test.tsx` échoue sur son cas quand on retire le `format="date"` de chacun des 4 formulaires.
- `./scripts/test.sh` vert (234 suites, 4646 tests).
- APK de version construit en local (`expo prebuild` puis `assembleRelease`), audit du binaire conforme (SEC-02), installé par `adb install -r` sur l'émulateur (411x914, densité 160, texte 1.0).
- Parcours Maestro propres au ticket (hors dépôt), tous passés : nouveau membre (« 271 » → « 27/1 », « 27122026 » → « 27/12/2026 », effacements jusqu'à « 27 », « 27/12/2026 » tapé avec ses « / » sans doublement), collage « Le 27/12/2026 » → « 27/12/2026 », chiffres tapés au bout d'une date complète (valeur inchangée, une image de clignotement : décision « en attente du porteur »), fiche d'un membre (« 03042015 » → « 03/04/2015 »), saison préremplie (effacer et retaper au milieu, curseur gardé), inscription (« 01092026 » → « 01/09/2026 ») ; pavé numérique ouvert, champ visible au-dessus du clavier.
- `.maestro/stage-plusieurs-groupes.yaml` (seul parcours du dépôt qui tape une date, dans `DateChips`, avec ses « / ») : passé sans modification.
- Non vérifié : clavier Samsung et collage sur l'A55 (prétest du porteur) ; iOS.
