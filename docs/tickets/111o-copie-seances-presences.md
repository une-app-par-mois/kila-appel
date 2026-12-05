# 111o — Copie de secours effacée après une suppression ou une correction (séances et présences)

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111g · Lot : J6-6e · Fichiers touchés (estimation) : `src/data/sessionsRepo.ts`, `sessionRecord.ts`, `sessionStatesRepo.ts`, `src/hooks/useHistory.ts`, `useSessionState.ts`, `useRollCall.ts`, `src/ui/ClosedSession.tsx` (seul chemin d'écran de « Rétablir »), tests, fiche — environ 10 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-04 (découpage du 111g décidé par le porteur à la séance du lot J6-6d).

## But

Chaque suppression ou correction d'une séance ou de présences efface la copie de secours, par le point d'accroche `safetyCopyTrigger.ts` du 111g.

## Critères d'acceptation

- Déclencheurs : suppression d'une séance (`useHistory.remove`) ; correction qui change un statut (pas le commentaire seul) ; `restore` d'un état de séance ; `prepare` qui remplace une préparation ; enregistrement d'une séance préparée qui devient l'appel. Les dépôts rendent l'information dans leur valeur de retour.
- Rien sur le commentaire de séance, l'annulation ou « non planifier », la première préparation, le premier appel, l'abandon d'un brouillon.
- Un test par déclencheur et par non-déclencheur (`ABS-05`).
- La PR du jalon vers `main` vérifie que ce ticket est fusionné (ABS-05, politique du 114).

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Mêmes règles que le 111g : pas de mise de côté, marque posée avant l'effacement, plan validé.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6d (intégration du 2026-12-05)

- Brancher les séances et présences par `change(…).then(thenEraseSafetyCopy(db))` (`src/hooks/safetyCopyTrigger.ts`, 111g), ou `void afterErasingChange(db)` après `notifyDataChanged()` ; imiter `@/hooks/useStartupCleanup` (`eraseSafetyCopyAfterBackup`) dans les tests des hooks, comme `src/hooks/safetyCopyTriggers.test.tsx`.
- La marque de blocage du 111l (`legacy_safety_shelter_pending`) couvre déjà ce chemin : `eraseSafetyCopyLocked(db)` rend `blocked` tant qu'elle est posée.
- Vérifier l'effet de `rewriteKeptSessions` (`slotsRepo.update`, créneau modifié avec `expected` à 0, sans effacement de la copie) sur les présences d'une séance préparée.
