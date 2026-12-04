# 110b — Reprise au premier lancement (2/2) : adaptateur expo, chemins, démarrage

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (ouverture de la base au démarrage, fichiers de l'ancienne version, ABS-01, SEC-11) · Trivial : non

Dépend de : 110a · Lot : J6-5b · Fichiers touchés (prévus) : `src/data/legacy/expoLegacyFiles.ts`, `src/data/legacy/expoLegacyFiles.test.ts`, `src/staticChecksFiles.test.ts`, `src/__fixtures__/expoModules.ts` (`File.move`, `Paths.availableDiskSpace`), `src/hooks/useDatabase.ts`, `src/hooks/useDatabaseLegacy.test.tsx`, cette fiche — 7 fichiers.

Exigences : EX-44, EX-22 ; ABS-01, ABS-05 ; SEC-11.

Créé à l'intégration du lot J6-4 (2026-12-04), découpage du 110 (décision du porteur du 2026-12-04). **La fiche 110 reste la spécification détaillée.**

## Périmètre

- Adaptateur expo de l'interface de fichiers du 110a (expo-file-system, `defaultDatabaseDirectory` d'expo-sqlite, `Paths.document/mmkv/jvp.preferences`, à confirmer au 113).
- **Liste blanche** des noms de fichiers et des dossiers (report du 108), `checkSystemPath`, réutilisation de `uriToPath` et `pathToUri` ; on vérifie qu'une copie existe avant `openExpoCopy`, qui créerait sinon un fichier vide.
- `src/data/legacy/expoLegacyFiles.ts` devient le **troisième fichier autorisé** à importer expo-file-system, avec les mêmes interdits (décision du porteur du 2026-12-04) ; le contrôle statique est mis à jour.
- `useDatabase` lance la reprise **avant** `openAppDatabase` : états `upgrading` et `upgradeFailed` (cause `space`, `tooLarge` ou `invalid`), `retryUpgrade()`. L'écran de démarrage reste affiché jusqu'au 111b.

## Critères d'acceptation

- [ ] Un test échoue si `kila.db` est créée ou ouverte avant la détection de l'ancienne version.
- [ ] Aucun chemin hors de la liste blanche n'est lu, copié, déplacé ni effacé.
- [ ] Le contrôle statique n'autorise que trois fichiers à importer expo-file-system, sans téléchargement ni envoi.
- [ ] Disque plein reconnu sous la forme d'expo-sqlite (« Error code 13 ») et pour une copie ratée (au mieux) : cause `space`.
- [ ] `./scripts/test.sh` passe. Aucun APK sur l'A55 ; essai sur l'émulateur seulement, puis au 113.

## Décisions

Décisions automatiques du 2026-12-04 (prévues à la séance de lancement, sauf mention).

