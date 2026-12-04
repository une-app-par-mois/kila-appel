# 099 — Workflow `release.yml` : AAB signé par la CI sur tag

Statut : fusion validée par le porteur le 2026-12-04 ; empreinte à remplir avant le tag `v2.0.0` (marqueur `A_REMPLIR`, publication bloquée) · Jalon : 6 · Zone sensible : **oui** (secrets, workflow de publication, chaîne de build ; `/security-review` et relecture du porteur) · Trivial : non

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

- Relecture du workflow (`/security-review`) ; essai réel seulement au tag `v2.0.0`, après la PR du jalon vers `main` (action extérieure, accord du porteur).
- `./scripts/test.sh` vert.

## Hors périmètre

- Envoi automatique à Play (Q7 : dépôt à la main). Build iOS (jalon 7).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-2.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Contrôle du workflow par `actionlint` | (a) non ; (b) l'ajouter | (a) | La CI ne l'utilise pas (critère de la fiche) ; ce serait un outil de plus | décision automatique prévue par la pré-analyse, à relire |
| Nom de l'AAB | (a) `kila-<version>.aab` ; (b) autre | (a) | Nom déjà produit par `build.sh` (098) | décision automatique prévue par la pré-analyse, à relire |
| Contrôle de l'`applicationId` `com.jitavision.presence` | (a) au 106 ; (b) ici | (a), dans « À reporter » | Le passage de l'identifiant est le sujet du 106 | décision automatique prévue par la pré-analyse, à relire |
| Section « Actions du porteur » | — | Remplacée par : clé EAS, empreinte, environnement `release` créé avant le premier tag, ruleset des tags `v*`, tag `v2.0.0` | Décision Q1 du 2026-12-04 et plan validé | décision automatique prévue par la pré-analyse, à relire |
| Empreinte de la clé tant que le porteur ne l'a pas donnée | (a) marqueur `A_REMPLIR`, build refusé ; (b) valeur de test nommée | (a) | Le plus sûr : aucune valeur ne peut passer pour la vraie, et un tag poussé trop tôt échoue avant toute construction (après lecture de la clé) | à relire |
| Où comparer l'empreinte épinglée | (a) nouveau `scripts/upload-cert.js` appelé par `build.sh` juste après la lecture de la clé ; (b) dans `audit-aab.js` | (a) | Refus avant `prebuild` et Gradle ; `audit-aab.js` compare déjà l'AAB à la clé lue, donc à l'empreinte épinglée par transitivité ; `audit-aab.js` reste sous 300 lignes | à relire |
| Vérifier le workflow, qui ne tourne qu'au tag | (a) test Jest qui lit le texte de `release.yml` (sans analyseur YAML) ; (b) relecture seule | (a), `scripts/release-workflow.test.js`, puis `scripts/release-workflow-steps.test.js` (étapes par égalité exacte) après la revue : 35 mutations, toutes tuées | Test d'abord ; empêche qu'une modification affaiblisse un contrôle en silence ; aucune dépendance | à relire |
| Cache dans la tâche `checks` (non exigé par le plan) | (a) aucun cache dans tout le workflow ; (b) cache npm dans `checks` | (a), et `package-manager-cache: false` sur chaque `setup-node` (contradicteur C2) | Une exécution de tag lit les caches de `main` : pas d'empoisonnement possible si rien n'est en cache ; règle simple à tester | à relire |
| `checkout` dans `publish` | (a) aucun : `gh release create --repo`, attestation et téléchargement n'en ont pas besoin ; (b) un checkout | (a) | Moins de code dans la tâche qui a `contents: write` | à relire |
| Sujet de l'attestation de provenance | (a) l'AAB ; (b) l'AAB et `SHA256SUMS.txt` | (a) `dist/kila-*.aab` | C'est le binaire déposé dans la Console ; `SHA256SUMS.txt` en dérive | à relire |
| Origine du commit du tag | (a) `checkout` complet (`fetch-depth: 0`) puis `git fetch` explicite de `main` vers `refs/remotes/origin/main` ; (b) `git fetch origin main` d'un clone superficiel | (a) | Un clone superficiel ferait échouer `merge-base` à tort | à relire |
| Empreinte contrôlée avant l'approbation (contradicteur C1) | (a) mode `--check-file` de `upload-cert.js` dans `checks` ; (b) script à part | (a) | Un seul lecteur du fichier ; `--check-file` n'accepte aucun autre argument | changée après contradiction |
| Décodage de la clé sans `printf` d'un secret (revue M1) | (a) chaîne en entrée (`base64 --decode <<<"$…"`) ; (b) `printf` dans un tube | (a) | Permet d'interdire tout `printf` ou `echo` d'une variable de secret dans le workflow ; la chaîne passe par un tube (Bash 5.1+, moins de 64 Kio) | à relire |
| Tag déplacé pendant le workflow (revue M2) | (a) SHA du tag relu par `gh api` et comparé à `$GITHUB_SHA` avant `gh release create` ; (b) rien | (a) | Demandé par la revue | à relire |
| Durée de l'artefact (revue F2) | (a) 1 jour ; (b) 7 jours | (a) | Dépôt public ; l'artefact ne sert qu'à la tâche suivante | à relire |
| Risque accepté de l'approbateur unique (`docs/SECURITE.md` §5) | (a) l'accepter, complété des précisions de la revue M3 ; (b) un second approbateur | (a) | Projet à une personne | décidée par le porteur le 2026-12-04 |
| Fichiers touchés | 4 prévus | 10 après les corrections (+ `scripts/release-workflow-steps.test.js`) ; `release.yml`, `scripts/upload-cert.js` et son test, `scripts/release-workflow.test.js`, `config/upload-cert-sha256.txt`, `scripts/build.sh`, `docs/SECURITE.md`, ADR-009, cette fiche | Épinglage de l'empreinte et tests demandés au plan validé ; sous la limite de 10 | à relire |

