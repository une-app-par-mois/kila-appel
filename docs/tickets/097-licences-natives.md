# 097 — Licences des bibliothèques natives dans l'écran Licences (EX-42 complet)

Statut : fait, en revue (Q1 à Q3 décidées par le porteur le 2026-12-04) · Jalon : 6 · Zone sensible : **oui, légère** (licences, conformité ; modification de `builds.yml`, accord du porteur du 2026-12-03) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `scripts/licences-natives.js`, `scripts/licences-natives.test.js` (ou test Jest), `src/config/licences-natives.json` (généré), `src/app/licences/index.tsx`, `src/app/licences/[index].tsx`, `src/config/libelles/commun.ts`, `.github/workflows/builds.yml`, cette fiche — 8 fichiers (`docs/CONFORMITE.md` § 8 par « À reporter »). Réalisé : 11 fichiers, avec `scripts/licences-natives-regles.js`, son test et `src/appTests/licences.test.tsx` (décision D10).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q9 (a).

## Contexte

L'écran Licences (006e) affiche le registre du bundle JavaScript, des modules natifs liés et des polices. Le CONFORMITE (§ 7, § 8) demande d'y ajouter les bibliothèques natives Gradle (AndroidX, Kotlin, Firebase inactif, Play services…) « avant la première soumission ». EX-42 demande aussi la mention obligatoire : les fichiers NOTICE des paquets Apache-2.0 qui en ont un.

## À lire

- `docs/CONFORMITE.md` — § 7, § 8 (inventaires des tickets 026, 038, 087)
- `scripts/licences.js`, `src/config/licences.json`, `src/app/licences/`
- `.github/workflows/builds.yml` (étape « Registre des licences à jour », Gradle déjà lancé)

## Ce qui change

- `licences-natives.js` (sans dépendance, commandes sans shell) : lit `gradlew :app:dependencies --configuration releaseRuntimeClasspath`, la licence de chaque POM du cache Gradle, et les fichiers NOTICE présents ; écrit `licences-natives.json` ; `--check` échoue si le fichier n'est plus à jour ; échoue sur une licence hors liste du § 7, sauf les 8 bibliothèques nommées sous Android SDK License.
- Écran Licences : deux sections, « Appli » (registre existant) et « Bibliothèques Android » ; le détail affiche le texte de la licence et la NOTICE s'il y en a une.
- `builds.yml` : étape `node scripts/licences-natives.js --check` après la construction Android.

## Critères d'acceptation

- [ ] Chaque bibliothèque de `releaseRuntimeClasspath` figure dans l'écran avec sa version et sa licence (EX-42).
- [ ] Une bibliothèque sous Android SDK License non nommée au § 7 fait échouer le script (CONFORMITE § 7).
- [ ] Les NOTICE trouvées sont affichées ; la liste des paquets Apache-2.0 sans NOTICE est notée dans « Résultats ».
- [ ] `--check` lancé par `builds.yml`, sans secret, sans réseau autre que celui de Gradle sur la CI.

## Tests attendus

- Test du script sur un arbre Gradle et des POM fictifs, vu en échec d'abord : licence refusée, licence inconnue, bibliothèque Android SDK License non nommée, NOTICE lue.
- Jest de l'écran : deux sections ; le détail d'une bibliothèque native montre sa licence.
- Sur le poste : script lancé sur le projet natif réel (prebuild), résultat comparé à l'inventaire du CONFORMITE.

## Hors périmètre

- iOS (CocoaPods) : jalon 7. Toute nouvelle dépendance.

## Questions prévues

