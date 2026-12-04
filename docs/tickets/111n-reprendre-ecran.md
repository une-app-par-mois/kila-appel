# 111n — Écran « Reprendre ? » et ligne des Paramètres

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111m · Lot : J6-6e · Fichiers touchés (estimation) : `src/app/reprendre-anciennes.tsx` (nouveau), `src/hooks/useLegacyResume.ts` (nouveau), `src/app/(tabs)/parametres.tsx`, `src/config/libelles/reprise.ts`, tests, fiche — environ 7 fichiers

Exigences : EX-44, EX-22, EX-45 ; ADR-010.

Créé le 2026-12-04 (découpage du 111d décidé par le porteur à la séance du lot J6-6d).

## But

La ligne « Reprendre les anciennes données » des Paramètres et son écran « Reprendre ? » (maquette `reprendre-anciennes`), branchés sur la séquence du 111m ; message du 111d après réussite.

## Critères d'acceptation

- Décision du porteur : la ligne apparaît quand `presence-illisible.db` existe, et aussi dans le cas `kept` (`presence.db` à côté de `kila.db`) ; relue à chaque retour sur l'onglet et après « Tout effacer » ; aucun message nouveau.
- Résumé puis confirmation selon la maquette ; la carte dit « remplacées » ; la phrase de l'appel en cours seulement s'il y en a un.
- Refus et échecs par la carte existante : « Les anciennes données n'ont pas pu être reprises. Rien n'a été modifié. »

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
