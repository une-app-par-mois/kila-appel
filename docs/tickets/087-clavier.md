# 087 — Clavier : champ jamais masqué, page qui défile jusqu'en bas

Statut : fusionné dans le groupe (PR #220) · Jalon : 5b · Zone sensible : **oui** (nouvelle dépendance native : ABS-01, ABS-07, SEC-01, SEC-02, SEC-04, licences) · Trivial : non

Dépend de : aucun · Fichiers touchés : `package.json`, `package-lock.json`, `src/app/_layout.tsx` (64 lignes, `KeyboardProvider`), `src/ui/Screen.tsx` (132 lignes, `KeyboardAwareScrollView`), `src/ui/WithdrawDialog.tsx` (88 lignes, `Modal`), `src/config/licences.json` (régénéré par `node scripts/licences.js`), `jest.setup.js` (simulation du paquet pour Jest, si nécessaire), un test d'écran (nouveau, ou `src/ui/components.test.tsx`), cette fiche — 8 à 9 fichiers. La ligne de `docs/ARCHITECTURE.md` est écrite à l'intégration (« À reporter »).

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-1, avec le 079 et le 082.

## Contexte

Sur l'A55, un champ en bas d'une page est masqué par le clavier, et la page ne défile pas jusqu'en bas. En API 35 et plus, le mode bord à bord est imposé : la fenêtre ne se redimensionne plus d'elle-même pour le clavier.

Vérifié : `Screen` (`src/ui/Screen.tsx` l. 55-79) est un `ScrollView` simple (`testID="screen-scroll"`), sans gestion du clavier ; aucun `KeyboardAvoidingView` dans `src/`. `WithdrawDialog` (`src/ui/WithdrawDialog.tsx` l. 59-81) ouvre une `Modal` avec un champ de date (l. 63) : hors de l'arbre de `Screen`.

**Dépendance acceptée par le porteur le 2026-12-03** : `react-native-keyboard-controller` **1.22.7**, version fixée par Expo SDK 58 (`node_modules/expo/bundledNativeModules.json` l. 108), licence MIT (vérifiée sur npm le 2026-12-03, dernière publication du paquet le 2026-11-23). Dépendance obligatoire : `react-native-is-edge-to-edge` (déjà dans `src/config/licences.json`) ; dépendance paire : `react-native-reanimated` (déjà installé, 4.7.1).

## À lire

- `docs/ARCHITECTURE.md` (table des dépendances, l. 19 : « chaque ligne vaut validation ») ; `docs/SECURITE.md` SEC-01, SEC-02, SEC-04 ; `docs/CONFORMITE.md` §7 (licences)
- Documentation du paquet, version 1.22.7 : `KeyboardProvider`, `KeyboardAwareScrollView` (`bottomOffset`), simulation pour Jest
- `src/ui/Screen.tsx`, `src/app/_layout.tsx`, `src/ui/WithdrawDialog.tsx`, `src/ui/ConfirmDialog.tsx`
- Fiche 038 (revue d'une dépendance capable d'émettre du réseau, méthode)

## Ce qui change

- Installation de `react-native-keyboard-controller` en version exacte 1.22.7 (`npx expo install` ou `npm install --save-exact`, lockfile commité ; CONV-31).
- `KeyboardProvider` autour de l'appli dans `src/app/_layout.tsx`.
- `Screen` : `KeyboardAwareScrollView` à la place du `ScrollView`, avec `keyboardShouldPersistTaps="handled"`, `keyboardDismissMode="none"` (la page défile au doigt clavier ouvert ; le clavier se ferme par un appui sur une zone vide ou par la touche retour, décision du porteur du 2026-12-03, D5) et une marge de 16 pt au-dessus du clavier (`bottomOffset`) ; `testID` et styles gardés.
- `WithdrawDialog` : son champ reste visible au-dessus du clavier dans la `Modal` (moyen à choisir, voir Questions prévues).
- `src/config/licences.json` régénéré (`node scripts/licences.js`, vérifié en CI par `--check`).

## Critères d'acceptation

- [ ] **ABS-01** : aucun code réseau dans le paquet installé. Recherche notée dans « Résultats » sur `node_modules/react-native-keyboard-controller` (JS, Java/Kotlin, Objective-C/Swift, C++) : `fetch`, `XMLHttpRequest`, `WebSocket`, `http://`, `https://`, `URL(`, `HttpURLConnection`, `OkHttp`, `NSURLSession`, `URLSession`, analytics et télémétrie ; chaque occurrence expliquée.
- [ ] **SEC-02** : APK de version construit en local, `scripts/audit-apk.js` conforme ; liste des permissions identique à avant (aucune permission ajoutée par le paquet, ABS-07), INTERNET absente.
- [ ] **SEC-04** : version exacte dans `package.json`, lockfile commité, `npm audit` sans vulnérabilité haute.
- [ ] Licences : `src/config/licences.json` régénéré, `node scripts/licences.js --check` vert ; licence MIT du paquet et de ses dépendances.
- [ ] Sur l'émulateur, le champ en bas d'un formulaire long reste visible au-dessus du clavier, avec 16 pt de marge ; la page défile jusqu'à son dernier élément clavier ouvert (NF-05, NF-06).
- [ ] Le champ de `WithdrawDialog` reste visible au-dessus du clavier.
- [ ] Un appui sur un bouton clavier ouvert agit du premier coup (`handled`) ; un glissement fait défiler la page sans fermer le clavier ; un appui sur une zone vide ou la touche retour ferme le clavier (D5).
- [ ] Aucun contrôle affaibli ; `src/staticChecks*.test.ts` verts sans exception ajoutée.
- [ ] `/security-review` lancé ; **relecture du porteur avant la fusion dans le groupe**.

## Tests attendus

- **Jest** (vus en échec d'abord) : `Screen` rend un `KeyboardAwareScrollView` avec les trois props et `testID="screen-scroll"` ; `_layout` monte `KeyboardProvider` ; tests existants verts avec la simulation du paquet.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914, API 36) : formulaires longs (nouveau membre, créneau, saison, inscription), recherche du contact d'urgence, commentaire de la séance, `WithdrawDialog` ; captures clavier ouvert lues à la main. APK installé par mise à jour (`adb install -r`).
- **Campagne Maestro** non requise ici (077), mais `brouillon-fermeture-forcee.yaml` et `sauvegarde-restauration.yaml` (saisie avec clavier) rejoués si possible.
- **Prétest sur l'A55** : mêmes écrans, clavier Samsung, grande taille de texte. Installer par mise à jour, jamais de désinstallation.
- `./scripts/test.sh` vert.

## Hors périmètre

- Les masques de saisie (088 à 090).
- iOS (comportement du paquet à vérifier au jalon 7).
- Les écrans qui n'utilisent pas `Screen`, sauf `WithdrawDialog` ; un autre cas vu devient une ligne « À reporter ».

## Questions prévues

- **`WithdrawDialog`** : la `Modal` sort de l'arbre de `KeyboardProvider` sur Android ; moyen à choisir (défilement du paquet dans la modale, ou contenu placé en haut de la modale). Décision automatique si le moyen vient du paquet accepté ; tout autre paquet est une décision du porteur.
- Autres `Modal` : vérifié à la séance de lancement, seule `WithdrawDialog` a un champ de saisie (`src/ui/Select.tsx` n'importe que `FieldError` et `FieldLabel` ; « Tout effacer ? » est un écran `Screen`). Recherche à refaire au ticket.
- Une occurrence réseau trouvée dans le paquet : **s'arrêter**, ticket en attente du porteur (ABS-01).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Clavier : dépendance `react-native-keyboard-controller` 1.22.7 (version d'Expo SDK 58, MIT) ; `KeyboardProvider` dans `_layout.tsx`, `KeyboardAwareScrollView` dans `Screen` (`handled`, `on-drag` remplacé par `none` en D5, 16 pt) ; zone sensible : recherche du réseau, SEC-02, licences, ligne d'architecture ; cas de `WithdrawDialog` | — | Voir « Ce qui change » | Séance de lancement du jalon 5b (dépendance acceptée) | décidée par le porteur le 2026-12-03 |
| D1. `WithdrawDialog` : comment garder son champ au-dessus du clavier dans la `Modal` ? | a) rien à ajouter : la `Modal` rend `Screen`, donc `KeyboardAwareScrollView`, et le paquet suit nativement le clavier des `Modal` (`android/…/modal/ModalAttachedWatcher.kt`), le contexte React traversant la `Modal` ; b) un second `KeyboardProvider` dans la `Modal` ; c) contenu placé en haut de la modale | a) | Le moyen vient du paquet accepté, sans code de plus ni second fournisseur ; à confirmer sur l'émulateur (« Résultats ») | à relire |
| D2. Où monter `KeyboardProvider` ? | a) dans `GestureHandlerRootView`, autour de tout le contenu (récupération, vue neutre, pile) ; b) autour de la pile seule | a) | L'écran de récupération rend lui aussi `Screen` ; un seul fournisseur pour toute l'appli, comme le recommande la documentation du paquet | à relire |
| D3. Simulation Jest | a) simulation publiée par le paquet (`react-native-keyboard-controller/jest`) dans `jest.setup.js`, remplacée dans le test du ticket par des doublures repérables ; b) simulation écrite à la main | a) | Simulation maintenue avec le paquet ; Jest n'a ni clavier ni module natif | à relire |
| D4. Emplacement du test | a) nouveau fichier `src/appTests/keyboard.test.tsx` (`Screen` et layout racine) ; b) `src/ui/components.test.tsx` (290 lignes) | a) | `components.test.tsx` dépasserait 300 lignes | à relire |
| D5. Deux critères se croisent : « la page défile jusqu'à son dernier élément clavier ouvert » et « un glissement ferme le clavier » (`on-drag`). Sur Android, un glissement du doigt ferme le clavier dès qu'il commence | a) `keyboardDismissMode="none"` : on fait défiler au doigt clavier ouvert jusqu'en bas ; le clavier se ferme par un appui sur une zone vide ou par la touche retour ; b) garder `on-drag` | a) | Choix du porteur : « le clavier restant ouvert, on doit pouvoir faire défiler la page jusqu'en bas ». Vérifié sur l'émulateur : avec `handled`, un appui sur une zone vide ferme bien le clavier, sous le contenu, dans la marge et dans la `Modal` ; aucun `Keyboard.dismiss()` à ajouter | décidée par le porteur le 2026-12-03 (remplace on-drag de sa décision précédente) |

