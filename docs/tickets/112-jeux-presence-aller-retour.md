# 112 — Jeux de bases `presence` fictives et aller-retour complet

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (données de test de la reprise, sauvegarde, Tout effacer, restauration) · Trivial : non

Dépend de : 111 à 111g · Lot : J6-7 · Fichiers touchés : `src/data/legacy/fixtures/presenceSmall.ts`, `src/data/legacy/fixtures/presenceEdgeCases.ts`, `src/data/legacy/fixtures/presenceVolume.ts`, `src/data/legacy/fixtures/presenceUnreadable.ts`, `src/data/legacy/presenceRoundTrip.test.ts`, `src/data/legacy/presenceStats.test.ts`, `src/data/legacy/presenceVolume.test.ts`, cette fiche — 8 fichiers.

Exigences : EX-44, EX-20, EX-23 ; RM-01, RM-02 ; NF-08 ; critère du cadrage « sauvegarde → effacement → restauration identique ». Données **fictives** seulement.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5).

## But et contexte

Prouver, sur des jeux variés et **fictifs**, que la reprise ne perd rien de ce qui est gardé, que les statistiques ne bougent pas, et que la base reprise suit tout le cycle de kila.

## À lire

- 108 (`presenceFixture.ts`), 109, 110, 111, 111b
- `src/__fixtures__/` (jeux fictifs existants, tickets 043c et suivants), tests NF-08 existants (`*Volume.test.ts`)

## Ce qui change

Jeux, construits par code sur `presenceFixture.ts` (aucun fichier binaire commis) :

- **vide** (version 8, aucune ligne) ;
- **petit club** (une saison, 3 groupes, 20 membres, créneaux récurrents, séances de chaque état, présences de chaque statut, contacts d'urgence) ;
- **cas limites** : séance sans groupe, créneau supprimé (`creneau_id` NULL), créneau ponctuel sur plusieurs dates, membre et groupe archivés, alerte traitée, contact « À préciser », valeurs hors SEC-06 et RM-04 corrigeables, inscription terminée avant son début, nom de 101 caractères (refus) ;
- **volume** : 3 saisons, 300 membres, une saison complète de séances (NF-08) ;
- **illisibles** : octets aléatoires, fichier tronqué, version 9.

Aller-retour (`presenceRoundTrip.test.ts`) : reprise (110) → export de sauvegarde kila → Tout effacer (111b) → restauration → mêmes lignes qu'après la reprise.

## Critères d'acceptation

- [ ] Chaque jeu valide passe la reprise ; chaque jeu illisible donne l'état d'échec, ancienne base intacte.
- [ ] Taux de présence par membre et par groupe identiques avant (calculés sur le jeu `presence`) et après (RM-01), sur le petit club et le volume.
- [ ] Aller-retour : mêmes lignes, table par table.
- [ ] Volume : durée de la reprise mesurée et notée ; seuil fixé selon NF-08 (seuil plus large en CI, comme au 068, décision du porteur du 2026-12-02).
- [ ] Aucune donnée réelle : noms visiblement inventés, aucune base venue d'un appareil.

## Tests attendus (test d'abord)

- Les trois fichiers de test, vus en échec d'abord sur les jeux avant le branchement complet. `./scripts/test.sh` vert.

## Hors périmètre

- Mise à jour réelle d'un APK (113).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-7.
- Seuil NF-08 de la reprise : décision automatique d'après la mesure, à relire.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Jeux fictifs de l'ancienne version et aller-retour complet de la reprise (112). »

## Actions du porteur hors du dépôt

- Valider le plan.

## Résultats

## Reports du lot J6-4 (intégration du 2026-12-04)

- **109** : taux RM-01 par membre et par groupe, avant et après ; durée sur 3 saisons et 300 membres (NF-08).
