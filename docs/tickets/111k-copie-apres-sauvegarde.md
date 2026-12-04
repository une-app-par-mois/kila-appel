# 111k — Copie de secours effacée après une sauvegarde, nouvel essai au démarrage

Statut : fait (#290) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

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

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111k | Plan de la zone sensible | (a) validé ; (b) corrections | (a) : `eraseSafetyCopyLocked()` sous la file `exclusive`, adaptateur dédié, effacement après un `setLastBackupDate` réussi ; rien tant que le témoin existe, annexes avant la base, arrêt au premier échec ; jamais `kila.db`, `presence.db`, `presence-illisible.db` | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111k | Déclencheur du nouvel essai au démarrage (revue de sécurité : `last_backup_at` revient avec une restauration) | (a) marque propre `legacy_safety_erase_pending` dans `settings` ; (b) `last_backup_at` | (a) : `settingsRepo` (`safetyErasePending`, `setSafetyErasePending`, `clearSafetyErasePending`) ; posée par une sauvegarde faite dans Ki&La après le `setLastBackupDate` réussi et avant l'effacement, retirée sur `erased` ou `none` ; retirée de la copie par `exportBackup`, au même endroit que `last_backup_at` ; une restauration ne la ramène donc pas ; pas de migration | Une restauration d'une sauvegarde qui porte `last_backup_at` ne doit déclencher aucun effacement | décidée par le porteur le 2026-12-04 (marque propre) |
| 2026-12-04 | 111k | Feuille de partage fermée sans partage réel | (a) compte comme une sauvegarde réussie, comme pour la date ; (b) autre détection | (a) | Un partage annulé ne se détecte pas (décision du porteur du 2026-11-27) | décidée par le porteur le 2026-12-04 (garder) |
| 2026-12-04 | 111k | Nombre de fichiers (marque dans `settingsRepo.ts`, retrait dans `backup.ts`) | (a) 11 fichiers ; (b) marque dans un ticket voisin | (a) | Le retrait dans `backup.ts` est indispensable : une marque copiée ferait refuser la sauvegarde par sa vérification (clé inconnue) | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111k | Marque non posée (écriture en échec) après une sauvegarde | (a) effacement quand même, code `LEGACY_SAFETY_PENDING_SAVE_FAILED` ; (b) rien | (a) | Effacer tout de suite reste le but ; seule la reprise au démarrage est perdue | à relire |
| 2026-12-04 | 111k | Où écrire l'adaptateur dédié | (a) nouveau fichier `src/data/legacy/expoSafetyErase.ts` ; (b) dans `expoLegacyErase.ts` | (a) : `expoSafetyEraseFiles` (`exists` limité à la copie, au témoin et aux deux anciennes bases ; `remove` limité à la copie, ses annexes et leurs `.tmp` ; les deux fichiers MMKV exacts) et `expoEraseSafetyCopy` | Liste blanche lisible d'un coup d'œil ; aucun fichier commun avec le 111f qui code un adaptateur voisin ; passe par `fileAt` et `guarded`, sans importer expo-file-system | à relire |
| 2026-12-04 | 111k | Les `.tmp` de la copie de secours (copie interrompue avant le témoin) | (a) effacés aussi, avant la copie, seulement sans témoin ; (b) laissés à la reprise suivante et à Tout effacer | (a) : témoin testé d'abord (`skipped`), puis `.tmp` des annexes, `.tmp` de la base, puis `eraseSafetyCopy` (qui revérifie le témoin) ; un échec est l'étape 4 | ABS-05 : ces copies partielles contiennent les anciennes données ; après « Commencer sans », aucune reprise ne les effacerait | à relire |
| 2026-12-04 | 111k | L'export attend-il la fin de l'effacement ? | (a) oui, sous le verrou `export`, `busy` jusqu'à la fin ; (b) lancé sans attendre | (a) | L'effacement est court et ne rejette jamais ; aucun autre export, restauration ou purge ne commence pendant ; tests déterministes | à relire |
| 2026-12-04 | 111k | Date notée mais rechargement des écrans (`notifyDataChanged`) en échec | (a) effacement quand même ; (b) rien | (a) | Seule la date notée compte : c'est elle que lit le nouvel essai au démarrage | à relire |
| 2026-12-04 | 111k | Branchement du nouvel essai au démarrage | (a) dans `useStartupCleanup` (déjà monté par le layout), qui lit `useDatabase()` ; (b) dans `useReminders` ; (c) dans `useDatabase.ts` ou `_layout.tsx` | (a) : `retrySafetyEraseAtStartup(db)`, une fois par processus, dès que la base est prête ; ni `_layout.tsx` ni `useDatabase.ts` touchés | Le plan proposait le nettoyage du démarrage ; `useDatabase()` ne relance pas l'ouverture (déjà lancée par le layout) | annulée le 2026-12-04 (cycle d'import, ligne suivante) |
| 2026-12-04 | 111k | Cycle d'import ouvert par la fusion du 111j (`useDatabase` → `upgradeChoices` → `useStartupCleanup` → `useDatabase`), qui cassait l'imitation de `legacyRestore.test.tsx` | (a) nouvel essai branché dans `_layout.tsx` ; (b) imitation du test complétée ; (c) `cleanupAtStartup` sorti dans un autre module | (a) : `useSafetyCopyRetry(database.status === 'ready' ? database.db : null)` dans le layout ; `useStartupCleanup.ts` n'importe plus `useDatabase` (un test le vérifie) ; même comportement : la marque, la base prête, une fois par processus | Casse le cycle au lieu de le contourner | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111k | Nombre de fichiers après le branchement dans le layout | (a) 12 ; (b) autre découpage | (a) : `src/app/_layout.tsx` en plus | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111k | Marque illisible au démarrage | (a) pas d'effacement, code `LEGACY_SAFETY_RETRY_READ_FAILED` ; (b) effacer quand même | (a) | Rien ne prouve qu'une sauvegarde a été faite ; nouvel essai au démarrage suivant | à relire |
| 2026-12-04 | 111k | Journal quand aucun fichier n'existait | (a) `LEGACY_SAFETY_ERASED` quand même ; (b) un code distinct | (b) : `LEGACY_SAFETY_NONE` (issue `none`), un fichier compte s'il existait juste avant son effacement, comme `counting()` de `legacyErase.ts` ; la marque est retirée aussi sur `none` | Contradicteur et revue : distinguer un effacement réel d'un passage à vide | changée après contradiction (2026-12-04, (a) au départ) |
| 2026-12-04 | 111k | `jvp.preferences` absent à l'étape 5 alors qu'il n'est pas gardé | (a) aucun code ; (b) `LEGACY_SAFETY_SETTINGS_ABSENT`, sur le modèle de `LEGACY_ERASE_SETTINGS_ABSENT` | (b), sauf quand rien n'existait (`none` le dit déjà) : sinon chaque sauvegarde après le premier effacement le noterait | Vérifier le chemin des réglages sur l'appareil (113), sans chemin au journal | changée après contradiction (2026-12-04, (a) au départ) |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Modifié) : « La copie de secours de l'ancienne version et ses réglages sont effacés après chaque sauvegarde réussie, avec un nouvel essai au démarrage tant que cet effacement n'a pas abouti (111k). »
- `docs/ARCHITECTURE.md` : « `src/data/legacy/expoSafetyErase.ts` : adaptateur dédié de la copie de secours (`expoSafetyEraseFiles`, `exists` et `remove` limités à `presence-secours.db`, ses annexes et leurs `.tmp`, aux deux fichiers MMKV ; présence seulement du témoin, de `presence.db` et de `presence-illisible.db`) et `expoEraseSafetyCopy` ; entrée commune `eraseSafetyCopyLocked()` sous la file `exclusive` de `startupUpgrade.ts` ; réglage `legacy_safety_erase_pending` (`settingsRepo`), jamais copié dans une sauvegarde (`exportBackup`), posé après un `setLastBackupDate` réussi (`useBackupExport.ts`, `eraseSafetyCopyAfterBackup`), lu au démarrage par `retrySafetyEraseAtStartup`, que `useSafetyCopyRetry` (`useStartupCleanup.ts`) lance depuis `_layout.tsx` une fois la base prête (111k). »
- Pour le 111l (et le 111g) : appeler `eraseSafetyCopyLocked()` de `src/hooks/startupUpgrade.ts` **après** l'opération qui déclenche l'effacement (restauration réussie, mise de côté faite), jamais depuis une fonction déjà sous la file `exclusive` (elle y entre elle-même : un appel depuis l'intérieur attendrait sans fin). Elle rend `'erased'`, `'none'` (aucun fichier), `'skipped'` (témoin présent) ou `'failed'`, ne rejette jamais, et note `LEGACY_SAFETY_ERASED`, `LEGACY_SAFETY_NONE`, `LEGACY_SAFETY_SKIPPED` ou `LEGACY_SAFETY_FAILED` (`stepId` 0, 4 ou 5). Dans une séquence déjà sous la file (par exemple `restoreSequence`), appeler `expoEraseSafetyCopy()` de `src/data/legacy/expoSafetyErase.ts` directement.
- Pour le 111l, **décision du porteur du 2026-12-04** : à **tout** « Repartir de zéro », si `presence-secours.db` existe, elle est mise de côté au lieu de rester exposée ; si une base est déjà mise de côté, l'opération est refusée.
- Pour le 111l : les restaurations ne comptent plus sur le nouvel essai au démarrage (une restauration remplace `settings`, la marque ne revient pas) ; chaque restauration efface ou met de côté la copie elle-même.
- **Le 111k ne doit pas sortir en version sans le 111l.**
- Pour le 111d (précaution de la seconde revue de sécurité) : retirer la marque `legacy_safety_erase_pending` (`settingsRepo(db).clearSafetyErasePending()`) au début de toute reprise (« Reprendre les anciennes données »).
- Politique de confidentialité et déclarations des stores (ABS-08) : inchangées, la politique décrit déjà l'effacement au premier des événements (`docs/CONFORMITE.md`, ligne « Reprise de l'ancienne version ») ; la marque n'est pas une donnée personnelle.
- Codes de journal nouveaux : `LEGACY_SAFETY_ERASED`, `LEGACY_SAFETY_NONE`, `LEGACY_SAFETY_SKIPPED`, `LEGACY_SAFETY_FAILED`, `LEGACY_SAFETY_SETTINGS_ABSENT`, `LEGACY_SAFETY_RETRY_READ_FAILED`, `LEGACY_SAFETY_PENDING_SAVE_FAILED`, `LEGACY_SAFETY_PENDING_CLEAR_FAILED`.

