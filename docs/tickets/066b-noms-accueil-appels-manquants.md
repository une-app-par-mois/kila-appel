# 066b — Nom d'une séance (2/3) : accueil, appels manquants, « Que s'est-il passé ? »

Statut : à faire · Jalon : 5 · Zone sensible : non (lecture et affichage) · Trivial : non

Dépend de : **066a** (règle du nom, `src/data/sessionNames.ts`) ; **après le 065** dans le lot J5-2 (fichiers communs : `src/app/seances/annuler.tsx`, `src/appTests/cancelSession.test.tsx`) · Fichiers touchés (estimation, recomptée à la séance de lancement) : `src/hooks/useMissingRollCalls.ts` (nouveau : `loadMissingRollCalls` et `useMissingRollCalls` sortis de `useRollCall.ts`), `src/hooks/useRollCall.ts` (299 lignes : fonctions sorties, réexportées pour ne pas toucher leurs importeurs ; `useProposedSession` donne le nom du créneau), `src/ui/RollCallEntry.tsx` (carte « Maintenant »), `src/app/seances/annuler.tsx` (sous-titre), `src/hooks/useRollCall.test.tsx`, `src/appTests/home.test.tsx`, `src/appTests/history.test.tsx`, `src/appTests/cancelSession.test.tsx`, cette fiche — 9 fichiers ; `src/app/appel.tsx` non touché

Découpé du 066 le 2026-12-02 (décision automatique, séance de découpage du jalon 5). Contexte commun : fiche [066](066-nom-creneau-d-abord.md). Lot prévu : J5-2, après la fusion du 065.

## Contexte

Suite du 066a pour l'accueil : la carte « Maintenant », les appels manquants (accueil et historique, qui passent par `loadMissingRollCalls`) et le sous-titre de « Que s'est-il passé ? » (056) prennent le nom du créneau d'abord (Q17, portée « liste de Q17 + accueil », décision du porteur du 2026-12-02).

## À lire

- Fiches 066 et 066a ; fiches 052c, 056, 012
- `src/hooks/useRollCall.ts` (l. 95-133 `useProposedSession`, l. 218-270 appels manquants) ; `src/ui/RollCallEntry.tsx` l. 110 ; `src/app/seances/annuler.tsx`

## Ce qui change

- `loadMissingRollCalls` et `useMissingRollCalls` passent dans `src/hooks/useMissingRollCalls.ts` ; `useRollCall.ts` les réexporte (importeurs inchangés : accueil, `useHistory`, tests de dépôt).
- `groupName` d'un appel manquant, nom de la carte « Maintenant » et sous-titre de « Que s'est-il passé ? » : règle du 066a (nom du créneau, sinon groupes actifs joints dans l'ordre `sortGroups`).

## Critères d'acceptation

- [ ] Un créneau nommé porte son nom sur la carte « Maintenant », dans les appels manquants de l'accueil et de l'historique, et en sous-titre de « Que s'est-il passé ? » (EX-09, EX-17, F-13).
- [ ] Un créneau sans nom garde les groupes actifs joints (F-11).
- [ ] `useRollCall.ts` repasse nettement sous 300 lignes ; aucun importeur cassé.

## Tests attendus

- Tests d'écran de l'accueil, de l'historique et de « Que s'est-il passé ? » : créneau nommé à plusieurs groupes, créneau sans nom.
- À la main, sur l'A55 : nom long sur la carte « Maintenant » en grande taille de texte (NF-05).

## Hors périmètre

- Dépôts de l'historique et de la frise (066a) ; noms du brouillon (066c).
- Relance et résumé de restauration (groupes joints, inchangés).

## Questions prévues

- Aucune réservée : portée décidée par le porteur le 2026-12-02 (fiche 066).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : la carte « Maintenant », les appels manquants et « Que s'est-il passé ? » nomment la séance par son créneau, comme à l'appel (Q17).
- Architecture : `src/hooks/useMissingRollCalls.ts` (appels manquants, sorti de `useRollCall.ts`).
