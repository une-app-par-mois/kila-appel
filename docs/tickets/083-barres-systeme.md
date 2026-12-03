# 083 — Barres système lisibles sur fond clair

Statut : fusionné dans le groupe (PR #222) · Jalon : 5b · Zone sensible : non (thème Android ; aucune permission, aucune dépendance) · Trivial : non

Dépend de : aucun ; après le 082 (`app.json` commun) · Fichiers touchés : `plugins/withLightSystemBars.js` (nouveau), `plugins/withLightSystemBars.test.js` (nouveau), `app.json`, cette fiche — 4 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-2, avec le 080 et le 084.

## Contexte

Sur l'A55, l'heure, la batterie et le réseau de la barre d'état, et les boutons de la barre de navigation, sont invisibles : icônes claires sur le fond Papier de l'appli. L'appli est en thème clair seul (`"userInterfaceStyle": "light"`, `app.json`) et en mode bord à bord, imposé à partir d'Android 15 (API 35) et en API 36.

Aucun code ne règle aujourd'hui l'apparence des barres (vérifié : ni `StatusBar` ni `expo-status-bar` dans `src/`). Le projet a déjà trois plugins locaux, chacun testé (`plugins/withoutWebViewMetrics.js`, `withoutUrlScheme.js`, `withoutFirebase.js`, et leurs `.test.js`).

## À lire

- `plugins/withoutWebViewMetrics.js` et son test (modèle : fonction pure exportée, `withAndroid…`, idempotence, ordre des plugins dans `app.json`)
- `expo/config-plugins` : `withAndroidStyles` (exporté, `node_modules/@expo/config-plugins/build/index.d.ts` l. 26) et `AndroidConfig.Styles`
- Documentation Android : `android:windowLightStatusBar` (API 23), `android:windowLightNavigationBar` (API 27)

## Ce qui change

- Plugin local `plugins/withLightSystemBars.js` : pose `android:windowLightStatusBar` et `android:windowLightNavigationBar` à `true` sur le thème de l'appli (`AppTheme` de `styles.xml`), sans doublon, appliqué deux fois au même résultat ; fonction pure exportée pour le test, comme les autres plugins.
- `app.json` : le plugin est déclaré (position choisie et justifiée en commentaire, comme `withoutWebViewMetrics`).
- Aucune dépendance (ABS-07).

## Critères d'acceptation

- [ ] Le `styles.xml` généré (préconstruction locale) porte les deux attributs à `true` sur le thème de l'appli, une seule fois chacun.
- [ ] Sur l'émulateur (API 36), en thème système clair **et sombre**, les icônes des deux barres sont sombres et lisibles sur le fond Papier.
- [ ] Permissions de l'APK inchangées, audit SEC-02 conforme ; aucune dépendance ajoutée (ABS-07).

## Tests attendus

- **Jest** (`plugins/withLightSystemBars.test.js`, vu en échec d'abord) : attributs posés sur un `styles.xml` fictif ; valeur existante remplacée ; idempotence ; plugin présent dans `app.json`.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : APK de version local installé par mise à jour ; captures en mode clair puis sombre (`adb shell cmd uimode night yes`, puis `no`, remis et vérifié), lues à la main.
- **Prétest sur l'A55** (thème sombre du téléphone compris). Installer par mise à jour, jamais de désinstallation.
- `./scripts/test.sh` vert.

## Hors périmètre

- iOS (barre d'état gérée autrement, jalon 7).
- L'écran de démarrage.

## Questions prévues

- **Risque** : en mode bord à bord, React Native ou Expo peut régler l'apparence des barres à l'exécution (selon le thème du système), par-dessus le thème. Si les attributs ne suffisent pas en thème système sombre, **s'arrêter** et le noter « ticket en attente » : toute autre solution (code natif, `expo-status-bar` ou un autre paquet) est une décision du porteur (dépendance, ou écart à la décision du plugin).
- Thème visé (`AppTheme` ou autre nom généré) : lu dans le projet préconstruit, décision automatique.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Barres système : plugin local `withLightSystemBars.js` (`windowLightStatusBar`, `windowLightNavigationBar`), testé comme les autres, sans dépendance | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Thème visé et version minimale des attributs | `AppTheme` avec son parent en dur · `AppTheme` par son nom seul | `AppTheme` par son nom seul (`AndroidConfig.Styles.getAppThemeGroup()`, comme `SystemBars` d'Expo), erreur claire si le thème manque ; même chose pour `Theme.App.SplashScreen` dans `withSplashPaper` (082) ; `windowLightNavigationBar` marqué `tools:targetApi="27"`, `windowLightStatusBar` sans marque (API 23, sous la version minimale) | Un autre parent créait un style orphelin sans effet, en silence ; le `styles.xml` généré reste identique | changée après contradiction |
| Position du plugin dans `app.json` | en dernier · en premier | en dernier, après `withSplashPaper` (justifié en tête du plugin) | Aucun autre plugin ni mod d'Expo ne règle ces attributs (`expo-status-bar` n'est pas déclaré) : l'ordre est libre | à relire |
| Q1 : barre de navigation en thème système sombre | 1. `enforceNavigationBarContrast=false` · 2. voile gris · 3. dépendance ou code natif | 1 | Pas de dépendance ; le thème garde le dernier mot face à React Native | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

**Q1 — Barre de navigation en thème système sombre.** Décidée par le porteur le 2026-12-03 : option 1.

Constat sur l'émulateur (API 36, APK de version) : en thème système **clair**, les deux barres ont des icônes sombres sur Papier (`mLastAppearance=LIGHT_STATUS_BARS LIGHT_NAVIGATION_BARS`). En thème système **sombre**, la barre d'état reste sombre et lisible. La barre de navigation, elle, repasse en icônes claires (`mLastAppearance=LIGHT_STATUS_BARS`) : React Native, en bord à bord (`WindowUtil.enableEdgeToEdge`), règle à l'exécution `isAppearanceLightNavigationBars = !isDarkMode` dès que `android:enforceNavigationBarContrast` vaut `true` (valeur par défaut). Avec les trois boutons (cas de l'A55), le système pose alors un voile gris sous des boutons blancs : on les voit, mais ce n'est pas le fond Papier demandé. En navigation gestuelle, la poignée s'adapte toute seule et reste sombre.

Options :
1. **(recommandée)** Ajouter dans le même plugin `android:enforceNavigationBarContrast=false` sur `AppTheme` (`tools:targetApi="29"`). Pas de dépendance, pas de code natif, une ligne en plus et son test. React Native ne touche alors plus à l'apparence, et le thème garde le dernier mot. **Essai fait sans commit** (`styles.xml` généré retouché à la main, APK de version) : en thème sombre avec trois boutons, les icônes sont sombres sur Papier, sans voile (`LIGHT_STATUS_BARS LIGHT_NAVIGATION_BARS`). Limite : plus aucun voile de contraste du système ; l'appli n'a qu'un thème clair, ce voile ne sert donc à rien.
2. Garder le ticket tel quel : barre de navigation lisible sur voile gris en thème sombre.
3. Une autre voie (`expo-status-bar`, `expo-navigation-bar`, code natif) : dépendance ou écart, que je ne recommande pas.

Appliquée : `enforceNavigationBarContrast=false` (`tools:targetApi="29"`) dans `withLightSystemBars.js`, avec son test.

## À reporter

- CHANGELOG (Corrigé) : « Android : l'heure, la batterie et les boutons de navigation sont de nouveau visibles sur le fond clair de l'appli (083). »
- Architecture : ligne du plugin `withLightSystemBars.js`.
- Limite connue, non corrigée : de l'API 24 à 28, `enforceNavigationBarContrast` n'existe pas. En thème système sombre, React Native y impose une barre de navigation sombre aux icônes claires : elle reste lisible, mais n'est pas sur le fond Papier.

## Résultats

- Jest : `plugins/withLightSystemBars.test.js`, 5 tests, vus en échec d'abord (module absent, puis plugin non déclaré dans `app.json`), puis verts. `./scripts/test.sh` vert (231 suites, 4599 tests).
- Préconstruction locale : `styles.xml` porte `android:windowLightStatusBar` et `android:windowLightNavigationBar` (`tools:targetApi="27"`) à `true` sur `AppTheme`, une fois chacun.
- APK de version : `node scripts/audit-apk.js` conforme (SEC-02), permissions inchangées. Aucune dépendance ajoutée (ABS-07).
- Émulateur (API 36, 411x914, densité 160) : en thème clair, les deux barres sont lisibles à l'accueil, dans Paramètres et dans Groupes, en navigation gestuelle comme à trois boutons. En thème sombre : barre d'état lisible ; barre de navigation, voir Q1.
- Option 1 (Q1) : test « empêche React Native de repasser la barre de navigation en clair » vu en échec, puis vert (6 tests). Nouvel APK de version : audit conforme. Émulateur, trois boutons : thème sombre à l'accueil et dans Paramètres, puis thème clair. Icônes sombres sur Papier, sans voile, dans les deux cas (`mLastAppearance=LIGHT_STATUS_BARS LIGHT_NAVIGATION_BARS`). Navigation gestuelle en thème clair : lisible.
- Contradiction (thème visé par son nom seul, thème absent) : tests « vise … quel que soit son parent » et « lève une erreur claire si … est absent », pour les deux plugins, vus en échec (4 sur 15), puis verts. Remplacement d'un `enforceNavigationBarContrast=true` ou d'un `windowLightNavigationBar=false` déjà posés sans `targetApi` : vert dès l'écriture (`setStylesItem` réécrit l'élément entier). Nouvel APK : `styles.xml` identique, audit conforme.
- `Modal` (thème sombre, trois boutons, APK de ce commit) : `WithdrawDialog` (Retirer du groupe) et `ConfirmDialog` (Supprimer un membre). Boutons de navigation sombres et lisibles, barre d'état sombre (`LIGHT_STATUS_BARS LIGHT_NAVIGATION_BARS`). Le bas de la `Modal` est uni : la fenêtre s'arrête au-dessus de la barre, quadrillage et marge rouge compris. Lisible : aucune correction `navigationBarTranslucent`.
- Non vérifié : `Select` (mêmes propriétés de `Modal` que les deux autres) et les `Modal` en thème clair. Un autre agent avait installé son APK sur l'émulateur partagé, et le réinstaller par-dessus risquait d'abîmer sa base.
- Non vérifié : l'A55 (prétest du porteur).
