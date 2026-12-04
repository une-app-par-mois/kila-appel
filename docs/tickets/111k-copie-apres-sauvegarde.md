# 111k — Copie de secours effacée après une sauvegarde, nouvel essai au démarrage

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111e · Lot : J6-6c · Fichiers touchés (estimation) : `src/data/legacy/expoLegacyErase.ts` et son test, `src/hooks/startupUpgrade.ts` et son test, `src/hooks/useBackupExport.ts` et son test, module du nouvel essai au démarrage (hors `_layout.tsx` et `useDatabase.ts`) et son test, cette fiche — 10 fichiers au plus

Exigences : EX-44, EX-21, ABS-05 ; ADR-010 (point 8).

Créé le 2026-12-04 (découpage du 111f décidé par le porteur à la séance du lot J6-6c).

## But

Effacer la copie de secours de l'ancienne version et `jvp.preferences` après une sauvegarde réussie, et réessayer au démarrage si une sauvegarde a déjà été faite. Fournir l'entrée `eraseSafetyCopyLocked()` que les 111l et 111g réutilisent.

## Critères d'acceptation

- `eraseSafetyCopyLocked()` dans `startupUpgrade.ts` : file `exclusive`, `eraseSafetyCopy(…, { keepSettings: 'whileLegacyBase' })` du 111e ; ne rejette jamais ; codes seuls au journal (`stepId` à l'échec).
- Adaptateur limité à `presence-secours.db`, ses annexes et ses `.tmp`, et à `jvp.preferences` avec `.crc` : il ne peut effacer ni `presence.db`, ni `presence-illisible.db`, ni `kila.db`.
- Effacement seulement après un `setLastBackupDate` réussi ; sauvegarde en échec : rien n'est effacé.
- Nouvel essai au démarrage, une fois la base prête, si `last_backup_at` est posé, sous la file `exclusive`.
- Rien tant que le témoin existe (`skipped`) ; annexes avant la base ; arrêt au premier échec ; fichier absent sans erreur.
- Aucun message à l'écran.

## Décisions du porteur applicables (2026-12-04)

- Séance du lot J6-6 : copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression ; toute modification d'un membre ou d'un contact ; toute restauration ; Tout effacer. `jvp.preferences` gardé tant qu'une ancienne base non reprise existe. Liste blanche de noms fixes, erreurs sans chemin, effacement après l'opération qui le déclenche, jamais pendant une reprise ni tant que le témoin existe.
- Séance du lot J6-6b : la copie de secours est effacée après **toutes** les restaurations, y compris depuis « Reprise impossible » (le 111c ne l'efface pas).
- Séance du lot J6-6c : découpage du 111f en 111f (cache), 111k (sauvegarde, démarrage) et 111l (restaurations) ; plan de zone sensible validé (file `exclusive`, rien tant que le témoin existe, annexes puis base, arrêt au premier échec ; jamais `kila.db`, `presence.db`, `presence-illisible.db`).

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
