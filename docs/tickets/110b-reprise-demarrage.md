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

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-5 (intégration du 2026-12-04)

- **Contrat de l'adaptateur** (110a) : `LegacyFiles` = `exists`, `size`, `read`, `write`, `copy`, `move` sans écrasement, `digest`, `remove` sans erreur si absent, `freeSpace` ; chemins absolus ; `openDb` ouvre tel quel (`openExpoCopy`) ; `dir` sans `/` final. `digest` : `File.digest('SHA-256')` d'expo-file-system 58, hexadécimal minuscule (seul format accepté par le témoin), à confirmer sur l'appareil. Disque plein d'une copie expo à reconnaître dans l'adaptateur (cause `space`).
- **Issues** : `upgradePresence` ne lève jamais. `none` → ouvrir `kila.db` ; `kept` et `failed` → états du 111b ; `done`, `empty`, `resumed` (avec le résumé) → ouvrir `kila.db` et passer l'issue au 111b.
- **Contrat** (décision du porteur du 2026-12-04) : tant que le témoin `reprise-a-terminer` existe, rien d'autre que `upgradePresence` ne crée, ne restaure ni n'ouvre `kila.db` ; **un seul appel** à `upgradePresence` à la fois (double effet de React compris).
