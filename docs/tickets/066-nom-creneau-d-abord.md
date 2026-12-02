# 066 — Nom d'une séance : nom du créneau d'abord, sinon les groupes joints

Statut : à faire · Jalon : 5 · Zone sensible : non (lecture et affichage ; aucune écriture changée) · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation de la clôture du jalon 4, à préciser à la séance de lancement) : `src/ui/RollCallEntry.tsx` (carte « Maintenant »), `src/data/sessionsRepo.ts` (historique, détail, « Rétablir la séance » ; 299 lignes, à scinder), `src/data/stripRepo.ts` et `src/domain/strip.ts` (frise et libellé du lecteur d'écran), leurs tests (`src/appTests/historyStates.test.tsx`, `src/appTests/homeStrip.test.tsx`…) — environ 8 à 10 fichiers ; découpage à prévoir s'il dépasse 10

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
- « Que s'est-il passé ? » (056) : son sous-titre suit la même règle seulement si la pré-analyse le juge dans le périmètre de Q17 ; sinon question au lancement.

## Questions prévues

- Le sous-titre de « Que s'est-il passé ? » (056, groupes actifs) suit-il aussi le nom du créneau ? Q17 ne le cite pas.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : une séance d'un créneau nommé porte ce nom partout, comme à l'appel (Q17).
- Architecture : rien.
