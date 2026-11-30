# 058 — Créneau modifié ou supprimé : sort des séances non enregistrées

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (effacement de séances et de statuts, ABS-05 ; confirmations d'effacement) · Trivial : non

Dépend de : **049b** (créneaux ponctuels dans le dépôt), **054a** (séances préparées, annulées, non planifiées ; 054 découpé le 2026-11-30) · Fichiers touchés : `src/data/slotsRepo.ts` (`update`, `deletionImpact`, `remove`), `src/data/slotsSessionsCleanup.test.ts` (nouveau), `src/data/membersRepo.ts` et `src/data/seasonsRepo.ts` (comptes des confirmations, l. 173 et 180), `src/data/deletionCounts.test.ts` (nouveau), `src/app/creneaux/[id].tsx` (confirmations), `src/config/libelles/creneaux.ts`, `src/appTests/slotsCleanup.test.tsx` (nouveau) — 8 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-5.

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

## Questions pour le porteur

## À reporter

- CHANGELOG : Créneaux : modifier ou supprimer un créneau efface ses séances préparées ou annulées qui ne tombent plus sur lui, et le dit avant ; les séances enregistrées restent (F-13, EX-07, ABS-05).
- Architecture : rien de nouveau (règle dans `slotsRepo.ts`).
