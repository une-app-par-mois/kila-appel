# 082 — Icône de l'appli

Statut : fusionné dans le groupe (PR #218) · Jalon : 5b · Zone sensible : non (ressources graphiques et `app.json` ; aucune permission, aucune dépendance) · Trivial : non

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
- Écran de démarrage : son dessin n'est pas modifié. Mais sur Android 12 et plus, le système y montre l'icône de l'appli : il affiche donc maintenant le symbole Ki&La, et un plugin local lui donne le fond Papier (voir « Décisions »).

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
| Rendu du SVG : le rendu « SVG » d'ImageMagick du poste (sans `rsvg-convert` ni Inkscape) ne dessine ni couleurs ni traits (fond blanc, quelques filets gris) | Transcrire le logo en MVG dans un script ImageMagick ; installer librsvg ou Inkscape ; passer par Firefox | Transcription 1:1 en MVG (`scripts/icones.sh`, viewBox 64, mêmes coordonnées, couleurs et épaisseurs) | Reste dans ImageMagick, aucun outil installé ; rendu vérifié à l'œil et par le test (couleurs de la marge et de la coche) | à relire |
| Taille du symbole dans l'icône 1024 | 784 px (12,25 px/unité) ; plus petit | 784 px, centré : marge d'au moins 150 px (12,3 unités) sur chaque bord | Plus grande taille qui respecte l'espace de protection de 12 unités | à relire |
| Zone sûre de l'avant-plan adaptatif | Cercle de 66 % du côté (fiche) ; cercle de 66 dp sur 108 dp, soit 61 % (zone sûre d'Android) | 61 %, plus strict, testé (aucun pixel couvert hors du cercle) ; symbole de 440 px (6,875 px/unité), coins du cahier à 256 px du centre, protection de 12 unités comprise sous le rayon visible de 341 px | « 66 % » de la fiche vient sans doute des 66 dp d'Android ; 61 % satisfait les deux lectures | à relire |
| Variante monochrome | Silhouette pleine ; traits seuls | Traits seuls en Encre, cahier sans fond, quadrillage à 40 % d'opacité | Une silhouette pleine ferait disparaître la coche (Android n'en lit que l'alpha) ; l'opacité réduite garde la hiérarchie du logo | en attente du porteur |
| Script de génération versionné | Commande notée seulement ; script `scripts/icones.sh` | Script, lancé une fois, PNG commités | Commande longue (transcription MVG) : un script la rend relisible et rejouable | à relire |
| Type `node:zlib` pour le test | `@types/node` ; déclaration locale dans `src/node.d.ts` | Déclaration locale (`inflateSync`) | Suit la décision du porteur du 2026-11-26 (types Node locaux) | à relire |
| Fond de l'écran de démarrage d'Android 12+ : l'icône y apparaît sur fond blanc, la charte demande Papier ; la clé `splash` d'`app.json` n'est lue que par `expo-splash-screen`, absent du projet (`@expo/prebuild-config` du SDK 58 ne traite pas le démarrage) | Plugin local `plugins/withSplashPaper.js` (`expo/config-plugins`, déjà utilisé : couleur `splashscreen_background` au Papier, `android:windowSplashScreenBackground` sur `Theme.App.SplashScreen`, API 31+) ; installer `expo-splash-screen` (dépendance nouvelle) ; laisser le blanc | Plugin local, sans dépendance | Correction demandée à la revue ; ajuste la décision « écran de démarrage inchangé » du porteur (seul le fond change, pas le dessin) ; facile à défaire (retirer le plugin d'`app.json`) | en attente du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Icône de l'appli : le cahier Ki&La sur fond Papier, icône adaptative et à thème sur Android, écran de démarrage d'Android 12+ sur fond Papier (082). »
- Architecture : ligne des ressources embarquées (icônes). Proposition : « `assets/images/` : icône 1024 et calques de l'icône adaptative Android (avant-plan, monochrome), générés une fois par `scripts/icones.sh` (ImageMagick, transcription MVG de `design/logo.svg`) et commités ; `plugins/withSplashPaper.js` donne le fond Papier à l'écran de démarrage d'Android 12+ (082). »
- À noter pour un ticket à part si besoin : sur Android 11 et moins, l'écran de démarrage pourrait montrer la grille grise par défaut d'Expo (`splashscreen_logo.png` du modèle) ; non vérifié.
- Licences : rien (ressource du projet).

