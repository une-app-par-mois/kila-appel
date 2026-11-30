# 059 — Sauvegarde : contrôles des créneaux ponctuels et des séances préparées

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10) · Trivial : non

Dépend de : **049b** (créneaux ponctuels), **054a** (séances préparées, annulées ; 054 découpé le 2026-11-30) · Fichiers touchés : `src/data/backupRows.ts` (243 lignes ; règles par ligne), `src/data/backupCheck.ts` (192 lignes ; règles entre tables), `src/data/backupRowsCalendar.test.ts` (nouveau ; `backupRows.test.ts` est à 299 lignes), `src/__fixtures__/backupFiles.ts` (jeu fictif), `src/data/fixturesBackup.test.ts` — 5 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-4.

## Contexte

SEC-10 : toute sauvegarde est vérifiée avant de remplacer les données. Le jalon 4 écrit des lignes que la sauvegarde n'a jamais vues : `slot_dates`, créneaux sans jour, séances préparées, annulées, non planifiées.

## À lire

- `docs/SECURITE.md` SEC-10 ; `docs/ARCHITECTURE.md` §4.3 ; fiches 014, 043d, 044c
- `src/data/backupRows.ts`, `src/data/backupCheck.ts`, `src/__fixtures__/backupFiles.ts`

## Ce qui change

Plan à valider à la séance de lancement du lot J4-4 (zone sensible).

- Contrôles ajoutés (refus en entier, `INVALID_DATA`, sans dire quelle ligne) :
  - `slot_dates` seulement pour un créneau ponctuel (`weekday` NULL) ; un ponctuel a **au moins une date** ; dates RM-04 ; au plus 60 dates (Q14) ; c'est aussi le contrôle croisé reporté du 048 (D2 : le domaine traite un créneau à jour et à dates comme hebdomadaire et ignore ses dates ; une sauvegarde fabriquée ne doit pas l'introduire) ;
  - séance **non enregistrée** (préparée, annulée, non planifiée) : statuts **Présent ou Excusé seulement** ;
  - report du lot J4-2 (constat M1 de la revue de sécurité du 051) : contrôle croisé de saison de `slot_groups` dans `checkRows` (un groupe lié à un créneau doit être de la saison du créneau) ; `recordSession` et le brouillon ignorent déjà un tel groupe (`g.season_id = sl.season_id`), la sauvegarde ne doit pas l'introduire ;
  - le reste inchangé (`group_count` du 043d, déjà admis NULL sur une séance non enregistrée).
- Les sauvegardes existantes (versions 1 et 2, sans ponctuel ni préparation) restent acceptées.
- Jeu fictif (`backupFiles.ts`) : un stage sur trois dates à deux groupes, une séance commune enregistrée, une séance préparée, une séance annulée ; restauré à l'identique.
- Reports du lot J4-3 (054a, fusionné) :
  - **À poser au porteur à la séance de lancement** (touche la règle stricte du 043d) : `checkRows` refuse-t-il une séance préparée qui porte Absent ou Retard, une séance non enregistrée qui porte un `group_count` (refusée par le dépôt depuis le 054a, décision du porteur du 2026-11-30), et une séance dont `season_id` diffère de celle de son créneau ?

## Critères d'acceptation

- [ ] SEC-10 : `slot_dates` sur un hebdomadaire, ponctuel sans date, 61 dates, statut Absent dans une séance préparée : sauvegarde refusée en entier, base inchangée.
- [ ] Jeu fictif du jalon 4 : sauvegarde → effacement → restauration identique (NF-04).
- [ ] Sauvegardes des jalons 1 à 3 (jeux fictifs existants) toujours acceptées.

## Tests attendus

- `src/data/backupRowsCalendar.test.ts` : chaque refus ci-dessus, chaque cas accepté.
- `src/data/fixturesBackup.test.ts` : jeu fictif du jalon 4 accepté et restauré à l'identique.

## Hors périmètre

- Déclencheurs de la base (053) ; sauvegarde fictive des parcours Maestro (061).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement du lot J4-4.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Statuts d'une séance non enregistrée | Préparée seulement ; préparée, annulée et non planifiée | Présent ou Excusé seulement pour toute séance non enregistrée | Une séance annulée garde sa préparation (EX-38) | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Sauvegarde : créneaux ponctuels et séances préparées ou annulées vérifiés avant toute restauration (SEC-10).
- SECURITE : SEC-10 complétée à l'intégration (contrôles du calendrier).
