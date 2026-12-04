# 106b — Audit du nom de paquet dans le binaire, artefact de test renommé

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (identité de l'appli sur les stores, audit SEC-02, workflow de la CI) · Trivial : non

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

## Résultats
