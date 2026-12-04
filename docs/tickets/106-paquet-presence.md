# 106 — Nom de paquet `com.jitavision.presence` (Android et iOS)

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (permissions du binaire SEC-02, chemins de fichiers SEC-10, identité de l'appli sur les stores) · Trivial : non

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

- [ ] `git grep -n "com.jitavision.kila"` ne trouve plus que l'historique (fiches, `DECISIONS`, `PROMPTS`, `CHANGELOG`), les manifestes fictifs des tests de scripts, et les fichiers des 107a à 107c (Maestro, `e2e.sh`).
- [ ] `appConfig.test.ts` exige `com.jitavision.presence` sur Android et iOS.
- [ ] Audit SEC-02 sur l'APK de la CI (`builds.yml`) : mêmes permissions qu'avant, avec la permission dynamique renommée ; INTERNET absente.
- [ ] `aapt2 dump badging` de l'APK : `package='com.jitavision.presence'`.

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Nom de paquet `com.jitavision.presence` : Ki&La 2.0.0 est une mise à jour de l'appli publiée (106). »
- 107a : `scripts/e2e.sh` doit refuser de désinstaller une appli installée depuis un store (voir sa fiche).

## Actions du porteur hors du dépôt

- **Attention aux données réelles** : après ce ticket, les APK de test de la CI portent le paquet de l'appli publiée. Sur un téléphone où `presence` est installée depuis Play avec de vraies données, **ne jamais désinstaller `presence`** pour installer un APK de test (Android refusera la mise à jour par `adb install -r`, la signature diffère) ; l'ancienne appli de test `com.jitavision.kila` reste à part et peut être désinstallée.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Contrôler que l'`applicationId` de l'AAB vaut `com.jitavision.presence` (audit sur le binaire, `build.sh` ou `audit-aab.js`), report du 099.
