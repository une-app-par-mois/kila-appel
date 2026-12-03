# 083 — Barres système lisibles sur fond clair

Statut : à faire · Jalon : 5b · Zone sensible : non (thème Android ; aucune permission, aucune dépendance) · Trivial : non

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Corrigé) : « Android : l'heure, la batterie et les boutons de navigation sont de nouveau visibles sur le fond clair de l'appli (083). »
- Architecture : ligne du plugin `withLightSystemBars.js`.

## Résultats
