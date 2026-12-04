# 107b — Tests de bout en bout (2/3) : 6 parcours et `pages-legales` au nouveau paquet

Statut : fusionné dans le groupe (PR #264) · Jalon : 6 · Zone sensible : non · Trivial : oui (remplacement mécanique)

Dépend de : 106 · Lot : J6-4 · Fichiers touchés : `.maestro/sauvegarde-restauration.yaml`, `.maestro/seance-annulee.yaml`, `.maestro/seance-preparee.yaml`, `.maestro/stage-plusieurs-groupes.yaml`, `.maestro/statistiques.yaml`, `.maestro/volume-nf08.yaml`, `.maestro/pages-legales.yaml` (ajouté, décision du lot J6-4), cette fiche — 8 fichiers.

Exigences : aucune nouvelle (tests existants gardés tels quels).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5).

## But et contexte

Après le 106, chaque parcours doit viser `com.jitavision.presence`. Remplacement de l'`appId` seulement.

## À lire

- `docs/tickets/106-paquet-presence.md`, `docs/tickets/107a-e2e-paquet-garde.md`

## Ce qui change

- `appId: com.jitavision.presence` dans les 6 parcours et `pages-legales.yaml`. Rien d’autre.

## Critères d'acceptation

- [ ] `git diff` ne montre que la ligne `appId` de chaque fichier.
- [ ] Les 6 parcours et `pages-legales.yaml` passent sur l'émulateur à 411x914 avec l'APK construit après le 106 (en tenant compte des limites de calendrier de `ETAT.md`). Joué par une seule campagne à l'intégration, après la fusion des 107a, 107b et 107c (décision du porteur du 2026-12-04).

## Tests attendus

- Les 6 parcours et `pages-legales.yaml` joués sur l'émulateur, dans la campagne unique de l'intégration après la fusion des 107a, 107b et 107c (pas de test Jest : fichiers de test eux-mêmes).

## Hors périmètre

- `scripts/e2e.sh` et sa garde (107a) ; sous-parcours (107c).

## Questions prévues

- Aucune.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| `.maestro/pages-legales.yaml` porte encore `com.jitavision.kila` et n'est couvert par aucune fiche (107a, 107b, 107c), alors que le critère du 107c exige un `git grep` vide | A. l'ajouter au 107b ; B. ouvrir un ticket à part ; C. le laisser | A | Même remplacement mécanique d'une ligne, même nature que les 6 parcours ; sans lui le critère du 107c échoue | à relire |
| Quand jouer les critères Maestro du 107b et du 107c | A. une seule campagne à l'intégration, après la fusion du 107c ; B. une campagne par ticket | A | Décision du porteur du 2026-12-04 : aucune commande `adb` ni `maestro` dans les agents de code | décision du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG : ligne commune avec le 107a (y compris `pages-legales.yaml`).
- Architecture : rien.
- Intégration : campagne Maestro unique après la fusion des 107a, 107b et 107c (6 parcours du 107b, `pages-legales.yaml`, parcours appelant chaque sous-parcours du 107c).

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

- 7 fichiers `.maestro/` : seule la ligne `appId` change (`git diff -U0` vérifié : 7 insertions, 7 suppressions, une par fichier).
- `./scripts/test.sh` vert.
- Non vérifié : aucun parcours joué (pas d'`adb`, pas de `maestro`, sur consigne) ; la campagne est faite à l'intégration.
