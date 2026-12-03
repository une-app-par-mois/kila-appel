# 096 — Site des pages légales, généré et publié par GitHub Pages

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (nouveau workflow dans `.github/workflows/`, accord du porteur du 2026-12-03 ; texte légal publié) · Trivial : non

Dépend de : 094 (textes et `site.ts`) · Lot : J6-2 · Fichiers touchés : `scripts/site.mjs`, `scripts/site.test.mjs` (ou test Jest), `site/index.html`, `site/confidentialite.html`, `site/conditions.html`, `site/mentions-legales.html`, `site/familles.html`, `site/CNAME`, `.github/workflows/pages.yml`, cette fiche — 10 fichiers (styles écrits dans chaque page par le générateur, pas de feuille à part).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q5 (c) : nom de domaine propre servi par GitHub Pages ; un workflow publie `site/` depuis `main` avec un CNAME ; le porteur accepte de toucher `.github/workflows/` pour ce workflow.

## Contexte

Les stores exigent une politique de confidentialité en ligne, en https, identique à celle de l'appli (CONFORMITE § 3, § 4, EX-40). La source est `src/config/legal/` (094).

## À lire

- `docs/CONFORMITE.md` — § 3, § 8
- `docs/SECURITE.md` — SEC-04 (actions épinglées), SEC-13
- `scripts/licences.js` (modèle d'un fichier généré avec `--check`)
- `.github/workflows/ci.yml` (épinglage des actions par empreinte)

## Ce qui change

- `scripts/site.mjs` écrit `site/` depuis la source unique ; `--check` échoue si `site/` n'est plus à jour. Chaque valeur échappée ; aucune ressource externe (polices système, aucun script, aucun CDN), une CSP `default-src 'none'; style-src 'unsafe-inline'` en tête (feuille de style fixe, écrite par le générateur, sans donnée).
- Les mentions légales de la version en ligne nomment l'hébergeur des pages (GitHub Pages) et le compte GitHub du dépôt.
- `site/CNAME` : nom de domaine **fourni par le porteur au ticket 094** (`site.ts`), jamais écrit en exemple.
- `pages.yml` : sur `push` vers `main` (chemin `site/**`) et à la demande ; `--check` puis publication par les actions officielles `actions/upload-pages-artifact` et `actions/deploy-pages`, épinglées par empreinte ; permissions minimales (`pages: write`, `id-token: write`, `contents: read`).

## Critères d'acceptation

- [ ] `node scripts/site.mjs --check` vert ; il échoue après un changement d'un texte de la source sans régénération (EX-40 : même texte).
- [ ] Aucun `<script`, `http://`, police ou ressource distante dans `site/` (hors le lien de l'hébergeur en texte).
- [ ] Workflow : actions épinglées par empreinte complète, permissions minimales, aucun secret.
- [ ] `site/CNAME` contient le domaine de `site.ts`, et rien d'autre.

## Tests attendus

- Test du générateur, vu en échec d'abord : un titre `<script>` fictif est échappé ; chaque document a sa page ; `--check` détecte un écart.
- `./scripts/test.sh` vert ; le workflow ne tourne qu'après la fusion dans `main` (mode par jalon) : vérification par le porteur de l'adresse en https après la PR du jalon.

## Hors périmètre

- Réglages DNS et réglages de Pages (porteur). Écrans de l'appli (095).

## Questions prévues

- Nom de domaine : fourni par le porteur au 094 ; s'il manque au lancement du lot J6-2, ce ticket attend.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Version en ligne des pages légales, générée depuis le même texte que l'appli (096). »
- Architecture : `site/` généré par `scripts/site.mjs`, publié par `pages.yml`.
- SECURITE : SEC-04, workflow `pages.yml` ajouté à la liste des workflows épinglés.

## Actions du porteur hors du dépôt

- Réserver le nom de domaine (dépense déjà acceptée au Q5), poser les enregistrements DNS que demande GitHub Pages.
- Dans les réglages du dépôt : Pages, source « GitHub Actions », domaine personnalisé, « Enforce HTTPS » ; vérifier le domaine pour l'organisation si GitHub le propose.
- Après la fusion dans `main` : ouvrir l'adresse en https et comparer avec l'appli ; noter l'URL de la politique dans la Console Play.

## Résultats
