# 097 — Licences des bibliothèques natives dans l'écran Licences (EX-42 complet)

Statut : en attente du porteur (Q1 à Q3) · Jalon : 6 · Zone sensible : **oui, légère** (licences, conformité ; modification de `builds.yml`, accord du porteur du 2026-12-03) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `scripts/licences-natives.js`, `scripts/licences-natives.test.js` (ou test Jest), `src/config/licences-natives.json` (généré), `src/app/licences/index.tsx`, `src/app/licences/[index].tsx`, `src/config/libelles/commun.ts`, `.github/workflows/builds.yml`, cette fiche — 8 fichiers (`docs/CONFORMITE.md` § 8 par « À reporter »). Réalisé : 10 fichiers, avec `scripts/licences-textes.js` et `src/appTests/licences.test.tsx` (décision D10).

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
| D2. Plateformes Maven (BOM : `kotlin-bom`, `kotlinx-coroutines-bom`…) et modules racines Kotlin Multiplatform (`androidx.collection:collection`, `okio`…) | Les lister ; les exclure | Exclus quand la version n'a aucune archive `.aar`/`.jar` | Aucun code embarqué ; leurs variantes `-android`/`-jvm`, elles, sont listées (22 coordonnées écartées sur 200) | à relire |
| D3. POM introuvable dans le cache Gradle | Échouer ; chercher aussi ailleurs | Chercher aussi dans les dépôts Maven locaux des modules (`node_modules/*/local-maven-repo`), puis échouer | 13 modules Expo y sont publiés en AAR ; ils sont listés (MIT, 650 Industries) | à relire |
| D4. Source des textes de licence (un texte par identifiant) | Fichiers copiés dans le dépôt ; lus sur le poste | Apache-2.0 : premier `META-INF/…LICENSE` d'une archive Apache qui contient le texte (vérifié par motif) ; Android SDK License : `package.xml` d'une plateforme du SDK installé (`ANDROID_HOME`, texte identique pour android-31, 36 et 37) ; MIT et BSD-3-Clause : modèles SPDX (voir Q2) | Aucun réseau, aucun texte écrit à la main pour les licences longues | à relire |
| D5. NOTICE hors de `META-INF/` | `META-INF/` seulement ; toute l'archive | Toute l'archive, fins de ligne unifiées | okhttp range la sienne dans `okhttp3/internal/publicsuffix/NOTICE` (voir Q1) | à relire |
| D6. Archives lues pour une version | Toutes ; celles du binaire de version | Sans `-debug`, `-sources`, `-javadoc` | Hermes et React Native livrent `-release` et `-debug` | à relire |
| D7. Nom de licence affiché | Identifiant ; nom complet | Nom complet (« Apache License 2.0 »), table dans `commun.ts` | Maquette du 093 | à relire |
| D8. Titulaire (POM : organisation, sinon développeurs, parent compris) | Ne pas l'afficher ; dans le sous-titre du détail | Sous-titre du détail : « licence · version · titulaire » | Les modèles MIT/BSD ne portent pas de titulaire ; rien ajouté à l'écran hors du sous-titre existant | en attente du porteur |
| D9. Fin de la section « Bibliothèques Android » | Rien ; ligne « Liste générée… » | Ligne « Liste générée depuis les bibliothèques Gradle du binaire », comme la section « Appli » | Texte de la maquette du 093 | à relire |
| D10. Taille | 8 fichiers ; 10 | 10 : `scripts/licences-textes.js` (modèles SPDX) garde le script sous 300 lignes ; le test Jest de l'écran est `src/appTests/licences.test.tsx` | Limite de 300 lignes, 10 fichiers au plus | à relire |
| D11. Identifiant de l'Android SDK License | `LicenseRef-…` ; nom court | `Android-SDK-License` | Pas d'identifiant SPDX ; nom lisible dans le JSON | à relire |
| D12. Licence copyleft reconnue (GPL, LGPL, MPL, EPL, CDDL…) et nom inconnu | Une seule erreur ; deux | Deux messages : « refusée » et « licence inconnue » ; les deux font échouer | Le porteur voit tout de suite le cas | à relire |

## Questions pour le porteur

