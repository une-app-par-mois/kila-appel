# 098 — Build de version : AAB signé, `versionCode`, audit sur l'AAB

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (chaîne de build, signature, SEC-02, SEC-13 ; plan validé par le porteur) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `scripts/build.sh`, `plugins/withReleaseSigning.js`, `plugins/withReleaseSigning.test.js`, `scripts/version-code.js` (et son test dans le même fichier de test que le plugin si possible), `app.json`, `package.json`, `scripts/audit-apk.js`, `scripts/audit-apk.test.js`, `docs/SECURITE.md`, cette fiche — 10 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur Q7 (a) et Q8 (a).

## Contexte

`scripts/build.sh` échoue toujours (modèle du template) ; `app.json` et `package.json` sont en 0.0.0 ; l'APK de `builds.yml` est signé par la clé de débogage publique. Q7 (a) : signature par Google Play, clé d'envoi du porteur lue par la CI ; Q8 (a) : version 1.0.0, `versionCode` tiré du tag. ADR-009 : binaires construits sur GitHub Actions seulement ; ce ticket rend le build possible et testable, le workflow vient au 099.

## À lire

- `docs/adr/ADR-009-builds-github-actions.md`, `docs/SECURITE.md` (SEC-02, SEC-04, SEC-13)
- `.github/workflows/builds.yml`, `scripts/audit-apk.js`, `config/permissions-attendues.txt`
- `plugins/` (plugins Expo locaux existants)

## Ce qui change

- `build.sh` : `expo prebuild`, `./gradlew bundleRelease`, audit de l'AAB, copie dans `dist/kila-<version>.aab` ; échoue si une variable de signature manque (jamais de repli sur la clé de débogage).
- `withReleaseSigning.js` : `signingConfig` de version lu dans quatre variables d'environnement (fichier de la clé, mot de passe du magasin, alias, mot de passe de la clé) ; aucune valeur dans un fichier du dépôt.
- `version-code.js` : `vX.Y.Z` → `X*10000 + Y*100 + Z` (1.0.0 → 10000), refus d'un tag mal formé ou d'une partie au-delà de 99 ; version d'`app.json` égale à celle du tag.
- Version 1.0.0 dans `app.json` et `package.json`.
- `audit-apk.js` lit aussi un AAB (manifeste du module `base`, par `aapt2` du SDK Android) ; si `aapt2` ne le lit pas, **arrêt et question** (`bundletool` serait une nouvelle dépendance).
- SECURITE : exigence de signature (nouvel identifiant) et sa vérification.

## Critères d'acceptation

- [ ] Avec une clé **fictive jetable** créée dans un dossier temporaire (jamais commise), `build.sh` produit un AAB signé dans `dist/` (Q7).
- [ ] Sans les variables de signature, `build.sh` échoue avec un message clair, sans construire.
- [ ] `versionCode` 10000 pour `v1.0.0` ; tag mal formé refusé (Q8).
- [ ] Audit SEC-02 sur l'AAB : mêmes permissions que l'APK, INTERNET absente.
- [ ] gitleaks vert ; aucune clé, aucun mot de passe dans le dépôt ni dans l'historique (SEC-13).

## Tests attendus

- Tests, vus en échec d'abord : `version-code` (bornes, refus) ; plugin (bloc `signingConfigs` produit à partir de variables, aucune valeur littérale) ; audit d'un manifeste d'AAB fictif (INTERNET présente → échec).
- Sur le poste : build complet avec la clé jetable, `jarsigner -verify` ou `apksigner` sur l'AAB, audit vert ; dossier `android/` supprimé ensuite.

## Hors périmètre

- Le workflow `release.yml` et les secrets (099). La clé d'envoi réelle (porteur).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-1.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Build de version : AAB signé par la clé d'envoi, numéro de version tiré du tag (098). »
- Architecture : `scripts/build.sh`, `plugins/withReleaseSigning.js`, `scripts/version-code.js`.

## Actions du porteur hors du dépôt

- Valider le plan. Aucune clé réelle à ce ticket.

## Résultats
