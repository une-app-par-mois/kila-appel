# 043d — Trace des groupes d'une séance : règle stricte à la restauration

Statut : à faire · Jalon : 3 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10 ; calcul affiché, RM-03) · Trivial : non

Dépend de : **043c** (les jeux fictifs écrivent `group_count`) et **044c** (passe après lui : tous deux modifient `src/data/backupRows.ts`) · Fichiers touchés : `src/data/backupRows.ts` (règle `sessions`), `src/data/backupRows.test.ts` (test « SEC-10 RM-03 accepte un nombre figé inconnu (NULL) ou supérieur », vers la l. 207, réécrit), un test du recontrôle à la restauration (nouveau fichier), `src/data/statsSql.ts` (commentaire de la limite définitive), `src/data/statsRepo.test.ts` (renommage du test « RM-03 limite »), plus les tests qui insèrent des séances à la main sans `group_count` (à recompter à la pré-analyse) — environ 5 à 8 fichiers

Créé le 2026-11-28 à la séance de lancement du lot J3-6 (décision du porteur du 2026-11-28) : reprend la règle stricte de l'ancienne fiche 043c. Lot suivant.

## Contexte

À la restauration, le 043 n'a refusé que le cas « `group_count` inférieur au nombre de groupes » : une séance qui a des groupes peut encore arriver avec `group_count` NULL, et suit alors l'ancienne règle de RM-03 (limite provisoire de SEC-10). Le 043c fait écrire la colonne à tous les jeux fictifs ; ce ticket ferme la limite.

## À lire

- Fiches 043, 043b, 043c ; `docs/SECURITE.md` : SEC-05, SEC-10 (limite provisoire de NULL) ; `docs/ARCHITECTURE.md` §4.2, §4.3
- `src/data/backupRows.ts` (règle `sessions`), `src/data/backup.ts` (recontrôle de la copie attachée), `src/data/statsSql.ts` (`groupCount`, `countsFor`)

## Ce qui change

- `src/data/backupRows.ts`, règle `sessions` : **règle stricte** `n === null ? group_rows === 0 : n >= group_rows` (avec les contrôles existants : entier sûr, 1 ou plus). Une séance qui a des groupes et un `group_count` NULL est refusée par `INVALID_DATA` (sauvegarde refusée en entier, sans dire quelle ligne).
- `src/data/backupRows.test.ts` : le test qui accepte NULL (vers la l. 207) est réécrit : NULL refusé si la séance a des groupes, accepté si elle n'en a aucun ; « supérieur » reste accepté.
- Recontrôle de la restauration (copie attachée) : testé dans un **nouveau fichier**.
- `src/data/statsSql.ts` : le commentaire « Limite provisoire jusqu'au 043c » est remplacé par la limite définitive (ci-dessous).
- `src/data/statsRepo.test.ts` : le test « RM-03 limite : `group_count` NULL… » est renommé (il décrit désormais une base d'avant la migration 2 qui ne peut plus être restaurée telle quelle).

## Critères d'acceptation

- [ ] SEC-10 : une sauvegarde dont une séance a des groupes et `group_count` NULL est refusée en entier (`INVALID_DATA`), à la vérification et au recontrôle de la restauration ; une séance sans aucun groupe et `group_count` NULL est acceptée ; les refus existants (inférieur, 0, au-delà de `MAX_SAFE_INTEGER`) restent.
- [ ] SEC-10 : une sauvegarde de la version 1 reste migrée à la vérification puis restaurée sans perte (le remplissage de la migration 2 respecte la règle stricte).
- [ ] Les jeux fictifs du 043c passent la règle stricte (test de cohérence du 043c vert sans changement).
- [ ] SEC-05 : requêtes paramétrées ; ABS-04 : aucun nom dans un refus ni dans le journal.

## Tests attendus

- `src/data/backupRows.test.ts` (« SEC-10 group_count NULL avec des groupes refusé », séance sans groupe acceptée) ; nouveau test du recontrôle ; `src/data/statsRepo.test.ts` (renommage).

## Limite définitive (à écrire dans SEC-10 et l'architecture à l'intégration)

- Une séance dont un groupe a été supprimé **avant la migration 2** a reçu, à la migration, le nombre de groupes relevé après la suppression : la trace du groupe supprimé est perdue, et RM-03 peut encore y attribuer au groupe restant les présences d'un membre du groupe supprimé. Aucune donnée ne permet de la reconstituer ; l'appli n'est pas publiée, seules les bases de recette sont concernées.

## Hors périmètre

- Jeux fictifs, `alertsRepo`, `e2eBackup` (043c) ; changer la colonne, la migration 2 ou `sessionsRepo.record` (043) ; changer `countsFor` (043b).
- Reconstituer la trace des séances antérieures à la migration 2.

## Questions prévues

- **Réservée (zone sensible, SEC-10)** : plan à valider à la séance de lancement de son lot ; relecture du porteur avant la fusion dans le groupe.

Reporté du lot J3-6 (2026-11-28, fiche 043c, PR #120) :

- (a) **Réservée, à poser au porteur à la séance de lancement du 043d** : la règle stricte ne vise-t-elle que les séances `recorded` ? L'appli n'écrit `group_count` que dans `record` : une séance préparée ou annulée qui a des groupes peut arriver d'une sauvegarde avec NULL. Les jeux fictifs (`freezeGroupCount`) la remplissent comme la migration 2, pour tous les états. Quel que soit le choix, ajouter ce cas (séance préparée ou annulée, à groupes et NULL) à un jeu ou à un test.
- (b) `src/data/backupRows.test.ts` vers la l. 207 (« accepte un nombre figé inconnu (NULL) ») passe désormais sur `group_count = 1`, car `seed` remplit la colonne : à réécrire. La couverture actuelle du cas NULL est dans `src/data/fixturesBackup.test.ts` (« SEC-10 RM-03 accepte une séance sans groupe à group_count NULL… »), à inverser pour la séance à groupes.
- (c) `src/data/statsRepo.test.ts` vers la l. 258 (« RM-03 séance d'un seul groupe (`group_count` = 1) ») ne vérifie plus rien de nouveau (le jeu est déjà à 1) et met 1 sur la séance orpheline : à réécrire en comparant NULL et 1.
- (d) Le commentaire de `src/data/statsRepo.test.ts` vers la l. 264 dit « jusqu'au 043c » : écrire 043d.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Création du ticket et ordre | — | Découpé du 043c : règle stricte dans `backupRows.ts` (NULL refusé si la séance a des groupes), test l. 207 réécrit, recontrôle testé dans un nouveau fichier, commentaire de la limite définitive dans `statsSql.ts`, renommage du test « RM-03 limite » de `statsRepo.test.ts` ; dépend du 043c et du 044c ; lot suivant | Les jeux fictifs doivent passer la règle avant qu'elle n'existe ; un seul ticket à la fois sur `backupRows.ts` | décidée par le porteur le 2026-11-28 |

## Questions pour le porteur

## À reporter

- SECURITE.md (intégration) : SEC-10, limite provisoire de NULL remplacée par la limite définitive.
- Architecture : §4.2, limite définitive.