## Questions pour le porteur

## À reporter

- CHANGELOG (Corrigé) : « Clavier : le champ en cours de saisie n'est plus caché, et la page défile jusqu'en bas (087). »
- Architecture : ligne de la dépendance (`react-native-keyboard-controller` 1.22.7, MIT, `KeyboardProvider` et `Screen`, installée au ticket 087, décision datée du porteur du 2026-12-03) ; journal.
- Ligne du tableau des dépendances de `docs/ARCHITECTURE.md` : « | react-native-keyboard-controller | 1.22.7 (fixée par le SDK) | MIT | Champ en cours de saisie au-dessus du clavier, défilement jusqu'en bas clavier ouvert (`KeyboardProvider` dans `_layout.tsx`, `KeyboardAwareScrollView` dans `Screen`, `Modal` comprises) ; aucun code réseau, aucune permission ajoutée ; dépendance `react-native-is-edge-to-edge` 1.3.1 (déjà présente), paire `react-native-reanimated` | Décision datée du porteur du 2026-12-03, ticket 087 | ».
- Journal de `docs/ARCHITECTURE.md` : « 2026-12-03 (ticket 087) : clavier géré par react-native-keyboard-controller 1.22.7 (API 35+ : bord à bord imposé, la fenêtre ne se redimensionne plus) ; recherche du réseau vide (commentaires et métadonnées seulement), SEC-02 inchangé ; simulation Jest du paquet dans `jest.setup.js`. »
- `docs/CONFORMITE.md` §7 : rien d'autre que le registre généré (`src/config/licences.json`, 64 entrées) ; licence MIT, aucune mention obligatoire en plus du texte de licence.
- Fait dans ce ticket, à la demande de l'IA principale (revue de sécurité) : `docs/SECURITE.md` (SEC-01 : revue du paquet ; SEC-02 : audit du binaire ; « Décisions du porteur » : la dépendance acceptée le 2026-12-03, en 1.22.7 exacte) et `docs/CONFORMITE.md` §8 (« Inventaire natif de react-native-keyboard-controller (ticket 087) » : seule bibliothèque nouvelle, `androidx.dynamicanimation:dynamicanimation-ktx`, demandée en 1.0.0-alpha03 et retenue en 1.1.0, Apache-2.0).
- ABS-08 : aucune donnée nouvelle, aucune déclaration à changer.
- Jalon 7 (iOS) : avec `keyboardDismissMode="none"`, le clavier se ferme par un appui sur une zone vide (`handled`, vérifié sur Android seulement). iOS n'a pas de touche retour système, et son pavé numérique (heures, dates, téléphone) n'a pas de touche pour fermer le clavier : vérifier sur iPhone que l'appui sur une zone vide suffit, y compris quand le formulaire remplit l'écran et ne laisse aucune zone vide visible.
- Vu sur l'émulateur, hors de ce ticket : à `font_scale` 2.0, le bouton « Annuler » de `WithdrawDialog` (un tiers de la largeur) se coupe en « Annule / r » (capture `23-retrait-fs20-molette-bas.png`) ; défaut d'avant ce ticket, à rattacher aux tickets des écrans étroits ou à un nouveau ticket.

