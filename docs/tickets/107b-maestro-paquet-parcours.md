# 107b — Tests de bout en bout (2/3) : 6 parcours au nouveau paquet

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : oui (remplacement mécanique)

Dépend de : 106 · Lot : J6-4 · Fichiers touchés : `.maestro/sauvegarde-restauration.yaml`, `.maestro/seance-annulee.yaml`, `.maestro/seance-preparee.yaml`, `.maestro/stage-plusieurs-groupes.yaml`, `.maestro/statistiques.yaml`, `.maestro/volume-nf08.yaml`, cette fiche — 7 fichiers.

Exigences : aucune nouvelle (tests existants gardés tels quels).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5).

## But et contexte

Après le 106, chaque parcours doit viser `com.jitavision.presence`. Remplacement de l'`appId` seulement.

## À lire

- `docs/tickets/106-paquet-presence.md`, `docs/tickets/107a-e2e-paquet-garde.md`

## Ce qui change

- `appId: com.jitavision.presence` dans les 6 parcours. Rien d'autre.

## Critères d'acceptation

- [ ] `git diff` ne montre que la ligne `appId` de chaque fichier.
- [ ] Les 6 parcours passent sur l'émulateur à 411x914 avec l'APK construit après le 106 (en tenant compte des limites de calendrier de `ETAT.md`).

## Tests attendus

- Les 6 parcours joués sur l'émulateur (pas de test Jest : fichiers de test eux-mêmes).

## Hors périmètre

- `scripts/e2e.sh` et sa garde (107a) ; sous-parcours (107c).

## Questions prévues

- Aucune.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : ligne commune avec le 107a.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats
