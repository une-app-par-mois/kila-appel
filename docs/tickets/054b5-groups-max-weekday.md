# 054b5 — Code : `GROUPS_MAX` et conversion du jour de la semaine partagée

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (renommage dans les dépôts du brouillon, des états de séance et de la sauvegarde ; aucun changement de comportement) · Trivial : non

Dépend de : **054b2** (fusionné, PR #166) ; après le 055 (fusionné, PR #167) · Créé le 2026-12-01 à l'intégration du lot J4-7 (reports J4-4 de la fiche 054b, confirmés par la fiche 054b2) · Fichiers touchés (à préciser au plan) : `src/domain/validation.ts`, `src/config/libelles/commun.ts`, `src/app/membres/nouveau.tsx`, `src/data/backupRows.ts`, `src/data/draftsRepo.ts`, `src/hooks/useRollCallTarget.ts`, `src/domain/slotRules.test.ts` (renommage) ; `src/data/slotsRepo.ts` (299 lignes), `src/data/sessionStatesRepo.ts`, `src/data/slotSessions.ts` (conversion du jour) — environ 10 fichiers avec la fiche : redécoupage possible au plan (renommage seul, puis jour seul).

## Contexte

`ROLL_CALL_GROUPS_MAX` (50) borne l'appel et aussi les créneaux (052b2) : son nom trompe. La conversion d'un `weekday` lu en base vers le type `Weekday` (`WEEKDAYS.find(…)`) est recopiée dans plusieurs dépôts.

## À lire

- Fiches 054b (« À reporter », reports J4-4), 054b2 (« À reporter ») ; `docs/CONVENTIONS.md`

## Ce qui change

- Renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX`, sans changer sa valeur ni les messages.
- Une seule fonction de conversion du jour de la semaine (domaine), utilisée par `slotsRepo.ts`, `sessionStatesRepo.ts` et `slotSessions.ts` (et tout autre lecteur trouvé au plan).

## Critères d'acceptation

- [ ] Aucun changement de comportement : suites existantes vertes sans changement d'attente.
- [ ] Plus aucune occurrence de `ROLL_CALL_GROUPS_MAX` ; une seule conversion du jour.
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

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (aucun changement visible).
- Architecture : conversion du jour de la semaine partagée (module à préciser).
