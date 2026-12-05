# Conformité — Ki&La (appel)

Statut : ✅ validé le 2026-11-26

Données personnelles, règles des stores, droit de l'UE, licences, et liste des actions avant le lancement. Sources officielles consultées le 2026-11-26 (§9) ; ce document n'est pas un avis juridique.

## 1. Décisions qui encadrent ce document

- Publication sous les **comptes développeur Jita Vision** ; nom **Ki&La** conservé ; politique de confidentialité hébergée sur le site de l’éditeur, **`kila.jitavision.com`, chez OVH** (décisions du porteur du 2026-11-26, hébergeur changé le 2026-12-04). **Depuis le 2026-12-04**, Ki&La (`kila-appel`) est publiée en **2.0.0, en mise à jour de l’appli `com.jitavision.presence`** déjà sur Play, avec migration de ses données (tickets 105 et suivants).
- Aucune donnée ne quitte l'appareil, sauf par un fichier que l'encadrant exporte et destine lui-même (ABS-01, ABS-02).
- Pas de chiffrement applicatif (ADR-005).

## 2. Données personnelles (RGPD)

### 2.1 Qui est responsable de traitement

- **L'éditeur (Jita Vision) n'est pas responsable de traitement.** La CNIL : l'éditeur l'est « dès lors qu'il ne se contente pas de fournir le logiciel au public mais participe à son exploitation (par exemple, des transferts de données entre le terminal de l'utilisateur et ses serveurs) » ; ici, aucun transfert, aucun accès aux données.
- **Le responsable est celui qui utilise l'appli pour son activité** : en principe le club ou l'association (« la personne morale […] incarnée par son représentant légal », CNIL, sport amateur) ; un encadrant indépendant est lui-même responsable.
- Conséquence : les obligations de notification de violation (art. 33 et 34) reposent sur le club ou l'encadrant, pas sur l'éditeur. Cela confirme l'hypothèse du §6 de `docs/SECURITE.md`.
- Point de vigilance : les lignes directrices 07/2020 du CEPD (§ 67) évoquent une décision conjointe sur les moyens quand une entité utilise l'outil d'une autre ; risque très atténué ici (aucun accès, aucune influence de l'éditeur), mais non écarté par un texte.

### 2.2 Ce que l'appli fait pour aider le responsable

| Obligation du club ou de l'encadrant | Ce que fait l'appli |
| --- | --- |
| Minimisation | Nom et prénom seuls obligatoires ; aucun champ de santé ni commentaire par membre (ABS-03) |
| Durée de conservation (CNIL, sport amateur : 3 ans au plus après la fin de l'adhésion) | Conservation réglable de 1 à 3 saisons, 3 par défaut ; la purge efface aussi les membres qui ne figurent plus dans aucune saison gardée (EX-24, décisions du porteur du 2026-11-27) |
| Droit d'accès d'une famille | Export CSV des présences filtrable par période et par groupe (EX-31, inchangée) ; pour répondre à une famille, l'encadrant filtre l'enfant dans le tableur avant d'envoyer le fichier (décision du porteur du 2026-11-28, ticket 036) |
| Droit de rectification | Fiche membre modifiable (EX-03) |
| Droit à l'effacement | Suppression réelle d'un membre et de ses présences (ABS-05, EX-03) ; valeurs effacées aussi dans le fichier de base (`secure_delete`, ticket 007d) |
| Sécurité | Données dans l'espace privé de l'appli ; avertissement à chaque sortie de données (SEC-09) |
| Information des familles | Modèle de mention d'information à copier par le club, publié sur le site de l’éditeur chez OVH (décision du 2026-11-26, hébergeur du 2026-12-04) ; rien dans l'appli |

### 2.3 Données de mineurs

Les mineurs n'utilisent pas l'appli : la règle du consentement parental en dessous de 15 ans (recommandation CNIL n° 4, art. 45 de la loi Informatique et Libertés) vise les mineurs qui utilisent eux-mêmes un service ; elle ne s'applique pas directement. L'information se fait auprès du représentant légal, par le club.

## 3. Google Play

| Sujet | Règle (source §9) | Ce que fait Ki&La |
| --- | --- | --- |
| Sécurité des données | « "Collect" means transmitting data from your app off a user's device » ; le traitement local n'est pas de la collecte ; le formulaire reste obligatoire même sans collecte | Formulaire rempli : **aucune donnée collectée ni partagée** |
| Export par le partage système | Un transfert « based on a specific user-initiated action » n'est pas un partage à déclarer ; mais le « transfert vers une autre appli sur l'appareil » est cité comme partage | Interprétation retenue (décision du 2026-11-26) : l'export choisi à chaque fois par l'encadrant relève de l'exemption ; la politique de confidentialité le décrit explicitement |
| Politique de confidentialité | Obligatoire même sans collecte, sur la fiche **et dans l'appli** ; URL publique en https, page web (pas un PDF) | Site de l’éditeur (OVH) + écran EX-40, même texte |
| Suppression de compte | Ne vise que les applis qui permettent de créer un compte | Sans objet ; « Tout effacer » existe quand même (EX-23) |
| Public cible | Déclaré par tranches d'âge ; la politique Familles s'applique dès qu'une tranche inclut des enfants ; Google peut contrôler la cohérence avec la fiche | **16 ans et plus** (tranches 16-17 et 18+, décision du 2026-11-26, pour inclure de jeunes animateurs) ; fiche et visuels sans élément qui attire les enfants. À vérifier dans la console : que la tranche 16-17 ne déclenche pas la politique Familles |
| Permissions | Au strict nécessaire | Audit sur le binaire (SEC-02). Relance (F-06, ticket 026, décision du porteur du 2026-11-27) : `POST_NOTIFICATIONS` (demandée à l'activation de la relance) et `RECEIVE_BOOT_COMPLETED` (reprogrammation après redémarrage), sans alarme exacte ; notifications **locales** seulement, aucune donnée ne quitte l'appareil : « aucune donnée collectée » inchangé. La politique de confidentialité mentionnera les notifications locales (jalon 6, ABS-08) |
| Import et exports (ticket 038, décision du porteur du 2026-11-28, ABS-08) | Même règle que la ligne « Export par le partage système » | Import CSV (sélecteur du système), export CSV et rapport PDF passent par le partage du système, à l'initiative de l'encadrant, comme la sauvegarde : **aucune donnée collectée**, déclarations des stores inchangées. La politique de confidentialité (jalon 6) décrira l'import CSV, l'export CSV et le rapport PDF |
| Calendrier complet (jalon 4, lot J4-2 : tickets 049b, 051 ; Q9, décision du porteur du 2026-11-30, ABS-08) | Même règle que la ligne « Sécurité des données » : un traitement local n'est pas une collecte | Créneaux ponctuels (dates d'un créneau, `slot_dates`), créneaux à plusieurs groupes et séances communes (une séance, plusieurs groupes), états de séance (préparée, annulée, non planifiée, colonne `sessions.state` déjà au schéma ; écrits au 054) : **données d'organisation**, stockées sur l'appareil et sauvegardées, **aucun champ personnel nouveau** ; politique de confidentialité et déclarations des stores inchangées (« aucune donnée collectée ») ; la politique (jalon 6) les range avec les créneaux et les séances |
| Reprise de l'ancienne version (114, ABS-08 ; décision du porteur du 2026-12-04) | Même règle que la ligne « Sécurité des données » : un traitement local n'est pas une collecte | La 2.0.0 reprend sur l'appareil les données de `presence` 1.1.x, sans rien envoyer : ancienne base (`presence.db`) effacée dès la reprise vérifiée, copie de secours (`presence-secours.db`) et réglages de l'ancienne version (`jvp.preferences`) effacés au premier des événements décrits par la politique (dont toute suppression ou modification d'une présence), ancienne base mise de côté (`presence-illisible.db`), ou restée à côté des données de Ki&La (`presence.db`, cas `kept`), jusqu'à Tout effacer, ou jusqu'à sa reprise par « Reprendre les anciennes données », après laquelle elle devient la copie de secours et en suit la règle ; sauvegardes `.jvpresence` acceptées à la restauration. Formulaire « Sécurité des données » inchangé : **aucune donnée collectée ni partagée**. La politique de confidentialité décrit la reprise (section « La mise à jour depuis l'ancienne version ») |
| Index des SDK de Play | Play repère les SDK connus dans le binaire et peut les rapprocher du formulaire « Sécurité des données » | **Risque noté** (décision du 2026-11-27) : Firebase Messaging est présent dans le binaire (tiré par expo-notifications), non initialisé (aucun `google-services.json`) et ses composants retirés du manifeste ; Play peut quand même le signaler. Réponse prévue : aucune donnée collectée, aucun composant actif (audit SEC-02) |

## 4. App Store

| Sujet | Règle (source §9) | Ce que fait Ki&La |
| --- | --- | --- |
| App Privacy | « Data that is processed only on device is not "collected" » | **« No, we do not collect data from this app »** |
| Politique de confidentialité | URL obligatoire pour toutes les applis ; lien dans l'appli (5.1.1(i)) | Site de l’éditeur (OVH) + écran EX-40 |
| Suppression de compte (5.1.1(v)) | Seulement si l'appli permet de créer un compte | Sans objet |
| Classification d'âge | Calculée par Apple d'après le questionnaire, à remplir honnêtement (2.3.6) | Questionnaire rempli sans contenu sensible ; catégorie Kids non demandée |
| Données d'enfants (5.1.4) | Prudence avec les données de mineurs | Minimisation, aucune transmission |
| Chiffrement | `ITSAppUsesNonExemptEncryption` = NO si l'appli, bibliothèques comprises, n'utilise aucun chiffrement ou seulement un chiffrement exempté | NO ; vérifier qu'aucune dépendance n'embarque de chiffrement (audit du binaire) |

## 5. Union européenne : statut de commerçant (DSA)

Apple et Google demandent de déclarer si l'éditeur est un **commerçant** (*trader*) ; Google exige cette déclaration **avant le 1er février 2027**.

- Commerçant : coordonnées publiées sur la fiche (adresse, téléphone, courriel).
- Non-commerçant (activité sans but lucratif, hors activité professionnelle) : aucune coordonnée publiée, et les consommateurs de l'UE sont informés que le droit de la consommation ne s'applique pas.
- Critères cités : recherche de profit, volume, organisation professionnelle, statut juridique, assujettissement à la TVA, lien avec une activité professionnelle. Une fausse déclaration peut entraîner la suspension du compte.
- **Jita Vision se déclare commerçant** (décision du 2026-11-26) : adresse, téléphone et courriel de Jita Vision publiés sur les deux fiches ; le droit de la consommation de l'UE s'applique (gratuité : pas de droit de rétractation à gérer, mais information exacte de la fiche).

## 6. Chiffrement et ANSSI

« L'utilisation des moyens de cryptologie est libre » ; seules la fourniture, le transfert ou l'importation d'un moyen de cryptologie imposent une déclaration (loi n° 2004-575, art. 30). Ki&La ne met en œuvre aucun chiffrement : **rien à déclarer**. Toute évolution qui chiffrerait (sauvegarde protégée par mot de passe, par exemple) rouvre la question avant le code (ABS-06).

## 7. Licences

- **Code du dépôt** : MIT (fichier `LICENSE`).
- **Licences acceptées pour une dépendance** : MIT, ISC, BSD, Apache-2.0, et (décision du porteur du 2026-11-26) 0BSD, BlueOak-1.0.0, CC0-1.0, Unlicense ; une double licence est acceptée si l'une des deux l'est ; **polices** : SIL OFL 1.1. **Refusées sans décision du porteur** : GPL, LGPL, AGPL, SSPL et toute licence copyleft.
- **Registre** : la liste des licences embarquées est générée depuis les dépendances réellement présentes dans le build et affichée dans l'appli (EX-42) ; elle est mise à jour dans le même ticket que toute nouvelle dépendance, police ou ressource.
- Polices IBM Plex : fichier de licence OFL livré à côté des `.ttf` (ADR-001).
- **Android Software Development Kit License** (décision datée du porteur du 2026-11-27, ticket 026) : acceptée pour ces 8 bibliothèques natives **et elles seulement**, tirées par expo-notifications et expo-application : `play-services-base`, `play-services-basement`, `play-services-tasks`, `play-services-stats`, `play-services-cloud-messaging`, `firebase-iid-interop`, `firebase-measurement-connector`, `installreferrer`. Toute autre bibliothèque sous cette licence demande une nouvelle décision. Inventaire nominatif au §8.
- **Périmètre du registre** (décision du porteur du 2026-11-26) : paquets du bundle JavaScript exporté et polices, par `scripts/licences.js` ; les bibliothèques natives (Gradle, CocoaPods) font l'objet d'un inventaire à part (§8).

## 8. Actions avant le lancement

| Action | Qui | Quand |
| --- | --- | --- |
| Déclarer Jita Vision commerçant (DSA) sur Play et App Store, avec ses coordonnées | Porteur | Avant le 1er février 2027 et avant la soumission |
| Publier la politique de confidentialité sur le site de l’éditeur (OVH) | Porteur (téléversement), IA (page générée, ticket 096) | Avant la première soumission |
| Rédiger la politique de confidentialité et les conditions d'utilisation (source unique pour l'appli et la page web) | IA, validé par le porteur | Ticket des pages légales |
| Publier sur le site de l’éditeur un modèle de mention d'information que le club remet aux familles | IA, validé par le porteur | Ticket des pages légales |
| Remplir « Sécurité des données » (Play) et « App Privacy » (Apple) | Porteur | À la soumission |
| Déclarer le public cible 16 ans et plus (Play : tranches 16-17 et 18+, §3, décision du 2026-11-26) et remplir le questionnaire d'âge (Apple) | Porteur | À la soumission |
| Auditer les permissions et l'absence de chiffrement sur les binaires | IA (CI), porteur (lecture) | Fin de jalon et chaque version |
| Générer le registre des licences | IA | Chaque version |
| Inventorier les licences des bibliothèques natives (Gradle, CocoaPods : AndroidX, Kotlin, OkHttp, Hermes…) et les ajouter au registre affiché (EX-42), décision du porteur du 2026-11-26 | IA | Avant la première soumission |
| Préparer un jeu de données fictif pour la revue des stores (une appli vide est souvent refusée) | IA | Avant la première soumission |

### Inventaire natif d'expo-notifications et d'expo-application (ticket 026)

Relevé le 2026-11-27 sur le binaire Android construit (`gradlew :app:dependencies`, configuration `releaseRuntimeClasspath`, licences lues dans les POM). Tirées par expo-notifications 58.1.10 et expo-application 58.1.2 ; aucune n'a de rôle actif : sans `google-services.json`, Firebase ne s'initialise pas, et ses composants sont retirés du manifeste (`plugins/withoutFirebase.js`, vérifié par `scripts/audit-apk.js`).

| Bibliothèque | Version | Licence | Rôle et état dans Ki&La |
| --- | --- | --- | --- |
| `com.google.firebase:firebase-messaging` | 25.0.1 | Apache-2.0 | Firebase Cloud Messaging : non initialisé, services et récepteur retirés |
| `firebase-common`, `firebase-components`, `firebase-annotations` | 22.0.1, 19.0.0, 17.0.0 | Apache-2.0 | Socle Firebase : `FirebaseInitProvider` et `ComponentDiscoveryService` retirés |
| `firebase-installations`, `firebase-installations-interop` | 18.0.0, 17.1.1 | Apache-2.0 | Identifiant d'installation Firebase : jamais créé (Firebase non initialisé) |
| `firebase-datatransport`, `firebase-encoders`, `-json`, `-proto` | 18.2.0, 17.0.0, 18.0.0, 16.0.0 | Apache-2.0 | Envoi de mesures : inactif |
| `com.google.android.datatransport:transport-api`, `transport-runtime`, `transport-backend-cct` | 3.1.0, 3.1.9, 3.1.9 | Apache-2.0 | Datatransport : services et récepteur retirés ; INTERNET absente |
| `firebase-iid-interop`, `firebase-measurement-connector` | 17.1.0, 19.0.0 | Android SDK License (§7) | Interfaces internes de Firebase |
| `com.google.android.gms:play-services-base`, `-basement`, `-tasks`, `-stats`, `-cloud-messaging` | 18.1.0, 18.3.0, 18.1.0, 17.0.2, 17.2.0 | Android SDK License (§7) | Google Play services : seule `GoogleApiActivity` reste, non exportée (liste figée `config/composants-google-attendus.txt`) |
| `com.android.installreferrer:installreferrer` | 2.2 | Android SDK License (§7) | Référent d'installation (expo-application) : permission bloquée, jamais appelé |
| `me.leolin:ShortcutBadger` | 1.1.22 | Apache-2.0 | Pastilles des lanceurs : ses 16 permissions bloquées, pastille jamais posée |

Autres bibliothèques tirées (AndroidX, Kotlin, kotlinx-coroutines, Okio, `javax.inject`, `error_prone_annotations`, `org.jetbrains:annotations`) : Apache-2.0 ; `datastore-preferences-external-protobuf` : BSD-3-Clause ; `io.github.expo.pika:pika-api` : MIT. Toutes dans la liste du §7. À reprendre dans l'inventaire complet des bibliothèques natives (action ci-dessus).

### Inventaire natif d'expo-print (ticket 038)

Relevé le 2026-11-28 sur l'APK de production construit en local. expo-print 58.0.9 (MIT, aucune dépendance npm) : module natif `expo.modules.print` (MIT), manifeste vide (aucune permission, aucun composant) ; dépendances Maven `kotlin-stdlib-jdk7` 2.2.10 (Apache-2.0), `org.jetbrains:annotations` 23.0.0 (Apache-2.0), `io.github.expo.pika:pika-api` 1.1.0 (MIT), déjà tirées par d'autres modules Expo : **aucune bibliothèque tierce nouvelle**. Registre affiché (EX-42) : entrée `expo-print` 58.0.9 (MIT) ajoutée à `src/config/licences.json` au ticket 038 (`node scripts/licences.js --check` à jour).

### Inventaire natif de react-native-keyboard-controller (ticket 087)

Relevé le 2026-12-03 sur l'APK de production construit en local (`gradlew :app:dependencies`, configuration `releaseRuntimeClasspath`). react-native-keyboard-controller 1.22.7 (MIT ; dépendance npm `react-native-is-edge-to-edge` 1.3.1, MIT, déjà présente) : module natif `com.reactnativekeyboardcontroller` (MIT), manifeste vide (aucune permission, aucun composant). Dépendances Maven déclarées et version retenue par Gradle :

| Bibliothèque | Demandée | Retenue | Licence | Nouvelle ? |
| --- | --- | --- | --- | --- |
| `androidx.dynamicanimation:dynamicanimation-ktx` | 1.0.0-alpha03 | 1.1.0 (version stable, alignée par la contrainte de `dynamicanimation`) | Apache-2.0 | **Oui**, seule bibliothèque nouvelle : extensions Kotlin des animations à ressort |
| `androidx.dynamicanimation:dynamicanimation` | (par la précédente) | 1.1.0 | Apache-2.0 | Non : déjà tirée par `androidx.transition` (react-native-worklets) et par Material |
| `androidx.core:core-ktx` | 1.5.0-beta03 | 1.18.0 | Apache-2.0 | Non : déjà tirée par d'autres modules |
| `org.jetbrains.kotlin:kotlin-stdlib` | 2.2.10 | 2.2.20 | Apache-2.0 | Non |
| `com.facebook.react:react-android` | `+` | 0.88.1 | MIT | Non |

Aucune bibliothèque réseau, aucune bibliothèque Google Play services ni Firebase. Toutes les licences sont dans la liste du §7. Registre affiché (EX-42) : entrée `react-native-keyboard-controller` 1.22.7 (MIT) ajoutée à `src/config/licences.json` au ticket 087 (`node scripts/licences.js --check` à jour). À reprendre dans l'inventaire complet des bibliothèques natives (action ci-dessus).

## 9. Sources (consultées le 2026-11-26)

- Google Play, Sécurité des données : <https://support.google.com/googleplay/android-developer/answer/10787469>
- Google Play, données utilisateur et politique de confidentialité : <https://support.google.com/googleplay/android-developer/answer/9859455>
- Google Play, suppression de compte : <https://support.google.com/googleplay/android-developer/answer/13327111>
- Google Play, public cible : <https://support.google.com/googleplay/android-developer/answer/9867159> ; Familles : <https://support.google.com/googleplay/android-developer/answer/9893335>
- Google Play, statut de commerçant : <https://support.google.com/googleplay/android-developer/answer/17594752>
- Apple, App Privacy : <https://developer.apple.com/app-store/app-privacy-details/> ; <https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy>
- Apple, App Review Guidelines : <https://developer.apple.com/app-store/review/guidelines/>
- Apple, classification d'âge : <https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions>
- Apple, `ITSAppUsesNonExemptEncryption` : <https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption>
- Apple, statut de commerçant (DSA) : <https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements>
- CNIL, recommandation applications mobiles (délibération n° 2025-024) : <https://www.cnil.fr/sites/cnil/files/2025-04/recommandation-applications-mobiles-modifiee.pdf>
- CNIL, sport amateur : <https://cnil.fr/fr/sport-amateur-hors-contrat/grandes-notions> ; <https://www.cnil.fr/fr/sport-amateur-hors-contrat/questions-reponses>
- RGPD, art. 4, 33, 34 : <https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre1> ; <https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4>
- CEPD, lignes directrices 07/2020 : <https://www.edpb.europa.eu/system/files/documents/2023-10/EDPB_guidelines_202007_controllerprocessor_final_en.pdf>
- Loi n° 2004-575, art. 30 : <https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000006421577>
- ANSSI, démarches : <https://cyber.gouv.fr/reglementation/reglementation-identite-confiance-numerique/controles-reglementaires-cryptographie/controle-moyen-de-cryptologie/controle-rglementaire-cryptographie-demarches/>

Non lus (pages vides ou en erreur) : considérant 18 du RGPD (EUR-Lex), deux pages de l'ANSSI.

## Décisions du porteur

- 2026-11-26 (ticket 005) : date d'effet de l'horaire des créneaux ajoutée (donnée d'organisation, non personnelle, stockée sur l'appareil) ; rien ne change pour les déclarations des stores (« aucune donnée collectée ») ; la politique de confidentialité (EX-40) la range avec les créneaux (ABS-08).
- 2026-11-26 : comptes Jita Vision, nom Ki&La, GitHub Pages ; Jita Vision **commerçant** au sens du DSA ; modèle de mention d'information pour les familles sur la page web ; export non déclaré comme partage (action initiée par l'utilisateur) ; public cible Play **16 ans et plus**.
- 2026-11-27 (ticket 021, ABS-08) : Alertes traitées (membre, longueur, date) : stockées sur l'appareil, sauvegardées, effacées avec le membre ; déclarations des stores inchangées (aucune donnée collectée) ; reprises dans la politique (jalon 6).
- 2026-11-27 (ticket 026, ABS-01, ABS-07, ABS-08) : expo-notifications 58.1.10 accepté avec expo-application, badgin, abort-controller (et event-target-shim, tirée), verrouillé (Firebase retiré du manifeste, audit SEC-02) ; permissions `POST_NOTIFICATIONS` et `RECEIVE_BOOT_COMPLETED` seules (§3) ; Android SDK License pour 8 bibliothèques nommées (§7) ; ShortcutBadger accepté, ses 16 permissions bloquées (§8) ; « aucune donnée collectée » gardé ; risque de l'index des SDK de Play noté (§3) ; notifications locales reprises dans la politique (jalon 6).
- 2026-11-27 (ticket 027, ABS-08) : Réglages de la relance (activée, délai) : réglages non personnels stockés sur l'appareil, sauvegardés ; déclarations des stores inchangées (aucune donnée collectée).
- 2026-11-27 (lot J2-4 : tickets 028b, 028c, 029, ABS-08) : relances programmées sur l'appareil (notifications locales, aucun envoi, aucun réseau), demande de la permission `POST_NOTIFICATIONS` seulement à l'activation de la relance ; aucune donnée nouvelle en base. Le système garde une copie des relances programmées (nom du groupe, identifiant du créneau, date ; jamais un nom de membre) dans le stockage privé de l'appli pour les reprogrammer après un redémarrage, retirée par l'annulation (Tout effacer, restauration) et exclue de la sauvegarde Android (`allowBackup: false`) ; le nom du groupe s'affiche sur l'écran verrouillé, et l'écran Relance le dit. Déclarations des stores inchangées (aucune donnée collectée, §3 et §4, notifications locales déjà prises en compte au 026) ; la politique de confidentialité (jalon 6) devra mentionner les notifications locales, cette copie système et l'affichage du nom du groupe sur l'écran verrouillé. Aucun texte légal validé modifié.
- 2026-11-27 (décision du porteur) : §8, l'action « Déclarer le public cible 18+ (Play) » devient « 16 ans et plus » (tranches 16-17 et 18+), conformément au §3 et à la décision du 2026-11-26.
- 2026-11-28 (lot J3-2 : tickets 034, 036, 038, ABS-08) : expo-print 58.0.9 (MIT) accepté, ajouté au registre des licences ; import CSV, export CSV et rapport PDF par le partage du système, à l'initiative de l'encadrant : déclarations des stores inchangées (aucune donnée collectée), à décrire dans la politique (jalon 6) ; droit d'accès d'une famille : EX-31 inchangée, l'encadrant filtre l'enfant dans le tableur (§2.2) ; aucun champ nouveau en base (l'import écrit les champs existants du membre, de son contact et de son inscription).
- 2026-11-28 (séance de lancement du lot J3-5, ticket 043, ABS-08) : nombre de groupes d'une séance (`sessions.group_count`, figé à l'enregistrement de l'appel) : donnée d'organisation, non personnelle, stockée sur l'appareil et sauvegardée ; déclarations des stores inchangées (« aucune donnée collectée ») ; rangée avec les séances dans la politique de confidentialité (jalon 6).
- 2026-11-30 (découpage du jalon 4, Q9 ; note posée à l'intégration du lot J4-2, tickets 049b et 051, ABS-08) : créneaux ponctuels, créneaux à plusieurs groupes, séances communes et états de séance : données d'organisation, non personnelles, stockées sur l'appareil et sauvegardées ; rien à changer à la politique de confidentialité ni aux déclarations des stores (« aucune donnée collectée », §3) ; rangés avec les créneaux et les séances dans la politique (jalon 6).
- 2026-11-30 (intégration du lot J4-3, tickets 050, 052a, 054a, ABS-08) : vérifié, aucun champ ni aucune donnée nouvelle : 052a change les groupes écrits d'une séance (groupes appelés), 054a écrit les états de séance déjà au schéma (préparée, annulée, non planifiée) et leurs statuts de présence existants, 050 est un écran ; la note du lot J4-2 les couvre ; politique de confidentialité et déclarations des stores inchangées.
- 2026-11-30 (intégration du lot J4-4, tickets 052b1, 052b2, 058a, 059, ABS-08) : vérifié, aucun champ ni aucune donnée nouvelle, schéma inchangé : 052b1 garde dans le brouillon les groupes appelés (table existante), 052b2 borne une liste existante, 058a efface des séances non enregistrées (suppression réelle, ABS-05), 059 ajoute des contrôles à la restauration ; politique de confidentialité et déclarations des stores inchangées.
- 2026-12-02 (découpage du jalon 5, Q6 ; note posée à l'intégration du lot J5-1, ticket 069, ABS-08) : podium d'un groupe (F-14, EX-37) calculé à l'affichage à partir des présences déjà enregistrées, rien d'enregistré, aucun champ ni aucune donnée nouvelle ; aucun changement de la politique de confidentialité ni des déclarations des stores (« aucune donnée collectée »). Vérifié au même lot : 066a (lecture du nom du créneau, existant) et 067 (un refus de plus, aucune écriture) n'ajoutent aucune donnée.
- 2026-12-04 (séance du lot J6-6, ticket 114, ABS-08) : reprise des données de `presence` 1.1.x par la 2.0.0 décrite dans la politique de confidentialité (section « La mise à jour depuis l'ancienne version », « En bref », « Effacer », exception de l'ancienne base mise de côté) et dans les conditions (deux phrases) ; section minimale sur la 1.1.x encore installée sur iPhone, rien sur iCloud avant le jalon 7 ; une seule adresse de politique pour les deux versions ; Play reste « aucune donnée collectée ni partagée » (§3) ; README, tableau « Vos données », complété des quatre fichiers de l'ancienne version ; notes de version de la 2.0.0 dans `store/android/fr-FR/release-notes.txt`. Aucun chiffrement promis (ABS-06).
- 2026-12-05 (ticket 111l, ABS-05, ABS-08, décisions du porteur du 2026-12-04 et du 2026-12-05) : politique de confidentialité, version du 2026-12-05, section « La mise à jour depuis l'ancienne version » : la copie de secours est mise de côté (et non effacée) quand la base de Ki&La est abîmée et que l'on repart de zéro ou restaure, et après une restauration depuis « Reprise impossible » si l'ancienne base a disparu ; effacée comme doublon si une ancienne base est déjà mise de côté ; la règle « effacée à une restauration » renvoie à ces cas. Marque interne `legacy_safety_shelter_pending` (réglage technique de `kila.db`, non personnel, jamais sauvegardé). README (« Vos données ») et ADR-010 mis à jour ; page en ligne régénérée, à téléverser ; Play reste « aucune donnée collectée ni partagée ».
- 2026-12-05 (ticket 111p, ABS-08, EX-44, ADR-010, décisions du porteur du 2026-12-04 et du 2026-12-05) : politique de confidentialité, version du 2026-12-05. Section « La mise à jour depuis l'ancienne version » : les données non reprises restent aussi dans l'ancienne base restée à côté des données de Ki&La (`presence.db`, cas `kept`) ; « Reprendre les anciennes données » vaut aussi tant que cette base est là ; après une reprise réussie, l'ancienne base reprise (`presence-illisible.db` ou `presence.db`) devient la copie de secours et suit sa règle d'effacement ; si ce changement échoue, elle reste en place jusqu'à un nouvel essai ou « Tout effacer ». Section « Où, et comment c’est protégé » : les copies temporaires du cache comprennent la copie de l'ancienne base pour « Reprendre les anciennes données ». Section « Effacer », phrase M1 : l'exception couvre l'ancienne base mise de côté ou restée à côté des données de Ki&La, effacée par « Tout effacer », ou avec la copie de secours après sa reprise. Tableau du §3 (ligne « Reprise de l'ancienne version »), README (« Vos données » : copies temporaires, ancienne base et ancienne base mise de côté) et ADR-010 (amendement du point 5) mis à jour. Aucun champ ni aucune donnée nouvelle ; page en ligne régénérée, à téléverser ; Play reste « aucune donnée collectée ni partagée ».
- 2026-12-05 (ticket 111q, ABS-05, ABS-08, décision du porteur du 2026-12-05) : politique de confidentialité, version du 2026-12-05, section « La mise à jour depuis l'ancienne version », paragraphe de l'effacement de la copie de secours : ajout de « Dans un cas rare où la copie de secours et l’ancienne base ne concordent pas après une interruption, la copie est gardée jusqu’à « Tout effacer ». » (promotion coupée dont la copie n'est pas le début de la source : rien n'est effacé). Page en ligne régénérée (`site/privacy-policy/index.html`), README aligné. Déclarations des stores inchangées (aucune donnée collectée).

## Questions ouvertes

- Vérifier dans la console Play que la tranche 16-17 ne rend pas la politique Familles applicable (à la soumission).
- Le droit de la consommation qu'implique le statut de commerçant pour une appli gratuite : la phrase du §5 est une lecture de l'IA, à confirmer si besoin.
- 2026-12-04 : site de la version en ligne chez OVH (`kila.jitavision.com`), plus de GitHub Pages ; page `/legal-notice/` propre à Ki&La ; éditeur et contact de la page publique de l’éditeur, marque « JitaVision » ; transfert d’appareil d’Android décrit dans les textes ; MPL-2.0 acceptée pour le seul fichier `publicsuffixes.gz` d’okhttp, non modifié, affiché à part (ticket 097) ; textes légaux rédigés au 094 (ABS-08 : aucun champ ni aucune collecte ajoutés, « aucune donnée collectée » inchangé) ; inventaire des bibliothèques Android fait au 097 (178 bibliothèques) ; renouvellement du nom de domaine à suivre par le porteur. Reprise de `com.jitavision.presence` en 2.0.0 avec migration des données.
