# 043c — Trace des groupes d'une séance : jeux fictifs et libellé des alertes

Statut : à faire · Jalon : 3 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10 ; calcul affiché, RM-03 des alertes) · Trivial : non

Dépend de : 043b (fusionné : `countsFor`, `fillGroupCount`) · Fichiers touchés : `src/__fixtures__/seed.ts`, `src/__fixtures__/alertsSeed.ts`, `src/__fixtures__/purgeSeed.ts`, `src/__fixtures__/statsSeed.ts`, `src/__fixtures__/e2eBackup.ts`, `src/data/alertsRepo.ts` et `src/data/alertsRepo.test.ts`, `src/data/statsSql.ts` (`groupCount` de nouveau exporté), un test de cohérence des jeux fictifs (nouveau), `scripts/e2e/sauvegardes-jalon-2.test.ts` — environ 10 fichiers. **`src/data/backupRows.ts` n'est pas touché** (règle stricte : 043d).

Créé le 2026-11-28 à l'intégration du lot J3-5 (décision du porteur du 2026-11-28, pendant le 043 : la règle stricte et les jeux fictifs viennent dans un ticket à part, après le 043b). Redécoupé le 2026-11-28 à la séance de lancement du lot J3-6 (décision du porteur) : la règle stricte de `backupRows.ts` passe au **043d** (`043d-regle-stricte-group-count.md`).

## Contexte

Le 043 fige le nombre de groupes d'une séance dans `sessions.group_count` (migration 2) et le 043b s'en sert dans RM-03 (`countsFor`, `COALESCE(rs.group_count, compte actuel)`). Les jeux fictifs des tests n'écrivent pas encore la colonne, et le libellé de groupe des alertes applique encore l'ancienne règle. Ce ticket prépare la règle stricte du 043d : une fois les jeux fictifs remplis comme `sessionsRepo.record`, le 043d pourra refuser `group_count` NULL pour une séance qui a des groupes sans casser les tests.

## À lire

- Fiches 043 (décisions, « `group_count` NULL avec des groupes »), 043b (« À reporter » : `alertsRepo`, `e2eBackup`) et 043d
- `docs/SECURITE.md` : SEC-05, SEC-10 ; `docs/ARCHITECTURE.md` §4.1, §4.2, §4.3
- `src/data/statsSql.ts` (`groupCount`, `countsFor`), `src/data/alertsRepo.ts` (`GROUP_NAME`), `src/__fixtures__/statsSeed.ts` (`fillGroupCount`), `src/data/backupRows.ts` (`checkRows`, lu seulement)

## Ce qui change

- `src/__fixtures__/seed.ts`, `alertsSeed.ts`, `purgeSeed.ts` et `statsSeed.ts` : chaque séance du jeu fictif reçoit `group_count` **comme `sessionsRepo.record`** (nombre de ses lignes `session_groups` à l'écriture, NULL si elle n'en a aucune) ; la séance B2 de `statsSeed` garde `group_count = 2`. `volumeSeed` **n'est pas modifié** (il sert aussi sur une base de version 1, sans la colonne).
- `src/data/statsSql.ts` : `groupCount` est **de nouveau exporté** (décision du porteur du 2026-11-28), pour que `alertsRepo` lise la même expression que `countsFor` ; son commentaire de limite provisoire reste jusqu'au 043d.
- `src/data/alertsRepo.ts`, `GROUP_NAME` : le repli « un seul groupe » (`COUNT(*) = 1`) passe par `groupCount` (`COALESCE(s.group_count, compte actuel) = 1`), sans seconde écriture de la règle.
- `src/__fixtures__/e2eBackup.ts`, `writeVolumeBackup` : appelle `fillGroupCount(db)` après `volumeSeed`, pour que la mesure NF-08 sur le téléphone passe par la colonne remplie et non par le cas NULL.
- Test de cohérence des jeux fictifs (nouveau) : pour chacun des 4 jeux, aller-retour **export, vérification, restauration**, et contrôle qu'aucune séance qui a des groupes n'a `group_count` NULL. Le `today` est choisi jeu par jeu (dates du jeu) ; `checkRows` n'est **jamais affaibli** pour faire passer un jeu.
- `scripts/e2e/sauvegardes-jalon-2.test.ts` : aligné sur les jeux qui écrivent `group_count`.

## Critères d'acceptation

- [ ] Les jeux fictifs `seed`, `alertsSeed`, `purgeSeed`, `statsSeed` écrivent `group_count` comme `record` : aucune séance avec des groupes et `group_count` NULL ; un aller-retour export, vérification et restauration de chacun réussit, sans changer `checkRows`.
- [ ] RM-03 (alertes) : Paul est inscrit aux Vétérans et aux Adultes et a une alerte ; une fois Vétérans supprimé, l'alerte affiche « Adultes » (test dans `src/data/alertsRepo.test.ts`, données fictives). Le scénario « Paul inscrit aux seuls Vétérans » est impossible : la suppression du groupe efface son inscription en cascade, et l'alerte avec.
- [ ] NF-08 : `writeVolumeBackup` produit une sauvegarde dont les séances ont `group_count` rempli.
- [ ] SEC-05 : requêtes paramétrées ; ABS-04 : aucun nom dans un refus ni dans le journal.
- [ ] Tests existants verts, `./scripts/test.sh` passe.

## Tests attendus

- Test de cohérence des 4 jeux fictifs (nouveau, nommé `SEC-10`) ; `src/data/alertsRepo.test.ts` (« RM-03 … Vétérans supprimé : Adultes ») ; `scripts/e2e/sauvegardes-jalon-2.test.ts`.

## Hors périmètre

- Règle stricte de `src/data/backupRows.ts`, ses tests, le commentaire de la limite définitive dans `statsSql.ts` et le renommage du test « RM-03 limite » de `statsRepo.test.ts` : ticket **043d**.
- Changer la colonne, la migration 2 ou `sessionsRepo.record` (043) ; changer `countsFor` (043b) ; modifier `volumeSeed`.
- Reconstituer la trace des séances antérieures à la migration 2.

## Questions prévues

- Plan validé par le porteur le 2026-11-28 (séance de lancement du lot J3-6) ; relecture du porteur avant la fusion dans le groupe (zone sensible).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Règle stricte et jeux fictifs | Dans le 043 ; ticket à part | Ticket 043c, après le 043b : NULL refusé si la séance a des groupes ; jeux fictifs qui écrivent `group_count` | Garder le 043 dans la taille prévue | décidée par le porteur le 2026-11-28 |
| Découpage du 043c | Un ticket ; 043c et 043d | 043c : jeux fictifs, `e2eBackup`, `alertsRepo` (`GROUP_NAME` par `groupCount`, de nouveau exporté), test de cohérence des jeux, `sauvegardes-jalon-2.test.ts`, sans `backupRows.ts` ; 043d : règle stricte | Les jeux doivent passer la règle stricte avant qu'elle n'existe ; plus de 10 fichiers en zone sensible | décidée par le porteur le 2026-11-28 |
| Plan du 043c | — | Validé tel que décrit : test de cohérence des 4 jeux (export, vérification, restauration ; `today` jeu par jeu ; `checkRows` jamais affaibli) ; `volumeSeed` inchangé ; test RM-03 des alertes avec Paul inscrit aux Vétérans et aux Adultes | Zone sensible | décidée par le porteur le 2026-11-28 |

## Questions pour le porteur

## À reporter
