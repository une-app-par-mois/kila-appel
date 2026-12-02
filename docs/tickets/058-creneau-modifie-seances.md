# 058 — Créneau modifié ou supprimé : sort des séances non enregistrées

Statut : **découpé en 058a et 058b** (décision du porteur du 2026-11-30, lancement du lot J4-4) , **faits** (PR #182 vers `main`) : 058a (PR #153 dans le groupe, 2026-11-30, relu par le porteur), 058b (`058b-comptes-confirmations-saison.md`, PR #156 dans le groupe) · Jalon : 4 · Zone sensible : **oui** (effacement de séances et de statuts, ABS-05 ; confirmations d'effacement) · Trivial : non

Dépend de : **049b** (créneaux ponctuels dans le dépôt), **054a** (séances préparées, annulées, non planifiées ; 054 découpé le 2026-11-30) · Fichiers touchés : `src/data/slotsRepo.ts` (`update`, `deletionImpact`, `remove`), `src/data/slotsSessionsCleanup.test.ts` (nouveau), `src/data/membersRepo.ts` et `src/data/seasonsRepo.ts` (comptes des confirmations, l. 173 et 180), `src/data/deletionCounts.test.ts` (nouveau), `src/app/creneaux/[id].tsx` (confirmations), `src/config/libelles/creneaux.ts`, `src/appTests/slotsCleanup.test.tsx` (nouveau) — 8 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). 058a au lot J4-4 (fusionné) ; 058b au lot J4-5.

## Contexte

Supprimer un créneau vide `sessions.slot_id` (`ON DELETE SET NULL`) : une séance préparée, annulée ou non planifiée deviendrait une ligne sans créneau, qui ne tombe plus sur rien. Modifier un créneau (autre jour, autres dates) laisse de même des séances non enregistrées hors du créneau. Le porteur a choisi le 2026-11-30 (Q4) de les effacer, en le disant dans la confirmation.

## À lire

- `docs/PRD.md` EX-01, EX-07, EX-36, EX-38 ; `CLAUDE.md` ABS-05 ; `docs/SECURITE.md` SEC-05
- Fiches 009b, 011b (confirmations qui disent ce qui sera effacé), 049b, 054
- Maquettes « Modification d'un créneau », « Suppression d'un créneau » (mises à jour le 2026-11-30)

## Ce qui change

Plan à valider à la séance de lancement du lot J4-5 (zone sensible, effacement).

- `src/data/slotsRepo.ts`, dans la transaction de `update` et de `remove` :
  - les séances **préparées, annulées ou non planifiées** du créneau qui ne tombent plus sur lui (autre jour ou heure à partir de la date d'effet, date retirée d'un ponctuel, créneau supprimé) sont **effacées, statuts compris** (ABS-05) ;
  - les séances **enregistrées** restent toujours (EX-07) ;
  - `deletionImpact` (et un nouvel `updateImpact`) comptent les séances préparées et annulées qui seront effacées, pour la confirmation.
- `src/app/creneaux/[id].tsx` : la confirmation le dit : « 2 séances préparées ou annulées de ce créneau seront effacées. » ; à la modification, une confirmation n'apparaît que si quelque chose sera effacé.
- Confirmations de suppression d'un membre et d'une saison : « ses N présences » ne compte que les présences des **séances enregistrées** (les statuts d'une préparation sont effacés aussi, sans être comptés comme présences).
- Changer les dates d'une saison : le refus compte toutes les séances, quel que soit leur état (inchangé, vérifié par un test).

- Reports du lot J4-2 (049b, fusionné) :
  - changer l'heure d'un ponctuel pendant un appel en cours fait refuser l'enregistrement du brouillon (`NOT_A_SLOT_SESSION` : l'heure du brouillon ne tombe plus sur le créneau) ; décider à la confirmation de la modification (annoncer l'appel en cours, ou l'effacer comme pour un groupe supprimé) ;
  - des dates de saison réduites après coup laissent des `slot_dates` hors saison (non contrôlé au 049b, qui ne vérifie la saison qu'à l'écriture du créneau) : les traiter avec les séances non enregistrées hors saison, ou les refuser au changement de saison.
