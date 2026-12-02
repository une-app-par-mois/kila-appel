# 059 — Sauvegarde : contrôles des créneaux ponctuels et des séances préparées

Statut : fait (PR #182 vers `main` ; PR #154 dans le groupe, 2026-11-30, relu par le porteur, 14 fichiers de code acceptés) · Jalon : 4 · Zone sensible : **oui** (sauvegarde et restauration, SEC-10) · Trivial : non

Dépend de : **049b** (créneaux ponctuels), **054a** (séances préparées, annulées ; 054 découpé le 2026-11-30) · Fichiers touchés : `src/data/backupRows.ts` (243 lignes ; règles par ligne), `src/data/backupCheck.ts` (192 lignes ; règles entre tables), `src/data/backupRowsCalendar.test.ts` (nouveau ; `backupRows.test.ts` est à 299 lignes), `src/__fixtures__/backupFiles.ts` (jeu fictif), `src/data/fixturesBackup.test.ts` — 5 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot J4-4, fusionné après le 052b2, le 052b1 et le 058a.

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
| Statuts d'une séance non enregistrée (D9) | Préparée seulement ; préparée, annulée et non planifiée | Présent ou Excusé seulement pour toute séance non enregistrée | Une séance annulée garde sa préparation (EX-38) | prévue, à relire |
| D1 Jeu fictif du jalon 4 | `backupFiles.ts` ; 5e jeu de `SETS` (`fixturesBackup.test.ts`) | 5e jeu, écrit par les dépôts : `slotsRepo.create` (ponctuel 3 dates, 2 groupes), `recordSession`, `sessionStatesRepo` `prepare` puis `cancel`, heure injectée (2026-11-27 12:00) | Lignes que l'appli écrit vraiment | prévue, à relire |
| D3 `statsSeed` : séances annulée et préparée | Absent et nombre figé ; Excusé, sans nombre | Excusé, `freezeGroupCount` retiré | Comme l'appli ; jamais comptées dans les statistiques (inchangées) | prévue, à relire |
| D4 `alertsSeed.session()` | Fige toujours ; fige si enregistrée | Fige seulement si `state = 'recorded'` | Comme `recordSession` | prévue, à relire |
| D5 Test `mismatched` | Nombre écrit partout ; selon l'état | Enregistrée : nombre écrit ; non enregistrée : NULL ; `withGroupsAndNull` sur les enregistrées seules | 054a F3 | prévue, à relire |
| D6 Séance non enregistrée sans créneau | Refus ; accepte | Acceptée à la restauration | Depuis le 058a, supprimer un créneau efface ses séances non enregistrées ; une sauvegarde faite avant le 058a (branche du jalon) peut encore en contenir (EX-07, EX-39) | à relire |
| D7 Séance dont la date ne tombe plus sur son créneau | Refus ; accepte | Acceptée | Un créneau modifié la laisse ainsi | prévue, à relire |
| D8 Contrôle de saison d'une séance | Toujours ; si `slot_id` non NULL | Si `slot_id` non NULL ; créneau absent = refus | Rien à comparer sans créneau | prévue, à relire |
| D10 Date de ponctuel hors des dates de sa saison | Refus ici ; au 058b | Non refusée ici : 058b (découpage du 058) | Pré-analyse | prévue, à relire |
| D11 Recontrôle de la restauration | Non testé ; testé | Chaque refus testé au recontrôle, base inchangée | SEC-10 | prévue, à relire |
| D12 Sauvegardes v1 et v2 (`backupMigrated.test.ts`) | Inchangées ; v1 sans groupe sur la préparée | En v1, la séance préparée n'a pas de groupe (la migration 2 figerait son nombre, refusé) ; aucune version 1 n'écrivait de séance non enregistrée | Plan validé | prévue, à relire |
| Règles du calendrier dans `backupRows.ts` ou un module voisin | Voisin ; même fichier | Même fichier (272 lignes, sous 300) | Le plan ne sortait les règles qu'au-delà de 300 lignes | à relire |
| Groupe de `slot_groups` absent de `groups` (copie forgée) | Ignoré ; compté comme d'une autre saison | Compté comme d'une autre saison (`LEFT JOIN`) : refus | Défense en profondeur ; le contrôle des clés étrangères le refuse déjà | à relire |
| Séance non enregistrée : statut inconnu | Compté à part ; compté comme « marqué » | `status NOT IN ('present', 'excused')` : tout autre statut refuse la séance | Liste fermée des statuts permis ; la règle `attendances` refuse aussi un statut inconnu | à relire |
| Jour du créneau dans une table forgée sans STRICT (`3.0`, `'3'`) | Accepté ; refusé | Refusé : `Number.isInteger` | Seules passent les lignes que l'appli écrirait | à relire |
| `seed` : ligne `slot_dates` sur l'hebdomadaire (refusée désormais) | Retirée ; gardée et supprimée dans chaque test | Retirée de `seed.ts` ; les tests qui en avaient besoin l'écrivent (`slotsOneOff` D2, `eraseAll`, `backupRows.test`) | Le jeu commun doit être une sauvegarde valide (une vingtaine de suites de restauration échouaient) | décidée par le porteur le 2026-11-30 (ticket gardé en un seul morceau) |
| `purgeSeed` : créneau hebdomadaire à date | Retirer la date ; créneau ponctuel à une date | Ponctuel, date = celle de sa séance (2023-10-03) ; décomptes de la purge inchangés | Un seul fichier touché (`purge.test.ts` inchangé) | décidée par le porteur le 2026-11-30 (ticket gardé en un seul morceau) |
| Test 043d « séance préparée à groupes et NULL » | Garder dans `backupRows.test.ts` ; déplacer | Déplacé dans `backupRowsCalendar.test.ts`, sur la séance préparée du jeu (la séance de `seed` porte Retard) | `backupRows.test.ts` était à 299 lignes | à relire |
| Corrections de revue (code-review, contradicteur, sécurité) | — | `cascades.test.ts` : ponctuel daté et précondition avant chaque suppression ; comptes lus par `Number()` ; test d'accord des statuts permis entre `checkRows` et `prepare` (F3) ; jours 0 et 8 marqués témoins au recontrôle (F1) ; jeu du jalon 4 complété par les dépôts : tournoi préparé puis supprimé (séance sans créneau, deux groupes), groupe archivé lié au stage, séance non planifiée, séance annulée puis rétablie (F4) | Demandées à l'intégration | à relire |
| Jeu du jalon 4 après la fusion du 058a | Garder la préparée sans créneau ; séance enregistrée d'un créneau supprimé | Tournoi enregistré (2026-11-22) et préparé (2026-11-30), puis supprimé : l'enregistrée reste sans créneau, groupes et statuts gardés ; le test vérifie que la préparée a disparu et qu'aucune séance non enregistrée sans créneau n'existe | Demandé à l'intégration : l'appli n'écrit plus de préparée sans créneau | à relire |
| `NF-08` : durée de `checkRows` sur `volumeSeed` | — | Mesurée (médiane de 7) : 115 ms → 120 ms (un groupe par séance), 211 ms → 221 ms (deux groupes) | +5 % environ | à relire |

## Questions pour le porteur

1. Ticket plus gros que prévu (zone sensible) : **décidée par le porteur le 2026-11-30 : ticket gardé en un seul morceau, 14 fichiers de code** (`cascades.test.ts` ajouté). Fichiers en plus des 6 prévus : `seed.ts`, `purgeSeed.ts`, `backupRows.test.ts`, `backupRestoreGroupCount.test.ts`, `slotsOneOff.test.ts`, `eraseAll.test.ts`, `cascades.test.ts`, `scripts/e2e/sauvegardes-jalon-2.test.ts`.

## À reporter

- CHANGELOG : Sauvegarde : créneaux ponctuels et séances préparées ou annulées vérifiés avant toute restauration (SEC-10).
- SECURITE : SEC-10 complétée à l'intégration (contrôles du calendrier).
- ARCHITECTURE §4.3 : `checkRows` refuse aussi les dates d'un créneau hebdomadaire, un ponctuel sans date ou à plus de 60 dates, un jour hors de 1 à 7, un groupe d'une autre saison sur un créneau, plus de 50 groupes sur un créneau ou une séance, une séance non enregistrée qui porte Absent, Retard ou un `group_count`, une séance d'une autre saison que son créneau (ticket 059).
- Fusion : **après le 052b2** (borne de 50 groupes à la création du créneau), décision du porteur du 2026-11-30.
- À noter seulement : un groupe de `session_groups` d'une autre saison que la séance n'est pas contrôlé ; le porteur a écarté cette option (B) à la séance de lancement.
- À poser au porteur plus tard : refuser à la restauration une séance non enregistrée sans créneau (l'appli n'en écrit plus depuis le 058a ; les sauvegardes antérieures en contiennent peut-être) — dans `docs/QUESTIONS.md` depuis l'intégration du lot J4-4.
- Non vérifié :
  - corrections de la revue non repassées en `/code-review` ni en `/security-review` ;
  - aucun essai sur téléphone : restauration d'une vraie sauvegarde du jalon 4 sur l'appareil ;
  - durée NF-08 mesurée sur node:sqlite (poste de développement, autres agents en parallèle), pas sur expo-sqlite ni sur un téléphone d'entrée de gamme ;
  - sauvegardes de la campagne Maestro (061) non régénérées ni rejouées ;
  - `attendanceExportVolume.test.ts` a dépassé une fois sa borne (2 060 ms pour 2 000) pendant `test.sh`, poste chargé ; vert au second passage, sans rapport avec ce ticket.
