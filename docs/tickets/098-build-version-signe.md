# 098 — Build de version : AAB signé, `versionCode`, audit sur l'AAB

Statut : fusionné dans le groupe (PR #249) · Jalon : 6 · Zone sensible : **oui** (chaîne de build, signature, SEC-02, SEC-13 ; plan validé par le porteur) · Trivial : non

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
| Version publiée (décision du porteur du 2026-12-04, remplace Q8 « 1.0.0 ») | — | 2.0.0 : l'appli sort en mise à jour de `com.jitavision.presence` 1.1.3, déjà sur Play ; `versionCode` 20000 pour `v2.0.0`, même formule. L'`applicationId` reste `com.jitavision.kila` dans ce ticket : le passage à `com.jitavision.presence` et la migration des données de `presence` feront l'objet d'un ticket à part | Décision du porteur | décidé par le porteur |
| Source de la version | (a) `app.json` seul ; (b) `app.json` et `package.json` | (a) : `app.json` à 2.0.0, `package.json` reste à 0.0.0 | `package.json` est privé, jamais publié ; le changer touche `package-lock.json` sans rien apporter. Fichier touché en moins | à relire (décision automatique prévue par la pré-analyse) |
| Variable du `versionCode` | (a) `KILA_VERSION_CODE` lue par Gradle, exigée par l'AAB, 1 par défaut pour l'APK de test ; (b) écrite dans `app.json` avant le prebuild | (a) ; après la revue de code : une valeur vide vaut absente (`!kilaVersionCodeEnv`), et une valeur qui n'est pas un entier de 1 à 9 chiffres arrête Gradle avec « SEC-14 : KILA_VERSION_CODE doit être un entier positif. » avant `toInteger()` | Plan validé : aucune valeur n'atterrit dans un fichier ; l'AAB échoue sans elle, comme sans clé, pour ne jamais envoyer un `versionCode` 1 | à relire |
| Tâches Gradle refusées sans clé | (a) motif sur le nom entier, `bundle\w*Release|\w*Release\w*Bundle` (toute saveur, toute tâche de signature ou d'empaquetage du bundle) ; (b) trois noms exacts | (a), changée après la revue de code (d'abord (b)) | Une liste de noms exacts laisse passer une saveur ou une tâche nouvelle. Vérifié au `--dry-run` : `assembleRelease` passe, `bundleRelease` et `:app:signReleaseBundle` échouent sans clé | à relire |
| Vérification de la signature | (a) `jarsigner -verify` en anglais : « jar verified. » exigé, et refus de « unsigned entries », « has expired », « not yet valid » (`scripts/audit-aab.js`) ; puis refus de `CN=Android Debug` et empreinte SHA-256 du signataire égale à celle de la clé d'envoi ; (b) « jar verified. » seul ; (c) `jarsigner -verify -strict` | (a), **changée après contradiction** (d'abord « jar verified. » seul) | Le contradicteur a montré que « jar verified. » et le code 0 sortent aussi avec des entrées non signées ou un certificat expiré : vu avec le `jarsigner` du JDK 17.0.21 du poste (« This jar contains unsigned entries which have not been integrity-checked », « …signer certificate has expired », « …is not yet valid »). (c) refuse toute clé auto-signée, donc toute clé d'envoi. `keytool` et `jarsigner` sont forcés en anglais (`-J-Duser.language=en`) : en français `keytool` écrit « SHA 256: » | changée après contradiction |
| Audit de l'AAB | (a) `aapt2` directement sur l'AAB ; sinon module `base` reconstitué en APK protobuf (manifeste, `resources.pb`, `res/`) par `unzip` et `zip` du système, puis `aapt2 dump` ; jamais `bundletool` | (a) ; `aapt2` ne lit pas l'AAB (« could not identify format of APK »), donc APK reconstitué, dans `scripts/audit-aab.js` appelé par `scripts/audit-apk.js`. **Limite connue** : seul le module `base` est audité ; un AAB qui contient un autre dossier de module à la racine (autre que `base`, `BUNDLE-METADATA`, `META-INF`) est refusé (« module non audité »), avec un test | Réponse du porteur à la séance de lancement du 2026-12-04, Q5 (a) : « aapt2, sinon APK reconstitué avec unzip/zip, sans bundletool ». Fichier à part : `audit-apk.js` reste sous 300 lignes et `audit-apk.test.js` en compte déjà 302 | décidée par le porteur le 2026-12-04 |
| Fichiers touchés | Liste de la fiche ; `package.json` remplacé par `scripts/audit-aab.js` et `scripts/audit-aab.test.js` | 10 fichiers | Tests de `version-code` dans le test du plugin, comme la fiche le propose | à relire |
| Clé jetable de l'essai | (a) dossier temporaire de la session, hors du dépôt ; (b) `$TMPDIR` du worktree | (a) | `$TMPDIR` pointait dans le worktree (`.tmp-x`) : la clé aurait été dans l'arbre du dépôt, même ignorée par `.gitignore` | à relire |
| Contrôle du signataire (revue de sécurité, M2, F3) | (a) dans `scripts/audit-aab.js` (`signerProblems`), testé avec des clés jetables : un seul signataire, jamais `CN=Android Debug`, empreinte égale à celle de la clé d'envoi ; (b) en bash dans `build.sh` | (a) | Testable ; un AAB à deux signataires passait (`jarsigner` dit « jar verified. »). Le contrôle porte sur l'AAB d'`android/`, avant la copie dans `dist/` (F1) | à relire |
| Avertissements faibles de jarsigner (F4) | (a) refus de « security risk » et « weak algorithm » ; (b) rien de plus | (a) | Libellés relevés avec le `jarsigner` du JDK 17.0.21 : clé RSA de 1024 bits « …keysize of 1024 which is considered a security risk… » (« jar verified. », code 0) ; SHA-1 « The jar will be treated as unsigned, because it is signed with a weak algorithm… » (plus de « jar verified. ») | à relire |
| Garde Gradle figée (M2) | (a) égalité exacte du Groovy produit sur un gabarit minimal ; (b) recherches de fragments | (a) | Les cinq mutations de la revue (`any`→`every`, `==`→`!=`, `whenReady`→`projectsEvaluated`, `every`→`any`, `if (true)`) passaient (b) ; toutes font échouer (a), vérifié par mutation. Le comportement réel de Gradle reste vérifié à la main (`--dry-run`) | à relire |
| Secrets et `expo prebuild` (M1) | (a) `env -u` des deux mots de passe et du chemin de la clé, `CI=1` gardé ; (b) rien | (a) | prebuild n'en a pas besoin ; Gradle si : risque résiduel au §5 de `docs/SECURITE.md`, avec la réinitialisation de la clé d'envoi | à relire |

