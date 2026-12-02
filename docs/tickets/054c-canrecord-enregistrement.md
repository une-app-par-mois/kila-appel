# 054c — Données : pas d'enregistrement avant le début de la séance (`canRecord`)

Statut : fait (PR #182 vers `main` ; PR #157 dans le groupe) · Jalon : 4 · Zone sensible : **oui** (passage à `recorded`, `sessionRecord.ts`) · Trivial : non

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
| Plan, un seul ticket, refus à l'appui sur « Enregistrer » (écran ouvert comme aujourd'hui, texte existant de `SESSION_NOT_STARTED`, rien d'écrit, brouillon et statuts gardés), changement d'heure du créneau pendant un appel (058a) : l'appel attend la nouvelle heure | — | Tels que décidés à la séance de lancement du lot J4-5 | Renvoi, pas de recopie | décidée par le porteur le 2026-11-30 |
| Forme de l'heure | `recordSession(db, now: LocalNow, input)` ; deux paramètres `today` et `time` | `LocalNow` (`{ date, time }`), validé hors transaction ; `sessionsRepo(db, today).record(input, time)` (heure obligatoire), lectures de `sessionsRepo` inchangées | Même forme que `canRecord` et `sessionStatesRepo` (054a) | à relire |
| Erreur d'une horloge invalide (relecture) | `Error` sans code de `checkNow` ; `InputError` avec un code existant | `InputError('DATE_INVALID')` pour la date (`validateDate`), `InputError('TIME_INVALID')` pour l'heure ; aucun libellé ajouté | Code du champ en faute ; textes existants (« Date à écrire… », « Heure à écrire… ») imparfaits pour une horloge, mais le cas ne vient jamais de `new Date()` | à relire |
| Lecture de l'heure | Une `new Date()` pour la date et l'heure ; deux lectures | Une seule, dans `useRollCall().record`, au moment de l'appel du dépôt (après l'attente de la file du brouillon dans `appel.tsx`) | CONV-11 ; date et heure cohérentes autour de minuit | à relire |
| Place du refus | Avant RM-05 ; après RM-05 et le brouillon | Dernière règle de l'appel de créneau : après `NOT_FOUND`, `DATE_OUTSIDE_SEASON`, `NOT_A_SLOT_SESSION`, `ALREADY_RECORDED` (RM-05) et `checkDraft` (`DRAFT_IN_PROGRESS`), avant `checkEnrolled` (RM-03) ; ordre testé dans `sessionRecordTiming.test.ts` | Ordre des refus existants inchangé ; une séance déjà enregistrée dit « déjà enregistrée » même avant l'heure | à relire |
| Appel sans créneau (EX-39) | `canRecord` appliqué, heure de début = heure d'ouverture ; non appliqué | Règle non appliquée : l'appel sans créneau reste borné par `DATE_IN_FUTURE` et la saison (test : ouvert à 02:40, enregistré à 02:10, accepté) | Un recul d'horloge (heure d'hiver, fuseau) le bloquerait à tort | décidée par le porteur le 2026-11-30 à la relecture : règle non appliquée (changée après contradiction) |
| Partie « état » de `canRecord` | Ici ; au 054b | `canRecord(…, null, now)` : l'état reste contrôlé par RM-05 (toute ligne `sessions` refusée), le 054b passera l'état réel | Hors périmètre du ticket | à relire |
| Heures des tests existants | — | 18:00 après la séance de 17:30 (`sessionRecord`, `sessionRecordCommon`, `sessionsRepo`, `draftsRepo`, `sessionStateTriggers`, `slotsSessionsCleanup` à la nouvelle heure 18:00), 12:00 pour `fixturesBackup` (séances des jours passés), 23:59 pour `e2eBackup` (une séance du jour à 18:00 est possible en début de saison) ; constante d'une ligne, aucun fichier au-delà de 300 lignes | Changement mécanique, comportement des tests inchangé | à relire |
| Test EX-15 de `useRollCall.test.tsx` | Le garder ; le déménager | Déménagé dans `src/hooks/useRollCallRecord.test.tsx` (nouveau), avec l'heure de l'appui et le refus qui remonte | `useRollCall.test.tsx` à 298 lignes ; fichier commun avec le 052c réduit à une suppression | à relire |
| Texte | — | Inchangé (`SESSION_NOT_STARTED` du 054a, `commun.ts` non touché) | Décision du porteur du lancement | à relire |
| Nombre de fichiers | — | 16 fichiers, fiche comprise : les 15 fichiers de code nommés au plan, aucun ajouté | Taille acceptée par le porteur au lancement | décidée par le porteur le 2026-11-30 |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Appel : une séance de créneau ne s'enregistre pas avant son heure de début (F-13, Q3).
- ARCHITECTURE §4.2 : `recordSession(db, now: LocalNow, input)` applique `canRecord` du domaine dans la transaction, pour un appel de créneau seulement ; `sessionsRepo(db, today).record(input, time)` ; `useRollCall().record` lit l'horloge une fois à l'appui.
- 054b : passer l'état réel à `canRecord` (préparée reprise, annulée, non planifiée) ; place de `checkStarted` à garder après RM-05 ; appel sans créneau toujours hors de `canRecord` (décision du porteur du 2026-11-30).
- 054b, 055 : un brouillon écrit avant l'heure (Absent, Retard) face à une préparation de la même séance : lequel l'emporte à l'ouverture et à l'enregistrement.
- Non vérifié : comportement sur téléphone (message à l'appui, puis enregistrement à l'heure) ; changement d'heure du créneau pendant un appel ouvert (058a) seulement couvert par la règle `NOT_A_SLOT_SESSION` + `canRecord`, pas par un test d'écran ; passage à l'heure d'été ou d'hiver pendant un appel (minutes de calendrier, non testé de bout en bout) ; `/code-review` et `/security-review` non lancés (intégration).