- Reports du lot J4-3 (054a, fusionné) :
  - Séances préparées ou annulées orphelines quand un créneau est supprimé (`slot_id` mis à NULL) ou que sa date d'effet avance (`schedule_from`) : à effacer avec la confirmation (EX-07, ABS-05).
  - `src/data/membersRepo.ts` l. 173 et `seasonsRepo.deletionImpact` (l. 179-180) comptent les séances préparées et annulées dans les confirmations de suppression : filtrer sur `recorded` ou les compter à part.
  - `start_time` d'une séance préparée reste l'ancien quand l'heure du créneau change, jusqu'à la prochaine écriture (054a, « Non vérifié »).
  - `src/data/seasonsRepo.ts` l. 46 : séances de tous états hors des dates de la saison (décision du 054a).

## Critères d'acceptation

- [ ] Q4 : supprimer un créneau efface ses séances préparées, annulées, non planifiées et leurs statuts ; ses séances enregistrées restent, sans créneau ; la confirmation le dit avec le nombre.
- [ ] Q4 : changer le jour d'un hebdomadaire efface les séances non enregistrées à venir de l'ancien jour ; retirer une date d'un ponctuel efface sa séance préparée ; une séance enregistrée n'est jamais touchée.
- [ ] Aucune séance non enregistrée n'est laissée sans créneau (`slot_id` NULL) après une suppression.
- [ ] Confirmations de membre et de saison : présences des séances enregistrées seulement.
- [ ] ABS-04 (aucun nom dans les journaux), SEC-05.

## Tests attendus

- `src/data/slotsSessionsCleanup.test.ts` : suppression et modification (hebdomadaire et ponctuel), séances enregistrées gardées, comptes de l'impact.
- `src/data/deletionCounts.test.ts` : comptes des confirmations de membre et de saison avec une séance préparée ; refus du changement de dates d'une saison avec une séance annulée hors des nouvelles dates.
- `src/appTests/slotsCleanup.test.tsx` : texte des confirmations, confirmation absente quand rien n'est effacé.

## Hors périmètre