## Questions pour le porteur

- **`versionCode` actuel de `com.jitavision.presence` sur Play** (à vérifier par le porteur dans la Play Console, « Bundles de l'application ») : il doit être **inférieur à 20000**, sinon Play refusera l'AAB `v2.0.0`. Options : (a) il est inférieur à 20000 : rien à changer (recommandé, cas attendu pour une 1.1.3) ; (b) il est supérieur ou égal : choisir une version plus haute, ou ajouter un décalage fixe à la formule (ticket à part). Ne bloque pas ce ticket tant que l'`applicationId` reste `com.jitavision.kila`.

## À reporter

- CHANGELOG (Ajouté) : « Build de version : AAB signé par la clé d'envoi, numéro de version tiré du tag, audit des permissions sur l'AAB (098). »
- Architecture : `scripts/build.sh` (AAB de version : variables et clé vérifiées, `prebuild --clean`, `bundleRelease`, audit, `dist/kila-<version>.aab`, signature vérifiée) ; `plugins/withReleaseSigning.js` (signature et `versionCode` lus par Gradle dans `KILA_UPLOAD_*` et `KILA_VERSION_CODE`, SEC-14) ; `scripts/version-code.js` (`vX.Y.Z` → `X*10000+Y*100+Z`, version d'`app.json` égale au tag) ; `scripts/audit-aab.js` (module `base` de l'AAB reconstitué en APK pour `aapt2`).
- SECURITE : SEC-14 ajoutée (fait dans ce ticket, fichier non partagé).
- Pour le 099 : `release.yml` exporte les quatre `KILA_UPLOAD_*` depuis les secrets (le fichier de la clé décodé dans `$RUNNER_TEMP`) et appelle `scripts/build.sh` avec le tag ; `zip` et `unzip` doivent être présents sur le runner (ils le sont sur ubuntu-24.04). Le versionCode du tag v2.0.0 vaut 20000.
- Ticket à créer (décision du porteur du 2026-12-04) : passage de l'`applicationId` à `com.jitavision.presence`, avec la migration des données de l'appli `presence`.
- Épinglage de l'empreinte SHA-256 réelle de la clé d'envoi dans `config/` (revue de sécurité, F3) : quand le porteur aura créé la vraie clé ; `build.sh` comparera alors aussi à cette empreinte.
- Exigences pour le 099 (revue de sécurité, E1) :
  - secrets seulement dans l'environnement GitHub `release`, avec un relecteur obligatoire ;
  - protection des tags `v*` ;
  - le commit du tag doit descendre de `main` ;
  - le tag est lu par `$GITHUB_REF_NAME` dans une variable d'environnement, jamais par `${{ github.ref_name }}` dans `run:` ;
  - la clé est décodée dans `$RUNNER_TEMP` sous `umask 077`, puis effacée dans une étape `if: always()` ;
  - ni `bash -x`, ni `--debug`, ni `--scan` ;
  - aucun cache d'`android/` ni de `~/.gradle` ;
  - `secrets.*` seulement dans l'étape Build ;
  - contenu de la release décidé par le porteur (Q8 : AAB, `SHA256SUMS`, provenance).

## Actions du porteur hors du dépôt

- Valider le plan. Aucune clé réelle à ce ticket.

## Résultats

Essai sur le poste, 2026-12-04, clé RSA 2048 jetable (`keytool`, PKCS12, validité 2 jours) créée dans le dossier temporaire de la session, hors du dépôt, effacée ensuite avec `android/` et `dist/` :

- `scripts/build.sh v2.0.0` (après la décision du porteur 2.0.0 ; un premier essai en `v1.0.0` avait donné `versionCode='10000'`) : `BUILD SUCCESSFUL`, `dist/kila-2.0.0.aab` de 71 931 554 octets, SHA-256 `f71899a10a0466aeda5da9ec752770ac48bb04f9b2efc8d9fb2b02ceba010e00` (propre à cette clé jetable, une nouvelle clé jetable par essai) ;
- `aapt2 dump badging` du module `base` : `package='com.jitavision.kila'`, `versionCode='20000'`, `versionName='2.0.0'` ;
- audit SEC-02 conforme : `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, comme l'APK du ticket 087 ; INTERNET absente ;
- `aapt2 dump permissions` directement sur l'AAB : « could not identify format of APK » ; la voie de repli (module `base` reconstitué, `unzip` et `zip`) lit le manifeste ;
- signature : `jarsigner -verify` « jar verified. », signataire `CN=Cle jetable essai`, empreinte égale à celle de la clé ; aucun mot de passe dans `android/`, `dist/` ni le journal du build (recherche du mot de passe jetable : 0 occurrence) ;
- refus vérifiés : variable absente (avant tout build), fichier de clé absent, mot de passe faux, tag `v1.0.1` (≠ `app.json`, essai en 1.0.0), `v1.0`, tag vide ;
- Gradle seul : `bundleRelease` sans `KILA_UPLOAD_STORE_FILE` échoue (« SEC-14 : l'AAB exige la clé d'envoi… ») ; `signingReport` sans les variables : variante `release` signée par `debug` (APK de test de `builds.yml` inchangé).

Corrections après contradiction et revue de code (2026-12-04), vérifiées sur le poste sans build complet :

- `node scripts/audit-aab.js` sur des AAB fictifs signés par `jarsigner` : intact accepté ; entrée non signée ajoutée, certificat expiré : refusés (aussi en test Jest, vus en échec d'abord) ;
- Gradle `--dry-run` après `prebuild` : `assembleRelease` sans variables passe ; `bundleRelease` et `:app:signReleaseBundle` sans clé échouent ; `bundleRelease` avec la clé mais `KILA_VERSION_CODE` vide échoue ; `KILA_VERSION_CODE=abc` arrête Gradle sur « SEC-14 : KILA_VERSION_CODE doit être un entier positif. » ; avec toutes les variables, `bundleRelease` passe ;
- mot de passe faux, alias absent : `build.sh` affiche la ligne « keytool error » (cause, sans mot de passe) puis échoue.

Corrections après la revue de sécurité (2026-12-04) :

- mutations du Groovy produit (`any`→`every`, `==`→`!=`, `whenReady`→`projectsEvaluated`, `every`→`any`, `if (true)`) : toutes font échouer le test d'égalité exacte ;
- `node scripts/audit-aab.js <aab> <empreinte>` sur des AAB fictifs, empreinte lue par `awk` comme dans `build.sh` : un signataire, la bonne clé : accepté ; deux signataires : refusé ; clé de 1024 bits d'une autre clé : refusé (« security risk », signataire différent) ; sans empreinte : usage et échec ;
- build complet avec une nouvelle clé jetable, `build.sh v2.0.0` : vert, AAB contrôlé puis copié, `dist/kila-0.9.9.aab` posé avant le build effacé ; `expo prebuild` lancé sans les mots de passe ni le chemin de la clé ; mot de passe jetable absent d'`android/`, `dist/` et du journal. Clé, `android/` et `dist/` effacés ensuite.

Non vérifié : les tests de signature exigent `keytool` et `jarsigner` (JDK) dans la CI `ci.yml`, présents sur l'image ubuntu-24.04 mais non vus en CI ; le build sur GitHub Actions (099) ; l'envoi de l'AAB à la Play Console et son acceptation (clé d'envoi réelle du porteur) ; `assembleRelease` complet après ce ticket (seul `signingReport` l'a été) ; macOS (`realpath` et `sha256sum` supposés présents : le build Android tourne sur Linux, ADR-009).
