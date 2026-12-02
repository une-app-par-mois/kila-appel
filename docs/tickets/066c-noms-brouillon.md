# 066c — Nom d'une séance (3/3) : noms du brouillon

Statut : à faire · Jalon : 5 · Zone sensible : non (lecture du brouillon et affichage ; aucune écriture changée) · Trivial : non

Dépend de : **066a** (règle du nom) ; **après le 065 et le 066b** (fichiers communs : `src/ui/RollCallPreparation.tsx` avec le 065, `src/ui/RollCallEntry.tsx` avec le 066b) · Fichiers touchés (estimation, recomptée à la séance de lancement du lot J5-3) : `src/data/draftsRepo.ts` (nom du créneau du brouillon, `roll_call_drafts.slot_id`), `src/ui/RollCallEntry.tsx` (carte « Appel en cours », confirmation d'abandon), `src/hooks/useRollCallTarget.ts` (refus à l'ouverture d'un appel, `blockingDraft`), `src/ui/RollCallPreparation.tsx` (« autre brouillon », `otherDraft`), `src/data/draftsRepo.test.ts`, `src/appTests/draft.test.tsx`, `src/appTests/rollCallRefused.test.tsx`, `src/appTests/rollCallPreparation.test.tsx`, cette fiche — 9 fichiers

Découpé du 066 le 2026-12-02 (décision automatique, séance de découpage du jalon 5). Contexte commun : fiche [066](066-nom-creneau-d-abord.md). Lot prévu : J5-3.

## Contexte

Dernière partie de Q17 (portée décidée par le porteur le 2026-12-02) : partout où l'appli nomme l'appel en cours, elle dit le nom du créneau d'abord, sinon les groupes joints.

## À lire

- Fiches 066, 066a, 065 ; fiches 011, 014e, 054b4, 055
- `src/data/draftsRepo.ts`, `src/data/draftGroupName.ts` (résumé de restauration), `src/ui/RollCallEntry.tsx` l. 30-90, `src/hooks/useRollCallTarget.ts` l. 150-272, `src/ui/RollCallPreparation.tsx` l. 48-130

## Ce qui change

- Le brouillon lu par `draftsRepo` porte le nom de son créneau (requête paramétrée) ; un appel sans créneau (EX-39) ou d'un créneau supprimé garde les groupes joints.
- Carte « Appel en cours », message de confirmation d'abandon, refus à l'ouverture d'un appel et message « autre brouillon » de la préparation : règle du 066a.

## Critères d'acceptation

- [ ] Un appel en cours d'un créneau nommé porte ce nom sur la carte « Appel en cours », dans la confirmation d'abandon, dans le refus à l'ouverture et dans le message de la préparation (EX-09, EX-14).
- [ ] Appel sans créneau, créneau sans nom ou supprimé : groupes joints, « Groupe supprimé » s'il n'en reste aucun.
- [ ] Le résumé de restauration (`draftGroupName`, `useRestore`) garde les groupes joints.
- [ ] Aucun nom de membre dans un message ni un journal (ABS-04).

## Tests attendus

- `draftsRepo.test.ts` : nom du créneau lu, créneau sans nom, appel sans créneau.
- Tests d'écran de la carte, de l'abandon, du refus et de la préparation : créneau nommé, sans nom.

## Hors périmètre

- Relance et résumé de restauration : groupes joints, inchangés (décision du porteur du 2026-12-02) ; `src/data/draftGroupName.ts`, qui ne sert qu'à la restauration, n'est pas touché, sauf si la séance de lancement montre un autre usage.
- Textes du refus pour la même séance (065).

## Questions prévues

- Aucune réservée : portée décidée par le porteur le 2026-12-02 (fiche 066).
- À vérifier au lancement : le refus à l'ouverture est-il affiché par `src/app/appel.tsx` ou par un composant ? Si `appel.tsx` doit changer, le compte de fichiers est recompté.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : l'appel en cours est nommé par son créneau sur l'accueil, l'abandon, le refus à l'ouverture et la préparation (Q17).
- Architecture : rien.
