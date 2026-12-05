# 111m — Séquence de « Reprendre les anciennes données »

Statut : en attente du porteur · Jalon : 6 · Zone sensible : **oui** · Trivial : non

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

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111m | Copie de l'ancienne base vers le dossier de la restauration (pré-analyse) | (a) fonction dédiée dans `expoLegacyFiles.ts` ; (b) `expoStorage('restauration').copy` | (a) : `expoCopyForResume(source, target)` ; source limitée à `LEGACY_SOURCES` et à leurs annexes, cible enfant direct de `cache/restauration` (`checkChild`), nom `restauration.db` avec les mêmes suffixes, `overwrite: false` après un test de présence, taille comparée fichier par fichier, annexes d'abord, base en dernier ; avant toute copie : taille non nulle (`invalid`), au plus `MAX_LEGACY_BYTES` (`too_large`), place libre ≥ 2 × la taille (annexes comprises) + `SPACE_MARGIN` (`space`) ; erreurs sans chemin ; la source n'est jamais ouverte | (b) prendrait un chemin construit hors de la liste blanche | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111m | Vérification de la copie (pré-analyse) | (a) `verifyLegacyBackup` direct ; (b) `verifyBackup` puis l'ancienne version | (a), réglages lus par `expoLegacySettings` (`jvp.preferences`, décision du porteur) ; `unknown` et `rejected` : échec (`LEGACY_RESUME_VERIFY_FAILED`) ; erreur levée : échec (`LEGACY_RESUME_UNEXPECTED`) | (b) recopierait le fichier sans son `-wal` | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111m | Refus sans attente (pré-analyse et porteur) | — | Dans l'ordre : verrou `restore` pris (`BUSY` : export, restauration, nettoyage du démarrage…), reprise du démarrage (`UPGRADE`, `upgradeRunning()`), nouvel essai de l'effacement (`RETRY`, `safetyRetryRunning()`), marque `legacy_safety_shelter_pending` posée ou illisible (`SHELTER`), promotion interrompue ou illisible (`PROMOTION`), aucune ancienne base (`NONE`) ; code `LEGACY_RESUME_REFUSED_<cas>`, rien n'est montré ni touché, issue d'échec | Liste de la fiche et décision du porteur du 2026-12-05 ; `NONE` ajouté pour un appel sans source (ligne déjà disparue) | à relire |
| 2026-12-05 | 111m | Gardes repris sous le verrou | (a) `SHELTER`, `PROMOTION` et source inchangée revérifiés dans l'entrée `exclusive` ; (b) au début seulement | (a) | Ils peuvent changer pendant la confirmation ; rien n'est touché si l'un refuse | à relire |
| 2026-12-05 | 111m | Restauration (pré-analyse, report du 111d) | — | Nouveau `src/hooks/legacyResumeLocked.ts` : `restoreBackup(db, backup, tx => clearSafetyErasePending())` sur la base prête, sous `exclusive` ; un échec annule tout (marque remise) ; test : aucune des deux marques ne reste après la validation | Plan validé | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111m | Après la validation (pré-analyse) | — | Génération changée, puis `expoEraseSafetyCopy` direct ; `erased` ou `none` : promotion ; `skipped` : `LEGACY_RESUME_PROMOTE_SKIPPED`, échec : `LEGACY_RESUME_ERASE_FAILED`, pas de promotion ; promotion en échec : `LEGACY_RESUME_PROMOTE_FAILED`, la restauration reste ; puis, verrou des fichiers encore tenu, `cancelAllReminders`, `dismissAllReminders`, `LEGACY_RESUME_DONE`, `notifyDataChanged` | Décisions du porteur du 2026-12-04 | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111m | Où vit le compteur de génération | (a) module à part `src/hooks/safetyGeneration.ts` ; (b) dans `startupUpgrade.ts` | (a) | Trois fichiers de test imitent `startupUpgrade.ts` en entier : le compteur y manquerait | à relire |
| 2026-12-05 | 111m | Effacements demandés avant la validation (pré-analyse) | — | `eraseSafetyCopyLocked(db, since = génération courante)` : génération changée depuis la demande, `skipped` (`LEGACY_SAFETY_SUPERSEDED`) ; `eraseSafetyCopyAfterBackup` et `retrySafetyEraseAtStartup` retiennent la génération dès leur début ; si « Reprendre » est validé pendant l'écriture de la marque, `eraseSafetyCopyAfterBackup` la retire et n'efface rien. Signatures de `eraseSafetyCopyAfterBackup(db)`, `afterErasingChange` et `thenEraseSafetyCopy` inchangées (le 111o s'en sert) | Une marque écrite après la transaction ferait effacer la copie promue au démarrage suivant | à relire |
| 2026-12-05 | 111m | Promotion interrompue : définition et fin au démarrage (décision du porteur : défense complète) | — | Interrompue : annexes de `presence-secours.db` sans leur base, à côté d'une ancienne base (`promotionUnfinished`) ; `expoEraseSafetyCopy` rend alors `skipped` (`LEGACY_SAFETY_PROMOTION_UNFINISHED`) ; `finishPromotion` au démarrage, juste après `finishSetAside` : source `presence-illisible.db`, sinon `presence.db` ; annexe aussi présente sous le nom de la source : celle de la source fait foi, l'autre est effacée ; s'il n'en reste aucune, rien n'est renommé (restes d'une copie du 110a) ; sinon fin de la promotion ; échec : `failed`/`invalid` (`LEGACY_PROMOTION_FINISH_FAILED`), comme `finishSetAside` | Même règle que `moveAside` (111e) ; une copie ne retire jamais l'annexe de la source | à relire |
| 2026-12-05 | 111m | Échec de la promotion pendant la séance | — | Base pas renommée : chaque annexe déplacée reprend le nom de la source ; une annexe aussi présente sous le nom de la source (déplacement coupé pendant sa copie) est effacée côté copie ; erreurs de cette remise ignorées (le démarrage termine) ; erreur sans chemin | Décision du porteur du 2026-12-05 (« si possible ») | à relire |
| 2026-12-05 | 111m | États rendus au 111n | (a) ceux de `LegacyRestoreState` : `verifying`, `confirm` et `restoring` montrés, `replaces` toujours vrai, état final rendu dans l'issue (`done` avec le résumé et ses corrections pour le message du 111d, `failed`, ou `declined`) ; (b) états propres | (a) | Même cycle que `restoreOnce` ; la maquette dit toujours « remplacées » ; refus et rejets mènent tous à la carte d'échec (« Rien n'a été modifié. ») | à relire |
| 2026-12-05 | 111m | Ligne des Paramètres : `expoResumeSource()` | — | `presence-illisible.db` d'abord, même avec `presence.db` ; `presence.db` seulement à côté de `kila.db` (cas `kept`) ; dossier inconnu ou lecture en échec : null (ligne absente) | Une ligne qui ne mène nulle part serait un refus de plus | à relire |
| 2026-12-05 | 111m | Contrôle « seul `useRestore.ts` importe `draftGroupName` » (EX-14) | (a) `legacyResume.ts` ajouté à la liste fermée du test ; (b) autre lecture de l'appel en cours | (a) | La maquette `reprendre-anciennes` annonce l'appel en cours, comme Restauration ; même lecture (noms des groupes seulement) ; le contrôle reste une liste fermée | à relire |
| 2026-12-05 | 111m | Taille du ticket | — | 15 fichiers de code et de test, plus la fiche (voir « Questions ») | Défense complète de la promotion et tests sur vrais fichiers | en attente du porteur |

## Questions pour le porteur

1. **Taille** : 16 fichiers (au lieu d'environ 12) : `expoLegacyFiles.ts`, `expoLegacyRestore.ts`, `expoSafetyErase.ts`, `legacySetAside.ts`, `startupUpgrade.ts`, `useStartupCleanup.ts` ; nouveaux `legacyResume.ts`, `legacyResumeLocked.ts`, `safetyGeneration.ts` ; tests nouveaux `expoLegacyResume.test.ts`, `legacyPromotion.test.ts`, `legacyResume.test.ts`, `legacyResumeRace.test.ts` ; tests étendus `upgradeChoicesSafety.test.tsx` (garde) et `draftGroupName.test.ts` (EX-14) ; la fiche. Options : (a) **accepter tel quel** (recommandé : tout est écrit et testé, chaque fichier sous 300 lignes) ; (b) découper après coup (défense de la promotion à part).
2. **Limite repérée (ABS-05, Android 7 seulement)** : sur Android 7, le renommage de la base se fait par une copie puis un effacement. S'il est coupé entre les deux, on garde `presence-secours.db` complète (avec ses annexes) et la source sans ses annexes. La source reste alors visible dans Paramètres, et une nouvelle reprise partirait d'elle sans son `-wal` (données plus anciennes). Options : (a) **ticket de suivi** : au démarrage, effacer la source quand la copie complète existe et que la base a la même taille (recommandé) ; (b) accepter le risque ; (c) le traiter dans ce ticket.

## À reporter

- CHANGELOG (Ajouté) : « « Reprendre les anciennes données » : l'ancienne base mise de côté (ou restée à côté des données de Ki&La) est copiée, vérifiée, confirmée puis reprise en une transaction ; elle devient ensuite la copie de secours. Une promotion interrompue est terminée au démarrage et bloque tout effacement de la copie (111m). »
- `docs/ARCHITECTURE.md` : « `src/hooks/legacyResume.ts` : `resumeLegacy(deps, db, ui)`, action de « Reprendre les anciennes données » (refus sans attente, copie par `expoCopyForResume`, `verifyLegacyBackup`, confirmation) ; `src/hooks/legacyResumeLocked.ts` : `resumeLegacyLocked` sous la file `exclusive` (restauration avec retrait de `legacy_safety_erase_pending` dans la transaction, effacement direct de la copie, promotion par `expoPromoteToSafety`) ; `src/hooks/safetyGeneration.ts` : génération des effacements de la copie, changée à la validation ; `eraseSafetyCopyLocked(db, since)` rend `skipped` si elle a changé ; `legacySetAside.ts` : `promoteToSafety`, `promotionUnfinished`, `finishPromotion` (lancé par `expoUpgradePresence` après `finishSetAside`) ; `expoLegacyRestore.ts` : `expoResumeSource()` (ligne des Paramètres, 111n) ; `startupUpgrade.ts` : `upgradeRunning()`, `shelterPending` exportée ; `useStartupCleanup.ts` : `safetyRetryRunning()` (111m). »
- `docs/DECISIONS.md` : les lignes de la section « Décisions » ci-dessus (14).
- Codes de journal nouveaux : `LEGACY_RESUME_REFUSED_BUSY`, `_UPGRADE`, `_RETRY`, `_SHELTER`, `_PROMOTION`, `_NONE` ; `LEGACY_RESUME_COPY_SPACE`, `_TOO_LARGE`, `_INVALID` ; `LEGACY_RESUME_VERIFY_FAILED`, `LEGACY_RESUME_CANCELLED`, `LEGACY_RESUME_UNEXPECTED`, `LEGACY_RESUME_FILL_FAILED`, `LEGACY_RESUME_THREW`, `LEGACY_RESUME_PROMOTED`, `LEGACY_RESUME_PROMOTE_SKIPPED`, `LEGACY_RESUME_PROMOTE_FAILED`, `LEGACY_RESUME_ERASE_FAILED`, `LEGACY_RESUME_DONE` ; `LEGACY_SAFETY_SUPERSEDED`, `LEGACY_SAFETY_PROMOTION_UNFINISHED` ; `LEGACY_PROMOTION_FINISHED`, `LEGACY_PROMOTION_FINISH_FAILED`.
- ADR-010 : amendement à écrire à l'intégration (point 5, « Reprendre » : copie, vérification, promotion, défense de la promotion interrompue, génération des effacements).
- Pour le 111n : `resumeLegacy(deps, db, ui)` avec `expoRestoreDeps` (seuls `files` et `open` servent) ; `expoResumeSource()` pour la ligne ; l'état `done` porte `summary.legacy.corrections` pour le message du 111d (le 111n le propose : `useUpgradeNotice.ts` n'est pas touché ici).
- Politique de confidentialité (ABS-08) : au 111p, fusionné juste après ; rien de changé ici.

## Résultats

- Tests écrits d'abord et vus en échec (fonctions absentes), puis le code. Mutation vérifiée : sans le contrôle de génération, 3 des 4 tests de course échouent.
- `./scripts/test.sh` vert : 307 suites, 6068 tests.
- Tests nouveaux : `src/data/legacy/expoLegacyResume.test.ts` (copie octet pour octet avec le `-wal`, liste fermée des sources, cible, sans écrasement, taille nulle, plus de 50 Mo, place, copie tronquée, erreurs sans chemin ; `expoResumeSource`) ; `src/data/legacy/legacyPromotion.test.ts` (promotion, ordre, sans écrasement, remise des annexes ; promotion interrompue : repérée, effacement `skipped`, terminée au démarrage pour les deux sources, annexe en double, restes du 110a, fin impossible) ; `src/hooks/legacyResume.test.ts` (réussite et ses états, appel en cours, corrections, `-wal` repris, marques, copie existante effacée, effacement impossible, cas `kept`, Annuler, base illisible, place, transaction en échec, six refus) ; `src/hooks/legacyResumeRace.test.ts` (génération, déclencheur du 111g ou du 111o en file, marque écrite après la validation, `useSafetyCopyRetry` avec la marque lue avant).
- Non vérifié : rien sur appareil (pas d'émulateur) ; le comportement réel de `File.copy` et `File.move` d'expo-file-system (tailles, repli d'Android 7) n'est vu qu'à travers l'imitation node:fs ; l'écran est au 111n.

## Décisions du porteur (2026-12-05, séance du lot J6-6e)

- Découpage : 111m (séquence et défense de la promotion interrompue) et 111p (politique de confidentialité et page du site), fusionné juste après le 111m.
- Promotion interrompue (annexes déjà renommées, base pas encore) : défense complète. Aucun effacement de la copie tant que des annexes de `presence-secours.db` existent sans leur base alors qu'une ancienne base existe (`skipped`, comme `asideUnfinished` du 111l) ; promotion terminée au démarrage suivant, à côté de `finishSetAside` ; « Reprendre » refusé tant qu'elle n'est pas terminée ; échec pendant la séance : annexes remises sous le nom de la source si possible.
- Réglages repris : ceux de l'ancienne version (`jvp.preferences`, `expoLegacySettings`), comme la reprise du démarrage et « Reprise impossible ».
- Pour le 111n, le 111m livre `resumeLegacy(deps, db, ui)` (états et issues testés au niveau du hook) et `expoResumeSource()`.
