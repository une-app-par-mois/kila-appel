# 111l — Copie de secours après une restauration, dernière copie et cas `kept`

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111k, 111j · Lot : J6-6d · Fichiers touchés (estimation) : `src/hooks/useRestore.ts`, `src/hooks/useRecovery.ts`, `src/hooks/upgradeChoices.ts`, `src/hooks/startupUpgrade.ts`, `src/hooks/useDatabase.ts` (ou un module voisin), `src/config/legal/privacy.ts` et `legalReprise.test.ts`, tests, cette fiche — 10 fichiers au plus

Exigences : EX-44, EX-20, ABS-05, ABS-08 ; ADR-010.

Créé le 2026-12-04 (découpage du 111f décidé par le porteur à la séance du lot J6-6c).

## But

Après toute restauration réussie (écran Restauration, écran de récupération du 014f, « Reprise impossible »), effacer la copie de secours par `eraseSafetyCopyLocked()` (111k), sauf quand elle est la dernière trace des anciennes données.

## Critères d'acceptation

- Écran Restauration : dans `useRestore.ts`, après `restoreBackup` et l'annulation des relances.
- Écran de récupération : dans `useRecovery.ts`, après la recopie réussie, avant la publication.
- « Reprise impossible » : à la fin de `restoreOverLegacy` (`upgradeChoices.ts`), après la publication.
- **Décision du porteur (J6-6c) : dernière copie.** Quand l'ancienne base a déjà disparu (`presence.db` et `presence-illisible.db` absentes, par exemple reprise interrompue à sa dernière étape), la copie de secours est **mise de côté** en `presence-illisible.db` (`setAsideSafety`) au lieu d'être effacée : depuis « Reprise impossible » (dans la séquence, sous la même file) et depuis l'écran de récupération juste après une reprise réussie (`done`, `empty`, `resumed`).
- **Décision du porteur (J6-6c) : cas `kept`.** Si la copie de secours doit être mise de côté alors que `presence-illisible.db` existe déjà (dont « Repartir de zéro » dans le cas `kept`), l'opération est refusée : rien n'est effacé, message existant « L'effacement n'a pas abouti. Réessayez. ».
- Un effacement en échec après une restauration réussie ne la défait pas ; code au journal avec l'étape.
- Politique de confidentialité (ABS-08) : la phrase des trois cas de mise de côté (`privacy.ts`, vers la ligne 98) est complétée de la mise de côté de la copie de secours après une restauration ; texte exact vérifié par `legalReprise.test.ts`, posé au porteur avant fusion.

## Décisions du porteur applicables (2026-12-04)

- Séance du lot J6-6 : copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression ; toute modification d'un membre ou d'un contact ; toute restauration ; Tout effacer. `jvp.preferences` gardé tant qu'une ancienne base non reprise existe. Liste blanche de noms fixes, erreurs sans chemin, effacement après l'opération qui le déclenche, jamais pendant une reprise ni tant que le témoin existe.
- Séance du lot J6-6b : la copie de secours est effacée après **toutes** les restaurations, y compris depuis « Reprise impossible » (le 111c ne l'efface pas).
- Séance du lot J6-6c : découpage du 111f en 111f (cache), 111k (sauvegarde, démarrage) et 111l (restaurations) ; plan de zone sensible validé (file `exclusive`, rien tant que le témoin existe, annexes puis base, arrêt au premier échec ; jamais `kila.db`, `presence.db`, `presence-illisible.db`).

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6c (intégration du 2026-12-04)

- **Décision du porteur** : à **tout** « Repartir de zéro », si `presence-secours.db` existe, elle est mise de côté (`presence-illisible.db`) au lieu de rester exposée ; si une base est déjà mise de côté, l'opération est refusée (rien n'est effacé, « L'effacement n'a pas abouti. Réessayez. »). Pas seulement juste après une reprise dans le même lancement : aussi quand la reprise a réussi lors d'un lancement précédent (revue de sécurité du 111k, constat 2).
- Appeler `eraseSafetyCopyLocked()` (`src/hooks/startupUpgrade.ts`, 111k) **après** l'opération, jamais depuis une fonction déjà sous la file `exclusive` ; dans une séquence déjà sous la file (`restoreSequence`), appeler `expoEraseSafetyCopy()` (`src/data/legacy/expoSafetyErase.ts`) directement. Issues : `erased`, `none`, `skipped`, `failed`.
- Les restaurations ne comptent plus sur le nouvel essai au démarrage (la marque `legacy_safety_erase_pending` ne revient pas d'un fichier) : chaque restauration efface ou met de côté la copie elle-même.
- Sans le 111l, la sauvegarde qui suit un « Repartir de zéro » ou une restauration efface encore la copie quand elle est la dernière trace : **le 111k ne sort pas en version sans le 111l**.
- Écran du 111j : sa carte affirme « Vos anciennes données restent sur l'appareil » ; la mise de côté de la dernière copie la garde vraie.
