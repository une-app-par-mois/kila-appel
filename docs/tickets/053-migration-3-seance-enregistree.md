# 053 — Migration 3 : la base refuse d'annuler une séance enregistrée

Statut : fait (PR #182 vers `main` ; PR #142 dans le groupe, après la relecture du porteur du 2026-11-30) · Jalon : 4 · Zone sensible : **oui** (migration du schéma ; sauvegarde et restauration) · Trivial : non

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

- [x] EX-38 : `UPDATE sessions SET state = 'cancelled'` (ou `'unscheduled'`) sur une séance enregistrée refusé par la base, ligne inchangée.
- [x] 043d : passage à `recorded` avec `group_count` NULL refusé ; avec `group_count` dans la même instruction, accepté. Règle alignée sur `checkRows` après revue : NULL refusé seulement si la séance a un groupe, nombre inférieur aux groupes refusé.
- [x] Les autres passages (`prepared` → `cancelled`, `cancelled` → `prepared`, `prepared` → `recorded` avec `group_count`) acceptés.
- [x] Restauration : une sauvegarde qui contient une séance annulée, préparée ou enregistrée s'insère (aucun déclencheur sur `INSERT`).
- [x] Base de la version 2 migrée : déclencheurs présents ; schéma neuf = schéma migré ; sauvegardes v1 et v2 restaurées ; version future refusée.
- [x] SEC-05 ; aucune donnée dans le message d'erreur (ABS-04).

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
| Passages refusés depuis `recorded` (séance de lancement J4-1) | Tout passage depuis `recorded` refusé, `recorded` → `prepared` compris ; seulement l'annulation | Tout passage depuis `recorded` refusé | Règle plus simple et plus sûre ; l'appli ne l'écrit jamais | décidée par le porteur le 2026-11-30 |
| Forme du refus | `RAISE(ABORT, message fixe)` ; message avec identifiant | Message constant, sans apostrophe ni donnée (`sessions.state : seance enregistree, etat fige (EX-38)`, `sessions.group_count requis pour enregistrer (RM-03)`) | ABS-04 ; même style que `slots_schedule_from_forward` | à relire |
| Code d'erreur | Nouveau code dans `errors.ts` ; aucun | Aucun : l'appli n'écrit pas ces passages (054 les filtre avant) | Le déclencheur est un filet ; pas de code mort | à relire |
| `recorded` → `recorded` | Accepté ; refusé | Accepté, sans effet, même avec `group_count` NULL (séance enregistrée sans groupe) | Rien ne change d'état ; une séance déjà enregistrée sans groupe (migration 2) reste valide | à relire |
| Déclencheur sur `UPDATE OF group_count` | Ajouté ; non | Non (idée reportée, voir « À reporter ») | Hors de Q2 ; `sessionsRepo.record` écrit `group_count` après l'INSERT | à relire |
| Déclencheur sur `INSERT` ou `DELETE` | Ajouté ; aucun | Aucun | La restauration insère les lignes ; la suppression reste réelle (ABS-05) | à relire |
| Fichier des tests de sauvegarde | `backupCheck.test.ts` ; nouveau fichier | Nouveau `backupMigrated.test.ts` | `backupCheck.test.ts` est à 300 lignes | à relire |
| Garde-fou ADR-003 (`slotsScheduleFrom.test.ts`) | Passé à 3 avec l'exception datée ; retiré | Passé à 3, « 053, décision du porteur du 2026-11-30 » | Une migration non décidée reste détectée | à relire |
| Migration 3 ou correction de la migration 1 | Migration 3 ; migration 1 corrigée | Migration 3 | Bases v1 et v2 déjà publiées sur des appareils (ADR-003) | à relire |
| Règle RM-03 du déclencheur `sessions_recorded_group_count` | `group_count` NULL toujours refusé ; même règle que `checkRows` (043d) | Même règle que `checkRows` : au passage à `recorded`, refus si `group_count` est NULL et que la séance a un groupe, ou s'il est inférieur au nombre de groupes écrits ; une séance sans groupe passe avec NULL | La base et le contrôle des copies disent la même chose | changée après revue (alignée sur checkRows, 043d) |
| Tests existants qui changeaient l'état d'une séance enregistrée pour préparer leurs données | Aide de test `forceState` partout ; données réécrites là où l'intention est « aucune séance enregistrée » | Données réécrites (séances supprimées, ou insérées directement dans leur état) sauf pour une copie modifiée hors de l'appli et un cas à 300 lignes (bilan ci-dessous) | Le contournement ne simule qu'une copie modifiée ; aucune assertion affaiblie | changée après revue |

Bilan de `forceState` (`src/__fixtures__/seed.ts`, liste fixe des deux déclencheurs, échec s'il en manque un, retrait, instruction et recréation dans une seule transaction) :

- `backupRows.test.ts` : le cas « état de séance inconnu » de la liste des lignes refusées, et les séances `prepared`, `cancelled`, `unscheduled` à groupes et `group_count` NULL. Copie modifiée hors de l'appli, contrôlée par `checkRows`.
- `backupRestoreGroupCount.test.ts` : les instructions `SET state` de `alter`, qui modifie le fichier de la copie après sa vérification.
- `statsRepo.test.ts` (l. 97) : la séance sans groupe du 06/11, avec une présence, passée à `unscheduled`. Gardé : le fichier est à 300 lignes, et l'insérer dans son état demande la séance, sa présence et le retrait de l'ancienne (environ 8 lignes).
- Remplacés : `statsRepo.test.ts` l. 105 et `appTests/stats.test.tsx` (séances enregistrées supprimées : les annulées et préparées du jeu restent) ; `appTests/reportEdges.test.tsx` (séance supprimée) ; `sessionsHistory.test.ts` (séance du jeu remplacée par une séance annulée de même identifiant, insérée dans son état).

## Questions pour le porteur

- **Taille du ticket (14 fichiers au lieu de 5 + la fiche).** Le déclencheur fait échouer 11 tests existants qui préparaient leurs données en passant une séance enregistrée à `cancelled`, `unscheduled`, `prepared` ou `forged` (`statsRepo.test.ts`, `sessionsHistory.test.ts`, `backupRows.test.ts`, `backupRestoreGroupCount.test.ts`, `appTests/stats.test.tsx`, `appTests/reportEdges.test.tsx`). Le ticket ne peut pas être découpé : sans ces adaptations, `test.sh` est rouge.
  - Option 1 (recommandée, appliquée) : garder les 8 fichiers de plus dans le ticket. Ce sont des tests et des jeux fictifs seulement, sans assertion retirée (bilan de `forceState` dans « Décisions »).
  - Option 2 : réécrire les jeux de ces tests pour insérer les séances directement dans leur état (plus de lignes, et `statsRepo.test.ts` et `backupRows.test.ts` sont déjà à 300 lignes).

## À reporter

- CHANGELOG : Données : la base refuse d'annuler une séance dont l'appel est enregistré (migration 3) (F-13, EX-38).
- Architecture : migration 3 (§4.2) ; ADR-003 complété.
- Architecture §4.2 : migration 3, déclencheurs `sessions_recorded_final` (EX-38) et `sessions_recorded_group_count` (RM-03) sur `UPDATE OF state` ; ni `REPLACE INTO sessions` ni `INSERT OR REPLACE` (ils contourneraient les déclencheurs). ADR-003 : exception datée « 053, décision du porteur du 2026-11-30 ».
- IDÉES (`docs/IDEES.md`) : déclencheur sur `UPDATE OF group_count` d'une séance enregistrée (figé, RM-03), à poser après le 054.
- Pour le 054 (qui écrit `sessions`) :
  - idée, à décider : déclencheur `BEFORE UPDATE OF group_count` quand `OLD.state = 'recorded'` ;
  - test garde-fou statique refusant `REPLACE INTO` et `INSERT OR REPLACE` dans `src` hors tests ;
  - test garde-fou refusant un import de `src/__fixtures__` depuis le code de l'appli ;
  - écritures d'état du 054 dans `db.transaction` (`RAISE(ABORT)` n'annule que l'instruction).
- DECISIONS : les lignes de la section « Décisions » ci-dessus (état « à relire »), et la décision du porteur du 2026-11-30 « tout passage depuis recorded refusé ».

## Non vérifié

- `REPLACE INTO sessions` ou `INSERT OR REPLACE` contournerait les déclencheurs (suppression puis insertion) : interdit par ARCHITECTURE §4.2, aucun contrôle statique ne le vérifie.
- expo-sqlite non vérifié : `DB_READY` en version 3 sur le téléphone, restauration d'une sauvegarde v2 sur l'appareil.
- `RAISE(ABORT)` n'annule que l'instruction refusée, pas la transaction : l'appelant (054) doit faire ses écritures dans une transaction pour que tout soit annulé.
- NF-08 : durée de la migration 3 non mesurée à part (deux `CREATE TRIGGER`, sans parcours des lignes).