## Questions pour le porteur

- **Empreinte de la Console** : réponse du porteur du 2026-12-04, (b) fusionner avec le marqueur et la remplir avant le tag `v2.0.0`. `config/upload-cert-sha256.txt` contient le marqueur `A_REMPLIR` : `build.sh` refuse de construire tant qu'il y est. Options : (a) **recommandé** : le porteur donne l'empreinte SHA-256 du certificat de la clé d'importation, lue dans la Play Console (« Intégrité de l'application » → « Signature d'application »), et l'IA la recopie dans ce fichier sur ce ticket avant la fusion ; (b) fusionner avec le marqueur et la remplir dans un ticket avant le tag `v2.0.0` (le premier tag échouerait sinon). Une empreinte de certificat est publique : elle peut être collée dans la conversation.

## À reporter

- CHANGELOG (Ajouté) : « Publication : l'AAB signé est construit par la CI sur tag, dans l'environnement protégé `release`, avec empreintes, attestation de provenance et release en brouillon ; certificat de la clé d'envoi épinglé (099). »
- Architecture : `.github/workflows/release.yml` (tag `vX.Y.Z` → `checks` sans secret, `build` dans l'environnement `release`, seule l'étape Build lit les secrets, `publish` sans secret : contenu exact, attestation, release en brouillon ; invariants testés par `scripts/release-workflow.test.js`) ; `scripts/upload-cert.js` et `config/upload-cert-sha256.txt` (certificat de la clé d'envoi épinglé, appelé par `build.sh`, marqueur `A_REMPLIR`).
- SECURITE : SEC-15 et risque accepté de l'approbateur unique ajoutés (fait dans ce ticket, fichier non partagé).
- ADR-009 : ajout aux « Conséquences » (fait dans ce ticket).
- Pour le 106 : contrôler que l'`applicationId` de l'AAB vaut `com.jitavision.presence` (audit sur le binaire, dans `build.sh` ou `audit-aab.js`).
- `docs/CONVENTIONS.md` ou checklist de release (si elle existe) : un échec de la release se corrige par un nouveau tag (`v2.0.1`), jamais en déplaçant le tag.

- Pour le 102 (checklist de release) : une relance de la tâche `publish` crée un second brouillon de release, à supprimer à la main (revue F4).

## Actions du porteur hors du dépôt

- **Clé d'envoi** : télécharger le keystore de `com.jitavision.presence` depuis EAS (décision Q1 du 2026-12-04), le sauvegarder hors du dépôt, en deux endroits.
- **Empreinte** : donner l'empreinte SHA-256 du certificat de la clé d'importation lue dans la Play Console (voir « Questions pour le porteur ») ; vérifier qu'elle est égale à celle du keystore EAS (`keytool -list -v`).
- **Environnement `release`**, créé **avant le premier tag** : relecteur obligatoire = le porteur, auto-relecture permise, déploiement limité aux tags `v*` ; quatre secrets de l'environnement : `KILA_UPLOAD_STORE_BASE64` (keystore en base64), `KILA_UPLOAD_STORE_PASSWORD`, `KILA_UPLOAD_KEY_ALIAS`, `KILA_UPLOAD_KEY_PASSWORD`. Ce sont des secrets **d'environnement**, pas des secrets du dépôt. Valeurs jamais dans le dépôt ni dans une conversation.
- **Ruleset des tags `v*`** : création, mise à jour et suppression réservées au porteur.
- **Protection de `main`** : le force-push y est interdit (le contrôle « commit du tag sur `main` » en dépend).
- **Geste d'approbation** de l'environnement `release` : vérifier que le SHA affiché est celui de `main`, puis approuver.
- **Tag `v2.0.0`** en fin de jalon, sur un commit de `main` : premier passage réel. Un échec se corrige par une `v2.0.1`, jamais en déplaçant le tag. La release reste en brouillon ; le porteur la publie après le passage à 100 %.

## Résultats

- Tests vus en échec avant le code : `scripts/upload-cert.test.js` (module absent), `scripts/release-workflow.test.js` (10 échecs sur le modèle du template) ; puis verts.
- Première contre-épreuve (à la main, fichier restauré ensuite) : 14 mutations (`if: success()` pour l'effacement, `${{ github.ref_name }}` dans `run`, autre environnement, `umask 022`, sans `--draft`, `persist-credentials: true`, secret dans `publish`, `contents: write` dans `checks`, `timeout-minutes` vide, action épinglée par étiquette, `cache: npm`, `bash -x`, `workflow_dispatch`, revérification SHA-256 retirée) : chacune faisait échouer au moins un test, mais la revue de sécurité en a trouvé 16 autres qui passaient (M1).
- Corrections de la revue et du contradicteur, chaque test vu en échec avant le code (10 échecs) : C1 (étape `--check-file` dans `checks`, test d'exécution `--check-file`), C2 (`package-manager-cache: false`, champ `packageManager` interdit), M1 (étapes par égalité exacte, liste exacte des étapes, exécution de `upload-cert.js` avec son code de sortie, ligne exacte dans `build.sh`, interdits `GITHUB_ENV`/`GITHUB_OUTPUT`/`|| true`/`printf` ou `echo` d'un secret), M2 (comparaison du SHA du tag), F2 (`retention-days: 1`).
- Seconde contre-épreuve : **35 mutations, toutes tuées** : les 16 de la revue (`|| true` sur `upload-cert`, appel commenté, `process.exitCode` retiré, `return 0` dans le `catch`, `merge-base` neutralisé, `merge-base` inversé, `sha256sum || true`, comparaison du contenu neutralisée, `if false` sur `listed`, `printf` vers `GITHUB_ENV`, `echo ./scripts/test.sh`, artefact sur tout `dist/`, `retention-days: 90`, attestation sur `SHA256SUMS.txt`, `unset` retiré, contrôle du SHA du tag neutralisé), les 14 de la première série, et 5 autres (`--check-file || true`, étape `--check-file` retirée, `--check-file` accepté avec un argument en plus, `package-manager-cache: true`, champ `packageManager` ajouté à `package.json`).
- Semgrep 1.187.0 (`p/default`, `p/owasp-top-ten`, `p/github-actions`) sur `release.yml`, `upload-cert.js` et `build.sh` : 0 constat (avant et après les corrections). `actionlint` non utilisé par la CI : non lancé.
- `actions/download-artifact` : v8.0.2, commit `9000827ccba6bdab643e8b6fd33ac0654aef8333`, licence MIT, publiée le 2026-10-07 (accord du porteur du 2026-12-04).
- Non vérifié : aucune exécution réelle du workflow (premier passage au tag `v2.0.0`) ; approbation de l'environnement, masquage des secrets, décodage base64 du vrai keystore EAS (JKS ou PKCS12) et lecture par Gradle ; `find -printf`, `sha256sum --strict`, la chaîne en entrée de Bash et `gh api …/commits/<tag>` sur le runner (GNU, ubuntu-24.04, attendu) ; build complet `build.sh` avec l'appel de `upload-cert.js` (seul l'ordre des lignes est testé).