- **Q1. Licence hors liste : MPL-2.0 dans okhttp** (CONFORMITE §7, ticket en attente). `com.squareup.okhttp3:okhttp` 4.9.2 (Apache-2.0, tiré par React Native) embarque `okhttp3/internal/publicsuffix/publicsuffixes.gz`, compilé depuis la Public Suffix List, « soumis à la Mozilla Public License 2.0 » (sa NOTICE). MPL-2.0 est un copyleft faible, refusé sans décision au §7. Le script ne le détecte pas seul : il lit la licence du POM, et la NOTICE est affichée telle quelle.
  - (a) **Recommandé** : accepter MPL-2.0 pour ce seul fichier de données, non modifié, avec sa NOTICE affichée (déjà fait). MPL-2.0 est un copyleft par fichier : sans modification, l'obligation est d'indiquer où trouver la source, ce que dit la NOTICE. Décision datée à porter au §7.
  - (b) Retirer le fichier de l'APK (exclusion de ressource au packaging, plugin de configuration) : Ki&La n'a pas de réseau, le fichier n'y sert pas ; demande un ticket, et un test sur le téléphone.
  - (c) Refuser okhttp : impossible sans retirer React Native.
- **Q2. Textes MIT et BSD-3-Clause** (attribution, CONFORMITE §7). Les archives de ces 55 bibliothèques (Fresco, Hermes, React Native, modules Expo, brotli, bolts, infer-annotation) ne livrent pas leur fichier de licence. L'écran affiche le modèle SPDX de la licence, et le titulaire lu dans le POM dans le sous-titre (D8).
  - (a) **Recommandé** : garder ce modèle avec le titulaire ; les vrais fichiers de React Native et d'Expo figurent déjà dans la section « Appli ».
  - (b) Copier à la main dans le dépôt le fichier LICENSE de chaque projet (une dizaine), à revoir à chaque mise à jour.
- **Q3. `com.parse.bolts:bolts-tasks` 1.4.0** : POM « BSD License », adresse du fichier LICENSE de Bolts-Android ; l'archive ne contient aucun texte. Ramené à BSD-3-Clause par la table fermée, sur l'adresse (D4). Je n'ai pas pu lire le texte (pas de réseau).
  - (a) **Recommandé** : accepter BSD-3-Clause (le §7 accepte BSD) ; le porteur lit le texte à l'adresse du POM.
  - (b) Le traiter comme licence inconnue tant que le texte n'est pas vérifié : le script échoue.

## À reporter

- CHANGELOG (Ajouté) : « Licences : bibliothèques Android du binaire, avec leurs mentions obligatoires (097). »
- CONFORMITE : § 8, action « Inventorier les licences des bibliothèques natives » faite (Android) ; inventaire complet.
- Architecture : `scripts/licences-natives.js` (registre des bibliothèques Android, `--check` dans `builds.yml` après `assembleRelease`), `scripts/licences-textes.js` (modèles SPDX MIT et BSD-3-Clause), `src/config/licences-natives.json` (généré : un texte par licence, bibliothèques avec version, titulaire et NOTICE).
- CONFORMITE §7 (selon Q1 et Q3) : décision datée sur MPL-2.0 (`publicsuffixes.gz` d'okhttp) ; `bolts-tasks` sous BSD-3-Clause.
- CONFORMITE §8 : inventaire complet ci-dessous (Résultats), dont les bibliothèques jusque-là non inventoriées : Fresco 3.7.0 (31, MIT), Hermes, OkHttp 4.9.2 et okhttp-urlconnection, Okio 3.16.0, zstd-kmp, Gson 2.8.6, commons-codec 1.10, commons-io 2.6, brotli `dec` 0.1.2 (MIT), bolts-tasks 1.4.0, fbjni, SoLoader, Material 1.13.0, jsr305, jspecify, listenablefuture, kolibri, `expo-modules-v2-react`, et les 13 modules Expo publiés en AAR.

## Actions du porteur hors du dépôt

- Aucune, sauf décision sur une licence hors liste.

## Résultats

Lancé le 2026-12-04 sur le poste (`expo prebuild --platform android`, `gradlew :app:dependencies --configuration releaseRuntimeClasspath`) : **178 bibliothèques**, aucune erreur ; `--check` relancé à la suite : stable (`react-android` déclaré en `+` est résolu à 0.88.1 par la substitution de React Native).

- Apache-2.0 : 115 ; MIT : 53 ; BSD-3-Clause : 2 (`datastore-preferences-external-protobuf` 1.1.7, `bolts-tasks` 1.4.0) ; Android SDK License : 8, exactement les 8 du §7.
- Comparaison au §8 : les 33 bibliothèques des inventaires des tickets 026, 038 et 087 sont présentes, avec la même version et la même licence. Aucun écart.
- NOTICE trouvées (3) : `commons-codec` 1.10, `commons-io` 2.6 (Apache Software Foundation), `okhttp` 4.9.2 (Public Suffix List, MPL-2.0 : Q1). Aucune NOTICE dans le `classes.jar` imbriqué des AAR du cache (vérifié à part, non lu par le script).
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
