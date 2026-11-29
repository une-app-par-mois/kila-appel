# 043c — Trace des groupes d'une séance : jeux fictifs et libellé des alertes

Statut : fait (PR #136 vers `main` ; PR #120 dans le groupe, après la relecture du porteur du 2026-11-28) · Jalon : 3 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10 ; calcul affiché, RM-03 des alertes) · Trivial : non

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
| Écrire `group_count` dans les jeux | Requête recopiée dans chaque jeu ; aide commune | Aide `freezeGroupCount(db, séance)` dans `seed.ts` (même requête que `record` et `fillGroupCount`), appelée après l'écriture des groupes de chaque séance des 4 jeux ; B2 de `statsSeed` la reçoit après le lien Vétérans (2) au lieu d'un `UPDATE … = 2` écrit à la main | Une seule écriture de la règle des jeux ; la valeur suit les groupes réellement écrits | à relire |
| `seed` sur une base de la version 1 | Option de `seed` pour la version 1 (2 tests de migration à modifier, 12 fichiers) ; l'aide ne fait rien si la colonne n'existe pas | L'aide lit `pragma_table_info('sessions')` et n'écrit rien sans la colonne | `seed` sert aux tests de migration d'une sauvegarde de la version 1 (`backup.test.ts`, `backupCheck.test.ts`), comme l'appli de cette version ; ticket tenu à 10 fichiers | à relire |
| Contact sans libellé de `purgeSeed` | Affaiblir `checkRows` ; écrire le contact comme l'appli | Libellé « Parent » (fictif) ajouté au contact de l'ancien membre | L'aller-retour de `purgeSeed` était refusé (`INVALID_DATA`) : l'appli n'écrit jamais de contact sans libellé (ticket 008) ; `checkRows` n'est pas touché ; `purge.test.ts` ne lit pas le libellé | à relire |
| Jeu « alertsSeed » du test de cohérence | `seedAlertsVolume` (45 000 présences) ; petit scénario fait avec `alertsWorld` | Petit scénario `alertsWorld` : séances à un, deux et zéro groupe, et une séance préparée | Couvre tous les cas de `group_count` sans ralentir la suite ; `alertsWorld` est ce que les tests des alertes utilisent | à relire |
| `GROUP_NAME` et `groupCount` | Ajouter `group_count` à la CTE `r` ; sous-requête sur `sessions` | Sous-requête `FROM sessions s1 WHERE s1.id = r.session_id`, qui passe `s1` à `groupCount` | `groupCount` lit `id` et `group_count` d'une ligne de `sessions` : même expression que `countsFor`, sans changer la CTE des séries | à relire |
| Emplacement du test de cohérence | `src/__fixtures__/` ; `src/data/` | `src/data/fixturesBackup.test.ts` (« SEC-10 RM-03 jeux fictifs ») | Les tests de sauvegarde sont dans `src/data/` ; les fixtures ne contiennent pas de tests | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Alertes : le groupe affiché d'une alerte ne passe plus au groupe restant d'une séance dont un groupe a été supprimé (RM-03) ; jeux fictifs des tests à `group_count` rempli.
- Architecture : `statsSql.ts` : `groupCount` de nouveau exporté, lu par `countsFor` et par le groupe affiché des alertes (`alertsRepo.ts`, `GROUP_NAME`) ; une seule expression du nombre de groupes figé.
- Pour le 043d : les 4 jeux fictifs n'ont plus de séance à groupes avec `group_count` NULL (`src/data/fixturesBackup.test.ts`) ; restent les tests qui insèrent des séances à la main (dont la séance 9 du test de la version 1 de `backup.test.ts`, migrée, donc remplie).
- Pour le 043d, (a) : trancher si la règle stricte ne vise que les séances `recorded`. L'appli n'écrit `group_count` que dans `record` : une séance préparée ou annulée avec des groupes peut arriver d'une sauvegarde avec NULL. Les jeux fictifs (`freezeGroupCount`) la remplissent comme la migration 2, pour tous les états : ajouter ce cas (séance préparée ou annulée à groupes et NULL) à un jeu ou à un test.
- Pour le 043d, (b) : réécrire `backupRows.test.ts` vers la l. 207 (« accepte un nombre figé inconnu (NULL) ») : il passe désormais sur `group_count = 1`, car `seed` remplit la colonne. La couverture actuelle du cas NULL est dans `fixturesBackup.test.ts` (« SEC-10 RM-03 accepte une séance sans groupe à group_count NULL… »), à inverser pour la séance à groupes.
- Pour le 043d, (c) : `statsRepo.test.ts` vers la l. 258 (« RM-03 séance d'un seul groupe (`group_count` = 1) ») ne vérifie plus rien de nouveau (le jeu est déjà à 1) et met 1 sur la séance orpheline : à réécrire en comparant NULL et 1.
- Pour le 043d, (d) : le commentaire de `statsRepo.test.ts` vers la l. 264 dit « jusqu'au 043c » : écrire 043d.
- Pour l'intégration (`docs/SECURITE.md`, SEC-10) : la limite provisoire dit « jusqu'au 043c » : écrire 043d, et citer `src/data/fixturesBackup.test.ts` dans la vérification.