## Résultats

- `./scripts/test.sh` vert après la fusion du groupe (111j, 111f) et le branchement dans le layout : 296 suites, 5927 tests.
- Nouvel essai au démarrage déclenché par la marque `legacy_safety_erase_pending`, et non plus par `last_backup_at` (une restauration ramène `last_backup_at`, jamais la marque).
- Mutants tués (vérifiés à la main, chaque mutant fait échouer un test) : M4 (ordre des `.tmp`), M15 (échec d'un `.tmp` rendu `skipped`), M14 (`void` au lieu de `await` dans l'export), N7 (`'db' in database` au lieu de `status === 'ready'`, via `readyDb`), retrait de la marque dans `exportBackup`, retrait de la marque sur `skipped`.
- Tests ajoutés :
  - `src/data/legacy/expoSafetyErase.test.ts` : liste blanche, SHA-256 de `kila.db`, `presence.db`, `presence-illisible.db` et des leurres, témoin présent, règle de `jvp.preferences`, ordre complet, arrêt au premier échec, échec sur un `.tmp`, dossier inconnu, erreurs sans chemin, codes `none` et `LEGACY_SAFETY_SETTINGS_ABSENT` ;
  - `startupUpgrade.test.ts` : file `exclusive` avec la reprise et Tout effacer, codes (`NONE` compris) et `stepId`, erreurs inattendues ;
  - `useBackupExport.test.tsx` : marque posée après la date et avant l'effacement, retirée sur `erased` et `none`, gardée sur `failed` et `skipped` puis reprise au démarrage suivant, absente du fichier de sauvegarde, restauration sans effacement, `busy` pendant l'effacement, rien après une sauvegarde ou une date en échec ;
  - `useStartupCleanup.test.tsx` : nouvel essai avec et sans marque, marque illisible ou non retirée, base restaurée qui passe à `ready` sans marque, `readyDb`, aucun import de `useDatabase` (cycle).
- Non vérifié : sur un appareil (113) ; chemins réels de `presence-secours.db` et de `jvp.preferences` sous Android ; effet d'un vrai arrêt brutal pendant l'effacement.
