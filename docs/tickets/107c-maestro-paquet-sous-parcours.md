# 107c — Tests de bout en bout (3/3) : 6 sous-parcours au nouveau paquet

Statut : fusionné dans le groupe (PR #265) · Jalon : 6 · Zone sensible : non · Trivial : oui (remplacement mécanique)

Dépend de : 106 · Lot : J6-4 · Fichiers touchés : `.maestro/sous-parcours/feuille-partage.yaml`, `.maestro/sous-parcours/groupe-20-membres.yaml`, `.maestro/sous-parcours/nouvel-appel.yaml`, `.maestro/sous-parcours/relance-ouvrir.yaml`, `.maestro/sous-parcours/restaurer.yaml`, `.maestro/sous-parcours/selecteur-telechargements.yaml`, cette fiche — 7 fichiers.

Exigences : aucune nouvelle.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5).

## But et contexte

Les sous-parcours appelés par les parcours portent aussi un `appId`. Remplacement mécanique, comme au 107b.

## À lire

- `docs/tickets/107b-maestro-paquet-parcours.md`

## Ce qui change

- `appId: com.jitavision.presence` dans les 6 sous-parcours. Rien d'autre.

## Critères d'acceptation

- [ ] `git diff` ne montre que la ligne `appId` de chaque fichier.
- [ ] Après la fusion des 107a, 107b et 107c : `git grep -n "com.jitavision.kila" -- .maestro scripts/e2e.sh` ne trouve rien.
- [ ] Au moins un parcours qui appelle chaque sous-parcours passe sur l'émulateur avec l'APK construit après le 106. Joué par une seule campagne à l'intégration, après la fusion du 107c (décision du porteur du 2026-12-04).

## Tests attendus

- Parcours appelants joués sur l'émulateur, dans la campagne unique de l'intégration après la fusion du 107c. La campagne complète est jouée au 113 puis au 103.

## Hors périmètre

- Parcours principaux (107a, 107b).

## Questions prévues

- Aucune.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Quand jouer les critères Maestro du 107b et du 107c | A. une seule campagne à l'intégration, après la fusion du 107c ; B. une campagne par ticket | A | Décision du porteur du 2026-12-04 : aucune commande `adb` ni `maestro` dans les agents de code | décision du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG : ligne commune avec le 107a.
- Architecture : rien.
- Intégration : après les fusions des 107a, 107b et 107c, `git grep com.jitavision.kila -- .maestro scripts/e2e.sh` doit être vide (`pages-legales.yaml` est porté par le 107b). À vérifier à l'intégration.
- Intégration : campagne Maestro unique après la fusion du 107c, avec au moins un parcours appelant chaque sous-parcours.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

- 6 fichiers `.maestro/sous-parcours/` : seule la ligne `appId` change (`git diff -U0` vérifié : 6 insertions, 6 suppressions, une par fichier).
- `./scripts/test.sh` vert.
- Non vérifié : aucun parcours joué (pas d'`adb`, pas de `maestro`, sur consigne) ; le `git grep` vide dépend des fusions des 107a et 107b.
