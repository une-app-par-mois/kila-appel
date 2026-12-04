# 111e — Tout effacer : fichiers de l'ancienne version

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b, 111 · Lot : J6-6b · Fichiers touchés (estimation) : `src/hooks/useErase.ts`, `src/app/tout-effacer.tsx`, `src/config/libelles/effacement.ts`, `src/data/legacy/expoLegacyFiles.ts`, effaceur des fichiers hérités, tests — 10 fichiers au plus

Exigences : EX-23, ABS-05, SEC-11 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Tout effacer efface aussi les fichiers de l'ancienne version : `presence.db`, `presence-secours.db`, `presence-lecture.db`, `kila-import.db`, `presence-illisible.db`, le témoin et ses `.tmp`, avec leurs annexes ; `mmkv/jvp.preferences` et `.crc`. Il écrit l'effaceur « copie de secours + `jvp.preferences` » que réutilisent les 111f et 111g.

## Critères d'acceptation

- Décision du porteur : ces fichiers sont effacés d'abord ; si l'un échoue, on s'arrête avant la base et l'écran dit « L'effacement n'a pas abouti. Réessayez. » (texte nouveau validé).
- Décision du porteur : l'écran affiche la phrase unique de la maquette si au moins un fichier hérité existe, sans nom technique.
- Tests : dossier fictif complet → plus aucun fichier hérité ; sans fichier hérité → comportement inchangé ; aucun nom ni chemin au journal.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6 (intégration du 2026-12-04)

- Effacement des fichiers hérités : annexes d'abord, base en dernier.
- Une annexe `presence-illisible.db-*` orpheline bloque « Commencer sans » et la reprise (`Destination déjà présente`) : à traiter.
- Ce ticket débloque la piste interne (décision du porteur du 2026-12-04).