- Une licence hors liste trouvée : ticket en attente, décision du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| D1. Projets Gradle de l'arbre (`project :expo`, `:react-native-screens`…) | Les lister ; les exclure | Exclus | Ce sont les modules npm compilés depuis leurs sources : ils figurent déjà dans la section « Appli » (modules natifs liés, `scripts/licences.js`) | à relire |
| D2. Version sans archive `.aar`/`.jar` | L'ignorer en silence ; la classer selon ses métadonnées | Plateforme sans code (ignorée) seulement si son POM dit `<packaging>pom</packaging>` ou si son `.module` redirige vers une variante (`available-at`, modules racines Kotlin Multiplatform) ; toute autre version sans archive, cherchée dans tous les dépôts (cache Gradle et `local-maven-repo`), fait échouer avec « archive introuvable » | Contradicteur : l'ancien choix cachait une bibliothèque absente, contre le premier critère d'acceptation (22 coordonnées écartées sur 200, toutes plateformes) | changée après contradiction |
| D3. POM introuvable dans le cache Gradle | Échouer ; chercher aussi ailleurs | Chercher aussi dans les dépôts Maven locaux des modules (`node_modules/*/local-maven-repo`), puis échouer | 13 modules Expo y sont publiés en AAR ; ils sont listés (MIT, 650 Industries) | à relire |
| D4. Source des textes de licence (un texte par identifiant) | Fichiers copiés dans le dépôt ; lus sur le poste | Apache-2.0 : premier fichier LICENSE d'une archive Apache qui contient le texte (vérifié par motif) ; Android SDK License : `package.xml` de la plateforme de compilation (`compileSdk` affiché par Gradle, dossier `android-<n>` ou `android-<n>.0`), échec si elle manque ; MIT et BSD-3-Clause : modèles SPDX (Q2) ; MPL-2.0 : `node_modules/lightningcss/LICENSE` | Contradicteur : la première plateforme par ordre alphabétique dépendait du poste. `android-<n>.0` ajouté, car le SDK 37 s'installe sous `android-37.0` | changée après contradiction |
| D5. NOTICE hors de `META-INF/` | `META-INF/` seulement ; toute l'archive | Toute l'archive, fins de ligne unifiées | okhttp range la sienne dans `okhttp3/internal/publicsuffix/NOTICE` (voir Q1) | à relire |
| D6. Archives lues pour une version | Toutes ; celles du binaire de version | Sans `-debug`, `-sources`, `-javadoc` | Hermes et React Native livrent `-release` et `-debug` | à relire |
| D7. Nom de licence affiché | Identifiant ; nom complet | Nom complet (« Apache License 2.0 »), table dans `commun.ts` | Maquette du 093 | à relire |
| D8. Titulaire (POM : organisation, sinon développeurs, parent compris) | Ne pas l'afficher ; dans le sous-titre du détail | Sous-titre du détail : « licence · version · titulaire » | Les modèles MIT/BSD ne portent pas de titulaire ; rien ajouté à l'écran hors du sous-titre existant | décidée par le porteur le 2026-12-04 (Q2 a) |
| D9. Fin de la section « Bibliothèques Android » | Rien ; ligne « Liste générée… » | Ligne « Liste générée depuis les bibliothèques Gradle du binaire », comme la section « Appli » | Texte de la maquette du 093 | à relire |
| D10. Taille | 8 fichiers ; 10 ; 11 | 11, signalé à l'IA principale : `scripts/licences-natives-regles.js` (ex-`licences-textes.js`, renommé : tables fermées, règles du §7, arbre Gradle, titulaire, sources des textes, modèles SPDX) et son test `scripts/licences-natives-regles.test.js`, pour tenir chaque fichier sous 300 lignes ; le test Jest de l'écran est `src/appTests/licences.test.tsx` | Limite de 300 lignes | à relire |
| D11. Identifiant de l'Android SDK License | `LicenseRef-…` ; nom court | `Android-SDK-License` | Pas d'identifiant SPDX ; nom lisible dans le JSON | à relire |
| D12. Licence copyleft reconnue (GPL, LGPL, MPL, EPL, CDDL…) et nom inconnu | Une seule erreur ; deux | Deux messages : « refusée » et « licence inconnue » ; les deux font échouer | Le porteur voit tout de suite le cas | à relire |
| D13. Mise en œuvre de Q1 (MPL-2.0 pour `publicsuffixes.gz`) | Ligne à part ; mention dans la ligne d'okhttp | Ligne à part `com.squareup.okhttp3:okhttp/okhttp3/internal/publicsuffix/publicsuffixes.gz`, version d'okhttp, « Mozilla Public License 2.0 » ; texte MPL-2.0 lu dans `node_modules/lightningcss/LICENSE` (paquet MPL-2.0 du verrou, texte vérifié par son titre) ; table fermée `EMBEDDED_FILES`. Échec si une NOTICE cite la MPL hors du dossier du fichier accepté, ou si le fichier (ou okhttp) disparaît | Demande du porteur ; aucun réseau, aucun texte écrit à la main | à relire |
| D14. Titulaire (revue de code) | Premier `<organization>` trouvé ; ordre fixé | Organisation de premier niveau de l'enfant, puis des parents ; ensuite les développeurs (nom, sinon organisation du développeur : brotli → « Google ») ; enfin la table fermée `HOLDERS` (`infer-annotation` → « Facebook », comme les POM de React Native et Hermes, texte d'origine non lu) ; jamais une adresse. MIT ou BSD sans titulaire : échec | Revue de code. Effet : commons-codec et commons-io → « The Apache Software Foundation » ; Kotlin → « Kotlin Team », kotlinx → « JetBrains Team », listenablefuture → « Kevin Bourrillion » (organisation seulement chez leurs développeurs) | à relire |
| D15. Plusieurs licences dans un POM (revue de code) | Première acceptée ; toutes reconnues | Toutes doivent être reconnues ; sinon échec, sauf table fermée `DUAL_LICENSED` (vide aujourd'hui : aucun POM réel n'en a besoin) | Revue de code | à relire |
| D16. Lignes de l'arbre Gradle (revue de code) | Ignorer l'inconnu ; échouer | Forme `{strictly x}` lue ; toute autre ligne de dépendance non reconnue (`FAILED`, `{prefer x}`, sans version) fait échouer | Revue de code | à relire |
| D17. Licence refusée citée dans une NOTICE ou un LICENSE (revue de code) | Motif des noms de POM ; noms complets | NOTICE et LICENSE/COPYING de toute l'archive contrôlés (MPL avec l'exception du fichier accepté) ; motif `REFUSED_TEXT` sur les noms complets (« General Public License », `GPL-3.0`, EPL, CDDL…), pas « GNU » seul | La NOTICE de commons-codec cite l'adresse `kevina@gnu.org` : faux positif avec l'ancien motif | à relire |
| D18. Entrées d'archive qui commencent par « - » (revue de code) | — | Jamais passées à `unzip` (NOTICE et LICENSE) | `unzip` les lirait comme une option | à relire |
| D19. Texte de licence absent pour une bibliothèque Android (revue de code) | Texte vide ; message | `t.missingText(licence, titulaire)`, comme pour l'appli | Revue de code | à relire |

