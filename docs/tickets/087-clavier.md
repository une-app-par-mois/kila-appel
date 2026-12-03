# 087 — Clavier : champ jamais masqué, page qui défile jusqu'en bas

Statut : à faire · Jalon : 5b · Zone sensible : **oui** (nouvelle dépendance native : ABS-01, ABS-07, SEC-01, SEC-02, SEC-04, licences) · Trivial : non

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
- `Screen` : `KeyboardAwareScrollView` à la place du `ScrollView`, avec `keyboardShouldPersistTaps="handled"`, `keyboardDismissMode="on-drag"` et une marge de 16 pt au-dessus du clavier (`bottomOffset`) ; `testID` et styles gardés.
- `WithdrawDialog` : son champ reste visible au-dessus du clavier dans la `Modal` (moyen à choisir, voir Questions prévues).
- `src/config/licences.json` régénéré (`node scripts/licences.js`, vérifié en CI par `--check`).

## Critères d'acceptation

- [ ] **ABS-01** : aucun code réseau dans le paquet installé. Recherche notée dans « Résultats » sur `node_modules/react-native-keyboard-controller` (JS, Java/Kotlin, Objective-C/Swift, C++) : `fetch`, `XMLHttpRequest`, `WebSocket`, `http://`, `https://`, `URL(`, `HttpURLConnection`, `OkHttp`, `NSURLSession`, `URLSession`, analytics et télémétrie ; chaque occurrence expliquée.
- [ ] **SEC-02** : APK de version construit en local, `scripts/audit-apk.js` conforme ; liste des permissions identique à avant (aucune permission ajoutée par le paquet, ABS-07), INTERNET absente.
- [ ] **SEC-04** : version exacte dans `package.json`, lockfile commité, `npm audit` sans vulnérabilité haute.
- [ ] Licences : `src/config/licences.json` régénéré, `node scripts/licences.js --check` vert ; licence MIT du paquet et de ses dépendances.
- [ ] Sur l'émulateur, le champ en bas d'un formulaire long reste visible au-dessus du clavier, avec 16 pt de marge ; la page défile jusqu'à son dernier élément clavier ouvert (NF-05, NF-06).
- [ ] Le champ de `WithdrawDialog` reste visible au-dessus du clavier.
- [ ] Un appui sur un bouton clavier ouvert agit du premier coup (`handled`) ; un glissement ferme le clavier.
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
| Clavier : dépendance `react-native-keyboard-controller` 1.22.7 (version d'Expo SDK 58, MIT) ; `KeyboardProvider` dans `_layout.tsx`, `KeyboardAwareScrollView` dans `Screen` (`handled`, `on-drag`, 16 pt) ; zone sensible : recherche du réseau, SEC-02, licences, ligne d'architecture ; cas de `WithdrawDialog` | — | Voir « Ce qui change » | Séance de lancement du jalon 5b (dépendance acceptée) | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

## À reporter

- CHANGELOG (Corrigé) : « Clavier : le champ en cours de saisie n'est plus caché, et la page défile jusqu'en bas (087). »
- Architecture : ligne de la dépendance (`react-native-keyboard-controller` 1.22.7, MIT, `KeyboardProvider` et `Screen`, installée au ticket 087, décision datée du porteur du 2026-12-03) ; journal.
- `docs/CONFORMITE.md` §7 : rien d'autre que le registre généré, sauf mention obligatoire du paquet.
- ABS-08 : aucune donnée nouvelle, aucune déclaration à changer.

## Résultats
