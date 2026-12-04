# ADR-009 — Binaires construits sur GitHub Actions uniquement

Statut : accepté le 2026-11-26

## Contexte

Le modèle prévoit des builds sur la CI avec empreintes SHA-256 et attestation de provenance.

## Décision

`expo prebuild`, puis Gradle (Android, runner Linux) et Xcode (iOS, runner macOS) sur GitHub Actions, déclenchés par un tag `vX.Y.Z`. Clés de signature en secrets GitHub, posées par le porteur.

## Options écartées

EAS Build (service cloud d'Expo, compte et quotas) ; décision reportée.

## Conséquences

Décision du porteur du 2026-11-26.

- **Vérifié le 2026-11-26** : « Use of the standard GitHub-hosted runners is free and unlimited on public repositories » ([choisir le runner](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job), [facturation](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). Runner iOS : étiquette explicite `macos-26` (arm64) plutôt que `macos-latest`. Les *larger runners* sont facturés même en public : interdits.
- Si le dépôt devenait privé, les minutes macOS seraient facturées (0,062 $ la minute, environ 10 fois Linux).
- **Non vérifié** : signature iOS sans EAS (certificats et profils créés par le porteur dans son compte Apple). À vérifier au ticket de build.
- **Android, ajout du 2026-12-04 (ticket 099, décisions du porteur Q7, Q8 et Q1 du 2026-12-04)** : `.github/workflows/release.yml` construit sur tag `vX.Y.Z` un **AAB** (et non un APK) signé par la clé d'envoi, avec `SHA256SUMS.txt` et une attestation de provenance, dans une release GitHub en brouillon. La tâche qui lit la clé est liée à l'**environnement protégé** `release`, approuvé par le porteur (SEC-15). L'AAB est **déposé à la main** dans la Play Console (Play App Signing) : aucun envoi automatique à Play. La clé d'envoi est celle de `com.jitavision.presence`, **téléchargée depuis EAS** (décision Q1 du 2026-12-04) ; EAS ne construit rien, ce qui reste conforme à cet ADR. Son certificat est épinglé dans `config/upload-cert-sha256.txt`.
