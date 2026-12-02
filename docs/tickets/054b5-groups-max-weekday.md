# 054b5 — Code : conversion du jour de la semaine partagée

Statut : fait (PR #182 vers `main` ; PR #170 dans le groupe) · Jalon : 4 · Zone sensible : non (lecture des créneaux, sans changement de comportement ; le renommage, qui touchait la zone sensible, est reporté par décision du porteur du 2026-12-01) · Trivial : non

Dépend de : **054b2** (fusionné, PR #166) ; après le 055 (fusionné, PR #167) · Créé le 2026-12-01 à l'intégration du lot J4-7 (reports J4-4 de la fiche 054b, confirmés par la fiche 054b2) ; réduit à la conversion du jour par le porteur le 2026-12-01 · Fichiers touchés : `src/domain/occurrences.ts`, `src/domain/weekday.test.ts` (nouveau), `src/domain/slotRules.ts`, `src/data/slotsRepo.ts`, `src/data/sessionStatesRepo.ts`, `src/data/slotSessions.ts`, la fiche — 7 fichiers. Renommage `ROLL_CALL_GROUPS_MAX` → `GROUPS_MAX` reporté (`docs/IDEES.md`).

## Contexte

`ROLL_CALL_GROUPS_MAX` (50) borne l'appel et aussi les créneaux (052b2) : son nom trompe. La conversion d'un `weekday` lu en base vers le type `Weekday` (`WEEKDAYS.find(…)`) est recopiée dans plusieurs dépôts.

## À lire

- Fiches 054b (« À reporter », reports J4-4), 054b2 (« À reporter ») ; `docs/CONVENTIONS.md`

## Ce qui change

- ~~Renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX`, sans changer sa valeur ni les messages.~~ Reporté (décision du porteur du 2026-12-01 : au prochain ticket de zone sensible qui touche `backupRows.ts`, `docs/IDEES.md`).
- Une seule fonction de conversion du jour de la semaine (domaine), utilisée par `slotsRepo.ts`, `sessionStatesRepo.ts` et `slotSessions.ts` (et tout autre lecteur trouvé au plan).

## Critères d'acceptation

- [ ] Aucun changement de comportement : suites existantes vertes sans changement d'attente.
- [ ] ~~Plus aucune occurrence de `ROLL_CALL_GROUPS_MAX` ;~~ (reporté, décision du porteur du 2026-12-01, `docs/IDEES.md`) une seule conversion du jour.
- [ ] Fichiers à 300 lignes au plus.

## Tests attendus

- Test de la conversion du jour (1 à 7 acceptés, 0, 8 et `null` selon le cas).
- Suites existantes inchangées.

## Hors périmètre

- Tout changement de règle ou de borne.

## Questions prévues

- Plan à valider par le porteur (zone sensible) ; découpage en deux si plus de 10 fichiers.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Où placer ces reports | Au 055b ; ticket à part | Ticket à part | Fichiers sans rapport avec la reprise de la préparation : le 055b dépasserait 10 fichiers | à relire (intégration du lot J4-7) |
| Périmètre du ticket (séance de lancement du lot J4-8) | Renommage et jour ; jour seul | Jour seul : mise en commun de la constante des jours, hors zone sensible ; renommage `ROLL_CALL_GROUPS_MAX` → `GROUPS_MAX` reporté | Le renommage touche `backupRows.ts` et `draftsRepo.ts` (zone sensible) : à faire au prochain ticket de zone sensible qui touche `backupRows.ts` | décision du porteur du 2026-12-01 |
| Emplacement de `WEEKDAYS` et `toWeekday` | `occurrences.ts` ; nouveau module du domaine | `src/domain/occurrences.ts` | Le type `Weekday` y vit déjà ; pas de nouveau module pour deux lignes | à relire |
| Réaction à un jour invalide | Commune (lever dans `toWeekday`) ; propre à chaque dépôt | Propre à chaque dépôt : `toWeekday` rend `undefined` ; `slotsRepo` lève une Error avec l'identifiant seul (ABS-04), `sessionStatesRepo` rend un planning null, `slotSessions` lève `InputError('WEEKDAY_INVALID')` | Aucun changement de comportement (critère d'acceptation) | à relire |
| Où tester la conversion | `occurrences.test.ts` ; nouveau fichier | Nouveau fichier `src/domain/weekday.test.ts` (1 à 7 acceptés ; 0, 8, -1, 1.5, NaN, null refusés) | Garde les suites existantes inchangées | à relire |
| `slotRules.ts` et `backupRows.ts` | Inclus ; hors périmètre | `slotRules.ts` inclus : `validateSlot` refuse un jour par `toWeekday(…) === undefined` (même comportement, validation de saisie hors zone sensible) ; `backupRows.ts` hors périmètre (zone sensible), reporté avec le renommage | Une seule règle pour « jour valide » ; `backupRows.ts` attend un ticket de zone sensible | changée après revue (/code-review et contradicteur, lot J4-8) |
| Zone sensible | Oui ; non | Non : aucune zone du cadrage touchée (lecture des créneaux seulement, sans changement de comportement) | La ligne Statut reste à mettre à jour à l'intégration | à relire |
| CHANGELOG et architecture | — | Pas de ligne CHANGELOG (rien de visible) ; une ligne ARCHITECTURE | Changement interne | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (aucun changement visible).
- Architecture : `src/domain/occurrences.ts` exporte `WEEKDAYS` (gelé) et `toWeekday(value)`, seule conversion d'un jour (lu en base ou saisie validée) vers `Weekday` (utilisée par `slotsRepo.ts`, `sessionStatesRepo.ts`, `slotSessions.ts` et `slotRules.ts`) ; chaque dépôt garde sa réaction à un jour invalide.
- `docs/IDEES.md` (décision du porteur du 2026-12-01) : renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` (sans changer valeur ni messages ; `validation.ts`, `commun.ts`, `membres/nouveau.tsx`, `backupRows.ts`, `draftsRepo.ts`, `useRollCallTarget.ts`, `slotRules.test.ts`), au prochain ticket de zone sensible qui touche `backupRows.ts`. Au même ticket, faire contrôler le jour de `backupRows.ts` par `toWeekday` (même comportement).