- **Liste blanche** (à relire) : dossier exactement `defaultDatabaseDirectory` (`/` final ôté, passé par `checkSystemPath`) ; noms `presence.db`, `presence-illisible.db`, `presence-secours.db`, `presence-lecture.db`, `kila-import.db`, `kila.db`, chacun avec `-journal`, `-wal`, `-shm` ; `reprise-a-terminer` et `reprise-a-terminer.tmp` ; `presence-secours.db.tmp` et ses annexes en `.tmp` (noms relus dans `presenceUpgradeFiles.ts`). Comparaison exacte (`Set`). Écart au plan, plus strict : le témoin n'a pas d'annexes (le 110a n'en écrit pas).
- **Fichier MMKV** (à relire, à confirmer au 113) : parent de `defaultDatabaseDirectory` + `mmkv/jvp.preferences`, en lecture seule (`exists`, `size`, `read`).
- **`openDb`** (à relire) : écart au plan, plus strict : seules `presence-lecture.db`, `kila-import.db` et `kila.db` s'ouvrent ; jamais `presence.db`, `presence-illisible.db` ni `presence-secours.db` (le 110a ne les ouvre pas, un journal y serait rejoué). Une base absente est refusée, sauf `kila-import.db`.
- **Disque plein** (à relire) : code `ENOSPC` ou message `/ENOSPC|No space left on device/` → erreur `{ code: 'ENOSPC' }` sans chemin, cause `space`. Sur iOS, au mieux.
- **Erreurs natives** (à relire) : remplacées par des erreurs sans chemin ; à l'ouverture, seul « Error code N » de SQLite est gardé (cause `space` pour 13).
- **`digest`** (à relire) : `File.digest('SHA-256')` ; tout autre format qu'un hexadécimal minuscule de 64 caractères est une erreur (pas de conversion).
- **Lecture paresseuse** (à relire) : `defaultDatabaseDirectory` et `Paths.availableDiskSpace` lus à l'appel. Dossier nul ou invalide : `failed`/`invalid`, code `LEGACY_UPGRADE_FAILED_INVALID` (`stepId` 1), rien n'est ouvert. Place libre non numérique ou négative : erreur.
- **Import d'expo-sqlite** (à relire) : `defaultDatabaseDirectory` est importé directement dans `expoLegacyFiles.ts` ; `expoDb.ts` n'est pas touché. Le test `APP` = `APP_DATABASE` passe par le nom qu'ouvre `openExpoDb()`.
- **Contrôle statique** (à relire) : `expoLegacyFiles.ts` peut importer expo-file-system seul ; pour les noms de modules natifs et l'objet `expo` global, il est traité comme un fichier ordinaire.
- **Un seul appel** (à relire) : promesse en cours partagée au niveau du module, dans `useDatabase.ts` (`startupUpgrade.ts` n'a pas été nécessaire : 300 lignes). Une reprise injectée qui lève : `invalid`.
- **Issue transmise** (à relire) : champ `upgrade` de `ready` après l'ouverture du démarrage et après « Réessayer » (`retryDatabase`) ; absent après un effacement (« Repartir de zéro », restauration). `retryUpgrade()` repasse par `upgrading`, sans champ `pending`.
- **Imitation globale** (à relire) : `jest.setup.js` imite `expoLegacyFiles` (`none`) ; `jest.unmock` dans `expoLegacyFiles.test.ts`, reprise injectée dans `useDatabaseLegacy.test.tsx`. Deux assertions de `useDatabase.test.tsx` attendent `upgrade: { status: 'none' }` après « Réessayer ».
- **Date du jour** : `toIsoDate(new Date())` (jour local). **Au démarrage** : seule `presence.db` est reprise.

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Au premier lancement, les données de l'ancienne version sont reprises avant l'ouverture de la base ; écran de démarrage pendant la reprise (110b). »
- Architecture : `src/data/legacy/expoLegacyFiles.ts` (adaptateur expo de la reprise : liste blanche des fichiers du dossier des bases, réglages MMKV en lecture seule, erreurs sans chemin, `expoUpgradePresence`) ; troisième fichier autorisé à importer expo-file-system, seul module permis. `useDatabase` : états `upgrading` et `upgradeFailed`, `retryUpgrade()`, issue dans `ready.upgrade`.
- **111b** : `upgradeFailed` et `retryUpgrade()` ne sont pas encore affichés (le layout montre la vue neutre de démarrage) ; `ready.upgrade` porte `none`, `kept`, `done`, `empty` ou `resumed`.
- **113** : sur une vraie 1.1.3 et sur l'appareil : chemin MMKV, `File.digest` réel, `File.move` sans écrasement, texte réel d'un disque plein (Android et iOS).

## Résultats

- Tests : `expoLegacyFiles.test.ts` (21 : liste blanche opération par opération avec leurres intacts, liste exacte des noms, réglages en lecture seule, `size` d'un absent, `move` sans écrasement, `digest`, `remove` d'un absent, disque plein `space`, erreurs sans chemin, place libre, ouverture d'une copie absente ou de l'ancienne base refusée, `APP` = base de l'appli, reprise complète, reprise interrompue puis `resumed`, disque plein à la reprise, dossier nul ou invalide, sans ancienne base) ; `useDatabaseLegacy.test.tsx` (16 : aucune ouverture avant la fin, `failed` sans ouverture, les cinq issues transmises, reprise par défaut, double démarrage, `retryUpgrade` répété, gardes de `retryDatabase`, `resetDatabase`, `replaceDamagedDatabase`, issue gardée après « Réessayer », vraie reprise : `kila.db` absente jusqu'au renommage, puis en place avant l'ouverture) ; `staticChecksFiles.test.ts` (troisième fichier, expo-file-system seul). Tous vus en échec avant le code.
- `./scripts/test.sh` vert (couverture d'`expoLegacyFiles.ts` : 97 % des lignes, 89 % des branches), aussi après la fusion de la branche du jalon (ticket 100).
- Émulateur seul (`emulator-5554`, `ro.kernel.qemu` = 1), sans ancienne base : APK de version construit depuis `7836eb5` (`expo prebuild` puis `assembleRelease`), SHA-256 `ce00fd529e4d564898467e37e327f57bcebb3612ea10f6f7ebe19d73036c4268`, audit « conforme (SEC-02) », pas d'INTERNET ; installé par `adb install -r` (données fictives gardées). Démarrage normal : issue `none` (aucun code `LEGACY_UPGRADE_*`), `DB_READY` version 3, accueil affiché avec les données fictives. `android/` effacé ensuite.
- **Non vérifié** : reprise réelle d'une base 1.1.3 sur l'appareil (113) ; `File.digest`, `File.move` et le texte d'un disque plein réels ; chemin MMKV réel ; iOS ; présence de `presence.db` sur l'émulateur vérifiée seulement par l'absence de code au journal (APK non débogable, pas de `run-as`).

## Reports du lot J6-5 (intégration du 2026-12-04)

- **Contrat de l'adaptateur** (110a) : `LegacyFiles` = `exists`, `size`, `read`, `write`, `copy`, `move` sans écrasement, `digest`, `remove` sans erreur si absent, `freeSpace` ; chemins absolus ; `openDb` ouvre tel quel (`openExpoCopy`) ; `dir` sans `/` final. `digest` : `File.digest('SHA-256')` d'expo-file-system 58, hexadécimal minuscule (seul format accepté par le témoin), à confirmer sur l'appareil. Disque plein d'une copie expo à reconnaître dans l'adaptateur (cause `space`).
- **Issues** : `upgradePresence` ne lève jamais. `none` → ouvrir `kila.db` ; `kept` et `failed` → états du 111b ; `done`, `empty`, `resumed` (avec le résumé) → ouvrir `kila.db` et passer l'issue au 111b.
- **Contrat** (décision du porteur du 2026-12-04) : tant que le témoin `reprise-a-terminer` existe, rien d'autre que `upgradePresence` ne crée, ne restaure ni n'ouvre `kila.db` ; **un seul appel** à `upgradePresence` à la fois (double effet de React compris).
