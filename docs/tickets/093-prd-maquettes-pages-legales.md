# 093 — PRD EX-43 et maquettes des pages légales

Statut : à faire · Jalon : 6 · Zone sensible : non (document validé : PRD et maquette relus et validés par le porteur avant le 095) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `docs/PRD.md` (EX-43, EX-40 précisée), `scripts/maquettes.mjs`, `design/maquettes/index.html` (régénéré), cette fiche — 4 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03), sur les réponses du porteur Q1 à Q3.

## Contexte

Le porteur a décidé le 2026-12-03 une ligne « Mentions légales » de plus dans Paramètres et une exigence EX-43 à écrire au PRD (note du `docs/PLAN.md`). La maquette n'a que trois lignes dans « À propos » (Confidentialité, Conditions d'utilisation, Licences), et les deux premières ouvrent le même écran. Réponse du porteur à Q3 (b) : chaque page légale porte sa date de version et un **lien cliquable** vers sa version en ligne, qui ouvre le navigateur du téléphone (décision datée du porteur du 2026-12-03 au titre d'ABS-01 : l'appli n'émet aucune requête, INTERNET reste absente).

## À lire

- `docs/PRD.md` — EX-40 à EX-42, § 8 « Écarts relevés »
- `docs/CONFORMITE.md` — § 1, § 2, § 5 (DSA), § 8
- `design/maquettes/index.html` — écrans `parametres`, `confidentialite`, `licences` ; `design/CHARTE.md`
- `docs/tickets/079-maquettes-jalon-5b.md` (même démarche)

## Ce qui change

- PRD : **EX-43 « Consulter les mentions légales »** : accessible depuis Paramètres, hors ligne ; éditeur (entreprise individuelle, nom, adresse), contact (adresse électronique propre à l'appli, téléphone professionnel), directeur de la publication ; « l'appli n'héberge aucune donnée : tout reste sur l'appareil » ; la version en ligne nomme son hébergeur (GitHub Pages). Aucune valeur réelle dans le PRD : les valeurs sont fournies par le porteur au ticket 094.
- PRD : EX-40, EX-41, EX-43 précisées : date de version affichée, lien vers la version en ligne qui ouvre le navigateur du système (décision du porteur du 2026-12-03, ABS-01) ; ligne au § 8 et aux décisions du porteur.
- Maquette : « À propos » à quatre lignes (Confidentialité, Conditions d'utilisation, Mentions légales, Licences), chacune vers son écran ; gabarit de page légale (titre, « Version du JJ/MM/AAAA », texte long à titres de section, lien « Lire la version en ligne » en bas) ; écran Mentions légales avec des valeurs fictives évidentes (« [Nom de l'éditeur] », « [adresse fournie au 094] »).

## Critères d'acceptation

- [ ] EX-43 écrite au PRD, révision notée, sans aucune donnée réelle du porteur.
- [ ] Maquette régénérée par `scripts/maquettes.mjs` : quatre lignes dans « À propos », trois écrans légaux distincts, lien vers la version en ligne visible et nommé (NF-06 : cible de 48 dp, libellé lu explicite « s'ouvre dans le navigateur »).
- [ ] Le porteur valide le PRD et la maquette **avant** le début du 095.

## Tests attendus

- `node scripts/maquettes.mjs` puis comparaison : le HTML commis est celui généré.
- `./scripts/test.sh` vert (aucun code de l'appli touché).
- Coup d'œil du porteur à la maquette dans un navigateur.

## Hors périmètre

- Les textes eux-mêmes (094), les écrans (095), le site (096).

## Questions prévues

Réponses du porteur du 2026-12-03 : Q1 (c) entreprise individuelle, adresse du domicile publiée, en connaissance de cause ; Q2 (a) adresse électronique ou alias propre à l'appli et téléphone professionnel ; Q3 (b) quatre lignes, lien cliquable vers la version en ligne.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (documents).
- Architecture : rien.

## Actions du porteur hors du dépôt

- Valider le PRD et la maquette (relecture dans un navigateur).

## Résultats
