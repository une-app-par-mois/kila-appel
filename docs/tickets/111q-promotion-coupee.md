# 111q — Promotion coupée détectée au démarrage

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111m · Lot : J6-6f · Fichiers touchés (estimation) : `src/data/legacy/legacySetAside.ts`, `expoLegacyRestore.ts` ou `expoLegacyFiles.ts`, tests, fiche — environ 5 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-05 (ticket de suivi du 111m, décision du porteur du 2026-12-05).

## But

Si le renommage de l'ancienne base en copie de secours passe par le repli « copie puis effacement » d'expo-file-system et qu'il est coupé entre les deux, la copie de secours est complète et la source reste, sans ses annexes. Une nouvelle « Reprendre » partirait alors d'une source sans son `-wal`. Le démarrage doit le détecter et réparer.

## Critères d'acceptation

- Motif détecté au démarrage, après `finishSetAside` et `finishPromotion` : `presence-secours.db` et la source (`presence-illisible.db` ou `presence.db`) existent toutes les deux, et la copie a une annexe que la source n'a pas. Aucun autre chemin ne produit ce motif (revue du 111m).
- La source fait foi : les annexes de la copie reprennent le nom de la source, puis la base de la copie (doublon partiel) est effacée et la promotion refaite au prochain « Reprendre » ou au démarrage, selon le plan validé.
- Jamais d'effacement de la source sur la foi d'une taille (option écartée par le porteur le 2026-12-05).
- Tests sur de vrais fichiers ; le journal ne reçoit que des codes.

## Décisions du porteur

- 2026-12-05 : correctif de séance au 111m (copie partielle effacée, annexes remises) et ce ticket de suivi pour la détection au démarrage.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
