# 052a — Données : l'enregistrement crédite les groupes appelés

Statut : fait (PR #182 vers `main` ; PR #147 dans le groupe, 2026-11-30, relu par le porteur) · Jalon : 4 · Zone sensible : oui (RM-03, `group_count`, passage à `recorded`, lecture du brouillon) · Trivial : non

Dépend de : **051** · Fichiers touchés : `src/domain/validation.ts`, `src/data/sessionRecord.ts`, `src/data/sessionRecord.test.ts`, `src/data/sessionRecordCommon.test.ts` (nouveau), `src/data/sessionsRepo.test.ts`, `src/data/sessionStateTriggers.test.ts`, `src/data/draftsRepo.test.ts` (appels à `record`), `src/__fixtures__/e2eBackup.ts`, `src/hooks/useRollCall.test.tsx` (l. 140), `src/app/appel.tsx` (une ligne), `src/domain/validation.test.ts` (deux lignes, type seulement) — 11 fichiers, plus cette fiche

Premier morceau du 052 (`docs/tickets/052-ecran-appel-plusieurs-groupes.md`), découpé par le porteur le 2026-11-30 en 052a, 052b, 052c, 052d. Lot J4-3 (050, 052a, 054a), 052a fusionné en premier (décidée par le porteur le 2026-11-30).

## Contexte

Report du lot J4-2 (051) : `recordSession` écrit les groupes actifs du créneau **lus à l'enregistrement**, qui peuvent différer de ceux de l'appel si le créneau change pendant l'appel. Règle du porteur (2026-11-30) : **groupes crédités = groupes appelés**, de bout en bout. Ce morceau change l'entrée de l'enregistrement et sa règle ; l'écran (sections, groupes de la cible) suit au 052b.

## À lire

- Fiches 051, 052 (reports du lot J4-2), 043d (`group_count` figé)
- `src/data/sessionRecord.ts`, `src/data/draftsRepo.ts` (`resumable`), `src/domain/validation.ts`

## Ce qui change

- `src/domain/validation.ts` : `RollCallInput.groupIds: number[]` remplace `groupId` ; liste non vide, sans case vide, entiers positifs, sans doublon, 50 au plus (`ROLL_CALL_GROUPS_MAX`) ; appel sans créneau : exactement un groupe (refus inatteignable depuis l'écran, garde-fou du dépôt).
- `src/data/sessionRecord.ts`, appel de créneau : un brouillon de **cet** appel (même créneau, même date) qui ne peut plus être repris bloque l'enregistrement (`DRAFT_IN_PROGRESS`, rien d'écrit ni d'effacé) ; avec un brouillon repris, chaque groupe reçu est un groupe du brouillon, de la saison du créneau, et l'un d'eux au moins est actif et lié au créneau ; sans brouillon, chaque groupe reçu est actif, lié au créneau et de sa saison ; sinon `NOT_FOUND`, rien d'écrit. `session_groups` = exactement les groupes reçus ; `group_count` = `count(*)` des lignes écrites, dans la même transaction ; `checkEnrolled` contrôle les groupes reçus. Ordre des refus inchangé : à la place du contrôle du 051, seulement l'appartenance (groupe de la saison du créneau, actif et lié, ou inscrit au brouillon de cet appel : `NOT_FOUND`) ; le contrôle du brouillon (`DRAFT_IN_PROGRESS`, inclusion dans ses groupes, un groupe encore actif et lié) vient après RM-05 (deuxième revue de code).
- `src/app/appel.tsx` : envoie `groupIds: [target.group.id]` (l'écran n'appelle qu'un groupe jusqu'au 052b).

## Critères d'acceptation

- [x] RM-03 : un groupe ajouté au créneau pendant l'appel n'est pas crédité.
- [x] RM-03 : un groupe archivé ou retiré du créneau pendant l'appel, dans le brouillon de cet appel, est crédité (`group_count` = 2) ; `verifyBackup` accepte la sauvegarde.
- [x] Sans brouillon, groupe archivé : `NOT_FOUND`, rien d'écrit ; brouillon qui ne peut plus être repris (y compris d'une saison inactive) : `DRAFT_IN_PROGRESS`, brouillon et statuts gardés.
- [x] Brouillon repris : un groupe ajouté au créneau pendant l'appel, hors du brouillon, est refusé (`NOT_FOUND`), brouillon gardé.
- [x] Groupe d'un autre brouillon (autre date, autre créneau, sans créneau) ou d'une autre saison : `NOT_FOUND`.
- [x] Tableau à trou (`[, 5]`) : `GROUP_REQUIRED` ; longueur bornée avant `Array.from` (`new Array(1e6)` refusé sans être matérialisé).
- [x] Ordre des refus : date hors saison puis séance déjà enregistrée passent avant un brouillon qui ne peut plus être repris (`DATE_OUTSIDE_SEASON`, `ALREADY_RECORDED`).
- [x] Groupe retiré du créneau, dans le brouillon : compté par les statistiques, `verifyBackup` accepte (`session_groups` hors de `slot_groups`).
- [x] Validation de `groupIds` ; appel sans créneau à deux groupes refusé.
- [x] Membre inscrit seulement à un groupe non appelé : `NOT_ENROLLED`.
- [x] ABS-04 : aucun nom dans les refus ni au journal.

## Tests attendus

- `src/data/sessionRecordCommon.test.ts` : lecture par les statistiques, l'export CSV et le rapport (sortie de `sessionRecord.test.ts`) ; règles des groupes appelés ci-dessus.
- `src/data/sessionRecord.test.ts` : tests multi-groupes réécrits avec `groupIds` (le brouillon du jeu fictif porte les deux groupes) ; validation de `groupIds`, tableaux à trou compris. Le test « group_count = 2 puis verifyBackup » y est fondu dans le premier test (`group_count`) ; `verifyBackup` est vérifié dans `sessionRecordCommon.test.ts`, sur le cas plus dur du groupe archivé.
- `src/data/sessionsRepo.test.ts` : le test EX-04 efface d'abord le brouillon du jeu fictif (sinon `DRAFT_IN_PROGRESS`) ; attente `NOT_FOUND` inchangée.

## Hors périmètre

- `DraftTarget`, `RollCallDraft`, `useRollCallTarget`, `useRoster`, sections de l'écran (052b) ; `errors.ts`, `commun.ts` (054a) ; reprise d'une préparation (054b).

## Questions prévues

Séance de lancement du lot J4-3 (2026-11-30) : plan de la zone sensible validé par le porteur ; règle du brouillon décidée par le porteur (voir « Décisions »).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 052 et lot J4-3 | 052a à 052d ; un seul ticket | 052a à 052d ; lot J4-3 = 050, 052a, 054a ; 052a fusionné en premier | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Groupes crédités | Groupes appelés ; groupes actifs du créneau à l'enregistrement | Groupes appelés, de bout en bout | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Groupe appelé archivé ou retiré du créneau pendant l'appel | Crédité s'il est dans le brouillon de cet appel (brouillon qui peut être repris) ; refusé | Crédité s'il est dans le brouillon de cet appel et qu'un groupe appelé est encore actif ; sans brouillon, `NOT_FOUND`, rien n'est perdu | Choix du porteur ; 054b suivra la même règle | décidée par le porteur le 2026-11-30 |
| Forme de l'entrée | `groupIds: number[]` à la place de `groupId` ; garder `groupId` et ajouter la liste | `groupIds` seul | Un mot par notion, aucune double source | à relire |
| Borne du nombre de groupes | 50 ; aucune ; celle de `validateSlot` | 50 (`ROLL_CALL_GROUPS_MAX`) ; même borne partout : la création du créneau la reçoit au 052b | Une borne limite la taille des requêtes `IN (…)` ; contradicteur : bornes différentes entre créneau et appel | contestée, changée par le porteur le 2026-11-30 (« même borne partout ») |
| Codes des refus de `groupIds` | Codes existants ; nouveaux codes | `GROUP_REQUIRED` (vide, à trou, non entier, plus de 50, deux groupes sans créneau), `GROUP_DUPLICATE` (doublon) ; groupe non appelable : `NOT_FOUND` | Aucun nouveau code ; cas inatteignables depuis l'écran | à relire |
| Appel sans créneau à deux groupes | `GROUP_REQUIRED` ; accepter | `GROUP_REQUIRED`, documenté en commentaire : inatteignable depuis l'écran (un groupe choisi), garde-fou du dépôt | EX-39 : un appel sans créneau porte un groupe | à relire |
| Brouillon repris : groupes reçus hors du brouillon | `NOT_FOUND` ; accepter un groupe actif lié au créneau | `NOT_FOUND`, rien d'écrit, brouillon gardé | Revue de code : « groupes crédités = groupes appelés » aussi dans la couche données ; un groupe ajouté au créneau pendant l'appel ne doit pas entrer par l'envoi | changée après revue, à présenter au porteur |
| Brouillon de cet appel qui ne peut plus être repris | `DRAFT_IN_PROGRESS` ; laisser passer un groupe nouvellement lié | `DRAFT_IN_PROGRESS`, rien d'écrit, brouillon et statuts gardés (code et libellé existants : « Un autre appel est en cours. ») | Revue de sécurité F2 : l'envoi d'un groupe lié ensuite effaçait le brouillon et ses statuts ; règle du 051 (un brouillon non reprenable bloque jusqu'à l'abandon) | changée après revue, à présenter au porteur |
| « Au moins un groupe appelé encore actif » | Exiger un groupe reçu actif et lié au créneau, en plus du brouillon qui peut être repris ; seulement le brouillon | Les deux (avec un brouillon repris) | Un appel ne peut pas créditer seulement des groupes archivés ou retirés ; les deux conditions coïncident quand l'écran envoie les groupes du brouillon (052b) | à relire |
| `RollCallDraft` et `DraftTarget` | Inchangés ici ; changés ici | Inchangés (052b) | Découpage du porteur | à relire |
| État intermédiaire de l'écran | N'envoyer que son groupe jusqu'au 052b ; envoyer tous les groupes du créneau | Son groupe seul | Cohérent avec la liste affichée (un groupe) ; un groupe du créneau non affiché n'est plus crédité | à relire |
| Test hors du plan `src/domain/validation.test.ts` (typage de `groupIds`) | Retoucher deux lignes ; garder `groupId` à côté de `groupIds` | 11 fichiers, `validation.test.ts` retouché pour le type seulement (l. 156 et 220), aucune attente changée | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Type de sortie de `validateRollCall` | `groupIds: [number, ...number[]]` ; `number[]` et contrôle redondant dans le dépôt | Tuple non vide (`CalledGroups`) | Le typage strict garantit le premier groupe d'un appel sans créneau, sans code mort | à relire |

## Questions pour le porteur

Aucune en attente (question sur `src/domain/validation.test.ts` répondue par le porteur le 2026-11-30, voir « Décisions »).

## À reporter

- CHANGELOG : Appel : l'enregistrement crédite les groupes appelés ; un groupe ajouté au créneau pendant l'appel n'est pas crédité, un groupe archivé ou retiré pendant l'appel l'est s'il est dans le brouillon (RM-03, F-11).
- Architecture : §4.2, `recordSession` reçoit `groupIds` (groupes appelés) ; groupes crédités = groupes appelés, vérifiés contre le créneau et le brouillon de cet appel.
- 052b : `DraftTarget.groupIds`, `RollCallDraft.groupIds`, `target.groups`, `useRoster` multi-groupes ; `appel.tsx` envoie `target.groups`.
- 052b : même borne à la création du créneau (`slotRules.validateGroupIds`), avec un code et un libellé qui la nomment (« 50 groupes au plus. ») ; partager l'aide de validation de liste entre `slotRules.ts` et `validation.ts` (doublon relevé par la revue ; décision du porteur du 2026-11-30, « même borne partout »).
- 052b : commentaire d'en-tête de `src/data/draftsRepo.ts` (« Seul ce dépôt le lit ») devenu faux : `sessionRecord.ts` lit aussi le brouillon de l'appel (groupes et `resumable`).
- 052b : libellé de `DRAFT_IN_PROGRESS` (« Un autre appel est en cours. ») inexact quand le brouillon bloquant est celui de ce même appel (cas inatteignable depuis l'écran avant le 052b) ; `commun.ts` est au 054a.
- 054b : reprise d'une préparation, même règle (groupes appelés).
- Fiche 052 : noter le découpage en 052a à 052d (intégration).
- `src/staticChecks.test.ts` (l. 241-243, repris par le 054a) : le commentaire EX-14 dit que `sessionRecord.ts` nomme les tables du brouillon pour l'effacement à l'enregistrement ; il les lit aussi désormais (groupes du brouillon de cet appel, jamais pour une statistique). Test vert sans changement ; commentaire à mettre à jour à l'intégration.

### Non vérifié

- Test `new Array(1e6)` : vert avant comme après la correction (`Array.from` d'un million de cases reste rapide sur Node) ; il garde le refus, pas la non-matérialisation, qui n'est vue qu'à la lecture du code.

- Requêtes vérifiées sur `node:sqlite` seulement, jamais sur expo-sqlite ni sous Hermes.
- Aucun écran vu sur un appareil ; `appel.tsx` change d'une ligne, sans test d'écran nouveau.
