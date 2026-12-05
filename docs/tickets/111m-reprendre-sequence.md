# 111m — Séquence de « Reprendre les anciennes données »

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111l, 111d · Lot : J6-6e · Fichiers touchés (estimation) : `src/data/legacy/legacySetAside.ts`, `expoLegacyRestore.ts`, `expoLegacyFiles.ts`, `expoSafetyErase.ts`, `src/hooks/legacyResumeLocked.ts` et `legacyResume.ts` (nouveaux), `startupUpgrade.ts`, `useStartupCleanup.ts`, tests, fiche — environ 12 fichiers (la politique est au 111p)

Exigences : EX-44, EX-22, EX-45, ABS-05, ABS-08 ; ADR-010.

Créé le 2026-12-04 (découpage du 111d décidé par le porteur à la séance du lot J6-6d).

## But

La partie données de « Reprendre les anciennes données » : vérification d'une copie de l'ancienne base, restauration en une transaction, puis l'ancienne base devient la copie de secours. L'écran est au 111n.

## Critères d'acceptation

- Refus sans rien toucher si une reprise du démarrage tourne, si le verrou `restore` est pris, ou si le nettoyage du démarrage ou le nouvel essai d'effacement de la copie n'est pas fini (pas d'attente dans la file).
- Source : `presence-illisible.db` si elle existe, sinon `presence.db` (cas `kept`).
- La source et ses annexes sont copiées octet pour octet dans le dossier de restauration ; seule la copie est ouverte par SQLite (chaîne du 116) ; la source n'est jamais ouverte.
- Sous `exclusive` : marque `legacy_safety_erase_pending` retirée d'abord ; restauration en une transaction ; effacement direct (`expoEraseSafetyCopy`) d'une copie de secours existante ; promotion de la source en `presence-secours.db`, annexes d'abord, base en dernier, sans écrasement.
- Échec avant la transaction validée : rien n'est modifié (marque remise si elle était posée). Promotion en échec après réussite : la restauration reste, la source reste, un code au journal.
- Jamais effacés : `kila.db` (remplacée par la transaction seulement), `presence-illisible.db`, `presence.db` (seulement renommées). Le code du 110a ne change pas.
- Course avec `useSafetyCopyRetry` testée : la copie fraîchement promue n'est pas effacée par une marque lue avant « Reprendre ».

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Plan de zone sensible validé (ci-dessus).
- Une copie de secours existe déjà au moment de la promotion : elle est effacée d'abord (« toute restauration efface ») ; si cet effacement échoue, pas de promotion : la source reste où elle est (ligne des Paramètres comprise), un code va au journal.
- Cas `kept` : après « Reprendre » réussi, `presence.db` devient la copie de secours, comme l'ancienne base mise de côté.
- Politique de confidentialité (ABS-08) : au **111p** (découpage du 2026-12-05). Texte décidé le 2026-12-04 : complétée : « Tant qu'elle existe, ou tant que l'ancienne base est restée à côté des données de Ki&La, … » ; la phrase M1 devient « … effacée par « Tout effacer », ou avec la copie de secours après sa reprise ». Texte exact montré au porteur avant la fusion.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Reports (repris du 111d) du lot J6-6 (intégration du 2026-12-04)

- Décision du porteur du 2026-12-04 (114) : après une reprise réussie depuis « Reprendre », l'ancienne base mise de côté **devient la copie de secours** (maquette 105b) et suit la règle d'effacement ; elle n'est pas effacée tout de suite (le critère « Après réussite, l'ancienne base est effacée » est remplacé). `jvp.preferences` suit la même règle.
- « Reprendre » n'utilise pas `exclusive` tel quel : il est **refusé** pendant une reprise, pas mis en file.
- Quand `presence-illisible.db` redevient la copie de secours : annexes d'abord, base en dernier, avec un test.
- Si `presence-illisible.db` existe déjà (cas `kept` après une mise de côté), « Reprendre » part de celle-ci.
- La politique (114) décrit ce comportement : la tenir vraie.

## Reports (repris du 111d) du lot J6-6c (intégration du 2026-12-04)

- Précaution de la revue de sécurité du 111k : retirer la marque `legacy_safety_erase_pending` (`settingsRepo(db).clearSafetyErasePending()`) au début de toute reprise (« Reprendre les anciennes données »), pour qu'une marque restée après un effacement en échec n'efface pas la nouvelle copie de secours avant toute sauvegarde des données reprises.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Décisions du porteur (2026-12-05, séance du lot J6-6e)

- Découpage : 111m (séquence et défense de la promotion interrompue) et 111p (politique de confidentialité et page du site), fusionné juste après le 111m.
- Promotion interrompue (annexes déjà renommées, base pas encore) : défense complète. Aucun effacement de la copie tant que des annexes de `presence-secours.db` existent sans leur base alors qu'une ancienne base existe (`skipped`, comme `asideUnfinished` du 111l) ; promotion terminée au démarrage suivant, à côté de `finishSetAside` ; « Reprendre » refusé tant qu'elle n'est pas terminée ; échec pendant la séance : annexes remises sous le nom de la source si possible.
- Réglages repris : ceux de l'ancienne version (`jvp.preferences`, `expoLegacySettings`), comme la reprise du démarrage et « Reprise impossible ».
- Pour le 111n, le 111m livre `resumeLegacy(deps, db, ui)` (états et issues testés au niveau du hook) et `expoResumeSource()`.
