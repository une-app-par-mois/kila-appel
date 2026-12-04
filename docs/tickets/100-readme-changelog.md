# 100 — README et CHANGELOG de la version 1.0.0

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : non

Dépend de : 099 (§ Installer et vérification) · Lot : J6-5b (avec le 110b ; décidé à l’intégration du lot J6-4) · Fichiers touchés : `README.md`, `CHANGELOG.md`, cette fiche — 3 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q8 (a).

## Contexte

Le README garde des parties du modèle (titre « [Nom de l'app] », tableau « Vos données » vide). `CHECKLIST-RELEASE.md` demande un README avec installation, vérification SHA-256, utilisation, données et vie privée, et la version dans le CHANGELOG. Q8 (a) : pas d'APK dans la release, installation par Google Play.

## À lire

- `README.md`, `CHANGELOG.md`, `CHECKLIST-RELEASE.md`
- `docs/CADRAGE.md` — « Données manipulées » ; `docs/CONFORMITE.md` ; textes du 094

## Ce qui change

- README : nom Ki&La (appel), à quoi elle sert, installation depuis Google Play, vérification de l'AAB de la release (SHA-256, attestation `gh attestation verify`), utilisation, tableau « Vos données » rempli (cohérent avec la politique du 094), permissions (déjà justifiées), lien vers la version en ligne des pages légales (adresse lue dans `site.ts`, pas recopiée à la main si possible ; sinon recopiée et vérifiée par un test).
- CHANGELOG : section `1.0.0` datée au moment du tag, reprenant les entrées « Non publié ».

## Critères d'acceptation

- [ ] Plus aucun texte du modèle (« [ ] », « [Nom de l'app] ») dans le README.
- [ ] Le tableau « Vos données » cite les mêmes données que la politique (094).
- [ ] La section 1.0.0 du CHANGELOG existe ; la date est posée à l'intégration du tag.

## Tests attendus

- `grep` des marques du modèle : aucune.
- `./scripts/test.sh` vert.

## Hors périmètre

- Fiche Play (101), README de l'organisation (porteur).

## Questions prévues

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : la section 1.0.0 est le ticket lui-même.
- Architecture : rien.

## Actions du porteur hors du dépôt

- Relire le README.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Lot J6-6 (au lieu de J6-3) ; « version 1.0.0 » devient **2.0.0** ; installation par la mise à jour de la fiche Play existante de `com.jitavision.presence` (105).
