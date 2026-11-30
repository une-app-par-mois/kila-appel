# 053 — Migration 3 : la base refuse d'annuler une séance enregistrée

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (migration du schéma ; sauvegarde et restauration) · Trivial : non

Dépend de : aucun · Fichiers touchés : `src/data/migrations.ts` (218 lignes), `src/data/migrations.test.ts`, `src/data/sessionStateTriggers.test.ts` (nouveau), `src/data/backupCheck.test.ts` (sauvegardes des versions 1 et 2 restaurées), `src/data/backup.test.ts` (version future : `LATEST_VERSION + 1`, déjà relatif), `src/data/errors.ts` (code d'erreur rendu par le déclencheur, si besoin) — 5 à 6 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-1.

## Contexte

EX-38 : annuler une séance est « impossible une fois […] l'appel enregistré, refusé aussi par la base ». Le porteur a choisi le 2026-11-30 une migration 3 simple (Q2) : un déclencheur sur la mise à jour de `sessions.state`. Il renforce aussi la règle stricte du 043d : aucune séance ne passe à `recorded` sans `group_count`.

## À lire

- `docs/PRD.md` EX-38 ; `docs/SECURITE.md` SEC-05, SEC-10 ; `docs/ARCHITECTURE.md` §4.2 (migrations), §4.3 (sauvegarde) ; `docs/adr/ADR-003-schema-complet.md`
- Fiches 043 (migration 2), 043d (règle stricte) ; `src/data/migrations.ts`, `src/data/backup.ts` (`verifyBackup` migre la copie)

## Ce qui change

Plan à valider à la séance de lancement du lot J4-1 (zone sensible, migration).

- `src/data/migrations.ts` : **migration 3**, deux déclencheurs `BEFORE UPDATE OF state ON sessions` :
  - refuse `recorded` → `cancelled` ou `unscheduled` (`RAISE(ABORT, …)`, message sans donnée) ;
  - refuse un passage à `recorded` avec `group_count` NULL (renfort du 043d) ; le 054 écrit `state` et `group_count` dans la même instruction `UPDATE`.
  - Aucun déclencheur sur `INSERT` : la restauration insère les lignes ; `LATEST_VERSION` = 3.
- Schéma d'une base neuve identique à celui d'une base migrée (test existant étendu).
- Sauvegardes des versions 1 et 2 : migrées à la vérification (ARCHITECTURE §4.3), restaurées sans perte.
- À l'intégration : ADR-003 et ARCHITECTURE §4.2 complétés (mention datée de la migration 3).

## Critères d'acceptation

- [ ] EX-38 : `UPDATE sessions SET state = 'cancelled'` (ou `'unscheduled'`) sur une séance enregistrée refusé par la base, ligne inchangée.
- [ ] 043d : passage à `recorded` avec `group_count` NULL refusé ; avec `group_count` dans la même instruction, accepté.
- [ ] Les autres passages (`prepared` → `cancelled`, `cancelled` → `prepared`, `prepared` → `recorded` avec `group_count`) acceptés.
- [ ] Restauration : une sauvegarde qui contient une séance annulée, préparée ou enregistrée s'insère (aucun déclencheur sur `INSERT`).
- [ ] Base de la version 2 migrée : déclencheurs présents ; schéma neuf = schéma migré ; sauvegardes v1 et v2 restaurées ; version future refusée.
- [ ] SEC-05 ; aucune donnée dans le message d'erreur (ABS-04).

## Tests attendus

- `src/data/sessionStateTriggers.test.ts` : chaque passage refusé ou accepté ci-dessus, sur `node:sqlite`.
- `src/data/migrations.test.ts` : base v2 migrée en v3, schéma neuf égal au schéma migré.
- `src/data/backupCheck.test.ts` : sauvegardes v1 et v2 restaurées.

## Hors périmètre

- Écriture des états par l'appli (054) ; contrôles des lignes à la restauration (059).

## Questions prévues

À poser à la séance de lancement du lot J4-1, avec le plan :

- Le déclencheur refuse-t-il aussi `recorded` → `prepared` (l'appli ne l'écrit jamais) ? Recommandation : oui, refuser tout passage depuis `recorded` (règle plus simple et plus sûre) ; Q2 ne citait que l'annulation.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Refus en base (Q2) | Migration 3 simple ; contrôle dans le code seul | Migration 3 : déclencheur sur la mise à jour seulement, refus de `recorded` → annulée ou non planifiée, et refus d'un passage à `recorded` sans `group_count` | Choix du porteur | décidée par le porteur le 2026-11-30 |

## Questions pour le porteur

## À reporter

- CHANGELOG : Données : la base refuse d'annuler une séance dont l'appel est enregistré (migration 3) (F-13, EX-38).
- Architecture : migration 3 (§4.2) ; ADR-003 complété.
