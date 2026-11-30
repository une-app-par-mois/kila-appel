# 049b — Créneaux ponctuels : règles et dépôt

Statut : à faire · Jalon : 4 · Zone sensible : non (créneaux : aucune séance écrite ni effacée) · Trivial : non

Dépend de : **048** (type commun `SlotSchedule`), **049** (`slotRules.ts`, plusieurs groupes) · Fichiers touchés : `src/domain/slotRules.ts`, `src/domain/slotRules.test.ts`, `src/domain/validation.ts` (codes d'erreur), `src/data/slotsRepo.ts` (lectures sans `weekday IS NOT NULL`, l. 73, 79, 111, 149, 157 ; `slot_dates`), `src/data/slotsOneOff.test.ts` (nouveau), `src/data/slotsScheduleFrom.test.ts` (date d'effet d'un ponctuel), `src/hooks/useSlots.ts` (types) — 7 fichiers

Découpé le 2026-11-30 du 049 (voir la fiche 049). Lot prévu : J4-2.

## Contexte

F-10 : un créneau sans jour de semaine, avec une ou plusieurs dates (stage, rattrapage). Le schéma a `slot_dates` (migration 1, l. 85-89) ; le dépôt ne lit et n'écrit que des créneaux hebdomadaires.

## À lire

- `docs/PRD.md` : EX-07, EX-33, RM-04, RM-05 ; fiches 048, 049
- `src/data/migrations.ts` (l. 66-70, 85-89), `src/data/slotsRepo.ts`

## Ce qui change

- `src/domain/slotRules.ts` : `SlotInput` porte le type (`weekly` ou `oneOff`) ; un hebdomadaire a un jour et aucune date ; un ponctuel n'a pas de jour, a **1 à 60 dates** (Q14, file du porteur), au format RM-04, sans doublon, triées ; codes `DATES_REQUIRED`, `DATE_DUPLICATE`, `TOO_MANY_DATES` dans `validation.ts`.
- `src/data/slotsRepo.ts` :
  - lit les deux types (`weekday` nul pour un ponctuel) et leurs dates (`Slot.dates`, triées) ;
  - `create` d'un ponctuel : dates dans la saison du créneau (`DATE_OUTSIDE_SEASON`), passées acceptées (elles réclameront un appel, EX-33) ; `schedule_from` = date de création, inutilisé pour un ponctuel ;
  - `update` : le type ne change pas (Q6 : fixé à la création ; refus `SLOT_KIND_CHANGED`) ; dates remplacées en entier ; la date d'effet n'est avancée que pour un hebdomadaire ; retirer une date qui a une séance enregistrée est permis, la séance reste (EX-07) ;
  - `deletionImpact` et `remove` acceptent un ponctuel (l'effacement des séances non enregistrées est au 058).
- `src/hooks/useSlots.ts` : types seulement.
- Report du lot J4-1 : `SlotSchedule` (048) est un **type à deux cas** (hebdomadaire `{ weekday: Weekday; dates?: never }`, ponctuel `{ weekday: null; dates }`) ; le `Slot` lu par le dépôt doit pouvoir s'y convertir sans `as`. `SlotInput` (049, `src/domain/slotRules.ts`) porte `groupIds`.
- Contrôle croisé à la restauration (048, D2 : des `slot_dates` seulement si `weekday` est NULL ; un ponctuel a au moins une date) : **au 059**, qui traite la sauvegarde (décision automatique de l'intégration du lot J4-1) ; hors de ce ticket.

## Critères d'acceptation

- [ ] EX-33 : un ponctuel de trois dates à deux groupes s'enregistre et se relit (dates triées, aucun jour).
- [ ] Date hors saison, en double, mal formée, aucune date, 61 dates : refus, rien d'écrit.
- [ ] Q6 : changer le type d'un créneau existant est refusé.
- [ ] EX-07 : retirer d'un ponctuel une date qui a une séance enregistrée garde la séance ; modifier un ponctuel ne touche à aucune séance enregistrée.
- [ ] Un hebdomadaire n'a jamais de ligne `slot_dates` ; un ponctuel en a au moins une.
- [ ] SEC-05 : requêtes paramétrées ; `slotsRepo.ts` reste sous 300 lignes.

## Tests attendus

- `src/domain/slotRules.test.ts` : « EX-33 dates d'un ponctuel » (1, 60, 61, doublon, format).
- `src/data/slotsOneOff.test.ts` : création, lecture, modification, type fixé, date hors saison, date retirée avec une séance enregistrée.
- `src/data/slotsScheduleFrom.test.ts` : date d'effet d'un ponctuel égale à sa création, jamais avancée.

## Hors périmètre

- Écran (050) ; appel d'un ponctuel (051) ; séances non enregistrées d'un créneau modifié ou supprimé (058) ; contrôle de la sauvegarde (059).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q6 (type fixé à la création) reportée ; Q14 (au plus 60 dates) appliquée, en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Type modifiable (Q6) | Fixé à la création ; modifiable | Fixé à la création | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Nombre de dates d'un ponctuel (Q14) | Au plus 60 ; sans limite autre que la saison | Au plus 60 | Recommandation (borne SEC-06 d'une saisie) ; file du porteur | en attente du porteur |
| Dates d'un ponctuel | Dans la saison active, passées acceptées ; futures seulement | Dans la saison, passées acceptées et réclamées (EX-33) | Un stage oublié se rattrape | prévue, à relire |
| `schedule_from` d'un ponctuel | Date de création ; première date | Date de création, inutilisée | Colonne NOT NULL ; seul l'hebdomadaire s'en sert | prévue, à relire |
| Retirer une date qui a une séance enregistrée | Refuser ; permettre, la séance reste | Permis, la séance reste | EX-07 : modifier un créneau ne touche aucune séance enregistrée | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Créneaux : créneau ponctuel à une ou plusieurs dates, dans la saison (règles et données ; écran au 050) (F-10, EX-33).
- Architecture : `slot_dates` lu et écrit par `slotsRepo.ts` (ponctuel seulement).
- CONFORMITE (ABS-08, Q9) : à l'intégration du lot J4-2, note dans §3 : créneaux ponctuels et à plusieurs groupes, données d'organisation, aucune donnée personnelle nouvelle ; politique et stores inchangés.