## Questions pour le porteur

Toutes décidées par le porteur le 2026-12-04.

- **Q1. MPL-2.0 dans okhttp** : (a), décidée par le porteur le 2026-12-04. MPL-2.0 acceptée pour le seul fichier `publicsuffixes.gz` d'okhttp, non modifié, sur une ligne à part du registre avec le texte de la licence ; le script échoue si un autre fichier MPL apparaît ou si celui-là disparaît (D13).
- **Q2. Textes MIT et BSD-3-Clause** : (a), décidée par le porteur le 2026-12-04. Modèle SPDX, titulaire lu dans le POM (D8).
- **Q3. `com.parse.bolts:bolts-tasks` 1.4.0** : (a), décidée par le porteur le 2026-12-04. Classé en BSD-3-Clause.

## À reporter

- CHANGELOG (Ajouté) : « Licences : bibliothèques Android du binaire, avec leurs mentions obligatoires (097). »
- CONFORMITE : § 8, action « Inventorier les licences des bibliothèques natives » faite (Android) ; inventaire complet.
- Architecture : `scripts/licences-natives.js` (registre des bibliothèques Android : dépôts, archives, `--check` dans `builds.yml` après `assembleRelease`), `scripts/licences-natives-regles.js` (tables fermées et règles du §7, arbre Gradle, titulaire, sources des textes : modèles SPDX MIT et BSD-3-Clause, Android SDK License de la plateforme de compilation, MPL-2.0), `src/config/licences-natives.json` (généré : un texte par licence, bibliothèques avec version, titulaire et NOTICE).
- Limite connue : les 13 modules Expo publiés en AAR apparaissent dans les deux sections, « Appli » (paquet npm) et « Bibliothèques Android » (AAR du dépôt Maven local).
- Limite connue : un fichier sous MPL que ni une NOTICE, ni un LICENSE, ni un POM ne cite passerait inaperçu.
- CONFORMITE §7 : décision du porteur du 2026-12-04 (ticket 097) : MPL-2.0 acceptée pour le seul fichier `okhttp3/internal/publicsuffix/publicsuffixes.gz` d'okhttp, non modifié, affiché à part avec sa licence ; toute autre mention MPL fait échouer `scripts/licences-natives.js`. `bolts-tasks` 1.4.0 classé en BSD-3-Clause. Textes MIT et BSD : modèle SPDX et titulaire du POM.
- CONFORMITE §8 : inventaire complet ci-dessous (Résultats), dont les bibliothèques jusque-là non inventoriées : Fresco 3.7.0 (31, MIT), Hermes, OkHttp 4.9.2 et okhttp-urlconnection, Okio 3.16.0, zstd-kmp, Gson 2.8.6, commons-codec 1.10, commons-io 2.6, brotli `dec` 0.1.2 (MIT), bolts-tasks 1.4.0, fbjni, SoLoader, Material 1.13.0, jsr305, jspecify, listenablefuture, kolibri, `expo-modules-v2-react`, et les 13 modules Expo publiés en AAR.

