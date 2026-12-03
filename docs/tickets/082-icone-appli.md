# 082 — Icône de l'appli

Statut : à faire · Jalon : 5b · Zone sensible : non (ressources graphiques et `app.json` ; aucune permission, aucune dépendance) · Trivial : non

Dépend de : aucun · Fichiers touchés : trois PNG nouveaux (par exemple `assets/images/icon.png`, `assets/images/adaptive-icon.png`, `assets/images/adaptive-icon-monochrome.png`), `app.json` (72 lignes), un test de la configuration si utile (par exemple `plugins/` ou `src/` : fichiers présents, tailles), cette fiche — 5 à 6 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-1, avec le 079 et le 087.

## Contexte

`app.json` n'a ni `icon` ni `android.adaptiveIcon` (vérifié) : l'APK porte l'icône par défaut d'Expo. Le dossier `assets/` ne contient que `fonts/`.

La charte (`design/CHARTE.md` §2, l. 21) : « Icône d'application : le symbole seul sur fond Papier. Espace de protection : quatre fois la largeur de la marge rouge. » Interdits (l. 22) : changer les couleurs, retirer la marge, déformer, ombre, dégradé. Le symbole est `design/logo.svg` (viewBox 64, cahier, marge rouge `#C83C3C`, coche `#1F3A93`) ; Papier vaut `#FBFAF6` (`design/jetons.json`).

## À lire

- `design/CHARTE.md` §2, `design/logo.svg`, `design/jetons.json`
- Documentation Expo de `icon` et `android.adaptiveIcon` (`foregroundImage`, `backgroundColor`, `monochromeImage`), version du SDK 58 (`node_modules/@expo/config-types/build/ExpoConfig.d.ts` l. 526)
- `docs/CONFORMITE.md` (fiches des stores : icône 512 de Google Play, à faire au jalon 6)

## Ce qui change

- PNG générés **une fois** avec ImageMagick (`/usr/bin/magick`, 7.1.2 sur le poste) depuis `design/logo.svg`, puis commités :
  - **icône 1024 × 1024**, opaque (sans canal alpha, exigence de l'App Store), symbole centré sur fond Papier, avec l'espace de protection de la charte ;
  - **avant-plan de l'icône adaptative** Android, 1024 × 1024, fond transparent, symbole entier dans la **zone sûre** (cercle de 66 % du côté, centré) ;
  - **variante monochrome** (icônes à thème d'Android 13+) : même silhouette, une couleur, fond transparent.
- `app.json` : `expo.icon` et `expo.android.adaptiveIcon` (`foregroundImage`, `monochromeImage`, `backgroundColor` `#FBFAF6`).
- La commande exacte est notée dans « Résultats » (et en commentaire si un script est ajouté).
- L'écran de démarrage n'est pas modifié.

## Critères d'acceptation

- [ ] Les trois PNG existent aux tailles prévues ; l'icône 1024 n'a pas de canal alpha (`magick identify -format '%A'`).
- [ ] Le symbole n'est ni déformé ni recoloré ; la marge rouge est présente ; aucune ombre ni dégradé (charte §2).
- [ ] Sur l'avant-plan adaptatif, aucun pixel opaque hors du cercle de 66 % (vérifié par un calcul sur l'image, noté dans « Résultats »).
- [ ] L'APK construit en local montre l'icône dans le lanceur de l'émulateur (formes ronde et carrée si le lanceur le permet) ; permissions de l'APK inchangées (SEC-02, audit `scripts/audit-apk.js`).
- [ ] Aucune dépendance ajoutée (ABS-07) ; ImageMagick n'est utilisé qu'une fois, sur le poste.

## Tests attendus

- **Jest** : test de la configuration (fichiers référencés par `app.json` présents ; dimensions lues dans l'en-tête PNG, sans dépendance), vu en échec d'abord.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : APK de version construit en local, installé par mise à jour (`adb install -r`), capture du lanceur lue à la main ; icône à thème si le lanceur la montre.
- **Prétest sur l'A55** : icône dans le lanceur One UI (et icônes à thème si activées). Installer par mise à jour, jamais de désinstallation.
- `./scripts/test.sh` vert.

## Hors périmètre

- L'écran de démarrage (un ticket à part s'il montre le logo d'Expo sur l'A55).
- L'icône 512 et les visuels de la fiche Google Play (jalon 6).
- L'usage de la marque Ki&La (question ouverte du cadrage).

## Questions prévues

- Taille exacte du symbole dans l'icône 1024 : l'espace de protection (« quatre fois la largeur de la marge rouge », soit 12 unités sur 64) fixe une borne ; décision automatique, valeur notée.
- Couleur de la variante monochrome (Android n'en lit que l'alpha) : décision automatique.
- Rendu SVG d'ImageMagick : le poste a un rendu « SVG (XML) » et le rendu interne « MSVG » ; vérifier à l'œil que la coche et les bouts arrondis sont justes, sinon changer de rendu (décision automatique notée). Aucun outil nouveau installé sans demander.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Icône générée une fois avec ImageMagick depuis `design/logo.svg`, sur fond Papier ; PNG commités (1024, adaptative, monochrome) ; `app.json` ; écran de démarrage inchangé | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Icône de l'appli : le cahier Ki&La sur fond Papier, icône adaptative et à thème sur Android (082). »
- Architecture : ligne des ressources embarquées (icônes).
- Licences : rien (ressource du projet).

## Résultats
