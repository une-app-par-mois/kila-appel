# 043c — Trace des groupes d'une séance : règle stricte et jeux fictifs

Statut : à faire · Jalon : 3 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10 ; calcul affiché, RM-03 des alertes) · Trivial : non

Dépend de : 043b (fusionné : `countsFor`, `fillGroupCount`) · Fichiers touchés : `src/data/backupRows.ts` et `src/data/backupRows.test.ts`, `src/__fixtures__/seed.ts`, `src/__fixtures__/alertsSeed.ts`, `src/__fixtures__/purgeSeed.ts`, `src/__fixtures__/statsSeed.ts`, `src/data/alertsRepo.ts` et `src/data/alertsRepo.test.ts`, `src/__fixtures__/e2eBackup.ts`, `src/data/statsSql.ts` (commentaire de la limite provisoire) — environ 10 fichiers, plus les tests qui insèrent des séances à la main sans `group_count` (à recompter à la pré-analyse) ; découpage proposé ci-dessous au-delà de 10

Créé le 2026-11-28 à l'intégration du lot J3-5 (décision du porteur du 2026-11-28, pendant le 043 : la règle stricte et les jeux fictifs viennent dans un ticket à part, après le 043b).

## Contexte

Le 043 fige le nombre de groupes d'une séance dans `sessions.group_count` (migration 2) et le 043b s'en sert dans RM-03 (`countsFor`, `COALESCE(rs.group_count, compte actuel)`). À la restauration, le 043 n'a refusé que le cas « inférieur au nombre de groupes » : une séance qui a des groupes peut encore arriver avec `group_count` NULL, et suit alors l'ancienne règle (limite provisoire de SEC-10). Les jeux fictifs des tests n'écrivent pas encore la colonne, et le libellé de groupe des alertes applique encore l'ancienne règle.

## À lire

- Fiches 043 (décisions, « `group_count` NULL avec des groupes ») et 043b (« À reporter » : `alertsRepo`, `e2eBackup`, limite définitive)
- `docs/SECURITE.md` : SEC-05, SEC-10 (limite provisoire de NULL) ; `docs/ARCHITECTURE.md` §4.1, §4.2, §4.3
- `src/data/backupRows.ts` (règle `sessions`), `src/data/statsSql.ts` (`countsFor`), `src/data/alertsRepo.ts` (`GROUP_NAME`), `src/__fixtures__/statsSeed.ts` (`fillGroupCount`)

## Ce qui change

- `src/data/backupRows.ts`, règle `sessions` : **règle stricte** `n === null ? group_rows === 0 : n >= group_rows` (avec les contrôles existants : entier sûr, 1 ou plus). Une séance qui a des groupes et un `group_count` NULL est refusée par `INVALID_DATA` (sauvegarde refusée en entier, sans dire quelle ligne).
- `src/__fixtures__/seed.ts`, `alertsSeed.ts`, `purgeSeed.ts` et `statsSeed.ts` : chaque séance du jeu fictif reçoit `group_count` **comme `sessionsRepo.record`** (nombre de ses lignes `session_groups` à l'écriture, NULL si elle n'en a aucune) ; la séance B2 de `statsSeed` garde `group_count = 2`.
- `src/data/alertsRepo.ts`, `GROUP_NAME` : le repli « un seul groupe » (`COUNT(*) = 1`) passe par la règle commune de RM-03 (`COALESCE(s.group_count, compte actuel) = 1`, comme `countsFor`), sans seconde écriture de la règle.
- `src/__fixtures__/e2eBackup.ts`, `writeVolumeBackup` : appelle `fillGroupCount(db)` après `volumeSeed`, pour que la mesure NF-08 sur le téléphone passe par la colonne remplie et non par le cas NULL.
- `src/data/statsSql.ts` : le commentaire « Limite provisoire jusqu'au 043c » est remplacé par la limite définitive (ci-dessous).

## Critères d'acceptation

- [ ] SEC-10 : une sauvegarde dont une séance a des groupes et `group_count` NULL est refusée en entier (`INVALID_DATA`), à la vérification et au recontrôle de la restauration ; une séance sans aucun groupe et `group_count` NULL est acceptée ; les refus existants (inférieur, 0, au-delà de `MAX_SAFE_INTEGER`) restent.
- [ ] SEC-10 : une sauvegarde de la version 1 reste migrée à la vérification puis restaurée sans perte (le remplissage de la migration 2 respecte la règle stricte).
- [ ] Les jeux fictifs `seed`, `alertsSeed`, `purgeSeed`, `statsSeed` passent la règle stricte : un aller-retour sauvegarde puis restauration de chacun réussit.
- [ ] RM-03 (alertes) : Paul, inscrit aux seuls Vétérans, a une alerte ; Vétérans est supprimé : l'alerte n'affiche plus « Benjamins » (test dans `src/data/alertsRepo.test.ts`, données fictives).
- [ ] NF-08 : `writeVolumeBackup` produit une sauvegarde dont les séances ont `group_count` rempli.
- [ ] SEC-05 : requêtes paramétrées ; ABS-04 : aucun nom dans un refus ni dans le journal.

## Tests attendus

- `src/data/backupRows.test.ts` (« SEC-10 group_count NULL avec des groupes refusé », séance sans groupe acceptée) ; `src/data/backup.test.ts` si le recontrôle n'y est pas déjà couvert ; `src/data/alertsRepo.test.ts` (« RM-03 … Vétérans supprimé ») ; aller-retour des jeux fictifs.

## Limite définitive (à écrire dans SEC-10 et l'architecture)

- Une séance dont un groupe a été supprimé **avant la migration 2** a reçu, à la migration, le nombre de groupes relevé après la suppression : la trace du groupe supprimé est perdue, et RM-03 peut encore y attribuer au groupe restant les présences d'un membre du groupe supprimé. Aucune donnée ne permet de la reconstituer ; l'appli n'est pas publiée, seules les bases de recette sont concernées.

## Hors périmètre

- Changer la colonne, la migration 2 ou `sessionsRepo.record` (043) ; changer `countsFor` (043b).
- Reconstituer la trace des séances antérieures à la migration 2.

## Découpage proposé (au-delà de 10 fichiers)

- **043c** : jeux fictifs (`seed`, `alertsSeed`, `purgeSeed`, `statsSeed`), `e2eBackup.ts`, `alertsRepo.ts` et son test.
- **043d** : règle stricte dans `backupRows.ts`, ses tests, les tests qui insèrent des séances à la main et le commentaire de `statsSql.ts` ; dépend du 043c (les jeux fictifs doivent passer la règle stricte avant qu'elle n'existe).

## Questions prévues

- **Réservée (zone sensible, SEC-10)** : plan et éventuel découpage à valider à la séance de lancement de son lot ; relecture du porteur avant la fusion dans le groupe.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Règle stricte et jeux fictifs | Dans le 043 ; ticket à part | Ticket 043c, après le 043b : NULL refusé si la séance a des groupes ; jeux fictifs qui écrivent `group_count` | Garder le 043 dans la taille prévue | décidée par le porteur le 2026-11-28 |

## Questions pour le porteur

## À reporter
