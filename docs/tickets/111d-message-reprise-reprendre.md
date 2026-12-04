# 111d — Message de reprise réussie, cas `kept`, « Reprendre les anciennes données »

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b, 111c, 111j · Lot : J6-6d · Fichiers touchés (estimation) : `src/app/reprise.tsx`, `src/app/reprendre-anciennes.tsx`, `src/app/(tabs)/parametres.tsx`, `src/hooks/useLegacyResume.ts`, libellés, tests — 10 fichiers au plus

Exigences : EX-44, EX-22, EX-45 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Le message « Vos données ont été reprises » (une seule fois, `done` et `resumed`), la ligne « Reprendre les anciennes données » des Paramètres et son écran « Reprendre ? ».

## Critères d'acceptation

- Message affiché une seule fois, comptes accordés, lisibles par TalkBack ; `empty` : aucun message.
- Décision du porteur : la ligne « Reprendre les anciennes données » apparaît quand `presence-illisible.db` existe, et aussi dans le cas `kept` (`presence.db` à côté de `kila.db`) ; aucun message nouveau.
- Décision du porteur : « Reprendre » suit la chaîne du 116 : vérification d'une copie de l'ancienne base (réglages par le lecteur MMKV), puis restauration en une transaction sous le verrou commun ; refus si une reprise du démarrage tourne ; le code du 110a ne change pas. Après réussite, l'ancienne base est effacée.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6 (intégration du 2026-12-04)

- Décision du porteur du 2026-12-04 (114) : après une reprise réussie depuis « Reprendre », l'ancienne base mise de côté **devient la copie de secours** (maquette 105b) et suit la règle d'effacement ; elle n'est pas effacée tout de suite (le critère « Après réussite, l'ancienne base est effacée » est remplacé). `jvp.preferences` suit la même règle.
- « Reprendre » n'utilise pas `exclusive` tel quel : il est **refusé** pendant une reprise, pas mis en file.
- Quand `presence-illisible.db` redevient la copie de secours : annexes d'abord, base en dernier, avec un test.
- Si `presence-illisible.db` existe déjà (cas `kept` après une mise de côté), « Reprendre » part de celle-ci.
- La politique (114) décrit ce comportement : la tenir vraie.

## Reports du lot J6-6c (intégration du 2026-12-04)

- Précaution de la revue de sécurité du 111k : retirer la marque `legacy_safety_erase_pending` (`settingsRepo(db).clearSafetyErasePending()`) au début de toute reprise (« Reprendre les anciennes données »), pour qu'une marque restée après un effacement en échec n'efface pas la nouvelle copie de secours avant toute sauvegarde des données reprises.
