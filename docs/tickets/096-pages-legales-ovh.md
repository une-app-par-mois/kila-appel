# 096 — Pages légales en ligne : `site/` généré par le dépôt, téléversé chez OVH

Statut : fusionné dans le groupe (PR #253) · Jalon : 6 · Zone sensible : **oui** (texte légal publié, EX-40 ; échappement du HTML, SEC-08 ; ABS-01 pour les pages elles-mêmes) · Trivial : non

Dépend de : 094 (textes et `site.ts`, fusionné) · Lot : J6-2 · Fichiers touchés : `src/config/legal/siteHtml.ts`, `src/config/legal/siteHtml.test.ts`, `scripts/site.mjs`, `site/privacy-policy/index.html`, `site/terms-of-use/index.html`, `site/legal-notice/index.html`, `site/family-notice/index.html`, `scripts/test.sh` (appel de `--check`, si le contrôle n'est pas déjà dans le test Jest), cette fiche — 9 fichiers.

Exigences : EX-40, EX-41, EX-43 ; SEC-08 (échappement) ; ABS-01 (aucune ressource chargée par les pages) ; CONFORMITE § 3, § 8.

Créé à la séance de découpage du jalon 6 (2026-12-03). **Réécrit le 2026-12-04** pour la décision du porteur « hébergement chez OVH » (`docs/DECISIONS.md`, 2026-12-04, remplace la réponse Q5 (c) du 2026-12-03 « GitHub Pages ») : plus de workflow `pages.yml`, plus de `CNAME`, plus de réglage de Pages. Ancien nom de la fiche : `096-site-github-pages.md`.

## But et contexte

Les stores exigent une politique de confidentialité en ligne, en https, identique à celle de l'appli (EX-40, CONFORMITE § 3). Le site `kila.jitavision.com` existe déjà chez OVH (vitrine, `/privacy-policy/`, `/terms-of-use/` de l'appli `presence`). Le dépôt **produit** les quatre pages légales depuis la source unique `src/config/legal/` (094) ; le **porteur** les téléverse chez OVH à la main. La vitrine (page d'accueil du site, images, styles) **reste hors du dépôt** : le dépôt ne produit ni `index.html` racine ni ressource partagée.

Chemins fixés par `src/config/legal/site.ts` (094) : `/privacy-policy/`, `/terms-of-use/`, `/legal-notice/`, `/family-notice/`. Chaque page est un dossier qui contient un seul `index.html`, **autonome** : styles écrits dans la page, aucune image, aucune police, aucun script, aucun lien vers une feuille de style de la vitrine.

## À lire

- `src/config/legal/` (types, textes, `site.ts`) et `legal.test.ts` (094)
- `src/domain/safeHtml.ts` (`escapeHtml`, SEC-08) et son test
- `scripts/licences.js` (modèle d'un fichier généré avec `--check`)
- `docs/CONFORMITE.md` — § 3, § 8 ; `docs/SECURITE.md` — SEC-08
- Pour comparer le ton et la mise en page, en lecture seule : `site/privacy-policy/index.html` du dépôt `jitavision-presence-app` (jamais recopié : ce dépôt est sous « tous droits réservés »)

## Ce qui change

- `siteHtml.ts` : fonction pure `renderLegalPage(doc: LegalDocument): string`. **Chaque champ** du document (titre, date de version, titres de section, paragraphes, éléments de liste) passe par `escapeHtml` de `src/domain/safeHtml.ts` ; aucune autre fonction d'échappement, aucun HTML venu de la source (le type `LegalDocument` est du texte brut). En tête : `<meta charset="utf-8">`, `lang="fr"`, viewport, CSP en `<meta http-equiv>` `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'` (renforcée, décision du porteur du 2026-12-04), titre de la page, date de version affichée comme dans l'appli.
- `scripts/site.mjs` : écrit `site/<chemin>/index.html` pour les quatre pages ; `--check` échoue (code 1) si un fichier manque, diffère, ou si un fichier en trop est présent sous `site/`. Le rendu vient de `siteHtml.ts` : le moyen de charger ce module TypeScript **sans dépendance nouvelle** est tranché au plan (voir « Questions prévues »).
- `site/` : les quatre pages générées, commises (le porteur téléverse exactement ce qui est dans le dépôt).

## Critères d'acceptation

- [ ] `node scripts/site.mjs --check` vert ; il échoue après la modification d'un texte de la source sans régénération (EX-40 : même texte que l'appli).
- [ ] Les quatre dossiers `privacy-policy`, `terms-of-use`, `legal-notice`, `family-notice` existent sous `site/`, chacun avec un seul `index.html` ; aucun `site/index.html`, aucun `CNAME`, aucun `.github/workflows/pages.yml`.
- [ ] CSP exacte `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'` (décision du porteur du 2026-12-04), en tête de `<head>` juste après le jeu de caractères, avant `<style>` et `</head>` ; pages vérifiées avant toute écriture.
- [ ] Aucun lien (`<a`, `href=`), même entre les pages légales ; aucun `<script`, `<link`, `<img`, `@import`, `url(`, `http://`, police ou ressource distante dans `site/` ; un `https://` n'apparaît que dans le texte (adresse de l'éditeur ou de l'hébergeur), jamais dans un attribut `src` ou `href` de ressource.
- [ ] Chaque champ passe par `escapeHtml` : un titre, un paragraphe et un élément de liste fictifs contenant `<script>alert(1)</script>` et `&` ressortent en `&lt;script&gt;…` et `&amp;` (SEC-08).
- [ ] La page `/legal-notice/` nomme OVH comme hébergeur de la version en ligne (déjà dans `legalNotice.ts`, 094) ; aucune mention de GitHub Pages.
- [ ] Pages lisibles sur un téléphone (viewport, largeur fluide), en thème clair seul (CHARTE § 8, `<meta name="color-scheme" content="light">`, réponse du porteur du 2026-12-04), sans dépendre de la vitrine.

## Tests attendus (test d'abord)

- `siteHtml.test.ts`, vus en échec avant le code :
  - document fictif dont **chaque champ** contient `<script>` et `&` : aucune balise `<script` dans la sortie, `&amp;` présent, pour le titre, la version, un titre de section, un paragraphe, un élément de liste ;
  - les quatre documents réels ont chacun une page, avec leur titre et leur date de version ;
  - CSP présente et exacte ; aucune ressource externe (expressions du critère ci-dessus) ;
  - `--check` : écart détecté sur un `site/` fictif modifié (dossier temporaire), fichier en trop détecté.
- `./scripts/test.sh` vert, avec le contrôle `--check`.

## Hors périmètre

- Téléversement chez OVH, réglages du domaine, certificat https, vitrine (porteur).
- Écrans de l'appli (095). Textes eux-mêmes (094, puis 114 pour la reprise de `presence`).

## Questions prévues

- **Chargement du TypeScript par le script** (décision automatique au plan, aucune dépendance ajoutée) : (a) le rendu et la comparaison `--check` dans un test Jest, `scripts/site.mjs` lance ce test en mode écriture ; (b) Node 22 lit le TypeScript directement (suppression des types) si les imports de `src/config/legal/` le permettent sans modification ; (c) `tsx` ou `ts-node` : **nouvelle dépendance, refusée sans accord du porteur**.
- **Moment du téléversement** (conformité, réservé au porteur) : la page `/privacy-policy/` sert aussi l'appli `presence` 1.1.3 sur iPhone jusqu'au jalon 7. Posée à la séance de lancement du lot J6-2.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Chargement du TypeScript par le script | (a) test Jest lancé par `site.mjs` ; (b) Node 22 ; (c) `tsx` | (a) | Réponse du porteur du 2026-12-04 (plan validé) ; aucune dépendance | décidé par le porteur |
| Contrôle dans `test.sh` | appel de `site.mjs --check` ; rien | rien : `scripts/test.sh` inchangé | Le test Jest `siteHtml.test.ts` compare déjà `site/` au rendu à chaque `npx jest` (sans `SITE_WRITE`), donc à chaque `test.sh` et en CI | à relire |
| Où vit le code qui lit et écrit `site/` | dans `siteHtml.ts` ; dans le test ; fichier d'aide | `src/__fixtures__/siteFiles.ts` (`siteDiff`, `writeSite`) | `siteHtml.ts` reste pur et sans types Node (tsconfig de l'appli) ; le test garde moins de 300 lignes. 9e fichier, hors liste du ticket | à relire |
| Mode écriture et fichier en trop | supprimer ; signaler seulement | signaler seulement : `site.mjs` n'efface rien, le contrôle qui suit échoue sur « en trop : … » | Aucune suppression automatique sous `site/` ; le porteur retire le fichier à la main | à relire |
| Date de version invalide | échappée ; refusée | refusée : `toDisplayDate` lève « Date stockée invalide (RM-04) », sans la valeur (ABS-04) | Une date hors AAAA-MM-JJ est un défaut de la source ; le test « version compris » vérifie le refus et l'absence de la valeur dans l'erreur ; le titre « Ki&La » vérifie `&` | à relire |
| Liste des quatre documents pour le site | registre commun ; liste locale | liste locale dans `siteHtml.ts` (`Record<LegalPageId, LegalDocument>`) | Aucun registre commun avant le 095 ; un doublon éventuel avec le 095 se fusionne à l'intégration | à relire |
| Ordre des balises de tête | CSP d'abord (comme le rapport) ; jeu de caractères d'abord | `<meta charset>` d'abord, puis la CSP | Le jeu de caractères doit figurer dans les premiers octets de la page ; la CSP reste avant tout contenu | à relire |
| Mise en page | — | fond Papier, texte Texte, `h1` Encre, date en Texte secondaire, `h2` souligné de Marge (2 px), largeur 640 px (`largeurContenuMax`), marges de 16 px | Couleurs et largeur tirées des jetons. Le `h2` **ne suit pas exactement** le titre de section de la charte (capitales, 13 pt, soulignement de 2,5 pt) : il reste en casse normale, plus grand, pour une page de lecture longue ; le porteur garde ce rendu | décidée par le porteur le 2026-12-04 |
| CSP | celle du rapport ; renforcée | `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'` | Aucune base ni formulaire possibles en plus du blocage de toute ressource | décidée par le porteur le 2026-12-04 |
| Liens | liens entre les pages légales ; aucun lien | aucun lien, même entre les pages légales : ni `<a`, ni `href=` (refusés par `checkLegalPage`) | Réponse du porteur au plan (point 6) ; chaque page reste autonome | décidée par le porteur le 2026-12-04 |
| Police | Plex embarquée ; police système | `system-ui, sans-serif`, sans `@font-face` : la police système, exception déjà admise pour le PDF (CHARTE l.66), est étendue au site | Aucune police chargée (ABS-01, CSP) ; réponse du porteur au plan (point 6) | décidée par le porteur le 2026-12-04 |
| Vérification avant écriture | contrôle après écriture ; avant | `sitePages()` et `writeSite` passent chaque page par `checkLegalPage` (en-tête exact, CSP comprise, un seul `</head>`, motifs interdits) ; une seule page refusée, et rien n'est écrit | Revue de sécurité : `site/` n'est jamais touché par une page non sûre | à relire |
| Variable du mode écriture | `SITE_WRITE=1` ; nom propre au projet, valeur improbable | `KILA_SITE_WRITE=ecrire-site` ; `siteEnv` (pure, testée) la retire toujours pour `--check` | Revue de sécurité : une variable générique déjà exportée ne doit pas faire écrire | à relire |
| Fins de ligne | comparaison stricte ; `\r\n` ramené à `\n` | ramené à `\n` dans `siteDiff`, `.gitattributes` inchangé | Un dépôt extrait sous Windows ne doit pas faire échouer le contrôle | à relire |
| Argument inconnu de `site.mjs` | ignoré ; refusé | refusé, code 2, rien n'est lancé | Une faute de frappe sur `--check` ne doit pas écrire les pages | à relire |

## Questions pour le porteur

## À reporter

- Fiche 114 : la section 1.1.x de la politique (reprise de `presence`) va au 114, pas au 096 (réponse du porteur du 2026-12-04, point 7) ; après le 114, régénérer `site/` (`node scripts/site.mjs`) dans le même ticket.
- CHANGELOG (Ajouté) : « Version en ligne des pages légales, générée depuis le même texte que l'appli, à téléverser sur le site de l'éditeur (096). »
- Architecture : `site/` (quatre `index.html` autonomes) généré par `node scripts/site.mjs`, qui lance le test Jest `src/config/legal/siteHtml.test.ts` (rendu `renderLegalPage` de `siteHtml.ts`, gabarit balisé `html` de SEC-08 ; lecture et écriture des fichiers dans `src/__fixtures__/siteFiles.ts`) ; `--check`, et chaque `npx jest`, échouent si un fichier manque, diffère ou est en trop ; téléversé à la main chez OVH ; aucun workflow de publication.
- SECURITE : SEC-08 étendue au site généré : gabarit balisé `html`, CSP `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'`, CSP en tête de `<head>` (début d'en-tête exact), couleurs `#RRGGBB` et largeur entière vérifiées, pages vérifiées par `checkLegalPage` avant toute écriture de `site/`, aucun `<a`, `<script`, `<link`, `<img`, `<base`, `<form`, `<iframe`, `@import`, `url(`, `@font-face`, `http://`, `src=` ni `href=` (vérification : `src/config/legal/siteHtml.test.ts`, « SEC-08 … », « ABS-01 … »).
- 104 : relire l'échappement du site généré ; plus de `pages.yml` dans le périmètre de l'audit.

## Actions du porteur hors du dépôt

Téléversement en deux temps (réponse du porteur du 2026-12-04) :

- **Dès la fusion du 095** dans le groupe : téléverser chez OVH `site/legal-notice/` et `site/family-notice/`, sans toucher à la vitrine ; ouvrir chaque adresse en https sur le téléphone et la comparer à l'écran de l'appli.
- **Le jour de la mise en production de la 2.0.0, après le 114** (reprise de `presence`, ABS-08) : téléverser `site/privacy-policy/` et `site/terms-of-use/`, régénérés (`node scripts/site.mjs`). D'ici là, les pages de `presence` (dépôt `jitavision-presence-app`) restent en ligne à ces adresses.
- Refaire le téléversement de la page concernée après chaque changement de texte (`node scripts/site.mjs --check` le signale).
- Vérifier dans la Play Console que l'URL de la politique est `https://kila.jitavision.com/privacy-policy/`.

## Résultats

- Tests vus en échec avant le code (module `siteHtml` absent), puis le seul test « site/ est identique au rendu » en échec avant la génération ; 34 tests verts ensuite.
- Corrections de la revue (2026-12-04) : 18 tests nouveaux vus en échec avant la correction (stubs `checkLegalPage` vide et largeur non vérifiée), puis 39 tests verts.
- `node scripts/site.mjs --check` : vert ; échoue (code 1) après la modification d'une page de `site/` et après celle d'un titre de `legalNotice.ts` sans régénération (vérifié à la main, modification annulée).
- `./scripts/test.sh` vert (251 suites, 4990 tests).
- Non vérifié : rendu des pages dans un navigateur de téléphone (Android, iOS) ; CSP appliquée par un vrai navigateur ; téléversement chez OVH et https (porteur).
