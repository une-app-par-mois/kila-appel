# 106 — Nom de paquet `com.jitavision.presence` (Android et iOS)

Statut : fusionné dans le groupe (PR #260) · Jalon : 6 · Zone sensible : **oui** (permissions du binaire SEC-02, chemins de fichiers SEC-10, identité de l'appli sur les stores) · Trivial : non

Dépend de : 105 ; 098 (même `app.json`, fusionné) · Lot : J6-3 · Fichiers touchés : `app.json`, `config/permissions-attendues.txt`, `src/data/expoFiles.ts`, `src/data/expoFiles.test.ts`, `src/data/expoFilesIos.test.ts`, `src/appTests/restoreDevice.test.tsx`, `src/config/appConfig.test.ts`, `README.md` (ligne de la permission dynamique), `docs/SECURITE.md` (SEC-10), cette fiche — 10 fichiers.

Exigences : EX-44 (prérequis : même paquet, donc même dossier de données) ; SEC-02, SEC-10 ; ABS-07.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 4).

## But et contexte

Pour être une mise à jour de l'appli publiée, la 2.0.0 doit porter le même identifiant : `com.jitavision.presence` sur Android (`package`) et iOS (`bundleIdentifier`). C'est aussi ce qui lui donne accès au dossier de données de `presence` (`<filesDir>/SQLite/presence.db`). Le reste du nom (`kila.db`, `dist/kila-<version>.aab`, libellés) ne change pas.

## À lire

- `docs/adr/ADR-010` (105) ; analyse `migration-presence.md` § 4
- `app.json`, `config/permissions-attendues.txt`, `scripts/audit-apk.js`
- `src/data/expoFiles.ts` (`IOS_INBOX`), `docs/SECURITE.md` (SEC-02, SEC-10)

## Ce qui change