## Actions du porteur hors du dépôt

- Aucune, sauf décision sur une licence hors liste.

## Résultats

Lancé le 2026-12-04 sur le poste (`expo prebuild --platform android`, `gradlew :app:dependencies --configuration releaseRuntimeClasspath`) : **178 bibliothèques et 1 fichier à part** (`publicsuffixes.gz` d'okhttp, MPL-2.0, Q1), soit 179 lignes, aucune erreur ; `--check` relancé à la suite : stable (`react-android` déclaré en `+` est résolu à 0.88.1 par la substitution de React Native).

- Apache-2.0 : 115 ; MIT : 53 ; BSD-3-Clause : 2 (`datastore-preferences-external-protobuf` 1.1.7, `bolts-tasks` 1.4.0) ; Android SDK License : 8, exactement les 8 du §7.
- Comparaison au §8 : les 33 bibliothèques des inventaires des tickets 026, 038 et 087 sont présentes, avec la même version et la même licence. Aucun écart.
- NOTICE trouvées (3) : `commons-codec` 1.10, `commons-io` 2.6 (Apache Software Foundation), `okhttp` 4.9.2 (Public Suffix List, MPL-2.0 : Q1). Aucune NOTICE dans le `classes.jar` imbriqué des AAR du cache (vérifié à part, non lu par le script).
- Vérification par mutation (2026-12-04, demandée après les tests de `licences-natives-regles.js` jamais vus en échec) : 21 mutations, toutes tuées après ajout de trois tests. Survivaient d'abord : le retrait de 8 des 11 motifs de `REFUSED` (ajout d'un test par licence copyleft), l'exception MPL étendue à tout fichier d'okhttp (test d'un second fichier MPL chez okhttp), les entrées « - » dans les LICENSE (entrée `-y/COPYING` ajoutée au test).
- Paquets Apache-2.0 sans NOTICE (112) :
  - `androidx.activity` : activity 1.8.1, activity-ktx 1.8.1
  - `androidx.annotation` : annotation-experimental 1.4.1, annotation-jvm 1.9.1
  - `androidx.appcompat` : appcompat 1.7.1, appcompat-resources 1.7.1
  - `androidx.arch.core` : core-common 2.2.0, core-runtime 2.2.0
  - `androidx.autofill` : autofill 1.3.0
  - `androidx.cardview` : cardview 1.0.0
  - `androidx.collection` : collection-jvm 1.4.4, collection-ktx 1.4.4
  - `androidx.concurrent` : concurrent-futures 1.1.0
  - `androidx.constraintlayout` : constraintlayout 2.1.0, constraintlayout-core 1.0.0
  - `androidx.coordinatorlayout` : coordinatorlayout 1.2.0
  - `androidx.core` : core 1.18.0, core-ktx 1.18.0, core-viewtree 1.0.0
  - `androidx.cursoradapter` : cursoradapter 1.0.0
  - `androidx.customview` : customview 1.1.0
  - `androidx.datastore` : datastore-android 1.1.7, datastore-core-android 1.1.7, datastore-core-okio-jvm 1.1.7, datastore-preferences-android 1.1.7, datastore-preferences-core-android 1.1.7, datastore-preferences-proto 1.1.7
  - `androidx.documentfile` : documentfile 1.1.0
  - `androidx.drawerlayout` : drawerlayout 1.1.1
  - `androidx.dynamicanimation` : dynamicanimation 1.1.0, dynamicanimation-ktx 1.1.0
  - `androidx.emoji2` : emoji2 1.3.0, emoji2-views-helper 1.3.0
  - `androidx.fragment` : fragment 1.8.9, fragment-ktx 1.8.9
  - `androidx.graphics` : graphics-shapes-android 1.0.1
  - `androidx.interpolator` : interpolator 1.0.0
  - `androidx.legacy` : legacy-support-core-utils 1.0.0
  - `androidx.lifecycle` : lifecycle-common-java8 2.9.3, lifecycle-common-jvm 2.9.3, lifecycle-livedata 2.9.3, lifecycle-livedata-core 2.9.3, lifecycle-livedata-core-ktx 2.9.3, lifecycle-process 2.9.3, lifecycle-runtime-android 2.9.3, lifecycle-runtime-ktx-android 2.9.3, lifecycle-viewmodel 2.9.3, lifecycle-viewmodel-android 2.9.3, lifecycle-viewmodel-ktx 2.9.3, lifecycle-viewmodel-savedstate-android 2.9.3
  - `androidx.loader` : loader 1.0.0
  - `androidx.localbroadcastmanager` : localbroadcastmanager 1.0.0
  - `androidx.print` : print 1.0.0
  - `androidx.profileinstaller` : profileinstaller 1.4.0
  - `androidx.recyclerview` : recyclerview 1.2.1
  - `androidx.resourceinspection` : resourceinspection-annotation 1.0.1
  - `androidx.savedstate` : savedstate-android 1.3.1, savedstate-ktx 1.3.1
  - `androidx.startup` : startup-runtime 1.1.1
  - `androidx.swiperefreshlayout` : swiperefreshlayout 1.1.0
  - `androidx.tracing` : tracing 1.2.0, tracing-ktx 1.2.0
  - `androidx.transition` : transition 1.7.0, transition-ktx 1.7.0
  - `androidx.vectordrawable` : vectordrawable 1.1.0, vectordrawable-animated 1.1.0
  - `androidx.versionedparcelable` : versionedparcelable 1.1.1
  - `androidx.viewpager` : viewpager 1.0.0
  - `androidx.viewpager2` : viewpager2 1.0.0
  - `androidx.window` : window 1.5.1, window-core-android 1.5.1
  - `com.facebook.fbjni` : fbjni 0.7.0
  - `com.facebook.soloader` : annotation 0.12.1, nativeloader 0.12.1, soloader 0.12.1
  - `com.google.android.datatransport` : transport-api 3.1.0, transport-backend-cct 3.1.9, transport-runtime 3.1.9
  - `com.google.android.material` : material 1.13.0
  - `com.google.code.findbugs` : jsr305 3.0.2
  - `com.google.code.gson` : gson 2.8.6
  - `com.google.errorprone` : error_prone_annotations 2.26.0
  - `com.google.firebase` : firebase-annotations 17.0.0, firebase-common 22.0.1, firebase-components 19.0.0, firebase-datatransport 18.2.0, firebase-encoders 17.0.0, firebase-encoders-json 18.0.0, firebase-encoders-proto 16.0.0, firebase-installations 18.0.0, firebase-installations-interop 17.1.1, firebase-messaging 25.0.1
  - `com.google.guava` : listenablefuture 1.0
  - `com.squareup.okhttp3` : okhttp-urlconnection 4.9.2
  - `com.squareup.okio` : okio-jvm 3.16.0
  - `com.squareup.zstd` : zstd-kmp-android 0.4.0, zstd-kmp-okio-android 0.4.0
  - `javax.inject` : javax.inject 1
  - `me.leolin` : ShortcutBadger 1.1.22
  - `org.jetbrains` : annotations 23.0.0
  - `org.jetbrains.kotlin` : kotlin-android-extensions-runtime 2.2.10, kotlin-annotations-jvm 1.3.72, kotlin-parcelize-runtime 2.2.10, kotlin-reflect 2.2.10, kotlin-stdlib 2.2.20, kotlin-stdlib-jdk7 2.2.10, kotlin-stdlib-jdk8 1.8.22
  - `org.jetbrains.kotlinx` : kotlinx-coroutines-android 1.10.2, kotlinx-coroutines-core-jvm 1.10.2, kotlinx-coroutines-play-services 1.10.2, kotlinx-serialization-core-jvm 1.7.3
  - `org.jspecify` : jspecify 1.0.0
