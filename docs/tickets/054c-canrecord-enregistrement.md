# 054c — Données : pas d'enregistrement avant le début de la séance (`canRecord`)

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (passage à `recorded`, `sessionRecord.ts`) · Trivial : non

Dépend de : **054a** (code `SESSION_NOT_STARTED` et son texte, fusionné) · Deuxième morceau du 054 (`docs/tickets/054-preparer-annuler-retablir-depot.md`), découpé par le porteur le 2026-11-30 en 054a, 054c, 054b, dans cet ordre.

Fichiers touchés (estimation, à préciser à la séance de lancement) : `src/data/sessionRecord.ts` (`canRecord` appliqué, signature `recordSession(db, now, input)`), `src/data/sessionsRepo.ts` (`record` passe l'heure), `src/hooks/useRollCall.ts` (heure lue au moment de l'enregistrement), `src/hooks/useRollCall.test.tsx`, `src/data/sessionRecordTiming.test.ts` (nouveau : `sessionRecord.test.ts` est à 292 lignes, `sessionRecordCommon.test.ts` à 298), tests existants qui enregistrent une séance du jour avant son heure (à recenser à la pré-analyse) — environ 6 fichiers.

## Contexte

`canRecord` (048, D15 ; Q3) refuse l'enregistrement d'une séance avant son heure de début ; il n'est toujours pas appliqué à l'écriture (reports des lots J4-1 et J4-2). Aujourd'hui une séance du jour peut être enregistrée avant son heure de début. Le 054a a déclaré `SESSION_NOT_STARTED` et son texte sans l'utiliser (plan du porteur : fichiers partagés touchés une seule fois).

## À lire

- Fiches 048 (D15), 051, 054, 054a ; `src/domain/sessionStates.ts` (`canRecord`) ; `docs/PRD.md` EX-36, RM-05

## Ce qui change

- `recordSession(db, now, input)` reçoit l'heure locale (date et heure), lue au moment de l'action par le hook (comme `useSessionState` au 054a).
- Appel de créneau : `canRecord` vérifié dans la transaction ; avant l'heure de début, refus `SESSION_NOT_STARTED`, rien d'écrit, brouillon gardé.
- La part « état de la séance » de `canRecord` (préparée reprise, annulée ou non planifiée refusée avec son propre code) reste au 054b ; à préciser à la séance de lancement.
- Reports du lot J4-4 (052b1, fusionné) : `src/app/appel.tsx` sérialise les écritures du brouillon et « Enregistrer » attend la file avant d'enregistrer : l'heure de `canRecord` est lue au moment de l'enregistrement, après cette attente ; `useRoster(groupIds, date, callKey)` ; `appel.tsx` à 300 lignes ; fichiers communs avec le 052c (`src/hooks/useRollCall.ts`, `useRollCall.test.tsx`), ordre de fusion à fixer au lancement du lot J4-5.

## Critères d'acceptation

- [ ] Q3 : séance du jour avant son heure de début : `SESSION_NOT_STARTED`, rien d'écrit, brouillon et statuts gardés ; à l'heure de début : acceptée.
- [ ] Séance d'un jour passé : acceptée ; ordre des refus existants inchangé (à fixer au plan).
- [ ] ABS-04, SEC-05.

## Tests attendus

- `src/data/sessionRecordTiming.test.ts` : avant, à et après l'heure de début ; appel sans créneau.
- `src/hooks/useRollCall.test.tsx` : l'heure est lue au moment de l'appui.

## Hors périmètre

- Séance préparée reprise, annulée ou non planifiée à l'enregistrement (054b).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement.
- Appel sans créneau (EX-39) : `canRecord` s'applique-t-il (pas d'heure de début prévue) ? Recommandation à donner au plan.
- Place du refus `SESSION_NOT_STARTED` dans l'ordre des refus (avant ou après RM-05 et le brouillon).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : une séance ne s'enregistre pas avant son heure de début (F-13, Q3).
