# 048 — Domaine : séances des créneaux ponctuels et états de séance

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (moments des relances et appels manquants : notifications et calculs affichés) · Trivial : non

Dépend de : aucun · Fichiers touchés : `src/domain/occurrences.ts`, `src/domain/occurrences.test.ts` (appels de `missingRollCalls` avec l'état), `src/domain/occurrencesOneOff.test.ts` (nouveau ; `occurrences.test.ts` est à 288 lignes), `src/domain/reminders.ts` (types), `src/domain/remindersOneOff.test.ts` (nouveau), `src/domain/sessionStates.ts` (nouveau), `src/domain/sessionStates.test.ts` (nouveau), `src/hooks/useRollCall.ts` (appelants de `proposedSession` et `missingRollCalls` : séances avec leur état) — 8 fichiers, plus `src/domain/attendance.test.ts` si la signature de `isSlotDate` change (à recompter à la séance de lancement)

Découpé le 2026-11-30 (séance de découpage du jalon 4 ; découpage validé par le porteur, Q10). Lot prévu : J4-1.

## Contexte

Le domaine ne connaît que le créneau hebdomadaire (`WeeklySlot`, l. 5 de `occurrences.ts` : « hors périmètre F-10/F-13 ») et compte comme faite toute séance en base, quel que soit son état. Ce ticket pose les règles pures du jalon : dates d'un créneau ponctuel (F-10), et ce que chaque état de séance permet (F-13). Le schéma les porte déjà (`slots.weekday` nullable, `slot_dates`, `sessions.state` à 4 valeurs).

## À lire

- `docs/PRD.md` : EX-17, EX-28, EX-33, EX-36, EX-38, RM-05 ; `docs/CADRAGE.md` : glossaire (séance enregistrée, préparée, annulée, non planifiée)
- `docs/adr/ADR-004-seances-calculees.md`, `ADR-007-notifications-locales.md`
- `src/domain/occurrences.ts`, `src/domain/reminders.ts` (`closed()` l. 67-72 déjà prêt), `src/hooks/useRollCall.ts` (l. 64, 165-191)

## Ce qui change

Plan à valider à la séance de lancement du lot J4-1 (zone sensible).

- `src/domain/occurrences.ts` :
  - type commun du créneau pour le calcul (`SlotSchedule` : `weekday` nul pour un ponctuel, `dates` triées, vide pour un hebdomadaire) ; `WeeklySlot` reste le cas hebdomadaire tant que des appelants l'utilisent (casts `as WeeklySlot[]` retirés au 051) ;
  - `slotDates` : pour un ponctuel, ses dates comprises entre `from` et `to` et dans la saison ; `scheduleFrom` ne s'applique qu'à l'hebdomadaire ;
  - `isSlotDate`, `proposedSession`, `missingRollCalls` suivent ;
  - `missingRollCalls` reçoit les séances **avec leur état** : enregistrée, annulée, non planifiée ferment la date ; **préparée reste due** (EX-36 : « une séance préparée n'est comptée nulle part ») ;
  - `proposedSession` saute une séance annulée ou non planifiée et propose la suivante (Q11, file du porteur) ;
  - commentaire d'en-tête mis à jour (plus « hors périmètre F-10/F-13 »).
- `src/domain/reminders.ts` : `ReminderSlot` sur le type commun ; `plannedReminders` et `dueSessions` couvrent les ponctuels par `slotDates` ; `closed()` inchangé.
- `src/domain/sessionStates.ts` (nouveau), règles pures, l'heure en paramètre (CONV-11) :
  - **préparable** : aucune séance ou séance préparée, début strictement après maintenant et au plus maintenant + 7 jours (7 jours glissants, décision automatique) ; vrai aussi le jour même avant l'heure de début (Q3) ;
  - **enregistrable** : à partir de l'heure de début (Q3) ; jamais un jour futur (EX-09) ;
  - **annulable** (annuler ou non planifier) : aucun appel enregistré, séance passée comprise (Q5) ;
  - **rétablissable** : annulée ou non planifiée.
- `src/hooks/useRollCall.ts` : `useProposedSession` et `loadMissingRollCalls` passent les séances avec leur état (`sessionsRepo.reminderSessions`, qui le lit déjà) au lieu de `slotSessions` ; rien d'autre (les noms de groupes et les casts sont au 051).

## Critères d'acceptation

- [ ] EX-33 : un ponctuel réclame un appel pour chacune de ses dates passées, dans la saison ; une date hors saison est ignorée.
- [ ] EX-36 : une séance préparée reste un appel manquant après sa fin ; sa relance part.
- [ ] EX-38 : une séance annulée ou non planifiée n'est ni manquante, ni relancée, ni proposée.
- [ ] EX-28 : relance d'un ponctuel au début + délai, dans l'horizon de 7 jours.
- [ ] EX-36 : préparable seulement avant l'heure de début et au plus 7 jours avant ; limite exacte testée (7 jours pile, 7 jours et 1 minute).
- [ ] Changement d'heure (dernier dimanche d'octobre et de mars) : aucune date ni heure décalée.
- [ ] RM-04 : `now` invalide refusé, comme aujourd'hui.

## Tests attendus

- `src/domain/occurrencesOneOff.test.ts` : « EX-33 dates passées réclamées », « EX-33 hors saison ignorées », « EX-36 préparée encore manquante après l'heure », « EX-38 annulée ni manquante ni proposée », changement d'heure.
- `src/domain/remindersOneOff.test.ts` : « EX-28 relance d'un ponctuel », « EX-38 pas de relance d'une annulée ou non planifiée », « EX-36 relance d'une préparée ».
- `src/domain/sessionStates.test.ts` : chaque règle, limite des 7 jours, le jour même avant et après l'heure de début (Q3), séance passée annulable sans appel (Q5), refus pour une séance enregistrée.
- `src/domain/occurrences.test.ts` : appels existants adaptés à la signature, sans changer leurs attentes.

## Hors périmètre

- Lecture et écriture des dates d'un ponctuel (049b) ; écriture des états (054) ; écrans.

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30), réponses du porteur : Q3 (préparation avant l'heure, même le jour même ; enregistrement à partir du début) et Q5 (annulation tant qu'aucun appel n'est enregistré) reportées ci-dessus. Q11 (séance suivante proposée après une annulation) appliquée, en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Préparation le jour même (Q3) | Seulement les jours suivants ; avant l'heure de début, même le jour même | Avant l'heure de début, même le jour même ; enregistrement à partir du début | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Annulation (Q5) | Avant le début seulement ; tant qu'aucun appel n'est enregistré | Tant qu'aucun appel n'est enregistré, même pour une séance passée | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Carte « Maintenant » après une annulation (Q11) | Séance suivante proposée ; « Séance annulée » + « Rétablir » | Séance suivante proposée : `proposedSession` saute les annulées et non planifiées | Recommandation ; file du porteur | en attente du porteur |
| « 7 jours glissants » | Jusqu'à J+7 inclus ; début entre maintenant et maintenant + 7 j | Début entre maintenant et maintenant + 7 jours, à la minute | Même horizon que les relances (ADR-007) | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Séances : règles des créneaux ponctuels et des états de séance (préparée, annulée, non planifiée) ; une séance préparée reste due, une annulée ne réclame plus d'appel ; rien n'est encore branché à un écran (F-10, F-13, EX-33, EX-36, EX-38).
- Architecture : `src/domain/sessionStates.ts` (ce que permet chaque état) ; `SlotSchedule` dans `src/domain/occurrences.ts`.
