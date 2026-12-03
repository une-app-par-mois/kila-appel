# 099 — Workflow `release.yml` : AAB signé par la CI sur tag

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (secrets, workflow de publication, chaîne de build ; `/security-review` et relecture du porteur) · Trivial : non

Dépend de : 098 · Lot : J6-2 · Fichiers touchés : `.github/workflows/release.yml`, `docs/adr/ADR-009-builds-github-actions.md` (conséquences), `docs/SECURITE.md` (vérification de l'exigence de signature), cette fiche — 4 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur Q7 (a), Q8 (a).

## Contexte

`release.yml` est encore le modèle du template (aucune mise en place de Node, Java ni du SDK Android). Q7 (a) : Play App Signing, clé d'envoi du porteur, environnement GitHub `release` qu'il approuve, AAB construit sur tag, dépôt à la main dans la Console. Q8 (a) : la release GitHub contient l'AAB, `SHA256SUMS.txt` et l'attestation de provenance, **sans APK**. Modifier `.github/workflows/` demande l'accord du porteur : donné pour ce ticket par Q7.

## À lire

- `docs/tickets/098-build-version-signe.md`, `scripts/build.sh`
- `.github/workflows/builds.yml` (mise en place Node 22, Java 17, prebuild), `release.yml`
- `docs/SECURITE.md` — SEC-04, SEC-13 ; `docs/adr/ADR-009`

## Ce qui change

- Sur tag `vX.Y.Z` : tâche liée à l'environnement `release` (approbation du porteur avant l'accès aux secrets) ; tests ; contrôle « version d'`app.json` = tag » ; clé d'envoi décodée depuis un secret en base64 dans un fichier temporaire du runner, effacé en fin de tâche (`if: always()`) ; `build.sh` ; audit de l'AAB ; SHA-256 ; attestation ; release GitHub avec l'AAB et `SHA256SUMS.txt`.
- Permissions minimales par tâche ; actions épinglées par empreinte ; aucun secret dans un journal (aucun `set -x`, aucun `echo` de variable).
- ADR-009 : conséquences mises à jour (AAB, environnement protégé, dépôt manuel).

## Critères d'acceptation

- [ ] Les secrets ne sont lus que par la tâche de l'environnement `release` (Q7).
- [ ] Une version d'`app.json` différente du tag fait échouer la release avant le build (Q8).
- [ ] La release contient exactement l'AAB, `SHA256SUMS.txt` ; l'attestation est créée ; aucun APK (Q8).
- [ ] Le fichier de la clé est effacé du runner même en cas d'échec.
- [ ] `/security-review` sans problème ouvert ; Semgrep et `actionlint` (s'il est déjà utilisé par la CI) verts.

## Tests attendus

- Relecture du workflow (`/security-review`) ; essai réel seulement au tag `v1.0.0`, après la PR du jalon vers `main` (action extérieure, accord du porteur).
- `./scripts/test.sh` vert.

## Hors périmètre

- Envoi automatique à Play (Q7 : dépôt à la main). Build iOS (jalon 7).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-2.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Publication : l'AAB signé est construit par la CI sur tag, avec empreintes et attestation de provenance (099). »
- Architecture : `release.yml`, environnement `release`.

## Actions du porteur hors du dépôt

- Dans la Console Play : appli `com.jitavision.kila` créée, signature par Google Play activée.
- Sur son poste : créer la clé d'envoi (`keytool`, commandes données par l'IA), la sauvegarder hors du dépôt, en deux endroits.
- Dans GitHub : environnement `release` avec son approbation obligatoire, limité aux tags `v*` ; quatre secrets de l'environnement (clé en base64, mot de passe du magasin, alias, mot de passe de la clé). Noms des secrets donnés par la fiche, valeurs jamais dans le dépôt ni dans une conversation.

## Résultats