## Résultats

- **Génération** (2026-12-03, ImageMagick 7.1.2-18) : `PATH=/usr/bin:$PATH ./scripts/icones.sh`. Le script contient les trois commandes `magick -size 1024x1024 xc:<fond> -draw "<symbole en MVG>"` ; fond `#FBFAF6`, sortie `-alpha off PNG24:` pour l'icône ; fond `xc:none`, sortie `PNG32:` pour les deux calques adaptatifs. Échelle 12,25 et décalage 120 pour l'icône ; échelle 6,875 et décalage 292 pour les calques adaptatifs.
- **Fichiers** : `assets/images/icon.png` (1024 × 1024, RVB sans alpha, `%A` = Undefined), `adaptive-icon.png` et `adaptive-icon-monochrome.png` (1024 × 1024, RVBA).
- **Mesures** : sur l'icône, le symbole occupe 675 × 723 px ; il reste au moins 150 px (12,3 unités) jusqu'au bord. Sur l'avant-plan, la zone couverte va de x = 323 à 701 et de y = 309 à 715 (379 × 407 px). Aucun pixel couvert hors du cercle de 61 % (rayon 312,9 px) : c'est le calcul du test `src/config/appIcon.test.ts`, et le même vaut pour la monochrome.
- **Contrôle à l'œil** des trois PNG : symbole net, coche aux bouts arrondis, marge rouge présente, ni ombre ni dégradé ; monochrome tout en Encre.
- **APK de version** (`expo prebuild --platform android --no-install --clean`, puis `gradlew assembleRelease`, `TMPDIR` local) : `node scripts/audit-apk.js` donne « conforme (SEC-02) ». Permissions inchangées : `RECEIVE_BOOT_COMPLETED`, `POST_NOTIFICATIONS`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` ; pas d'INTERNET. Le prebuild produit `mipmap-anydpi-v26/ic_launcher.xml` avec ses trois couches : fond, avant-plan et monochrome.
- **Émulateur** (`emulator-5554`, API 36, 411x914, installation par `adb install -r`) : dans le tiroir du lanceur Pixel, l'icône Ki&La montre le cahier dans un masque rond, sur fond clair. Le lanceur ne propose que la forme ronde. Les icônes à thème n'ont pas été activées.
- **Écran de démarrage** : sur Android 12 et plus, l'écran du système montre l'icône de l'appli. Avant le plugin, on y voyait le symbole Ki&La sur fond blanc `#FFFFFF` (la couleur `splashscreen_background` d'Expo), et non le logo d'Expo. Avec `plugins/withSplashPaper.js` (second APK, `styles.xml` généré : `android:windowSplashScreenBackground` `tools:targetApi="31"`, `splashscreen_background` à `#FBFAF6`), la capture sur l'émulateur montre le symbole sur fond Papier, pixel de fond relevé à `#FBFAF6`. L'audit de ce second APK reste conforme (SEC-02), avec les mêmes permissions. La grille grise par défaut d'Expo (`splashscreen_logo.png`) reste générée, mais ne se voit pas sur API 36 ; Android 11 et moins n'est pas vérifié.
- **Seconde « Ki&La » dans le tiroir de l'émulateur**, avec une coche sur fond violet : c'est le paquet `com.jitavision.presence` (`versionName` 0.1.0, installé le 2026-09-21, libellé « Ki&La » d'après `aapt2 dump badging`). C'est une autre appli, antérieure au projet ; rien n'a été désinstallé.
