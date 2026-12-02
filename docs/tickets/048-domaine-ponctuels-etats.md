# 048 — Domaine : séances des créneaux ponctuels et états de séance

Statut : fait (PR #182 vers `main` ; PR #140 dans le groupe, après la relecture du porteur du 2026-11-30) · Jalon : 4 · Zone sensible : **oui** (moments des relances et appels manquants : notifications et calculs affichés) · Trivial : non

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

- [x] EX-33 : un ponctuel réclame un appel pour chacune de ses dates passées, dans la saison ; une date hors saison est ignorée.
- [x] EX-36 : une séance préparée reste un appel manquant après sa fin ; sa relance part.
- [x] EX-38 : une séance annulée ou non planifiée n'est ni manquante, ni relancée, ni proposée.
- [x] EX-28 : relance d'un ponctuel au début + délai, dans l'horizon de 7 jours.
- [x] EX-36 : préparable seulement avant l'heure de début et au plus 7 jours avant ; limite exacte testée, en jours de calendrier après contradiction (J+7 à 23:59 préparable, J+8 non).
- [x] Changement d'heure (dernier dimanche d'octobre et de mars) : aucune date ni heure décalée.
- [x] RM-04 : `now` invalide refusé, comme aujourd'hui.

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
| Carte « Maintenant » après une annulation (Q11) | Séance suivante proposée ; « Séance annulée » + « Rétablir » | Séance suivante proposée : `proposedSession` saute les annulées et non planifiées ; reformulée ci-dessous (D7) | Recommandation ; file du porteur | en attente du porteur |
| « 7 jours glissants » | Jusqu'à J+7 inclus ; début entre maintenant et maintenant + 7 j | Début pas encore atteint et date au plus aujourd'hui + 7 jours (J+7 inclus, jours de calendrier) | Plus simple à dire à l'écran ; une séance de J+7 au soir reste préparable le matin de J (contradicteur) | changée après contradiction, à relire |
| D1 `dates` d'un `SlotSchedule` | Facultatif ; type à deux cas | Type à deux cas : hebdomadaire `{ weekday: Weekday; dates?: never }`, ponctuel `{ weekday: null; dates: readonly IsoDate[] }` | Un ponctuel sans dates ne compile plus (cohérent avec D6) ; `WeeklySlot` reste assignable. Effet : les aides `slot(over: Partial<ReminderSlot>)` de `reminders.test.ts` et `remindersDue.test.ts` ne compilent plus (voir « Questions pour le porteur ») | changée après contradiction, à relire |
| D2 `weekday` non nul et `dates` non vide | Erreur ; hebdomadaire, dates ignorées | Hebdomadaire, dates ignorées | Le schéma n'interdit pas le cas : une sauvegarde fabriquée peut le créer (contrôle croisé à la restauration au 049b) ; ignorer les dates reste sûr, aucun calcul ne dépend d'une donnée contradictoire | à relire |
| D3 `slotDates` d'un ponctuel | Dates brutes ; triées, dédoublonnées, bornées par période et saison, sans `scheduleFrom` | Triées, dédoublonnées, bornées par période et saison ; `scheduleFrom` ignoré | Même contrat que l'hebdomadaire ; `scheduleFrom` est la date d'effet d'un horaire hebdomadaire (ticket) | à relire |
| D4 `isSlotDate` d'un ponctuel | Dans `dates` ; dans `dates` et au plus aujourd'hui | Dans `dates` et au plus aujourd'hui | Même règle « jamais future » que l'hebdomadaire (décision du 2026-11-27) | à relire |
| D5 Place de `SessionState` | `reminders.ts` ; `occurrences.ts`, réexporté | `occurrences.ts`, réexporté par `reminders.ts` ; `isSessionState` reste dans `reminders.ts` | Évite l'import circulaire ; aucun importeur existant à changer | à relire |
| D6 `sessions` de `proposedSession` | Facultatif ; obligatoire | Obligatoire, avant `now` | Un appelant qui l'oublie proposerait une séance annulée ; le typage l'empêche | à relire |
| D7 Q11 dans `proposedSession` | Séance suivante, même d'un jour précédent ; jamais une séance antérieure à l'annulée | Annulées et non planifiées retirées du classement EX-09 ; si la séance ainsi proposée est antérieure (date, puis heure) à celle que le classement aurait proposée avec l'annulée et n'est pas en cours, rien n'est proposé (une séance en cours reste proposée, 2e revue). Une séance plus tard dans la journée peut l'être, jamais le mercredi précédent | Annuler la séance du jour ne doit pas ramener l'appel d'une séance passée sur la carte (revue) | en attente du porteur (Q11 reformulée) |
| D8 Liste des séances de `loadMissingRollCalls` | Deux lectures ; une seule | Une seule (`reminderSessions`) pour la carte retirée et les appels manquants | La carte retirée de la liste est celle que l'accueil affiche | à relire |
| D9 `recorded` de la carte « Maintenant » | Déduit de la liste ; `isRecorded` | Déduit de la liste déjà chargée, sans `isRecorded` : une ligne existe pour ce créneau et cette date, quel que soit son état (règle de l'écran d'appel) | Avec `state = 'recorded'`, la carte disait « appel à faire » pour une préparée que l'écran refusait ensuite ; carte et écran passent ensemble à `state = 'recorded'` au 054 ; test du hook ajouté | changée après revue (2e passe) : règle de l'écran gardée jusqu'au 054 |
| D10 `sessionsRepo.slotSessions` | Supprimé ; laissé sans appelant | Laissé sans appelant (ses tests restent), à supprimer au 054 | Le ticket ne touche pas `sessionsRepo.ts` | à relire |
| D11 `canRecord` | Début passé ; début passé et état ouvert | Aucune séance ou séance préparée, et début atteint (minute de début comprise) | Q3 ; une séance enregistrée, annulée ou non planifiée ne se réenregistre pas | à relire |
| D12 `canCancel` | Borne future (7 jours) ; état seulement | État seulement : aucune séance ou préparée, jamais enregistrée | Q5 ne fixe aucune borne ; la séance à annuler vient d'un écran qui la borne déjà | à relire |
| D13 Annulée → non planifiée | Direct ; après « Rétablir » | Après « Rétablir » seulement (`canCancel` faux pour annulée et non planifiée) | EX-38 décrit deux issues depuis une séance ouverte ; le retour est « Rétablir » | à relire |
| D14 Calcul des 7 jours | Heures réelles ; minutes de calendrier ; jours de calendrier | Jours de calendrier (date ≤ aujourd'hui + 7), début comparé en minutes de calendrier | Suit la ligne « 7 jours glissants » ; un changement d'heure ne décale rien (testé fin octobre et fin mars) | changée après contradiction, à relire |
| D15 Refus d'enregistrer avant le début | Dans ce ticket ; à l'écran et à l'écriture | Règle posée ici (`canRecord`) ; son application à l'écran et à l'écriture revient aux 051 et 054 | Le ticket ne touche ni écran ni dépôt | à relire |

## Questions pour le porteur

- (Pour l'IA principale, avant le push des corrections) D1 à deux cas casse le typage de deux fichiers hors des 9 prévus : `src/domain/reminders.test.ts` et `src/domain/remindersDue.test.ts`, dont l'aide `slot(over: Partial<ReminderSlot>)` ne compile plus (`Partial` d'une union). Options : (1, recommandée) typer l'aide de ces deux tests en hebdomadaire, `Partial<Extract<ReminderSlot, { weekday: Weekday }>>`, sans changer aucune attente ; (2) garder `ReminderSlot` en type à un cas (`dates?` facultatif) et ne mettre les deux cas que sur `SlotSchedule`, au prix d'une conversion dans `reminders.ts` ; (3) revenir à D1 « dates facultatif ». Option (1) appliquée (commit séparé), en attente du porteur : le ticket touche 11 fichiers au lieu de 9.

## À reporter

- CHANGELOG : Séances : règles des créneaux ponctuels et des états de séance (préparée, annulée, non planifiée) ; une séance préparée reste due, une annulée ne réclame plus d'appel ; rien n'est encore branché à un écran (F-10, F-13, EX-33, EX-36, EX-38).
- Architecture : `src/domain/sessionStates.ts` (ce que permet chaque état) ; `SlotSchedule` et `SlotSession` dans `src/domain/occurrences.ts`.
- 051 / 054 (D15) : appliquer `canRecord` à l'écran d'appel et à l'enregistrement (refus avant l'heure de début) ; `canPrepare`, `canCancel`, `canRestore` aux écrans et à l'écriture des états.
- 054 (D10) : supprimer `sessionsRepo.slotSessions`, sans appelant depuis ce ticket.
- 054 : la carte « Maintenant » (`useProposedSession`, D9) et l'écran d'appel (`useRollCallTarget`, `isRecorded`) passent ensemble à `state = 'recorded'` ; `isRecorded` ne doit compter que `state = 'recorded'` ; `record()` fait passer une ligne `prepared` à `recorded` (UPDATE dans la transaction) au lieu de `ALREADY_RECORDED`, et refuse `cancelled` et `unscheduled` avec leur propre code ; refaire à l'écriture la vérification de l'occurrence (date du créneau, saison) ; appliquer `canRecord` dans `record()` (D15).
- 049b : contrôle croisé à la restauration d'une sauvegarde : des `slot_dates` seulement pour un créneau dont `weekday` est NULL (D2).

## Non vérifié

Repris du corps de la PR #140 à l'intégration du lot J4-1.

- Rien n'a été essayé sur un téléphone (règles pures, vérifiées par Jest).
- Jusqu'au 054, une séance préparée (qui ne peut venir que d'une sauvegarde fabriquée) apparaît dans les appels manquants, mais l'écran d'appel ne l'ouvre pas (« déjà enregistré »).
- Jusqu'au 054, une séance du jour peut être enregistrée avant son heure de début (`canRecord` posé, pas appliqué : D15).
