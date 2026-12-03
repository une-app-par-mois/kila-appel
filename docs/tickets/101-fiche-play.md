# 101 — Fiche Google Play dans le dépôt : textes, notes de revue, captures, visuel

Statut : à faire · Jalon : 6 · Zone sensible : non (aucune donnée réelle : chaque capture vérifiée) · Trivial : non

Dépend de : 095 (pages légales dans les captures) · Lot : J6-3 · Fichiers touchés : `store/android/fr-FR/title.txt`, `short-description.txt`, `full-description.txt`, `review-notes.txt`, `.maestro/captures-store.yaml`, `scripts/captures-store.sh`, `store/android/feature-graphic.svg` (source du visuel 1024x500, exporté en PNG), `store/android/README.md` (liste des fichiers et tailles exigées), cette fiche — 9 fichiers (captures PNG générées, rangées dans `store/android/captures/`, hors du compte).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q10 (a).

## Contexte

La Console demande titre, descriptions, icône 512, visuel 1024x500, captures téléphone et tablette, et des instructions pour la revue. Q10 (a) : aucune fonction ajoutée ; notes de revue qui décrivent les étapes ; captures faites par Maestro sur l'émulateur avec des données fictives ; visuel dessiné par le designer ; textes en français seulement. Public 16 ans et plus : rien qui attire les enfants (CONFORMITE § 3).

## À lire

- `docs/CONFORMITE.md` — § 3 (public cible, Familles), § 8 (jeu de données fictif)
- `design/CHARTE.md`, icône du 082 (`assets/`)
- `src/__fixtures__/` (jeux fictifs), `.maestro/config.yaml`, `scripts/e2e.sh`

## Ce qui change

- Textes : titre (30 caractères au plus), description courte (80), description longue (4 000) : 100 % hors ligne, aucun compte, aucune donnée collectée, sauvegarde en clair dite sans détour (ABS-06).
- Notes de revue : aucun compte ; étapes Bienvenue → groupe → membres → appel ; l'appli n'a pas accès à Internet (normal).
- Parcours Maestro des captures sur l'émulateur à 411x914 (taille de référence, `ETAT.md`) et en tablette, données fictives seulement ; émulateur remis à 411x914 après.
- Visuel 1024x500 et icône 512x512 exportés depuis les sources de `design/` et `assets/`.

## Critères d'acceptation

- [ ] Longueurs des textes dans les limites (vérifiées par le script).
- [ ] Chaque capture ne montre que des noms des jeux fictifs ; aucune donnée réelle (règle « Données » de `CLAUDE.md`).
- [ ] Au moins 4 captures téléphone et 2 tablette ; tailles conformes à la Console (relues le jour du ticket dans l'aide Play).
- [ ] Textes et visuels validés par le porteur.

## Tests attendus

- Script : longueurs des textes ; dimensions des PNG.
- Relecture à la main de chaque capture (liste dans « Résultats »).

## Hors périmètre

- Saisie dans la Console, formulaires (porteur). Démo vidéo (après la production).

## Questions prévues

- Tailles exactes des captures et du visuel : relues dans l'aide de la Console au moment du ticket (non vérifiées au découpage).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (hors appli).
- Architecture : `store/android/`.

## Actions du porteur hors du dépôt

- Valider textes et visuels ; les saisir dans la Console ; coller les notes de revue dans « Accès à l'appli ».

## Résultats
