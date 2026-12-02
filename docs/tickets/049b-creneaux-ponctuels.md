# 049b — Créneaux ponctuels : règles et dépôt

Statut : fait (PR #182 vers `main` ; PR #144 dans le groupe) · Jalon : 4 · Zone sensible : non (créneaux : aucune séance écrite ni effacée) · Trivial : non

Dépend de : **048** (type commun `SlotSchedule`), **049** (`slotRules.ts`, plusieurs groupes) · Fichiers touchés (réels, corrigés à l'intégration du lot J4-2) : `src/domain/slotRules.ts`, `src/domain/slotRules.test.ts`, `src/domain/validation.ts` (codes d'erreur), `src/data/slotsRepo.ts` (lectures des deux types ; `slot_dates`), `src/data/slotsRepo.test.ts`, `src/data/slotsOneOff.test.ts` (nouveau ; date d'effet d'un ponctuel comprise), `src/config/libelles/commun.ts` (libellés des nouveaux codes), `src/app/creneaux/index.tsx` et `src/app/creneaux/[id].tsx` (typage d'une ligne) — 9 fichiers ; `src/hooks/useSlots.ts` et `src/data/slotsScheduleFrom.test.ts`, prévus, non touchés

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

Vérifiés par Jest et `node:sqlite` (`slotRules.test.ts`, `slotsOneOff.test.ts`), aucun écran ni appareil.

- [x] EX-33 : un ponctuel de trois dates à deux groupes s'enregistre et se relit (dates triées, aucun jour).
- [x] Date hors saison, en double, mal formée, aucune date, 61 dates : refus, rien d'écrit.
- [x] Q6 : changer le type d'un créneau existant est refusé.
- [x] EX-07 : retirer d'un ponctuel une date qui a une séance enregistrée garde la séance ; modifier un ponctuel ne touche à aucune séance enregistrée.
- [x] Un hebdomadaire n'a jamais de ligne `slot_dates` ; un ponctuel en a au moins une.
- [x] SEC-05 : requêtes paramétrées ; `slotsRepo.ts` reste sous 300 lignes.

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
| Nombre de dates d'un ponctuel (Q14) | Au plus 60 ; sans limite autre que la saison | Au plus 60 | Recommandation (borne d'une saisie) ; file du porteur | en attente du porteur |
| Dates d'un ponctuel | Dans la saison active, passées acceptées ; futures seulement | Dans la saison, passées acceptées et réclamées (EX-33) | Un stage oublié se rattrape | prévue, à relire |
| `schedule_from` d'un ponctuel | Date de création ; première date | Date de création, inutilisée | Colonne NOT NULL ; seul l'hebdomadaire s'en sert | prévue, à relire |
| Retirer une date qui a une séance enregistrée | Refuser ; permettre, la séance reste | Permis, la séance reste | EX-07 : modifier un créneau ne touche aucune séance enregistrée | prévue, à relire |
| Forme de `SlotInput` | Champ `kind` ; type lu sur `weekday` | Lu sur `weekday` : hebdomadaire `{ weekday: number; dates?: never }`, ponctuel `{ weekday: null; dates: string[] }` | Même forme que `SlotSchedule` (048) ; aucun champ redondant à garder cohérent | à relire |
| Forme du `Slot` lu | Un type à `weekday: number \| null` ; type à deux cas | Deux cas, assignable à `SlotSchedule` sans `as` ; jour converti par recherche dans `[1..7]` | Le 051 retire ses `as WeeklySlot[]` sur ce contrat (test « se donne tel quel au calcul ») | à relire |
| `slot_dates` d'un hebdomadaire | Lues ; ignorées ; effacées | Ignorées à la lecture, jamais écrites ni effacées ici | 048 D2 ; contrôle croisé au 059 (test appuyé sur la ligne du jeu fictif) | à relire |
| Ponctuel sans date en base | Erreur ; `dates: []` | Lu avec `dates: []`, sans erreur | Une base fabriquée ne bloque pas la liste ; le 059 contrôlera la sauvegarde | à relire |
| Ordre des contrôles des dates | — | Vide → `DATES_REQUIRED` ; plus de 60 → `TOO_MANY_DATES` avant de lire ; format → `DATE_INVALID` (RM-04) ; doublon → `DATE_DUPLICATE` ; puis tri | Borne vue avant le parcours (SEC-06) | à relire |
| Dates reçues avec un hebdomadaire | Refus ; ignorées | Non reprises par `validateSlot` | Le type se lit sur `weekday` ; rien n'est écrit | à relire |
| Changement de type (Q6) | Code `DataError` ; `InputError` | `InputError('SLOT_KIND_CHANGED')`, « Le type d’un créneau ne change pas après sa création. » | Refus d'une saisie, affichable sous le formulaire | à relire |
| Textes des nouveaux codes | — | « Ajoutez au moins une date. », « Cette date est déjà ajoutée. », « 60 dates au plus. » | Ton des messages existants (CONV-15) | à relire |
| Saison de référence d'un ponctuel | Saison active ; saison du créneau | Saison du créneau ; hors saison → `DATE_OUTSIDE_SEASON`, rien d'écrit (création et modification) | Un créneau appartient à une saison | à relire |
| Réécriture de `slot_dates` | Toujours ; si l'ensemble change | Seulement si l'ensemble des dates change ; `schedule_from` d'un ponctuel jamais avancé | Pas d'écriture inutile | à relire |
| Date retirée qui porte une séance ou un appel en cours | Effacer ; garder | Rien n'est effacé ici | Le sort des séances non enregistrées est au 058 | à relire |
| Ordre de `listBySeason` | — | Hebdomadaires (jour, heure, identifiant), puis ponctuels (première date, heure, identifiant) ; tri en TypeScript | Les ponctuels n'ont pas de jour pour l'ordre SQL | à relire |
| Limite de 60 dates (Q14) | — | 60 appliqué (`SLOT_DATES_MAX`) | Q14 reste en attente du porteur | en attente du porteur |
| Nouveaux groupes ou nouvelle heure d'un ponctuel | (a) appliqués à toutes ses dates sans appel enregistré, passées comprises ; (b) idem, avec un avertissement dans le formulaire du 050 | (a), date d'effet jamais avancée (test « EX-07 ponctuel : nouveaux groupes appliqués aux dates passées sans appel ») | Un ponctuel n'a pas de date d'effet utile ; écart avec l'hebdomadaire, dont EX-07 ne rattache pas les séances d'avant | en attente du porteur |
| Écran d'édition devant un ponctuel | Corriger ici ; au 050 | Au 050 : l'écran l'ouvre mais ne peut pas l'enregistrer | Inatteignable avant le 050, aucun ponctuel ne se crée depuis l'écran ; branche du jalon non publiée | à relire |

## Questions pour le porteur

- **Nouveaux groupes ou nouvelle heure d'un ponctuel** : changer les groupes ou l'heure d'un ponctuel s'applique aussi à ses dates passées qui n'ont pas d'appel enregistré, alors que pour un hebdomadaire EX-07 ne rattache pas les séances d'avant. Options : (a) appliqué à toutes les dates sans appel enregistré (choix actuel, recommandé : un ponctuel se corrige souvent après coup, un stage oublié par exemple) ; (b) même règle, avec un avertissement dans le formulaire du 050. Appliqué : (a), en attente du porteur.

## À reporter

- CHANGELOG : Créneaux : créneau ponctuel à une ou plusieurs dates, dans la saison (règles et données ; écran au 050) (F-10, EX-33).
- Architecture : `slot_dates` lu et écrit par `slotsRepo.ts` (ponctuel seulement) ; `Slot` lu à deux cas, assignable à `SlotSchedule` (048) sans conversion.
- Fiche : fichiers réellement touchés (la liste d'en-tête est périmée) : `slotRules.ts` et `.test.ts`, `validation.ts`, `slotsRepo.ts` et `.test.ts`, `slotsOneOff.test.ts` (nouveau), `config/libelles/commun.ts`, `app/creneaux/index.tsx` et `[id].tsx` (typage d'une ligne) ; `useSlots.ts` et `slotsScheduleFrom.test.ts` non touchés (date d'effet d'un ponctuel testée dans `slotsOneOff.test.ts`).
- 057 : `src/hooks/useHistory.ts` (l. 113, `slot as WeeklySlot`) garde son `as` ; à retirer au 057.
- 051 : retirer les `as WeeklySlot[]` de `useRollCall.ts` et `as ReminderSlot[]` de `useReminders.ts` sur le contrat `Slot` à deux cas.
- 058 / IDEES : des dates de saison réduites après coup laissent des `slot_dates` hors saison (non contrôlé ici).
- 058 : changer l'heure d'un ponctuel pendant un appel en cours fait refuser l'enregistrement du brouillon (`NOT_A_SLOT_SESSION`).
- 050 :
  - l'écran d'édition (`src/app/creneaux/[id].tsx`) ouvre un ponctuel mais ne peut pas l'enregistrer (`weekday ?? 0` sans dates → `WEEKDAY_INVALID`, ou `SLOT_KIND_CHANGED`) ;
  - la liste et le titre de l'écran affichent un jour vide pour un ponctuel ;
  - montrer la date fautive quand une date sort de la saison (`DATE_OUTSIDE_SEASON`) ;
  - avertissement éventuel selon la réponse sur les nouveaux groupes ou la nouvelle heure d'un ponctuel.

### Non vérifié

- Aucun écran ne crée encore de ponctuel (050) : vérifié par les tests du dépôt seulement.
- Entre la fusion du 049b et celle du 051 (branche du jalon seulement), un ponctuel peut être proposé à l'appel (`useRollCall.ts`, `as WeeklySlot[]` ; `useReminders.ts`, `as ReminderSlot[]`), mais l'enregistrement le refuse encore (051). Non vérifié sur le téléphone.
- CONFORMITE (ABS-08, Q9) : à l'intégration du lot J4-2, note dans §3 : créneaux ponctuels et à plusieurs groupes, données d'organisation, aucune donnée personnelle nouvelle ; politique et stores inchangés.