## Résultats

Relevé du 2026-12-03, branche `ticket/087-clavier`.

**Installation (SEC-04)** : `npm install --save-exact react-native-keyboard-controller@1.22.7` ; version exacte dans `package.json`, `package-lock.json` commité ; `npm audit` : 0 vulnérabilité. Version identique à `node_modules/expo/bundledNativeModules.json` l. 108. Le paquet a un script `prepare`, qui ne tourne pas à l'installation depuis le registre ; aucun `preinstall`, `install` ni `postinstall`.

**Dépendances tirées (`npm ls --all`)** :

```
├─┬ react-native-keyboard-controller@1.22.7
│ └── react-native-is-edge-to-edge@1.3.1
└─┬ react-native-reanimated@4.7.1
  └── react-native-is-edge-to-edge@1.3.1 deduped
```

Aucun nouveau paquet en plus du paquet lui-même. Côté natif : Android `androidx.core:core-ktx`, `androidx.dynamicanimation:dynamicanimation-ktx` et React Native (`android/build.gradle`) ; iOS : pods React Native seulement (`.podspec`).

**Recherche du réseau (ABS-01)** sur `node_modules/react-native-keyboard-controller` (`src`, `lib`, `android`, `ios`, `common`, `jest`, `.podspec`, `package.json`), motifs `fetch(`, `XMLHttpRequest`, `WebSocket`, `http://`, `https://`, `URL(`, `HttpURLConnection`, `OkHttp`, `NSURLSession`, `URLSession`, `NSURL`, `java.net`, `socket`, `analytics`, `telemetry`, `sentry`, `firebase`, `INTERNET`, `uses-permission` :
- aucun appel réseau, aucune bibliothèque réseau, aucun suivi ; `lib/` (JS compilé) : zéro occurrence de `fetch(`, `XMLHttpRequest`, `WebSocket`, `URLSession`, `java.net`, `socket`, `new URL(` ;
- toutes les occurrences `http(s)://` sont des **commentaires** (liens vers la documentation, des tickets GitHub, Stack Overflow, Telegram) ou des **métadonnées** (`package.json` : dépôt, auteur, registre ; `.podspec` : source Git, lue par CocoaPods à la construction, jamais par l'appli) ;
- `android/src/main/AndroidManifest.xml` : seul l'espace de noms `http://schemas.android.com/apk/res/android`, aucune permission, aucun composant ;
- `react-native-is-edge-to-edge` (`dist/`) : seulement des lignes `sourceMappingURL`.

**SEC-02** : APK de version construit en local (`expo prebuild --platform android --no-install --clean`, `gradlew assembleRelease`), SHA-256 `fc04454e4258828429c7fa07537e93996dd7504fb41da7a5e49e5c1d8e8c01a0`. `node scripts/audit-apk.js` : « Audit du binaire : conforme (SEC-02) ». `aapt2 dump permissions` (build-tools 37.0.0) : `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`, `com.jitavision.kila.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` ; identique à `config/permissions-attendues.txt`, **INTERNET absente**, aucune permission ajoutée (ABS-07). Le module natif est bien dans le binaire (`com.reactnativekeyboardcontroller` dans `classes.dex`).

**Licences** : `node scripts/licences.js` puis `--check` : « Registre des licences à jour : 64 entrées » ; une entrée ajoutée, `react-native-keyboard-controller` 1.22.7, MIT.

**Autres `Modal`** (recherche refaite) : `ConfirmDialog` (aucun champ), `Select` (importe seulement `FieldError` et `FieldLabel`), `WithdrawDialog` (champ de date) : seule `WithdrawDialog` a un champ de saisie.

**Tests** : `src/appTests/keyboard.test.tsx` (2 tests, vus en échec avant le code) ; `./scripts/test.sh` vert, 229 suites, 4579 tests.

**Émulateur** (`emulator-5554`, API 36, 411x914, densité 160 ; verrou `emulateur2.lock` tenu pendant toute la vérification). APK ci-dessus installé par `adb install -r`, données fictives de l'émulateur. Captures dans le dossier de travail de la session (`scratchpad/087/`), lues une à une :
- **Créneau ponctuel, `font_scale` 1.0** (`03`) : le champ Nom (bas à 562 dp) est déjà au-dessus du clavier (haut vers 582 dp) ; la puce « Poussins » s'active au premier appui, clavier ouvert, et le clavier reste ouvert (`05`, `handled`) ; un glissement ferme le clavier (`04`, `on-drag`, remplacé ensuite par `none`, voir D5).
- **Créneau ponctuel, `font_scale` 1.3** (champ Nom à 577-630 dp, sous le clavier avant l'appui) : à l'appui, la page défile de 64 dp et le bas du champ s'arrête à 566 dp, soit **16 dp au-dessus du clavier** (`11`). Clavier ouvert, la page défile jusqu'à son dernier élément : « Enregistrer le créneau » et la marge du bas apparaissent (`14`, molette, pour ne pas fermer le clavier). Le bouton agit **au premier appui** clavier ouvert : les erreurs de validation s'affichent, et le champ actif reste visible (`15`). Un glissement lent ferme le clavier (`13`).
- **Commentaire de la séance** (écran d'appel, `font_scale` 1.3, champ à 537-625 dp) : à l'appui, puis sur trois lignes saisies, le champ grandit et son bas reste à 566 dp, au-dessus du clavier (`17`). Texte effacé, appel non enregistré, brouillon abandonné ensuite.
- **`WithdrawDialog`** (« Retirer Eden Témoin de Benjamins ? ») : à 1.3, le champ de date reste visible clavier ouvert (`19`) ; à `font_scale` 2.0, les boutons (522-618 dp) tombent sous le clavier, puis, clavier ouvert, la page de la `Modal` défile jusqu'à eux (`22`, `23`) : le paquet suit bien le clavier dans la `Modal` (D1). « Annuler » agit au premier appui clavier ouvert, et l'appartenance au groupe est gardée (`24`).
- Pas de champ caché dans les formulaires « Nouveau membre », « Contact d'urgence » et la fiche d'un membre, qui tiennent au-dessus du clavier à 1.0.
- **Après D5** (`keyboardDismissMode="none"`), APK reconstruit, SHA-256 `433d27f957a6e6f7473aa5967c05feff1fc03224067862afdd35ba6ae005e935`, `audit-apk.js` conforme, installé par `adb install -r`. « Nouveau membre » à `font_scale` 2.0 (les données de l'émulateur avaient été vidées entre-temps : plus aucun groupe, donc plus de formulaire de créneau). Le bouton « Créer le membre » (591-649 dp) est sous le clavier. Clavier ouvert sur Prénom, un glissement au doigt fait défiler la page jusqu'en bas, et **le clavier reste ouvert** : le bouton et la note finale apparaissent au-dessus du clavier (`33`). Le bouton agit **au premier appui**, clavier ouvert : « Indiquez un nom. » s'affiche, et rien n'est créé (`34`). La touche retour d'Android ferme le clavier (`35`).
- `logcat` : aucun plantage (`FATAL`, `AndroidRuntime` de l'appli), aucune erreur JS.
- Remis ensuite : 411x914, densité 160, `font_scale` 1.0, accueil comme au départ.

- **Appui sur une zone vide** (APK `433d27f…`, `none` et `handled`), formulaire « Nouveau groupe » : clavier ouvert, un appui sous le contenu (200, 450) ferme le clavier (`40`, `41`) ; un appui dans la marge de gauche, au milieu du contenu (22, 185), aussi (`42`). Dans `WithdrawDialog`, un appui dans la marge le ferme aussi (`47`). `Screen` ne reçoit donc aucun `Keyboard.dismiss()`.
- **Rejeu sur l'APK final** (`433d27f…`, le même que ci-dessus : aucun code n'a changé depuis). L'émulateur était vide ; j'ai d'abord créé des données fictives : groupe « Poussins », membre « Noa Essai », créneau du jeudi 10:30-12:00, lieu « Salle ». Commentaire de la séance, `font_scale` 1.3 : trois lignes saisies, le champ grandit et son bas reste à 566 dp, au-dessus du clavier (`44`). Un glissement au doigt, clavier ouvert, fait défiler la page jusqu'à « Enregistrer l'appel », et le clavier reste ouvert (`45`). Texte effacé, appel abandonné. `WithdrawDialog` (« Retirer Noa Essai de Poussins ? ») : à 1.3, le champ de date reste visible clavier ouvert (`46`) ; à 2.0, un glissement au doigt, clavier ouvert, fait défiler la `Modal` jusqu'aux boutons (`48`), et « Annuler » agit au premier appui, avec l'appartenance au groupe gardée (`49`). Les données fictives restent sur l'émulateur ; le brouillon d'appel est abandonné, et l'émulateur est remis à 411x914, densité 160, `font_scale` 1.0 (`50`).

**Non vérifié** : iOS (jalon 7) ; formulaire de créneau ponctuel rejoué sur l'APK final avec un champ sous le clavier (fait sur l'APK `on-drag`, `11`, `14`, `15`) ; à 2.0, les boutons de `WithdrawDialog` sous le clavier sur l'APK final (avec ce membre, ils restaient au-dessus) ; A55 (clavier Samsung, grande taille de texte, installation par mise à jour) ; campagne Maestro (`brouillon-fermeture-forcee.yaml`, `sauvegarde-restauration.yaml`) non rejouée ; recherche du contact d'urgence depuis l'accueil et formulaires de saison et d'inscription non ouverts ; `/security-review` et relecture du porteur à faire à l'intégration.
