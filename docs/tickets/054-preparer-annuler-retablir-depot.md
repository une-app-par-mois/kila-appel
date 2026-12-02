# 054 — Préparer, annuler, rétablir : dépôt

Statut : **découpé en 054a, 054c, 054b** (décision du porteur du 2026-11-30), **faits** (PR #182 vers `main`) · Jalon : 4 · Zone sensible : **oui** (passage à `recorded`, `group_count`, statuts écrits ; SEC-10 ; relances) · Trivial : non

Dépend de : **048** (règles des états), **051** (`sessionRecord.ts`), **053** (déclencheurs) · Fichiers touchés : `src/data/sessionStatesRepo.ts` (nouveau), `src/data/sessionStatesRepo.test.ts` (nouveau), `src/data/sessionRecord.ts` (reprise d'une séance préparée), `src/data/sessionRecordPrepared.test.ts` (nouveau), `src/data/sessionsRepo.ts` (lecture seulement : `isRecorded` selon l'état ; `slotSessions` supprimé ; l'écriture de l'appel est dans `sessionRecord.ts` depuis le 051), `src/hooks/useSessionState.ts` (nouveau), `src/hooks/useSessionState.test.tsx` (nouveau) — 7 fichiers ; plus, après les reports du lot J4-1 (048, 053) : `src/data/sessionsRepo.test.ts` (tests de `slotSessions` retirés, `isRecorded` selon l'état), `src/hooks/useRollCall.ts` (carte « Maintenant » à `state = 'recorded'`), `src/hooks/useRollCall.test.tsx`, un test garde-fou statique (`REPLACE INTO`, import de `src/__fixtures__`) : **environ 11 fichiers, à découper à la séance de lancement du lot J4-3** (zone sensible ; décision du porteur)

Découpé le 2026-11-30 (séance de découpage du jalon 4). **Découpé à nouveau le 2026-11-30** (séance de lancement du lot J4-3, décision du porteur), dans cet ordre : [054a](054a-depot-etats-seance.md) (dépôt des états et garde-fous ; fusionné, PR #149), [054c](054c-canrecord-enregistrement.md) (`canRecord` à l'écriture), [054b](054b-enregistrer-seance-preparee.md) (enregistrer une séance préparée). Pas de migration 4 : garde-fou statique « seul `sessionRecord.ts` écrit `group_count` » (décision du porteur du 2026-11-30). Cette fiche reste la référence du besoin ; le travail et les reports sont suivis dans les morceaux.

## Contexte

F-13 : préparer une séance à venir, annuler ou non planifier une séance, la rétablir. Le schéma porte les 4 états (`sessions.state`) et l'index unique (créneau, date) ; rien ne les écrit encore. `isRecorded` compte toute séance comme faite (IDEES du 2026-11-27, ticket 027), et la carte « Maintenant » suit la même règle depuis le 048 (D9) ; `slotSessions` n'a plus d'appelant depuis le 048 (D10). La migration 3 (053) refuse en base tout passage depuis `recorded` et un passage à `recorded` sans `group_count` valable (règle de `checkRows`).

## À lire

- `docs/PRD.md` EX-36, EX-38, RM-03, RM-05 ; `docs/CADRAGE.md` glossaire ; `docs/SECURITE.md` SEC-05, SEC-10
- Fiches 043d (règle stricte), 048, 051, 053 ; `src/hooks/dataChanged.ts` (`notifyDataChanged`, relances)

## Ce qui change

Plan à valider à la séance de lancement du lot J4-3 (zone sensible).

- `src/data/sessionStatesRepo.ts` (nouveau), chaque écriture dans une transaction, après les règles du 048 :
  - `prepare(slotId, date, statuses)` : séance préparable seulement ; crée la séance `prepared` ou remplace ses statuts ; statuts **Présent ou Excusé seulement** (« Attendu » est enregistré comme Présent) ; membres inscrits, à la date, à un groupe actif du créneau ; pas de commentaire ;
  - `cancel` et `unschedule` : refus si la séance est enregistrée (`ALREADY_RECORDED`, et refus de la base, 053) ; crée la ligne si elle n'existe pas ; une préparation garde ses statuts ;
  - `restore` : séance annulée ou non planifiée → `prepared` si elle a des statuts, sinon la ligne est supprimée (la date redevient « à venir » ou manquante) ;
  - séance préparée, annulée, non planifiée : `session_groups` = groupes actifs du créneau à l'écriture, `group_count` NULL (admis par le 043d sur une séance non enregistrée).
- `src/data/sessionRecord.ts` : enregistrer l'appel d'une séance **préparée** la fait passer à `recorded` en **une transaction** : **groupes appelés** (décision du porteur du 2026-11-30, même règle que le 052a ; la fiche disait « groupes rafraîchis (groupes actifs du créneau) »), `state` et `group_count` écrits dans la même instruction (053, 043d), statuts remplacés par ceux de l'appel, brouillon effacé. Une séance annulée ou non planifiée refuse l'enregistrement (`SESSION_CANCELLED`).
- `src/data/sessionsRepo.ts` (lectures ; l'écriture de l'appel est dans `src/data/sessionRecord.ts` depuis le 051) : `isRecorded` ne voit que `recorded` ; « Appel enregistré » et le refus « déjà enregistré » ne valent que pour une séance enregistrée ; `slotSessions` **supprimé** (sans appelant depuis le 048), avec ses tests.
- Reports du lot J4-1 (048, 053), à intégrer au plan :
  - **ensemble** : `isRecorded` (`sessionsRepo.ts`), le refus « déjà enregistré » de `recordSession` (`sessionRecord.ts`), la carte « Maintenant » (`useProposedSession`, `src/hooks/useRollCall.ts`) et l'écran d'appel (`useRollCallTarget`) passent à `state = 'recorded'` (048, D9) ;
  - `recordSession` (`src/data/sessionRecord.ts` depuis le 051 ; `sessionsRepo.record` ne fait que l'appeler) fait passer `prepared` → `recorded` (UPDATE dans la transaction) au lieu de `ALREADY_RECORDED`, et refuse `cancelled` et `unscheduled` avec leur propre code ;
  - `recordSession` revérifie l'occurrence à l'écriture (date du créneau, saison ; déjà fait au 051 : `isSlotDate`, saison active, groupes de la saison du créneau) et applique `canRecord` (048, D15 : refus avant l'heure de début, Q3), **toujours pas appliqué au 051** (report du lot J4-2) ;
  - toutes les écritures d'état dans `db.transaction` (`RAISE(ABORT)` n'annule que l'instruction refusée, 053) ;
  - garde-fous statiques : refus de `REPLACE INTO` et d'`INSERT OR REPLACE` dans `src` hors tests (ils contourneraient les déclencheurs) ; refus d'un import de `src/__fixtures__` depuis le code de l'appli (`forceState` retire les déclencheurs) ;
  - idée du déclencheur `BEFORE UPDATE OF group_count` écartée par le porteur le 2026-11-30 : pas de migration 4, garde-fou statique « seul `sessionRecord.ts` écrit `group_count` » (054a).
- `src/hooks/useSessionState.ts` (nouveau) : état de la séance (créneau, date), `prepare`, `cancel`, `unschedule`, `restore` ; `notifyDataChanged()` après chaque écriture (les relances se recalculent).

## Critères d'acceptation

- [ ] EX-36 : une séance préparée n'est comptée nulle part : statistiques, historique, alertes, export, rapport et « Appel enregistré » l'ignorent ; elle reste un appel manquant après sa fin et sa relance part.
- [ ] EX-36 : statut Absent ou Retard refusé dans une préparation (`STATUS_INVALID`) ; préparation d'une séance commencée ou à plus de 7 jours refusée.
- [ ] EX-38 : annuler ou non planifier une séance enregistrée refusé, par le dépôt et par la base ; une séance annulée ne réclame plus d'appel et n'a plus de relance.
- [ ] EX-38 : rétablir une séance annulée préparée rend la préparation intacte ; sans préparation, la ligne disparaît.
- [ ] 043d, RM-03 : préparée puis enregistrée : `group_count` = nombre de groupes appelés, statuts de l'appel seuls ; la sauvegarde suivante est acceptée (`verifyBackup`).
- [ ] RM-05 : une seule séance par créneau et par date, quel que soit l'état.
- [ ] SEC-05, ABS-04.

## Tests attendus

- `src/data/sessionStatesRepo.test.ts` : préparer, annuler, non planifier, rétablir ; refus (séance enregistrée, statut interdit, hors fenêtre) ; lectures (`statsRepo`, `sessionsRepo.history`, `alertsRepo`) qui ignorent préparée et annulée.
- `src/data/sessionRecordPrepared.test.ts` : « 043d préparée puis enregistrée : group_count figé », groupe ajouté au créneau entre-temps, statuts remplacés, sauvegarde acceptée.
- `src/hooks/useSessionState.test.tsx` : `notifyDataChanged` appelé à chaque écriture.

## Hors périmètre

- Écrans (055, 056, 057) ; séances d'un créneau modifié ou supprimé (058) ; contrôle de la sauvegarde (059).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement du lot J4-3.
- Taille : environ 11 fichiers après les reports du lot J4-1 ; découpage à poser à la séance de lancement (zone sensible : décision du porteur), par exemple garde-fous statiques et déclencheur de `group_count` dans un ticket à part.
- Report du 043d : tout passage à `recorded` fige `group_count` (ici, la reprise d'une préparation).
- Q12 (préparation écrite seulement sur « Enregistrer la préparation ») : le dépôt écrit la préparation entière en une fois ; appliquée, en attente du porteur (055).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Rétablir | Toujours `prepared` ; `prepared` si statuts, sinon ligne supprimée | `prepared` si statuts, sinon ligne supprimée | EX-38 : « une préparation revient intacte » ; sans statuts, rien à garder | prévue, à relire |
| `group_count` d'une séance non enregistrée | NULL ; nombre de groupes | NULL, fixé seulement au passage à `recorded` | Admis par le 043d ; les groupes peuvent changer avant le jour venu | prévue, à relire |
| « Appel enregistré » et refus « déjà enregistré » | Toute séance ; enregistrée seulement | Séance enregistrée seulement | Une séance préparée s'ouvre pour être reprise (EX-36) | prévue, à relire |
| Préparation reprise | Telle quelle ; inscrits mis à jour | Inscrits ajoutés depuis à « Attendu », partis retirés, pas de commentaire | EX-36 ; RM-03 à la date de la séance | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Séances : préparer, annuler, non planifier et rétablir une séance (données ; écrans aux 055 à 057) (F-13, EX-36, EX-38).
- Architecture : `src/data/sessionStatesRepo.ts`, `src/hooks/useSessionState.ts` ; passage `prepared` → `recorded` dans `sessionRecord.ts`.
- CONFORMITE (ABS-08, Q9) : la note du lot J4-2 couvre aussi les séances préparées et annulées (aucune donnée personnelle nouvelle) ; la compléter si besoin à l'intégration.
- `docs/IDEES.md` : ligne du 2026-11-27 sur `slotSessions` qui ne filtre pas l'état marquée faite (054 : `slotSessions` supprimé, `isRecorded` selon l'état) à l'intégration.
