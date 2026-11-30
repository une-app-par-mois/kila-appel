# 049 — Créneaux à plusieurs groupes : règles et dépôt

Statut : codé, à intégrer · Jalon : 4 · Zone sensible : non (créneaux : aucune séance écrite ni effacée) · Trivial : non

Dépend de : aucun en code ; fusionné après le 048 dans le lot J4-1 (ordre du découpage validé) · Fichiers touchés : `src/domain/slotRules.ts` (nouveau : `SlotInput` et `validateSlot` sortis de `validation.ts`, qui est à 288 lignes), `src/domain/slotRules.test.ts` (nouveau : tests de `validateSlot` déplacés et nouveaux), `src/domain/validation.ts` (règles du créneau retirées, `optionalVisible` exporté), `src/domain/validation.test.ts` (tests déplacés), `src/domain/validationInvisible.test.ts` (import et créneau d'exemple), `src/data/slotsRepo.ts`, `src/data/slotsRepo.test.ts`, `src/data/invisibleTextsRepo.test.ts` (créneau d'exemple), `src/hooks/useSlots.test.tsx` (créneau d'exemple), `src/app/creneaux/[id].tsx` (retouche de type : `groupIds: [groupId]`, import) — 10 fichiers ; plus `src/hooks/useSlots.ts` (import de `SlotInput`) et `src/config/libelles/commun.ts` (libellé `GROUP_DUPLICATE`) : **12 fichiers** (exception datée du porteur, 2026-11-30, séance de lancement J4-1)

Découpé le 2026-11-30 (séance de découpage du jalon 4). Le ticket 049 du découpage validé (Q10) couvrait aussi les créneaux ponctuels : il touchait 17 fichiers, dont 7 retouches de tests ; il est coupé en **049** (plusieurs groupes) et **049b** (ponctuels), décision automatique notée dans `docs/DECISIONS.md`. Lot prévu : J4-1.

## Contexte

Le schéma permet plusieurs groupes par créneau (`slot_groups`), mais `SlotInput` n'a qu'un `groupId` et le dépôt n'en écrit qu'un (l. 115-141 de `slotsRepo.ts`). Ce ticket ouvre F-11 côté règles et données ; l'écran (050) et l'appel (051, 052) suivent.

## À lire

- `docs/PRD.md` : EX-07, EX-34 ; `docs/CADRAGE.md` : glossaire (créneau)
- `src/domain/validation.ts` (l. 183-224), `src/data/slotsRepo.ts`, fiche 009 (créneaux, date d'effet)

## Ce qui change

- `src/domain/slotRules.ts` (nouveau) : `SlotInput` avec `groupIds: number[]` à la place de `groupId` ; `validateSlot` : au moins un groupe, identifiants valides, sans doublon (`GROUP_REQUIRED`, `GROUP_DUPLICATE`) ; le reste inchangé (jour, heure, durée, lieu et nom SEC-06). `validation.ts` garde `InputError` et ses codes, exporte `optionalVisible`.
- `src/data/slotsRepo.ts` :
  - `create` et `update` écrivent tous les groupes ; chacun doit être de la saison du créneau, non archivé sauf s'il y est déjà lié (`expectGroup` pour chaque groupe) ;
  - changer l'**ensemble** des groupes d'un créneau hebdomadaire avance sa date d'effet, comme un autre jour ou une autre heure (décision du porteur du 2026-11-27 étendue : décision automatique) ;
  - `Slot.groups` déjà triés par nom (inchangé).
- `src/app/creneaux/[id].tsx` : seulement le type (`groupIds: [groupId]`) ; l'écran à plusieurs groupes est au 050.

## Critères d'acceptation

- [ ] EX-34 : un créneau enregistré avec deux groupes de la saison les relit tous les deux ; un groupe d'une autre saison, archivé ou inconnu est refusé (`NOT_FOUND`), sans rien écrire.
- [ ] Aucun groupe, ou un groupe en double : refus (`GROUP_REQUIRED`, `GROUP_DUPLICATE`).
- [ ] EX-07 : ajouter ou retirer un groupe avance la date d'effet ; changer le lieu ou le nom ne la change pas ; aucune séance touchée.
- [ ] SEC-05 : requêtes paramétrées ; `validation.ts` et `slotsRepo.ts` restent sous 300 lignes.

## Tests attendus

- `src/domain/slotRules.test.ts` : tests de `validateSlot` déplacés, plus « EX-34 au moins un groupe », « EX-34 groupe en double refusé ».
- `src/data/slotsRepo.test.ts` : « EX-34 créneau à deux groupes », refus d'un groupe d'une autre saison ou archivé, « EX-07 changer les groupes avance la date d'effet ».
- Tests existants : seul le créneau d'exemple change (`groupIds`), aucune attente.

## Hors périmètre

- Créneaux ponctuels (049b) ; écrans (050) ; appel commun (051, 052).

## Questions prévues

Aucune réservée. Décisions automatiques ci-dessous.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 049 (17 fichiers) | Un ticket ; 049 plusieurs groupes et 049b ponctuels | 049 (plusieurs groupes) et 049b (ponctuels, après le 048 et le 049) | Plus de 10 fichiers (`CLAUDE.md`) ; zone non sensible | prévue, à relire |
| Nombre de groupes d'un créneau | Un au moins ; aucun permis | Un au moins, tous de la saison | Un créneau sans groupe n'a personne à appeler | prévue, à relire |
| Changer l'ensemble des groupes d'un hebdomadaire | Date d'effet avancée ; inchangée | Avancée, comme un changement de jour ou d'heure | Décision du porteur du 2026-11-27 (« un autre groupe ») étendue à plusieurs groupes | prévue, à relire |
| Fichier plein (`validation.ts`, 288 lignes) | Ajouter ; sortir les règles du créneau | `src/domain/slotRules.ts` | Fichiers de 300 lignes au plus | prévue, à relire |
| Nombre de fichiers (12, au-dessus de la limite de 10) | Découper encore ; garder 12 fichiers | 12 : les 10 de la fiche, plus `src/hooks/useSlots.ts` (import de `SlotInput` depuis `slotRules`) et `src/config/libelles/commun.ts` (libellé `GROUP_DUPLICATE` « Ce groupe est choisi deux fois. ») | Exception datée, comme le 042 | décidée par le porteur (2026-11-30, séance de lancement J4-1) |
| Identifiant invalide, ou `groupIds` qui n'est pas une liste | `GROUP_REQUIRED` ; nouveau code | `GROUP_REQUIRED` | Même code qu'aujourd'hui pour un groupe absent ou invalide ; aucun nouveau libellé | à relire |
| Liste vide | `GROUP_REQUIRED` ; autre code | `GROUP_REQUIRED` | Même message « Choisissez un groupe. » | à relire |
| Groupe en double | `GROUP_DUPLICATE` ; dédoublonner sans rien dire | `GROUP_DUPLICATE` (« Ce groupe est choisi deux fois. ») | Une saisie incohérente est refusée, pas corrigée en silence | à relire |
| Borne du nombre de groupes | Aucune ; un plafond | Aucune borne explicite | Les groupes doivent être de la saison : leur nombre est déjà limité | à relire |
| Ordre de `groupIds` | Significatif ; sans effet | Sans effet : comparaison d'ensembles ; `Slot.groups` reste trié par nom | Un créneau réunit des groupes, sans ordre | à relire |
| Contrôle des groupes au dépôt | Un par un avant tout écrit ; écrire puis annuler | `expectGroup` sur chaque groupe, dans la transaction, avant tout écrit ; le premier refus rend `NOT_FOUND` | Rien n'est écrit en cas de refus (critère EX-34) | à relire |
| Groupe archivé | Refusé partout ; gardé s'il est déjà lié | Un groupe archivé déjà lié peut rester ; une fois retiré, il ne peut plus être rajouté | Règle actuelle de `expectGroup` étendue à plusieurs groupes | à relire |
| Réécriture de `slot_groups` | À chaque modification ; seulement si l'ensemble change | Seulement si l'ensemble change | Comme avant pour un groupe ; aucune écriture inutile | à relire |
| Appel en cours sur un créneau dont les groupes changent | Gardé ; effacé | Gardé tel quel | Décision du porteur du 2026-11-27, inchangée | à relire |
| Saison inactive | Refuser ; comportement actuel | Comportement actuel (le dépôt ne regarde pas si la saison est active) | Hors du ticket | à relire |
| Commentaires du code et EX-07 du PRD | Retoucher le PRD ; commentaires seulement | Commentaires du code mis à jour ; EX-07 du PRD non retouché | Le PRD a été précisé au découpage (Q1 à Q10) | à relire |
| Ligne en trop dans `src/app/creneaux/[id].tsx` (import séparé de `slotRules`) | Laisser 299 lignes ; resserrer un commentaire | Commentaire de `VALID` ramené à une ligne : 298 lignes, sans perte de sens | Nombre de lignes constant demandé au plan ; place gardée pour le 050 | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Créneaux : un créneau peut réunir plusieurs groupes (règles et données ; écran au 050) (F-11, EX-34).
- Architecture : `src/domain/slotRules.ts` (règles d'un créneau, sorties de `validation.ts`).

## Non vérifié

- **État intermédiaire avant le 050** (non publié) : un créneau à deux groupes (par exemple restauré d'une sauvegarde) affiche seulement son premier groupe sur l'écran à un seul choix ; l'enregistrer depuis cet écran remplace ses groupes par celui-là (les autres sont perdus, et la date d'effet avance). Le 050 donne l'écran à plusieurs groupes.
- Aucun essai sur appareil : règles et dépôt couverts par Jest (`node:sqlite`), écran par `src/appTests/slots.test.tsx`, resté vert sans changement.
- Message `GROUP_DUPLICATE` : inatteignable depuis l'écran actuel (un seul choix) ; il n'est pas placé sous le champ du groupe (`FIELD_OF` inchangé), à voir au 050.
