# 111f — Cache hérité, copie de secours effacée après une sauvegarde ou une restauration

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111e · Lot : J6-6c · Fichiers touchés (estimation) : `src/hooks/cacheCopies.ts`, `src/data/legacy/expoLegacyFiles.ts`, `src/hooks/useBackupExport.ts`, restauration, tests — 10 fichiers au plus

Exigences : EX-44, EX-21, ABS-05 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Les fichiers laissés par la 1.1.3 à la racine du cache (`.jvpresence`, `.csv`, `.pdf` de l'ancienne version) sont effacés au démarrage et après Tout effacer ; la copie de secours et `jvp.preferences` sont effacés après la première sauvegarde réussie et après toute restauration.

## Critères d'acceptation

- Racine du cache seulement, motifs fixes, sans descendre dans les sous-dossiers ; leurres intacts.
- Effacement seulement après `setLastBackupDate` réussi ; sauvegarde en échec : rien n'est effacé ; nouvel essai au démarrage si `last_backup_at` est posé.
- `jvp.preferences` gardé si une ancienne base non reprise existe.
- Toute restauration réussie efface la copie de secours, y compris celle depuis « Reprise impossible » (111c), sauf le cas ci-dessous où elle est la dernière copie de l'ancienne base.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6 (intégration du 2026-12-04)

- « Repartir de zéro » dans le cas `kept` laisse `presence-secours.db` comme seule trace des données reprises : la protéger de l'effacement automatique.

## Reports du lot J6-6b (intégration du 2026-12-04)

- Décision du porteur : la copie de secours est effacée par le 111f après **toutes** les restaurations, y compris depuis « Reprise impossible » ; le 111c ne l'efface pas.
- Point d'accroche pour la restauration depuis « Reprise impossible » : la fin de `restoreOverLegacy` (`src/hooks/upgradeChoices.ts`), après la publication de la base.
- Revue du 111c : si `presence.db` est absente après une telle restauration (étape 6 de la reprise interrompue), la copie de secours est la dernière copie de l'ancienne base : la mettre de côté au lieu de l'effacer, ou poser la question au porteur.
- Effaceur à réutiliser : `eraseSafetyCopy(files, dir, settingsPath, { keepSettings: 'whileLegacyBase' })` de `src/data/legacy/legacyErase.ts` (111e) ; il ne fait rien tant que le témoin existe et garde `jvp.preferences` tant que `presence.db` ou `presence-illisible.db` existe.
