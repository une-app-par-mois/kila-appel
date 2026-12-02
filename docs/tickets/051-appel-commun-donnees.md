# 051 — Appel d'un créneau ponctuel ou à plusieurs groupes : enregistrement et brouillon

Statut : fait (PR #182 vers `main` ; PR #145 dans le groupe, relecture du porteur) · Jalon : 4 · Zone sensible : **oui** (brouillon d'appel EX-14, `group_count` et RM-03 : calculs affichés, sauvegarde) · Trivial : non

Dépend de : **048** (type commun, dates d'un ponctuel), **049** (créneau à plusieurs groupes) · Fichiers touchés : `src/data/sessionRecord.ts` (nouveau : `record` sorti de `sessionsRepo.ts`, qui est à 299 lignes), `src/data/sessionRecord.test.ts` (nouveau), `src/data/sessionsRepo.ts` (`record` délègue), `src/staticChecks.test.ts` (liste EX-14 : `sessionsRepo.ts` remplacé par `sessionRecord.ts`, même nombre de lignes ; le fichier est à 300), `src/data/draftsRepo.ts`, `src/data/draftsRepo.test.ts`, `src/data/draftGroupName.ts` (noms joints), `src/hooks/useRollCall.ts` (appels manquants : tous les groupes ; casts `as WeeklySlot[]` retirés), `src/hooks/useRollCall.test.tsx`, `src/data/draftGroupName.test.ts` — 10 fichiers (réels, corrigés à l'intégration du lot J4-2 : `src/config/libelles/commun.ts` non touché, `joinFr` de `src/config/libelles/outils.ts` repris ; `src/data/draftGroupName.test.ts` touché à sa place ; pas de 11e fichier)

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
- `src/config/libelles/commun.ts` : `joinNames` (« A », « A et B », « A, B et C »), utilisé aussi par le 050 et le 052. Fait autrement : `joinFr` de `src/config/libelles/outils.ts` repris, `commun.ts` non touché (voir Décisions).

## Critères d'acceptation

Vérifiés par Jest et `node:sqlite` (`sessionRecord.test.ts`, `draftsRepo.test.ts`, `useRollCall.test.tsx`, contrôle statique), aucun écran nouveau ni appareil.

- [x] EX-34, RM-03 : appel d'un créneau à deux groupes : une séance, deux lignes `session_groups`, `group_count` = 2 ; chaque présence compte pour le groupe du membre dans les statistiques, l'export CSV et le rapport PDF (une seule séance commune).
- [x] 043d : la sauvegarde qui suit (`verifyBackup`) est acceptée ; un groupe archivé du créneau n'est pas écrit et `group_count` = 1.
- [x] EX-33 : appel d'une date passée d'un ponctuel enregistré ; une date hors de ses dates refusée (`NOT_A_SLOT_SESSION`).
- [x] RM-05 : deuxième appel du même créneau à la même date refusé.
- [x] RM-03 : un membre inscrit à aucun des groupes refusé (`NOT_ENROLLED`) ; inscrit aux deux : une présence.
- [x] EX-14 : brouillon d'un appel à deux groupes repris tel quel ; effacé à l'enregistrement, jamais celui d'un autre appel ; seuls les fichiers autorisés nomment ses tables (contrôle statique vert).
- [x] EX-17 : un appel manquant d'un créneau à deux groupes nomme les deux.
- [x] SEC-05, ABS-04 : requêtes paramétrées, aucun nom dans une erreur.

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
| Plan de la zone sensible (10 fichiers), lot J4-2 en parallèle avec le 049b fusionné en premier ; 11e fichier (`sessionRecordCommon.test.ts`) seulement si `sessionRecord.test.ts` dépasse 300 lignes ; supprimer un groupe efface toujours l'appel en cours qui le contient (`groupsRepo.ts` hors ticket) | — | Plan appliqué ; `sessionRecord.test.ts` à 300 lignes : 10 fichiers, pas de 11e | Séance de lancement du lot J4-2 | décidée par le porteur le 2026-11-30 |
| `joinNames` dans `commun.ts` (fiche) | Nouveau `joinNames` ; reprendre `joinFr` de `src/config/libelles/outils.ts` | `joinFr` repris, `commun.ts` non touché ; fiches 050 et 052 à corriger à l'intégration | Même règle « A », « A et B », « A, B et C » déjà en place ; un mot par notion | à relire |
| Ordre des noms joints (brouillon, restauration, appel manquant) | Par nom puis identifiant ; par identifiant | Par nom puis identifiant (`ORDER BY g.name, g.id`, comme `slotsRepo`) | Même ordre que les groupes d'un créneau à l'écran | à relire |
| Noms d'un brouillon | Groupes enregistrés à sa création ; groupes actuels du créneau | Ceux enregistrés à sa création (`roll_call_draft_groups`), archivés compris | Le brouillon est repris tel quel (EX-14) ; un groupe supprimé part en cascade | à relire |
| Groupes écrits à l'enregistrement | Ceux du brouillon ; ceux du créneau lus en base | Groupes actifs du créneau lus en base dans la transaction | Le dépôt décide des groupes crédités (RM-03) | à relire |
| Brouillon existant à un seul groupe d'un créneau devenu commun | Repris ; refusé ; migré | Repris (même créneau et date) ; l'enregistrement écrit tous les groupes actifs ; aucune migration | Facile à défaire, aucune donnée réécrite | à relire |
| `canRecord` (048, D15) dans `sessionRecord.ts` | Appliqué ici ; au 054 | Non appliqué : reste au 054 | Hors plan validé ; à noter pour le 054 | à relire |
| `MissingRollCall` | Remplacer `groupId` par `groupIds` ; garder `groupId` et ajouter `groupIds` | `groupId` (premier groupe actif) gardé, `groupIds` ajouté, `groupName` joint | Aucun appelant changé ; le filtre de `useHistory.ts` passe à `groupIds` au 057 (À reporter) | à relire |
| Créneaux ponctuels des tests | Par `slotsRepo` ; en SQL | Insérés en SQL dans les tests | `slotsRepo` ne crée pas encore de ponctuel (049b) | à relire |
| Cas limites | — | Saison inactive : `NOT_FOUND` ; membre archivé : `NOT_ENROLLED` ; liste vide enregistrée ; date future ou ponctuel sans date : `NOT_A_SLOT_SESSION` | Même règles qu'aujourd'hui, testées dans `sessionRecord.test.ts` | à relire |
| `resumable` d'un brouillon de créneau | Un groupe du brouillon actif et lié au créneau ; un groupe actif quelconque du créneau | Saison active et au moins un groupe **du brouillon** (`roll_call_draft_groups`) encore actif, de la saison et lié au créneau ; `sameCall` rend faux pour un brouillon qui ne peut plus être repris (`DRAFT_IN_PROGRESS`, abandon depuis l'accueil), et `ensure` ne le réutilise pas | 1re passe : aligné sur `sameCall` (groupe quelconque du créneau) ; 2e passe : un brouillon dont tous les groupes sont archivés se rouvrait sur la liste d'un autre groupe et ses statuts étaient perdus | changée après revue (2e passe) : groupes du brouillon ; sameCall aligné |
| Groupes crédités d'un appel de créneau | Groupes actifs du créneau à l'enregistrement (plan) ; groupes appelés (ceux du brouillon ou de l'écran) | Plan gardé au 051 : groupes actifs du créneau à l'enregistrement | Règle « groupes crédités = groupes appelés » tranchée au 052 | décidée par le porteur le 2026-11-30 : règle « groupes crédités = groupes appelés » tranchée au 052 |
| `groupId` d'un brouillon à plusieurs groupes | Plus petit identifiant ; premier groupe utilisable par nom puis identifiant | Premier groupe utilisable (actif, et lié au créneau) par nom puis identifiant, sinon le premier | Revue et contradicteur : un seul « premier groupe » partout, le même que `MissingRollCall.groupId` | changée après contradiction (et revue) |
| Groupes d'une autre saison liés au créneau (lien forgé, sauvegarde modifiée) | Écrits ; ignorés | Ignorés à l'enregistrement et dans le brouillon (`g.season_id = sl.season_id`) ; leur membre est refusé (`NOT_ENROLLED`) | Revue de sécurité M1 (RM-03) : l'ancien `record` contrôlait la saison du groupe | changée après revue |
| Brouillon d'un créneau : groupe de l'appel hors du créneau ou archivé | Accepté comme avant ; refusé | Refusé (`NOT_FOUND`) à la création | Plan validé (« groupId groupe actif du créneau sinon NOT_FOUND ») ; l'écran ne passe que des groupes actifs du créneau | à relire |
| `group_count` | Nombre de groupes de la liste ; `count(*)` des lignes `session_groups` écrites | `count(*)` des lignes écrites, comme avant | Garde verts sans changement les tests du 043 (`sessionsRepo.test.ts`) | à relire |
| Casts `as WeeklySlot[]` de `useRollCall.ts` (fiche : retirés) | Retirés ici ; après la fusion du 049b | Retirés tous les deux, avec l'import de `WeeklySlot` : le type `Slot` à deux cas du 049b suffit ; `slot_dates` non lues dans le hook | Consigne de l'IA principale (lot J4-2) ; test « EX-33 EX-17 appel manquant d'un ponctuel créé par slotsRepo » | décidée par le porteur le 2026-11-30 (second tour, après la fusion du 049b) |

## Questions pour le porteur

Aucune nouvelle : aucun test existant hors des fichiers du plan n'a dû changer ; Q13 reste en attente du porteur (ligne ci-dessus).

## À reporter

- CHANGELOG : Appel : un seul appel pour un créneau à plusieurs groupes ou pour une date d'un créneau ponctuel ; chaque présence compte pour le groupe du membre (F-10, F-11, EX-33, EX-34, RM-03).
- Architecture : `src/data/sessionRecord.ts` (enregistrement d'un appel) ; brouillon identifié par créneau et date ; liste EX-14 de `staticChecks.test.ts`.
- `docs/IDEES.md` : lignes du 2026-11-27 « figer les groupes crédités » et « l'appel manquant doit nommer tous les groupes » marquées faites (051) à l'intégration.
- Fiches 050 et 052 : `joinNames` de `commun.ts` remplacé par `joinFr` (`src/config/libelles/outils.ts`).
- Fiche 057 : le filtre des appels manquants de `useHistory.ts` passe de `groupId` à `groupIds` (`MissingRollCall.groupIds`, ticket 051).
- Fiche 054 : `canRecord` toujours pas appliqué dans `recordSession` (`src/data/sessionRecord.ts`).
- `src/hooks/useHistory.ts` (l. 113) garde un `slot as WeeklySlot` (hors des fichiers du 051) : à retirer sur le type `Slot` du 049b, au 057 ou sur un ticket.
- `docs/ARCHITECTURE.md` §4.2 : la liste EX-14 cite `sessionRecord.ts` à la place de `sessionsRepo.ts`.
- Fiche 052 : l'écran actuel n'envoie que la liste d'un groupe alors que `recordSession` crédite tous les groupes actifs du créneau (inatteignable avant le 050 : aucun créneau à plusieurs groupes ne se crée depuis l'écran ; le jalon ne part pas vers `main` sans 050 et 052) ; texte « Ce groupe n'est plus actif » à mettre au pluriel possible (`src/config/libelles/appel.ts`) ; filtrer les statuts sur la liste de l'appel avant `record` (F1).
- Fiche 052 : la carte « Maintenant » et le titre de l'écran d'appel nomment encore un seul groupe d'un créneau commun (`useProposedSession`, `useRollCallTarget`) : passer à `joinFr` des groupes actifs.
- Fiche 052 (décision du porteur du 2026-11-30) : appliquer de bout en bout la règle « groupes crédités = groupes appelés » (écran, listes envoyées, `record`) ; aujourd'hui `recordSession` écrit les groupes actifs du créneau à l'enregistrement, qui peuvent différer de ceux du brouillon si le créneau change pendant l'appel.
- Fiche 057 : le filtre de `useHistory.ts` sur `groupIds`, et `recentGroups`.
- `docs/IDEES.md` : tri des noms de groupes avec accents (`ORDER BY g.name` binaire : « Zèbres et Élite »), à traiter partout ensemble, `slotsRepo` compris ; plafond du nombre de statuts d'un appel (F3) ; contrôle croisé de saison de `slot_groups` dans `checkRows` (059).

## Non vérifié

- Écran de l'appel d'un créneau à plusieurs groupes (052) : non construit ; le brouillon et l'enregistrement ne sont vérifiés que par les tests de dépôt et les tests d'écran existants (`draft.test.tsx`, `rollCall.test.tsx`, verts).
- Créneau ponctuel venu de `slotsRepo` (049b) : un seul test de bout en bout (appel manquant puis enregistrement) ; les autres ponctuels des tests sont insérés en SQL.
- Pas d'essai sur appareil ni sous Hermes.
