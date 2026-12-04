# 096 — Pages légales en ligne : `site/` généré par le dépôt, téléversé chez OVH

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (texte légal publié, EX-40 ; échappement du HTML, SEC-08 ; ABS-01 pour les pages elles-mêmes) · Trivial : non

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

- `siteHtml.ts` : fonction pure `renderLegalPage(doc: LegalDocument): string`. **Chaque champ** du document (titre, date de version, titres de section, paragraphes, éléments de liste) passe par `escapeHtml` de `src/domain/safeHtml.ts` ; aucune autre fonction d'échappement, aucun HTML venu de la source (le type `LegalDocument` est du texte brut). En tête : `<meta charset="utf-8">`, `lang="fr"`, viewport, CSP en `<meta http-equiv>` `default-src 'none'; style-src 'unsafe-inline'`, titre de la page, date de version affichée comme dans l'appli.
- `scripts/site.mjs` : écrit `site/<chemin>/index.html` pour les quatre pages ; `--check` échoue (code 1) si un fichier manque, diffère, ou si un fichier en trop est présent sous `site/`. Le rendu vient de `siteHtml.ts` : le moyen de charger ce module TypeScript **sans dépendance nouvelle** est tranché au plan (voir « Questions prévues »).
- `site/` : les quatre pages générées, commises (le porteur téléverse exactement ce qui est dans le dépôt).

## Critères d'acceptation

- [ ] `node scripts/site.mjs --check` vert ; il échoue après la modification d'un texte de la source sans régénération (EX-40 : même texte que l'appli).
- [ ] Les quatre dossiers `privacy-policy`, `terms-of-use`, `legal-notice`, `family-notice` existent sous `site/`, chacun avec un seul `index.html` ; aucun `site/index.html`, aucun `CNAME`, aucun `.github/workflows/pages.yml`.
- [ ] Aucun `<script`, `<link`, `<img`, `@import`, `url(`, `http://`, police ou ressource distante dans `site/` ; un `https://` n'apparaît que dans le texte (adresse de l'éditeur ou de l'hébergeur), jamais dans un attribut `src` ou `href` de ressource.
- [ ] Chaque champ passe par `escapeHtml` : un titre, un paragraphe et un élément de liste fictifs contenant `<script>alert(1)</script>` et `&` ressortent en `&lt;script&gt;…` et `&amp;` (SEC-08).
- [ ] La page `/legal-notice/` nomme OVH comme hébergeur de la version en ligne (déjà dans `legalNotice.ts`, 094) ; aucune mention de GitHub Pages.
- [ ] Pages lisibles sur un téléphone (viewport, largeur fluide), en clair et en sombre (`prefers-color-scheme`), sans dépendre de la vitrine.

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Version en ligne des pages légales, générée depuis le même texte que l'appli, à téléverser sur le site de l'éditeur (096). »
- Architecture : `site/` généré par `scripts/site.mjs` depuis `src/config/legal/` (rendu `siteHtml.ts`, `escapeHtml` de SEC-08), téléversé à la main chez OVH ; aucun workflow de publication.
- SECURITE : SEC-08 étendue au site généré (vérification : `siteHtml.test.ts`).
- 104 : relire l'échappement du site généré ; plus de `pages.yml` dans le périmètre de l'audit.

## Actions du porteur hors du dépôt

- **Seulement après la fusion du 095** dans le groupe (les écrans de l'appli pointent vers ces adresses) : téléverser chez OVH les quatre dossiers de `site/`, sans toucher à la vitrine ; ouvrir chaque adresse en https sur le téléphone et la comparer à l'écran de l'appli.
- Refaire le téléversement après chaque changement de texte, en particulier après le 114 (reprise de `presence`, ABS-08), au plus tard le jour de la mise en production de la 2.0.0.
- D'ici là, le `site/` déjà corrigé du dépôt `jitavision-presence-app` reste en ligne (décision du porteur du 2026-12-04).
- Vérifier dans la Play Console que l'URL de la politique est `https://kila.jitavision.com/privacy-policy/`.

## Résultats