- `app.json` : `android.package` et `ios.bundleIdentifier` à `com.jitavision.presence`. `supportsTablet` reste à `true` (ajouter l'iPad à une appli qui ne l'avait pas est accepté par Apple ; le retrait ne l'est pas). Rien d'autre.
- `config/permissions-attendues.txt` : `com.jitavision.presence.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- `src/data/expoFiles.ts` : `IOS_INBOX = 'com.jitavision.presence-Inbox'` ; tests iOS et de restauration alignés.
- `README.md`, `docs/SECURITE.md` (SEC-10) : nom de paquet et chemin `tmp/com.jitavision.presence-Inbox/`.
- Les jeux de test des scripts d'audit (`scripts/*.test.js`, `plugins/*.test.js`) qui citent `com.jitavision.kila` dans un manifeste **fictif** ne changent pas : ce sont des valeurs d'exemple, indépendantes du vrai paquet (décision automatique prévue, à relire).

## Critères d'acceptation

- [x] `git grep -n "com.jitavision.kila"` ne trouve plus que l'historique (fiches, `DECISIONS`), les documents validés qui citent l'ancien nom comme remplacé (`CADRAGE` l. 145, `PLAN` l. 94, `ADR-010` l. 39), les manifestes fictifs des tests de scripts et de plugins (`scripts/*.test.js`, `plugins/*.test.js`), et les fichiers des 107a à 107c (`.maestro/`, `scripts/e2e.sh`).
- [x] `appConfig.test.ts` exige `com.jitavision.presence` sur Android et iOS.
- [x] Audit SEC-02 sur un APK de version construit en local (décision ci-dessous) : mêmes permissions qu'avant, avec la permission dynamique renommée ; INTERNET absente.
- [x] `aapt2 dump badging` de l'APK : `package='com.jitavision.presence'`.

## Tests attendus (test d'abord)

- `appConfig.test.ts` modifié d'abord, vu en échec, puis `app.json`.
- Tests de l'Inbox iOS et de la restauration sur appareil simulé (`expoFilesIos.test.ts`, `restoreDevice.test.tsx`) avec le nouveau chemin.
- Sur le poste ou dans la CI de la PR du jalon : APK construit, audit SEC-02 vert.

## Hors périmètre

- Parcours Maestro et `scripts/e2e.sh` (107a à 107c). Migration des données (108 et suivants).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-3.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Manifestes fictifs des tests de scripts et de plugins | (a) les laisser à `com.jitavision.kila` ; (b) les renommer | (a) | Valeurs d'exemple, indépendantes du vrai paquet ; les renommer ajouterait des fichiers sans rien vérifier de plus | à relire |
| Nom du dossier Inbox iOS | (a) `IOS_INBOX` en dur ; (b) le lire dans `app.json` à l'exécution | (a) | Le test existant (`expoFilesIos.test.ts`) exige `IOS_INBOX === bundleIdentifier + '-Inbox'` : un écart casse les tests | à relire |
| Vérification du binaire | (a) build local dans le worktree ; (b) `workflow_dispatch` de `builds.yml` | (a) | Aucune action extérieure au dépôt ; même chaîne (prebuild, `assembleRelease`, `audit-apk.js`, `aapt2`) ; la CI de la PR du jalon refera l'audit | à relire |
| Option `--clean` du prebuild | (a) obligatoire ; (b) facultative | (a) | Sans elle, un `android/` resté d'un build précédent garde l'ancien `applicationId` et l'ancien dossier Java | à relire |
| Workflows et artefact | (a) ne pas toucher `.github/workflows/`, l'artefact garde le nom `kila-apk-test` ; (b) le renommer | (a) | `.github/workflows/` est réservé (`CLAUDE.md`) ; le nom de l'artefact n'est pas l'identité de l'appli | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Modifié) : « Nom de paquet `com.jitavision.presence` : Ki&La 2.0.0 est une mise à jour de l'appli publiée (106). »
- Architecture : rien (`docs/ARCHITECTURE.md` ne cite pas le nom de paquet).
- 107a : `scripts/e2e.sh` doit refuser de désinstaller une appli installée depuis un store (voir sa fiche).
- **Ticket 106b (lot J6-4, décision du porteur du 2026-12-04)** : contrôle explicite de l'`applicationId` (`com.jitavision.presence`) dans `scripts/audit-apk.js` (et l'AAB, report du 099 ci-dessous). Non fait ici.
- **Maestro et `e2e.sh`** : aucune campagne `e2e.sh` ni Maestro tant que le 107c n'est pas fusionné. Au lot J6-4, le 107a (la garde) passe avant les 107b et 107c.
- **Pour le 110** : un APK installé par-dessus `presence` entre le 106 et le 110 créerait une `kila.db` vide à côté de `presence.db`. Ne jamais déduire que la reprise est faite de la seule présence de `kila.db`.
- **Pour le 111** (revue de sécurité du 106) :
  - `sync` annule à chaque passe tout identifiant programmé qui ne commence pas par `relance-` : la 1.1.3 programme ses relances avec des UUID sur le même canal `relances`, et une annulation unique qui échoue les laisserait pour toujours. Prévoir un test avec un identifiant UUID.
  - Le réglage de la relance montre l'état effectif du canal `relances` (l'utilisateur a pu le couper dans la 1.1.3), pas seulement la permission.
- **Pour le 113** : vérifier sur l'émulateur si les alarmes de la 1.1.3 survivent à la mise à jour du paquet.
- **Hors jalon 6, avant la publication iOS** : `supportsTablet` passe de false (1.1.3) à true. Il faudra des captures iPad, et le risque ITMS-90474 est à vérifier (portrait seul, sans `requireFullScreen`).
- **Pour l'intégration** : dans `docs/ARCHITECTURE.md` l. 320 et `docs/CADRAGE.md` l. 82, « seul module qui connaît `com.jitavision.presence` » devient inexact : le nom est désormais aussi dans `app.json`, `config/permissions-attendues.txt` et `IOS_INBOX`.

## Actions du porteur hors du dépôt

- **Attention aux données réelles** : après ce ticket, les APK de test de la CI portent le paquet de l'appli publiée. Sur un téléphone où `presence` est installée depuis Play avec de vraies données, **ne jamais désinstaller `presence`** pour installer un APK de test (Android refusera la mise à jour par `adb install -r`, la signature diffère) ; l'ancienne appli de test `com.jitavision.kila` reste à part et peut être désinstallée.
- **Échec `INSTALL_FAILED_UPDATE_INCOMPATIBLE`** : c'est le refus attendu d'Android (signature différente de celle de `presence`). Ne jamais désinstaller `presence` pour le faire passer : la désinstallation efface `presence.db` et toutes les vraies données. Tester sur un autre appareil, ou attendre la piste interne de Play.

## Résultats

- Test d'abord : `appConfig.test.ts` vu en échec (attendu `com.jitavision.presence`, reçu `com.jitavision.kila`), puis vert après `app.json`. `expoFilesIos.test.ts` et `restoreDevice.test.tsx` avec le nouveau chemin : 10 échecs, puis verts après `IOS_INBOX`. `expoFiles.test.ts` (conversion d'URI en chemin, indépendante du paquet) passait déjà avec le nouveau chemin.
- `./scripts/test.sh` : vert (257 suites, 5143 tests).
- Build local (2026-12-04), sans aucun appareil : `CI=1 npx expo prebuild --platform android --clean --no-install` (`namespace` et `applicationId` à `com.jitavision.presence`), puis `./gradlew assembleRelease --no-daemon` (BUILD SUCCESSFUL).
  - APK `app-release.apk`, SHA-256 `83c7655dbd12a0861009f206daf9b4d9fdd3f31c58f0a9832e40c80a839e9e0e`.
  - `node scripts/audit-apk.js` : « Audit du binaire : conforme (SEC-02) ».
  - `aapt2 dump badging` : `package: name='com.jitavision.presence' versionCode='1' versionName='2.0.0'` (`versionCode` 1 en build local ; le `versionCode` de version est celui de `build.sh`, 098).
  - `aapt2 dump permissions` : `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`, `com.jitavision.presence.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (déclarée et utilisée) ; INTERNET absente.
  - `android/` supprimé après le build.
- `git grep -l com.jitavision.kila` : conforme au premier critère.
- Corrections après la revue de sécurité : deux tests ajoutés à `appConfig.test.ts`, `supportsTablet === true` et la permission dynamique attendue lue sous la forme `${expo.android.package}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Chaque test a été vu en échec par mutation : `supportsTablet` à false dans `app.json`, puis l'ancien nom `kila` dans `config/permissions-attendues.txt`. Les valeurs ont ensuite été remises.

## Reports du lot J6-2 (intégration du 2026-12-04)

- Contrôler que l'`applicationId` de l'AAB vaut `com.jitavision.presence` (audit sur le binaire, `build.sh` ou `audit-aab.js`), report du 099.
