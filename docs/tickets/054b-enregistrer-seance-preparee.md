# 054b — Données : enregistrer une séance préparée

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (passage `prepared` → `recorded`, `group_count`, statuts remplacés ; SEC-10) · Trivial : non

Dépend de : **054c** (`canRecord` à l'écriture), **052a** (groupes appelés) · Troisième morceau du 054 (`docs/tickets/054-preparer-annuler-retablir-depot.md`), découpé par le porteur le 2026-11-30.

Fichiers touchés (repris de la fiche 054 et des reports du 054a, à préciser à la séance de lancement) : `src/data/sessionRecord.ts` (reprise d'une préparée par UPDATE, refus d'une annulée ou non planifiée, groupes appelés, borne du nombre de statuts), `src/data/sessionRecordPrepared.test.ts` (nouveau), `src/data/sessionsRepo.ts` (`isRecorded` à `state = 'recorded'`, `slotSessions` supprimé), `src/data/sessionsRepo.test.ts`, `src/hooks/useRollCall.ts` (carte « Maintenant » à `state = 'recorded'`), `src/hooks/useRollCallTarget.ts` (écran d'appel à `state = 'recorded'`), `src/hooks/useRollCall.test.tsx`, `src/data/sessionStatesRepo.ts` et un module commun pour `checkEnrolled` (mise en commun), `src/domain/validation.ts` (borne du nombre de statuts) — **environ 10 à 11 fichiers** : redécoupage possible (borne des statuts et mise en commun de `checkEnrolled` à part), à décider à la séance de lancement (zone sensible : décision du porteur).

## Contexte

F-13, EX-36 : une séance préparée s'ouvre pour être reprise et devient `recorded` à l'enregistrement. Aujourd'hui (après le 054a) une ligne préparée fait refuser l'appel (`ALREADY_RECORDED`), et la carte « Maintenant » la voit comme « appel fait » (revue de sécurité M1 du 054a) : **aucun écran du 055 au 057 n'est fusionné avant ce ticket, et le jalon ne part vers `main` qu'avec lui et le 058**.

## À lire

- Fiches 043d (règle stricte), 048 (D9, D10), 051, 052a, 053, 054, 054a ; `docs/PRD.md` EX-36, EX-38, RM-03, RM-05

## Ce qui change

- `recordSession` : une séance `prepared` passe à `recorded` par **UPDATE dans la transaction** : `state` et `group_count` dans la même instruction (053, 043d), `session_groups` = **groupes appelés** (décision du porteur du 2026-11-30 : même règle que le 052a, et non les groupes actifs du créneau), statuts remplacés par ceux de l'appel, brouillon effacé.
- Séance annulée ou non planifiée : refus `SESSION_CANCELLED` ou `SESSION_UNSCHEDULED` (codes du 054a).
- **Ensemble** : `isRecorded` (`sessionsRepo.ts`), le refus « déjà enregistré » de `recordSession`, la carte « Maintenant » (`useProposedSession`) et l'écran d'appel (`useRollCallTarget`) passent à `state = 'recorded'` (048, D9).
- `slotSessions` supprimé (sans appelant depuis le 048), avec ses tests ; ligne de `docs/IDEES.md` du 2026-11-27 marquée faite.
- Vérification d'inscription mise en commun (`checkEnrolled` de `sessionStatesRepo.ts` et de `sessionRecord.ts`, dupliquée au 054a).
- Borne du nombre de statuts d'une préparation ou d'un appel (revue de sécurité F6 du 054a, F3 du 051, SEC-06).
- Reports du lot J4-4 (052b1, 052b2, 058a, fusionnés) :
  - à l'enregistrement, vérifier que le nombre de `roll_call_draft_groups` du brouillon égale `groupIds.length` (groupes reçus = groupes du brouillon ; `checkDraft` du 052a non élargi au 052b1) ; `ensure` n'exige pas cette égalité : sur un brouillon existant, il ignore les groupes reçus et rend les siens ;
  - à la création du brouillon (`ensure` sans brouillon), contrôler la date du créneau (`isSlotDate`) et RM-05 (séance déjà enregistrée) ; `setStatus` vérifie que le membre est inscrit à un groupe appelé ; aucun de ces cas n'est atteignable depuis l'écran, qui les vérifie avant ;
  - statuts d'une séance préparée gardée dont le membre a quitté les groupes du créneau (058a, laissés) : nettoyés à l'enregistrement ;
  - `src/domain/validation.ts` est à 300 lignes : la borne du nombre de statuts commence par le découper ;
  - plus tard, sur un ticket qui touche ces fichiers (à placer au lancement) : `toWeekday` partagé (`slotSessions.ts`, `slotsRepo.ts`, `sessionStatesRepo.ts`) ; renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` (il borne aussi les créneaux) ; `src/data/groupsRepo.ts` l. 123 : supprimer un groupe peut laisser une séance préparée sans groupe ; effacement des séances d'un créneau par paquets si une mesure NF-08 le demande (058a, F5).
- Reports du lot J4-5 (054c, fusionné) : passer l'état réel de la séance à `canRecord` (préparée reprise, annulée, non planifiée ; aujourd'hui `null`, RM-05 refuse toute ligne `sessions`) ; garder `checkStarted` après RM-05 ; l'appel sans créneau reste hors de `canRecord` (décision du porteur du 2026-11-30) ; un brouillon écrit avant l'heure (Absent, Retard) face à une préparation de la même séance : lequel l'emporte à l'ouverture et à l'enregistrement (avec le 055) ; `src/hooks/useRollCall.ts` à 292 lignes.

## Critères d'acceptation

- [ ] 043d, RM-03 : préparée puis enregistrée : `group_count` = nombre de groupes appelés, statuts de l'appel seuls ; la sauvegarde suivante est acceptée (`verifyBackup`).
- [ ] RM-03 : un groupe ajouté au créneau entre la préparation et l'appel n'est pas crédité s'il n'est pas appelé.
- [ ] EX-36 : « Appel enregistré » et la carte « Maintenant » ignorent une séance préparée ; elle s'ouvre pour être reprise.
- [ ] EX-38 : annulée ou non planifiée : enregistrement refusé avec son code, rien d'écrit.
- [ ] Borne du nombre de statuts : au-delà, refus avant tout parcours.
- [ ] RM-05, SEC-05, ABS-04.

## Tests attendus

- `src/data/sessionRecordPrepared.test.ts` : « 043d préparée puis enregistrée : group_count figé », groupe ajouté entre-temps, statuts remplacés, sauvegarde acceptée, annulée refusée.
- `src/data/sessionsRepo.test.ts` : `isRecorded` selon l'état, tests de `slotSessions` retirés.

## Hors périmètre

- Écrans (055 à 057) ; séances d'un créneau modifié ou supprimé (058) ; contrôle de la sauvegarde (059).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement ; nombre de fichiers et redécoupage éventuel.
- Préparation reprise : inscrits ajoutés depuis à « Attendu », partis retirés (décision prévue de la fiche 054).
- Valeur de la borne du nombre de statuts.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Groupes écrits à la reprise d'une préparée | Groupes actifs du créneau ; groupes appelés | Groupes appelés | Choix du porteur (« groupes crédités = groupes appelés ») | décidée par le porteur le 2026-11-30 |
| « Appel enregistré » et refus « déjà enregistré » | Toute séance ; enregistrée seulement | Séance enregistrée seulement | Une séance préparée s'ouvre pour être reprise (EX-36) | prévue, à relire (fiche 054) |
| Préparation reprise | Telle quelle ; inscrits mis à jour | Inscrits ajoutés depuis à « Attendu », partis retirés, pas de commentaire | EX-36 ; RM-03 à la date de la séance | prévue, à relire (fiche 054) |

## Questions pour le porteur

## À reporter

- CHANGELOG : Séances : une séance préparée s'enregistre comme un appel ; une séance annulée ou non planifiée refuse l'enregistrement (F-13, EX-36, EX-38).
- Architecture : passage `prepared` → `recorded` dans `sessionRecord.ts` ; `slotSessions` retiré.
- ETAT : levée du point « une séance préparée est vue comme appel fait ».
