# 058b — Confirmations de membre et de saison, dates de ponctuel hors saison

Statut : fait (PR #182 vers `main` ; PR #156 dans le groupe) · Jalon : 4 · Zone sensible : **oui** (confirmations d'effacement, ABS-05 ; changement des dates d'une saison) · Trivial : non

Dépend de : **058a** (séances non enregistrées d'un créneau modifié ou supprimé, fusionné) · Deuxième morceau du 058 (`docs/tickets/058-creneau-modifie-seances.md`), découpé par le porteur le 2026-11-30 (lancement du lot J4-4). Lot prévu : J4-5.

Fichiers touchés (estimation de l'intégration du lot J4-4, à préciser à la séance de lancement) : `src/data/membersRepo.ts` (`deletionImpact`, l. 173), `src/data/seasonsRepo.ts` (`deletionImpact`, l. 173-180 ; `expectDatesFit`, l. 46), `src/data/deletionCounts.test.ts` (nouveau), et, selon la réponse à la question des dates de ponctuel, un test de `seasonsRepo` et un libellé (`src/config/libelles/`) — environ 4 à 6 fichiers.

## Contexte

Depuis le 054a, une séance peut être préparée, annulée ou non planifiée, avec des statuts de présence. Les confirmations de suppression d'un membre et d'une saison comptent toutes les lignes `attendances` comme des « présences », celles d'une préparation comprises. Le 058a efface les séances non enregistrées d'un créneau modifié ou supprimé ; il reste les comptes des confirmations et les dates d'une saison réduites après coup.

## À lire

- `docs/PRD.md` EX-01, EX-36 ; `CLAUDE.md` ABS-05 ; fiches 009b, 011b, 049b, 054a, 058 (lignes « prévue, à relire »), 058a, 059 (D10)
- `src/data/membersRepo.ts`, `src/data/seasonsRepo.ts`, `src/data/slotSessions.ts`

## Ce qui change

- Confirmations de suppression d'un membre et d'une saison : « ses N présences » ne compte que les présences des **séances enregistrées** (les statuts d'une préparation sont effacés aussi, sans être comptés comme présences) — décision prévue de la fiche 058, à relire.
- Changer les dates d'une saison : le refus `SESSIONS_OUTSIDE_SEASON` compte toutes les séances, quel que soit leur état (inchangé, vérifié par un test) — décision prévue de la fiche 058, à relire.
- Dates de créneau ponctuel hors de la saison après une réduction de ses dates (report du 049b, D10 du 059) : refuser le changement de dates, ou effacer ces dates en le disant ; question dans `docs/QUESTIONS.md`, à poser à la séance de lancement.

## Critères d'acceptation

- [x] Confirmations de membre et de saison : présences des séances enregistrées seulement ; une séance préparée avec des statuts ne change pas le nombre annoncé.
- [x] Changement des dates d'une saison refusé avec une séance annulée hors des nouvelles dates.
- [x] Dates de ponctuel hors saison : traitées selon la réponse du porteur, testées.
- [x] ABS-04, ABS-05, SEC-05.

## Tests attendus

- `src/data/deletionCounts.test.ts` : comptes des confirmations de membre et de saison avec une séance préparée ; refus du changement de dates d'une saison avec une séance annulée hors des nouvelles dates ; dates de ponctuel hors saison.

## Hors périmètre

- Séances d'un créneau modifié ou supprimé (058a, fait) ; contrôles de la sauvegarde (059, fait).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement du lot J4-5.
- Dates d'une saison réduites laissant des dates de ponctuel hors saison (`docs/QUESTIONS.md`).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 058 | 058 entier ; 058a puis 058b | 058b : comptes des confirmations, `seasonsRepo`, `SESSIONS_OUTSIDE_SEASON`, dates de ponctuel hors saison | Choix du porteur | décidée par le porteur le 2026-11-30 (lancement du lot J4-4) |
| Présences comptées dans les confirmations de membre et de saison | Toutes ; séances enregistrées seulement | Séances enregistrées seulement | Une préparation n'est pas une présence (EX-36) | prévue, à relire (fiche 058) |
| Refus du changement des dates d'une saison | Séances enregistrées ; toutes | Toutes les séances (inchangé) | Une séance annulée hors des dates n'aurait plus de sens | prévue, à relire (fiche 058) |
| Dates d'une saison réduites laissant des dates de créneau ponctuel hors saison | Refuser ; effacer ces dates en le disant | Refus `SLOT_DATES_OUTSIDE_SEASON`, « Des créneaux ont des dates hors de ces dates de saison : retirez-les d’abord. » | Choix du porteur | décidée par le porteur le 2026-11-30 (lancement du lot J4-5) |
| Compte « séances » de la confirmation de saison | Enregistrées ; tout état | Tout état (inchangé) : toutes sont effacées | Plan validé ; testé | à relire |
| Confirmation de purge (EX-24) | Code à part dans `purge.ts` ; suit `seasonsRepo.deletionImpact` | Suit, sans code à part ; vérifié par un test | `purgeImpact` additionne déjà les comptes de chaque saison | à relire |
| Séance annulée qui garde des statuts (copie, ancienne préparation) | Comptée en présences ; non comptée | Non comptée : seul `state = 'recorded'` compte | Une séance annulée n'a pas eu lieu | réservée au porteur (ABS-05), posée à la relecture |
| Texte `SESSIONS_OUTSIDE_SEASON` | « Des séances ont déjà eu lieu hors de ces dates. » ; « Des séances tombent hors de ces dates. » | Nouveau texte | Une séance préparée ou annulée n'a pas eu lieu | contestée, maintenue : texte validé par le porteur au plan du 2026-11-30 ; le contradicteur proposait d'ajouter le remède (« même annulées ou non planifiées … rétablissez-les d'abord »), posé au porteur à la relecture |
| Ordre des refus du changement de dates | — | Séances, puis dates de ponctuel, puis inscriptions | Plan validé ; testé | à relire |
| `slot_dates` d'un créneau hebdomadaire (copie fabriquée, 048 D2) | Contrôlées ; ignorées | Ignorées (`weekday IS NULL` seulement) | Ces dates ne servent à rien pour un hebdomadaire | à relire |
| Restauration d'une sauvegarde avec une date de ponctuel hors de sa saison (059 D10) | Refus ; accepte | Acceptée (pas de nouveau refus) : le contrôle porte sur le changement des dates de la saison ; clôt 059 D10 | Plan validé ; rien ne casse à l'affichage | réservée au porteur (fichier importé), posée à la relecture |
| Suppression d'un groupe : compte des présences | Changer aussi ; inchangé | Inchangé (hors périmètre) | Plan validé | à relire |
| Date de ponctuel déjà hors des anciennes dates de la saison (sauvegarde restaurée) | Bloque tout changement de dates ; ne compte que les dates qui sortent des bornes | Seules comptent les dates comprises dans les anciennes dates et hors des nouvelles : un élargissement ou une réduction qui ne fait rien sortir passe | Correction de revue ; sinon la saison ne peut plus changer de dates | à relire |
| Apostrophe du texte du porteur | `'` ; `’` | `’`, comme tous les libellés | Convention des libellés | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Données : les confirmations de suppression d'un membre et d'une saison ne comptent que les présences des séances enregistrées (EX-01, ABS-05).
- CHANGELOG : Données : changer les dates d'une saison est refusé si des dates de créneau ponctuel tomberaient hors des nouvelles dates (EX-01, `SLOT_DATES_OUTSIDE_SEASON`).
- ARCHITECTURE : `seasonsRepo.expectDatesFit` contrôle, dans l'ordre, les séances (tout état), les dates des créneaux ponctuels qui sortiraient des bornes (celles déjà hors des anciennes dates ignorées) et les débuts d'inscription ; les `deletionImpact` de membre et de saison ne comptent en présences que les séances enregistrées.
- PRD EX-01 (à l'intégration) : « Les confirmations de suppression d'un membre et d'une saison ne comptent en présences que les séances enregistrées ; changer les dates d'une saison est refusé si des séances (tout état) ou des dates de créneau ponctuel tomberaient hors des nouvelles dates. »
- DECISIONS : reporter les lignes « à relire » ci-dessus ; marquer 059 D10 close par le 058b.
- Non vérifié : affichage du message sur téléphone ; restauration d'une sauvegarde avec une date de ponctuel hors saison (acceptée, non testée ici) ; la fiche 006c cite encore l'ancien texte de `SESSIONS_OUTSIDE_SEASON` (fiche historique, laissée).
- Point antérieur relevé (revue et sécurité) : réduire les dates d'une saison ne regarde pas l'appel en cours (`roll_call_drafts.date`) ; l'appel peut ne plus s'enregistrer (`DATE_OUTSIDE_SEASON`). Posé au porteur.
- `membersRepo.remove` / `seasonsRepo.remove` ne revérifient pas l'impact annoncé (TOCTOU, comme 058a pour les créneaux) : ticket ultérieur à proposer.
