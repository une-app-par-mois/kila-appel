# 066 — Nom d'une séance : nom du créneau d'abord, sinon les groupes joints

Statut : **découpé en 066a, 066b et 066c** (décision automatique du 2026-12-02 : plus de 10 fichiers, `sessionsRepo.ts` et `useRollCall.ts` à 299 lignes) · Jalon : 5 · Zone sensible : non (lecture et affichage ; aucune écriture changée) · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation de la clôture du jalon 4, à préciser à la séance de lancement) : `src/ui/RollCallEntry.tsx` (carte « Maintenant »), `src/data/sessionsRepo.ts` (historique, détail, « Rétablir la séance » ; 299 lignes, à scinder), `src/data/stripRepo.ts` et `src/domain/strip.ts` (frise et libellé du lecteur d'écran), leurs tests (`src/appTests/historyStates.test.tsx`, `src/appTests/homeStrip.test.tsx`…) — environ 8 à 10 fichiers ; découpage à prévoir s'il dépasse 10

Fiches filles : [066a](066a-noms-depots-historique-frise.md) (dépôts : historique, détail, « Rétablir la séance », frise), [066b](066b-noms-accueil-appels-manquants.md) (accueil : carte « Maintenant », appels manquants, « Que s'est-il passé ? »), [066c](066c-noms-brouillon.md) (noms du brouillon). Cette fiche garde le contexte commun ; le travail se fait sur les fiches filles.

## Contexte

Réponse du porteur à Q17 (séance de clôture du jalon 4, 2026-12-02) : **(b) le nom du créneau d'abord, sinon les groupes joints**, partout, comme l'écran d'appel (`src/app/appel.tsx`, l. 116). Jusque-là, l'option (a) était appliquée (groupes joints, file du porteur) : la même séance s'appelait « Stage de Noël » à l'appel et « Aînés et Poussins » ailleurs. Les lignes de `docs/DECISIONS.md` qui appliquaient (a) (052c, 057, 060) sont remplacées par le porteur.

## À lire

- `docs/DECISIONS.md` : lignes « Nom de la carte Maintenant d'un créneau nommé » (052c), « Nom d'une séance commune » (057), « Noms des pastilles » (060), et la réponse du 2026-12-02
- `docs/PRD.md` EX-09 ; fiches 052c, 056, 057, 060 ; maquette de l'accueil, de l'historique et de la frise

## Ce qui change

- Une séance d'un créneau qui a un nom s'appelle par ce nom ; sans nom, par ses groupes joints (`joinFr`, ordre `sortGroups`), comme aujourd'hui.
- Partout : carte « Maintenant », historique, détail d'une séance, « Rétablir la séance », pastilles de la frise et leur libellé de lecteur d'écran.
- Les règles des séances fermées (groupes actifs, « Groupe supprimé ») restent pour le cas sans nom.

## Critères d'acceptation

- [ ] Un créneau nommé (« Stage de Noël ») porte ce nom sur la carte « Maintenant », dans l'historique, le détail, « Rétablir la séance » et la frise (EX-09, F-10, F-12).
- [ ] Le libellé du lecteur d'écran de la pastille dit le même nom (NF-06).
- [ ] Un créneau sans nom garde les groupes joints, et « Groupe supprimé » s'il n'en reste aucun (F-11, F-13).
- [ ] Même nom que l'écran d'appel pour la même séance (EX-09).

## Tests attendus

- Tests d'écran et de dépôt : créneau nommé à plusieurs groupes, créneau sans nom, séance fermée sans groupe actif.
- À la main, sur l'A55 : nom long dans une pastille de la frise, en grande taille de texte (NF-05).

## Hors périmètre

- Le nom du créneau lui-même (saisie, validation SEC-06, inchangées).
- La relance (notification, EX-28) et le résumé de restauration (`draftGroupName`, `useRestore`) gardent les groupes joints (décision du porteur du 2026-12-02).

## Questions prévues

Pré-analyse et séance de découpage du jalon 5 (2026-12-02) : répondues par le porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Portée de Q17 | Liste de Q17 seule ; liste de Q17 et accueil | Liste de Q17 et accueil : historique, détail, « Rétablir la séance », frise, carte « Maintenant », appels manquants, sous-titre de « Que s'est-il passé ? », noms du brouillon (carte « Appel en cours », confirmation d'abandon, refus à l'ouverture, « autre brouillon » de la préparation) | Un seul nom pour une séance partout où l'encadrant la voit | décidée par le porteur le 2026-12-02 |
| Relance et résumé de restauration | Nom du créneau ; groupes joints | Groupes joints, inchangés (hors périmètre) | — | décidée par le porteur le 2026-12-02 |
| Règle du nom | — | Une fonction pure : nom du créneau s'il n'est pas vide, sinon les règles actuelles (groupes joints, « Groupe supprimé » s'il n'en reste aucun) ; créneau nommé dont tous les groupes sont archivés : nom du créneau ; créneau renommé : nom actuel ; créneau supprimé : groupes joints | — | décidée par le porteur le 2026-12-02 |
| Découpage | Un ticket ; 066a, 066b, 066c | 066a (dépôts, `src/data/sessionNames.ts`), 066b (accueil, dépend du 066a), 066c (brouillon, dépend du 066a, après le 065) | Plus de 10 fichiers ; deux fichiers à 299 lignes à scinder | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : une séance d'un créneau nommé porte ce nom partout, comme à l'appel (Q17).
- Architecture : rien.
