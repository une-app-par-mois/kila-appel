# 106b — Audit du nom de paquet dans le binaire, artefact de test renommé

Statut : fusionné dans le groupe (PR #269) · Jalon : 6 · Zone sensible : **oui** (identité de l'appli sur les stores, audit SEC-02, workflow de la CI) · Trivial : non

Dépend de : 106 (fusionné, PR #260) · Lot : J6-5 (le lot J6-4 a déjà 4 tickets) · Fichiers touchés : `scripts/audit-apk.js`, `scripts/audit-apk.test.js`, `scripts/audit-aab.js`, `scripts/audit-aab.test.js`, `.github/workflows/builds.yml`, cette fiche — 6 fichiers

Exigences : EX-44 (même paquet que l'appli publiée) ; SEC-02.

Créé à l'intégration du lot J6-3 (2026-12-04), sur deux décisions du porteur prises ce jour-là.

## But

1. **Contrôle explicite de l'`applicationId`.** Aujourd'hui, l'audit du binaire (`audit-apk.js`, `audit-aab.js`) vérifie les permissions, mais pas le nom du paquet. Un build fait sans `--clean`, ou un `app.json` modifié par erreur, sortirait un binaire `com.jitavision.kila`, ou un autre nom. Ce binaire passerait l'audit, mais il ne mettrait pas à jour l'appli publiée. L'audit doit donc refuser tout binaire dont le paquet diffère de `expo.android.package` dans `app.json`.
2. **Artefact de la CI renommé.** L'artefact `kila-apk-test` (`builds.yml` l. 47) contient depuis le 106 un APK `com.jitavision.presence` signé avec la clé de débogage. Ce nom laisse croire à une appli de test distincte de `presence`. Or l'A55 du porteur a `presence` avec de vraies données : un échec `INSTALL_FAILED_UPDATE_INCOMPATIBLE` pourrait pousser à désinstaller `presence`, ce qui effacerait ces données. Le porteur a autorisé la modification de `builds.yml` pour ce renommage.

## Critères d'acceptation

- [ ] `audit-apk.js` lit le paquet du binaire (`aapt2 dump badging` ou le manifeste décodé) et le compare au paquet attendu. Le paquet attendu vient de `app.json`, ou d'un paramètre dans les tests, jamais d'une valeur en dur. Un écart produit un refus avec un message sans aucune donnée personnelle.
- [ ] `audit-aab.js` fait le même contrôle sur l'AAB (report du 099).
- [ ] Les jeux fictifs des tests qui portent `package: com.jitavision.kila` reçoivent le paquet attendu en paramètre (remarque du contradicteur du 106).
- [ ] L'artefact de `builds.yml` porte un nom qui avertit, par exemple `presence-apk-test-jamais-sur-un-telephone-avec-presence`. Le nom exact est une décision automatique à noter. Le reste de `builds.yml` ne change pas.
- [ ] Tout document qui cite l'ancien nom de l'artefact comme une consigne active est mis à jour ; l'historique (fiche 077) reste tel quel.
- [ ] `./scripts/test.sh` passe.

## Tests attendus

- `audit-apk.test.js` et `audit-aab.test.js` : un binaire fictif `com.jitavision.kila` est refusé ; `com.jitavision.presence` est accepté ; un paquet vide ou absent est refusé. Écrire les tests d'abord et les voir échouer.
- Un test qui lie le nom de l'artefact attendu dans `builds.yml` au paquet de `app.json`, ou au moins qui refuse l'ancien nom `kila-apk-test`.

## Interdits

- Aucune commande `adb` ni `maestro`, aucune installation sur un appareil (mémoire A55, décision du porteur du 2026-12-04).
- Ne modifier que l'étape de l'artefact dans `.github/workflows/builds.yml` : aucun autre workflow, aucun contrôle affaibli.

## Actions du porteur hors du dépôt

- Aucune. L'audit sur l'APK de la CI se verra à la PR du jalon.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Nom de l'artefact APK de `builds.yml` | (a) `presence-apk-test-jamais-sur-un-telephone-avec-presence` ; (b) un nom plus court (`presence-apk-debug`) | (a) | Le nom dit lui-même le danger (installer à côté de `presence` pousserait à la désinstaller et à effacer ses données) ; c'est l'exemple de la fiche, et le test `builds-workflow.test.js` le relie au paquet de `app.json` | à relire |
| Mentions de `kila-apk-test` dans `PROMPTS.md`, `docs/DECISIONS.md`, les fiches 077 et 106 | (a) les laisser ; (b) les remplacer | (a) | Historique daté de ce qui s'est passé avec l'ancien nom ; aucun document ne le cite comme une consigne active (`README.md`, `docs/ARCHITECTURE.md`, `docs/SECURITE.md` relus : ils ne nomment pas l'artefact) | à relire |
| Contrôle du `bundleIdentifier` iOS dans `audit-ios.js` | (a) reporté en critère du jalon 7 dans `docs/PLAN.md` ; (b) reporté à `docs/IDEES.md` ; (c) fait ici | (a) | Hors du périmètre du ticket (Android, EX-44). `docs/IDEES.md` reçoit les idées hors périmètre, or ce contrôle est nécessaire à la publication iOS, prévue au jalon 7 | changée après contradiction (choix initial : (b)) |
| Où vit le contrôle du paquet de l'AAB | (a) `auditPackage` dans `audit-apk.js` seul, appliqué au module `base` reconstitué par `withAuditable` (`build.sh` l. 65 appelle déjà `audit-apk.js` sur l'AAB) ; (b) une copie dans `audit-aab.js` | (a) | Un seul contrôle, une seule source ; `audit-aab.js` ne lit pas la sortie d'`aapt2` (il vérifie la signature), et l'importer depuis `audit-apk.js` créerait un import circulaire. Les tests couvrent l'APK et l'AAB | à relire |
| Paquet attendu quand `auditBinary` n'en reçoit pas | (a) lu dans `app.json` par défaut ; (b) paramètre obligatoire | (a) | Le plan validé interdit de toucher `build.sh` et `release.yml` ; `auditPackage` échoue fermé si la valeur lue est vide | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Sécurité) : « L'audit du binaire Android refuse un APK ou un AAB dont le paquet diffère de celui de `app.json` ; l'artefact APK de la CI s'appelle `presence-apk-test-jamais-sur-un-telephone-avec-presence` (106b). »
- Architecture : rien de structurel. Si l'intégration le juge utile, `docs/ARCHITECTURE.md` l. 190 (builds sur GitHub Actions) peut nommer l'artefact.
- `docs/SECURITE.md`, ligne SEC-02 (vérification) : ajouter « paquet du binaire égal à `expo.android.package` de `app.json` (106b) ». Non modifié ici : document validé, hors des fichiers du ticket.
- `docs/PLAN.md`, critère du jalon 7 (publication iOS) : `scripts/audit-ios.js` contrôle que `CFBundleIdentifier` vaut `expo.ios.bundleIdentifier` de `app.json`.
- `docs/SECURITE.md` SEC-02 : l'audit garantit seulement que le paquet du binaire est égal à celui de `app.json` ; c'est `src/config/appConfig.test.ts` qui fige la valeur `com.jitavision.presence`.

## Résultats

- Test d'abord : `scripts/audit-apk-package.test.js` et `scripts/builds-workflow.test.js` écrits avant le code, vus en échec (15 sur 17 : `auditPackage` et `expectedPackage` absents, ancien nom de l'artefact ; les 2 cas « accepté » passaient faute de contrôle), puis verts.
- `scripts/audit-aab.test.js` : l'AAB fictif `com.jitavision.kila` reçoit le paquet attendu en paramètre.
- `./scripts/test.sh` : vert (5398 tests).
- Corrections après la revue de sécurité :
  - tests ajoutés : `auditBinary` sans 4e argument (`com.jitavision.kila` refusé, paquet de `app.json` accepté), le vrai script lancé avec un faux aapt2 (`AAPT2`) qui sort en 1 sur `com.jitavision.kila` et en 0 sur le paquet de `app.json`, préfixe `com.jitavision` refusé, plusieurs lignes `package:` refusées, aucun paquet en dur dans `audit-apk.js` ni `audit-aab.js` ;
  - seul le test des lignes multiples a pu être vu en échec avant le code ; les autres couvrent un comportement déjà juste et ont été vérifiés par mutation, chacune faisant échouer au moins un test : contrôle facultatif désactivé, valeur en dur, `main` qui filtre les écarts « Paquet… », `main` qui passe un mauvais paquet, égalité partielle, plusieurs lignes acceptées ;
  - `auditPermissions` et `auditPackage` lisent la ligne `package:` par la même fonction (`packageLines`).
- Format réel vérifié : `aapt2 dump permissions` (build-tools 37.0.0) sur un APK du SDK Android (une surcouche de l'émulateur, aucune donnée) écrit `package: <nom>` ; `auditPackage` lit ce nom et refuse l'écart. Seul `dump permissions` est lu (`dump badging` écrit `package: name='…'`, autre format).
- Non vérifié : l'audit sur un APK ou un AAB de Ki&La construit (aucun build local, aucun appareil ; la CI de la PR du jalon le fera sur l'APK, `build.sh` sur l'AAB).