- Brouillon d'un créneau supprimé (déjà effacé, ticket 011b).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement du lot J4-5.
- Texte exact de la confirmation à valider avec le plan.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Séances non enregistrées d'un créneau modifié ou supprimé (Q4) | Les effacer en le disant ; les garder sans créneau | Effacées, statuts compris, et dit dans la confirmation ; les enregistrées restent | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Présences comptées dans les confirmations de membre et de saison | Toutes ; séances enregistrées seulement | Séances enregistrées seulement | Une préparation n'est pas une présence (EX-36) ; zone effacement : à relire | prévue, à relire |
| Refus du changement des dates d'une saison | Séances enregistrées ; toutes | Toutes les séances (inchangé) | Une séance annulée hors des dates n'aurait plus de sens | prévue, à relire |
| Confirmation à la modification | Toujours ; seulement si quelque chose est effacé | Seulement si quelque chose est effacé | Pas de dialogue inutile ; ABS-05 dit ce qui disparaît | prévue, à relire |
| 058a (lot J4-4) : découpage | 058 entier ; 058a puis 058b | 058a : suppression et modification du créneau, écran ; 058b (lot J4-5) : comptes des confirmations de membre et de saison, `seasonsRepo`, `SESSIONS_OUTSIDE_SEASON`, dates de ponctuel hors saison | Décision du porteur du 2026-11-30 (lancement J4-4) ; les deux lignes « prévue, à relire » sur les membres et les saisons restent pour le 058b | décidée par le porteur le 2026-11-30 |
| 058a : plan (zone sensible) | — | Suppression : séances préparées, annulées, non planifiées effacées dans la transaction, avant le `DELETE FROM slots` ; modification : effacées si elles ne tombent plus sur le nouvel horaire (`slotDates`, règle de `sessionStatesRepo.target`), sinon heure et groupes réécrits ; passées d'un hebdomadaire dont la date d'effet avance effacées et comptées ; appel en cours rendu impossible : modification refusée ; textes des confirmations | Plan validé par le porteur le 2026-11-30 | décidée par le porteur le 2026-11-30 |
| 058a : code du refus « appel en cours » | Nouveau code `SLOT_DRAFT_IN_PROGRESS` ; code existant `DRAFT_IN_PROGRESS` | `DRAFT_IN_PROGRESS`, traduit par l'écran du créneau en « Un appel est en cours sur ce créneau : enregistrez-le ou abandonnez-le d'abord. » (`labels.slotUpdate.draftInProgress`) | Le porteur a écrit « par ex. » ; un nouveau code demandait `src/data/errors.ts` et `commun.ts`, 11e et 12e fichiers hors du plan ; même sens (EX-14) | à relire |
| 058a : appel en cours dont la date ne tombe déjà plus sur le créneau (copie modifiée, brouillon d'une date future) | Refuser toute modification ; refuser seulement si la modification le rend impossible | Toute modification refusée tant que la date du brouillon ne tombe pas sur le nouvel horaire, même un changement de nom | Règle unique et simple ; l'appel ne peut de toute façon pas s'enregistrer. Le texte « enregistrez-le ou abandonnez-le » est gardé même dans ce cas, où on ne peut que l'abandonner (revue du 058a) | à relire |
| 058a : groupes du créneau changés pendant l'appel | Refuser si plus aucun groupe du brouillon n'est lié ; ne pas refuser | Refusé (`DRAFT_IN_PROGRESS`, texte du créneau, rien d'écrit, dès `updateImpact`) quand aucun groupe du brouillon ne reste dans les nouveaux groupes du créneau (actif, de la saison), même règle que `DRAFT_OF_CALL` de `sessionRecord.ts` ; un groupe ajouté en gardant un groupe du brouillon est accepté. Contrôlé seulement quand l'ensemble des groupes change : un groupe du brouillon archivé depuis, groupes du créneau inchangés, ne bloque pas un renommage (ce n'est pas la modification qui gêne ; test `appTests/slots.test.tsx` existant). Avant correction, l'enregistrement de l'appel était refusé (`NOT_FOUND`), pas annoncé | Les trois revues (code-review, contradicteur, sécurité) : l'appel devenait impossible à enregistrer, cas de la règle du porteur | changée après contradiction, confirmée par le porteur le 2026-11-30 |
| 058a : changement d'heure seule pendant l'appel | — | Accepté le jour de l'appel : l'appel s'enregistre avec la nouvelle heure (test `EX-14 heure changée le jour de l'appel`) ; un appel d'un jour passé est refusé (date avant la nouvelle date d'effet) | Vérifié par un test, comme demandé | à relire |
| 058a : statuts d'une séance préparée gardée dont le membre n'est plus dans les groupes du créneau | Effacés ici ; laissés | Laissés : `get` les filtre, `restore` et le 054b les nettoient | Prévue au lancement | à relire |
| 058a : créneau d'une saison inactive | Règle à part ; même règle | Même règle (suppression et modification) | Prévue au lancement ; testé | à relire |
| 058a : groupes réécrits d'une séance gardée | Groupes du créneau ; groupes actifs du créneau et de sa saison | Groupes actifs du créneau et de sa saison, comme `writeState` ; aucun si tous sont archivés (la séance reste, sans groupe) | Même règle que le 054a | à relire |
| 058a : séances gardées réécrites | Toutes, à chaque modification ; seulement si l'heure ou les groupes changent, et à partir d'aujourd'hui | Seulement si l'heure ou l'ensemble des groupes change, et seulement les séances datées d'aujourd'hui ou après ; les passées gardées restent telles qu'écrites (un renommage ne réécrit rien) | Code-review, contradicteur, sécurité F2 : un renommage réécrivait les groupes d'une séance passée (groupe archivé depuis) | changée après contradiction |
| 058a : séances ajoutées entre la confirmation et l'écriture (TOCTOU) | Effacer le nombre recalculé ; refuser et redemander | `update` et `remove` reçoivent le nombre annoncé (0 compris) ; s'il diffère du recalcul dans la transaction, rien n'est écrit et le nouvel impact est rendu, l'écran redemande la confirmation avec le bon nombre (aucun nouveau code d'erreur). Le jour de l'impact est figé dans la confirmation et repris à l'écriture | Revue (faible) : la confirmation doit dire ce qui disparaît (ABS-05) | changée après revue |
| 058a : nombre annoncé facultatif au dépôt | Obligatoire ; facultatif | Facultatif (`expected?`) : l'écran le passe toujours ; sans lui, pas de contrôle (appels des tests existants) | Obligatoire, il fallait modifier `sessionStateTriggers.test.ts`, `invisibleTextsRepo.test.ts` et `useSlots.test.tsx`, au-delà des 10 fichiers | à relire |
| 058a : séance non enregistrée portant un `group_count` (copie modifiée) | Ignorée ; refus de toute opération ; refus de l'opération qui la touche | Refus (`NOT_FOUND`, rien d'écrit, comme `sessionStatesRepo.existing`) seulement si cette opération l'effacerait ou la réécrirait ; un renommage ou un changement de lieu qui ne touche aucune séance passe. La suppression du créneau reste refusée : ce créneau ne peut être supprimé qu'après la restauration d'une sauvegarde saine | Revue de sécurité F4 (SEC-10), précisée à la 2e passe de `/code-review` | à relire |
| 058a : appel commencé entre la confirmation de suppression et l'écriture | Effacé sans le dire ; redemander | `remove` compare aussi `rollCallDraft` à l'impact annoncé : s'il diffère, rien d'écrit, la confirmation revient en le disant | 2e passe de `/code-review` (ABS-05 : dire ce qui disparaît) | changée après revue |
| 058a : créneau d'une saison inactive dont l'heure ou les groupes changent | — | Toutes ses séances non enregistrées sont effacées (la date d'effet passe après la fin de la saison) ; le nombre est annoncé | Conséquence de « même règle » et de « passées effacées » (revue) | à relire |
| 058a : séance non enregistrée hors des dates de la saison (saison réduite après coup) | Effacée à la modification ; gardée | Effacée à toute modification du créneau et comptée dans la confirmation (`slotDates` borne à la saison) | Règle de `target` imposée par le plan ; le reste des séances hors saison est au 058b | à relire |
| 058a : texte de la confirmation de suppression | Phrase à part ; même carte | Même carte, phrase des séances après celle du créneau, séparée par une ligne vide, comme la maquette | Maquette « Suppression d'un créneau » | à relire |
| 058a : texte `ROLL_CALL_DRAFT` (« L'appel en cours (non enregistré) sur ce créneau sera effacé. ») | Texte de la maquette ; texte existant | Texte existant gardé | Prévue au lancement (même nom partout, décision du 2026-11-27) | à relire |

## Questions pour le porteur

Aucune question réservée au 058a.

## À reporter

- CHANGELOG (058a) : Créneaux : supprimer un créneau, ou le modifier, efface ses séances préparées, annulées ou non planifiées qui ne tombent plus sur lui, statuts compris, et le dit avant ; les séances enregistrées restent ; une modification qui empêcherait d'enregistrer l'appel en cours est refusée (F-13, EX-07, EX-14, ABS-05).
- Architecture (058a) : `src/data/slotSessions.ts` (nouveau) calcule et efface les séances non enregistrées d'un créneau modifié ou supprimé, appelé dans la transaction de `slotsRepo.update` et `slotsRepo.remove` ; `slotsRepo.updateImpact` et `deletionImpact` comptent la même liste ; la lecture du brouillon reste dans `slotsRepo.ts`.
- `src/data/groupsRepo.ts` l. 123 : supprimer un groupe peut laisser une séance préparée sans groupe (à traiter avec les séances sans groupe, ticket à choisir).
- Proposition pour le 059 (pas dans ce lot) : refuser à la restauration une séance non enregistrée avec `slot_id` NULL.
- 058b : comptes des confirmations de membre et de saison filtrés sur `recorded`, `seasonsRepo` (l. 46, 173-180), `SESSIONS_OUTSIDE_SEASON`, dates de ponctuel hors saison.
- Intégration : reporter les textes du porteur dans `scripts/maquettes.mjs` (l. ~332 et 335 : « préparées, annulées ou non planifiées », confirmation de modification « Enregistrer les modifications ? »).
- 059 et `ETAT.md` : un créneau qui porte une séance non enregistrée avec un `group_count` (copie modifiée) ne peut être supprimé qu'après la restauration d'une sauvegarde saine.
- `toWeekday` partagé (`slotSessions.ts`, `slotsRepo.ts`, `sessionStatesRepo.ts` : même recherche dans `WEEKDAYS`) sur un ticket qui touche ces fichiers.
- F5 (revue de sécurité) : effacement par paquets si une mesure NF-08 le demande.
- F6 (revue de sécurité) : écran d'appel ouvert pendant un changement d'heure, à vérifier sur le téléphone.
- Non vérifié (058a) :
  - écran d'appel resté ouvert sous la pile pendant qu'on change l'heure du créneau : il garde peut-être l'ancienne heure jusqu'à son rechargement (refus `NOT_A_SLOT_SESSION` à l'enregistrement) ; non testé à l'écran, seulement au dépôt ;
  - rendu de la confirmation sur téléphone (deux phrases dans la carte, ligne vide) et lecteur d'écran ;
  - volume : effacement séance par séance (une requête par séance), non mesuré sur une saison chargée.
