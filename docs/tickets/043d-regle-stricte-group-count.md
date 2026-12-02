# 043d — Trace des groupes d'une séance : règle stricte à la restauration

Statut : fait (PR #136 vers `main` ; PR #127 dans le groupe, après la relecture du porteur du 2026-11-28) · Jalon : 3 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10 ; calcul affiché, RM-03) · Trivial : non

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
| (a) La règle stricte vise-t-elle toutes les séances ou seulement `recorded` ? | toutes ; `recorded` seulement | `recorded` seulement : `n === null ? (state !== 'recorded' \|\| group_rows === 0) : n >= group_rows` ; pour tous les états, entier sûr ≥ 1 et jamais inférieur au nombre de groupes ; `state` ajouté aux colonnes lues | L'appli ne fige `group_count` qu'à l'enregistrement (`sessionsRepo.record`) | décidée par le porteur le 2026-11-28 |
| Plan du ticket (zone sensible) | — | 6 fichiers : `backupRows.test.ts`, nouveau `backupRestoreGroupCount.test.ts`, `backupRows.ts`, `fixturesBackup.test.ts`, `statsSql.ts`, `statsRepo.test.ts` ; jeux fictifs inchangés | Plan validé à la séance de lancement du lot J3-8 | décidée par le porteur le 2026-11-28 |
| État de séance inconnu : contrôle dans `checkRows` ? | ajouter `state` aux contrôles de `checkRows` ; s'appuyer sur le CHECK du schéma | Contrôle ajouté : `isSessionState` (à côté du type `SessionState`, `src/domain/reminders.ts`), appliqué dans la règle `sessions` comme `isAttendanceStatus` ; un état inconnu donne `INVALID_DATA` dans `checkRows`, en plus du CHECK du schéma (vérification : `DAMAGED` par `integrity_check`, qui passe avant ; restauration : `RESTORE_FAILED`, base intacte) | Défense en profondeur (revue de sécurité et contradicteur) ; remplace « pas de contrôle en double » | changée après revue |
| Test du recontrôle : cas témoins | — | L'UPDATE fautif vise les seules séances `recorded` à groupes ; témoins de la même modification avec une valeur valide (nombre de groupes, nombre supérieur) restaurés ; séance passée à `prepared` et NULL après la vérification restaurée | Revue de code : un refus sans témoin ne prouve pas que la règle en est la cause | changée après revue |
| `statsRepo.test.ts`, test de B3 : contrôle de Nour | — | Résultats de `group` (Benjamins) et de `member` (Nour, Benjamins) comparés avant et après le passage de B3 à NULL ; la valeur absolue c(1, 0, 0, 1) n'est plus répétée (déjà au test « cas de secours », B3 à 1) ; test du repli renommé (« état inatteignable par la restauration ») | Revue de code ; fichier tenu à 300 lignes | changée après revue |
| Séances non enregistrées : montrer que les autres contrôles restent | test d'acceptation seul ; acceptation puis refus d'un nombre nul | Le test « séance %s à groupes et NULL » vérifie aussi le refus de `group_count = 0` pour chaque état | La décision du porteur garde ces contrôles pour tous les états | à relire |
| `statsRepo.test.ts`, test « séance d'un seul groupe » (l. 258) dans 300 lignes | cibler B3 par son identifiant ; par sa date | B3 ciblée par sa date (`2026-10-26`, seule séance ce jour) ; le résultat entier de `group` (Benjamins) est comparé entre `group_count` 1 (jeu) et NULL ; le contrôle `enrolled: false` de Nour sur B3 n'y est plus répété (déjà dans « inscrite sans statut … cas de secours ») | Le fichier reste à 300 lignes sans toucher aux autres tests | à relire |
| Cas (a) « séance préparée ou annulée, à groupes et NULL » : jeu ou test ? | jeu fictif ; test | Test : `backupRows.test.ts` (préparée, annulée, non planifiée) et aller-retour d'une séance préparée à deux groupes dans `backupRestoreGroupCount.test.ts` | Les jeux fictifs ne changent pas (décision du porteur du 2026-11-28) | à relire |

## Questions pour le porteur

## À reporter

- SECURITE.md (intégration) : SEC-10, limite provisoire de NULL remplacée par la limite définitive (ci-dessus) ; règle stricte : NULL refusé sur une séance `recorded` qui a des groupes, admis sur les autres états.
- Architecture : §4.2, limite définitive ; ligne `sessions` : « à la restauration, `group_count` NULL refusé sur une séance `recorded` qui a des groupes (ticket 043d), admis sur les autres états ». Pour le jalon 4 (F-13) et §4.2 : **tout passage d'une séance à `recorded` fige `group_count` à ce moment-là** (sinon la sauvegarde suivante serait refusée).
- CHANGELOG : « Sauvegarde : une séance enregistrée qui a des groupes doit avoir son nombre de groupes figé ; sinon la sauvegarde est refusée en entier (SEC-10, RM-03, ticket 043d). »
- Test de durée : aucun relancé (`./scripts/test.sh` vert au premier passage).
- Vérification après export (revue de code) : rien à reporter, `useBackupExport` relit la copie produite avec `verifyBackup` (`src/hooks/useBackupExport.ts` l. 48), qui lance `checkRows` (`src/data/backupCheck.ts` l. 144).
