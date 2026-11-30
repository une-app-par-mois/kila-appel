# 051 — Appel d'un créneau ponctuel ou à plusieurs groupes : enregistrement et brouillon

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (brouillon d'appel EX-14, `group_count` et RM-03 : calculs affichés, sauvegarde) · Trivial : non

Dépend de : **048** (type commun, dates d'un ponctuel), **049** (créneau à plusieurs groupes) · Fichiers touchés : `src/data/sessionRecord.ts` (nouveau : `record` sorti de `sessionsRepo.ts`, qui est à 299 lignes), `src/data/sessionRecord.test.ts` (nouveau), `src/data/sessionsRepo.ts` (`record` délègue), `src/staticChecks.test.ts` (liste EX-14 : `sessionsRepo.ts` remplacé par `sessionRecord.ts`, même nombre de lignes ; le fichier est à 300), `src/data/draftsRepo.ts`, `src/data/draftsRepo.test.ts`, `src/data/draftGroupName.ts` (noms joints), `src/hooks/useRollCall.ts` (appels manquants : tous les groupes ; casts `as WeeklySlot[]` retirés), `src/hooks/useRollCall.test.tsx`, `src/config/libelles/commun.ts` (`joinNames`) — 10 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-2.

## Contexte

`record` n'écrit qu'un groupe et refuse un ponctuel (`weekday IS NOT NULL`, l. 105) ; le brouillon est identifié par son groupe (`sameCall`, l. 51-56) ; un appel manquant ne nomme qu'un groupe (IDEES du 2026-11-27, ticket 027). Le schéma porte déjà plusieurs groupes par séance (`session_groups`) et par brouillon (`roll_call_draft_groups`), et `group_count` (migration 2).

## À lire

- `docs/PRD.md` : EX-14, EX-15, EX-33, EX-34, RM-03, RM-05 ; `docs/SECURITE.md` SEC-05, SEC-10 ; `docs/ARCHITECTURE.md` §4.2
- Fiches 011 (brouillon), 043, 043b, 043d (règle stricte : tout passage à `recorded` fige `group_count`)
- `src/data/sessionsRepo.ts` (l. 82-170), `src/data/draftsRepo.ts`, `src/hooks/useRollCall.ts` (l. 158-191), `src/staticChecks.test.ts` (l. 241-265)

## Ce qui change

Plan à valider à la séance de lancement du lot J4-2 (zone sensible).

- `src/data/sessionRecord.ts` (nouveau), `record` dans une transaction :
  - **appel de créneau** : hebdomadaire ou ponctuel ; date du créneau (`isSlotDate` du 048), heure du créneau, jamais future ; les groupes écrits sont **tous les groupes actifs du créneau** lus en base au moment de l'écriture (`session_groups`), un groupe archivé n'est pas écrit ; `group_count` = nombre de groupes écrits, dans la même transaction (043d) ;
  - **appel sans créneau** (EX-39) : inchangé, un groupe ;
  - l'entrée garde `groupId` : groupe choisi d'un appel sans créneau, ou l'un des groupes actifs du créneau (contrôle) ; aucun appelant ne change ;
  - RM-03 : chaque membre de la liste est inscrit, à la date, à **l'un** des groupes écrits (`NOT_ENROLLED` sinon) ; un membre inscrit à deux groupes du créneau n'a qu'une présence (Q13) ;
  - RM-05 : refus `ALREADY_RECORDED` s'il existe une séance de ce créneau à cette date (la reprise d'une séance préparée est au 054) ;
  - le brouillon de cet appel disparaît dans la même transaction.
- `src/data/sessionsRepo.ts` : `record` appelle `sessionRecord.ts` ; plus aucune table du brouillon nommée ici.
- `src/staticChecks.test.ts` : la liste EX-14 des fichiers autorisés remplace `src/data/sessionsRepo.ts` par `src/data/sessionRecord.ts` (le fichier reste à 300 lignes).
- `src/data/draftsRepo.ts` : un brouillon de créneau est identifié par **créneau + date** (plus par son groupe) ; il enregistre tous les groupes actifs du créneau ; `groupName` = noms joints (« Poussins et Benjamins ») ; un appel sans créneau reste identifié par son groupe ; `resumable` faux si plus aucun groupe du créneau n'est actif.
- `src/data/draftGroupName.ts` : noms joints de tous les groupes du brouillon (restauration, ticket 014e).
- `src/hooks/useRollCall.ts` : `loadMissingRollCalls` nomme tous les groupes actifs du créneau (`groupName` joint, `groupIds`) ; les `as WeeklySlot[]` disparaissent (type commun du 048, `Slot.dates` du 049b ou lu ici). Report du lot J4-1 : `SlotSchedule` est un **type à deux cas** depuis le 048 (hebdomadaire `{ weekday: Weekday; dates?: never }`, ponctuel `{ weekday: null; dates }`) ; chaque créneau lu doit construire le bon cas, un ponctuel sans ses dates ne compile pas.
- Report du lot J4-1 (048, D15) : `canRecord` (`src/domain/sessionStates.ts`, refus avant l'heure de début, Q3) n'est appliqué ni à l'écran ni à l'écriture ; il l'est dans `record()` au 054. Si le plan du 051 l'applique déjà dans `sessionRecord.ts`, le noter pour le 054.
- `src/config/libelles/commun.ts` : `joinNames` (« A », « A et B », « A, B et C »), utilisé aussi par le 050 et le 052.

## Critères d'acceptation

- [ ] EX-34, RM-03 : appel d'un créneau à deux groupes : une séance, deux lignes `session_groups`, `group_count` = 2 ; chaque présence compte pour le groupe du membre dans les statistiques, l'export CSV et le rapport PDF (une seule séance commune).
- [ ] 043d : la sauvegarde qui suit (`verifyBackup`) est acceptée ; un groupe archivé du créneau n'est pas écrit et `group_count` = 1.
- [ ] EX-33 : appel d'une date passée d'un ponctuel enregistré ; une date hors de ses dates refusée (`NOT_A_SLOT_SESSION`).
- [ ] RM-05 : deuxième appel du même créneau à la même date refusé.
- [ ] RM-03 : un membre inscrit à aucun des groupes refusé (`NOT_ENROLLED`) ; inscrit aux deux : une présence.
- [ ] EX-14 : brouillon d'un appel à deux groupes repris tel quel ; effacé à l'enregistrement, jamais celui d'un autre appel ; seuls les fichiers autorisés nomment ses tables (contrôle statique vert).
- [ ] EX-17 : un appel manquant d'un créneau à deux groupes nomme les deux.
- [ ] SEC-05, ABS-04 : requêtes paramétrées, aucun nom dans une erreur.

## Tests attendus

- `src/data/sessionRecord.test.ts` : « RM-03 séance commune à deux groupes », « RM-03 group_count = 2 puis verifyBackup », « RM-03 groupe archivé non écrit », « RM-05 », « EX-33 ponctuel », « RM-03 membre inscrit aux deux groupes », séance commune lue par `statsRepo`, `attendanceExportRepo` et `reportRepo` (une séance, présences par groupe).
- `src/data/draftsRepo.test.ts` : « EX-14 brouillon à deux groupes », identification par créneau et date, appel sans créneau inchangé.
- `src/hooks/useRollCall.test.tsx` : appel manquant qui nomme les deux groupes.
- Tests existants de `record` (`sessionsRepo.test.ts`) : verts sans changement.

## Hors périmètre

- Écran de l'appel à plusieurs groupes (052) ; séance préparée reprise à l'enregistrement (054).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement du lot J4-2.
- Q13 (membre inscrit à deux groupes du même créneau) appliquée, en attente du porteur.
- Report du 043d : tout passage d'une séance à `recorded` fige `group_count` (ici à l'enregistrement ; au 054 à la reprise d'une préparation).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Membre inscrit à deux groupes du même créneau (Q13) | Une fois, dans le premier groupe par ordre alphabétique, présence pour les deux ; dans les deux sections | Une fois, une présence ; RM-03 la compte pour chacun de ses groupes | Recommandation ; une seule ligne `attendances` par séance et membre ; file du porteur | en attente du porteur |
| Séance commune | Une séance par groupe ; une séance, plusieurs groupes | Une ligne `sessions`, une ligne `session_groups` par groupe actif, `group_count` = nombre écrit ; groupe archivé non écrit | Schéma existant ; RM-03 par groupe d'inscription ; 043d | prévue, à relire |
| Entrée de `record` | Liste de groupes passée par l'écran ; groupes lus en base | `groupId` gardé (EX-39, ou un groupe du créneau en contrôle) ; groupes écrits lus en base | Le dépôt décide des groupes crédités (RM-03), aucun appelant changé | prévue, à relire |
| Idée « figer les groupes crédités d'une séance » (IDEES, 2026-11-27) | Ticket à part ; réglée | Réglée par `group_count` (043, 043b) et l'écriture de tous les groupes ici | Le cas de secours de RM-03 ne s'applique plus à une séance commune | prévue, à relire |
| Fichier plein (`sessionsRepo.ts`, 299 lignes) | Ajouter ; sortir `record` | `src/data/sessionRecord.ts` | Fichiers de 300 lignes au plus | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : un seul appel pour un créneau à plusieurs groupes ou pour une date d'un créneau ponctuel ; chaque présence compte pour le groupe du membre (F-10, F-11, EX-33, EX-34, RM-03).
- Architecture : `src/data/sessionRecord.ts` (enregistrement d'un appel) ; brouillon identifié par créneau et date ; liste EX-14 de `staticChecks.test.ts`.
- `docs/IDEES.md` : lignes du 2026-11-27 « figer les groupes crédités » et « l'appel manquant doit nommer tous les groupes » marquées faites (051) à l'intégration.
