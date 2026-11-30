# 052a — Données : l'enregistrement crédite les groupes appelés

Statut : en attente du porteur · Jalon : 4 · Zone sensible : oui (RM-03, `group_count`, passage à `recorded`, lecture du brouillon) · Trivial : non

Dépend de : **051** · Fichiers touchés : `src/domain/validation.ts`, `src/data/sessionRecord.ts`, `src/data/sessionRecord.test.ts`, `src/data/sessionRecordCommon.test.ts` (nouveau), `src/data/sessionsRepo.test.ts`, `src/data/sessionStateTriggers.test.ts`, `src/data/draftsRepo.test.ts` (appels à `record`), `src/__fixtures__/e2eBackup.ts`, `src/hooks/useRollCall.test.tsx` (l. 140), `src/app/appel.tsx` (une ligne) — 10 fichiers, plus cette fiche

Premier morceau du 052 (`docs/tickets/052-ecran-appel-plusieurs-groupes.md`), découpé par le porteur le 2026-11-30 en 052a, 052b, 052c, 052d. Lot J4-3 (050, 052a, 054a), 052a fusionné en premier (décidée par le porteur le 2026-11-30).

## Contexte

Report du lot J4-2 (051) : `recordSession` écrit les groupes actifs du créneau **lus à l'enregistrement**, qui peuvent différer de ceux de l'appel si le créneau change pendant l'appel. Règle du porteur (2026-11-30) : **groupes crédités = groupes appelés**, de bout en bout. Ce morceau change l'entrée de l'enregistrement et sa règle ; l'écran (sections, groupes de la cible) suit au 052b.

## À lire

- Fiches 051, 052 (reports du lot J4-2), 043d (`group_count` figé)
- `src/data/sessionRecord.ts`, `src/data/draftsRepo.ts` (`resumable`), `src/domain/validation.ts`

## Ce qui change

- `src/domain/validation.ts` : `RollCallInput.groupIds: number[]` remplace `groupId` ; liste non vide, entiers positifs, sans doublon, 50 au plus (`ROLL_CALL_GROUPS_MAX`) ; appel sans créneau : exactement un groupe.
- `src/data/sessionRecord.ts`, appel de créneau : chaque groupe reçu est soit un groupe actif lié au créneau et de sa saison, soit un groupe du brouillon de **cet** appel (même créneau, même date, même saison ; brouillon qui peut encore être repris) ; au moins un groupe reçu est actif et lié au créneau ; sinon `NOT_FOUND`, rien d'écrit. `session_groups` = exactement les groupes reçus ; `group_count` = `count(*)` des lignes écrites, dans la même transaction ; `checkEnrolled` contrôle les groupes reçus. Ordre des refus inchangé.
- `src/app/appel.tsx` : envoie `groupIds: [target.group.id]` (l'écran n'appelle qu'un groupe jusqu'au 052b).

## Critères d'acceptation

- [x] RM-03 : un groupe ajouté au créneau pendant l'appel n'est pas crédité.
- [x] RM-03 : un groupe archivé ou retiré du créneau pendant l'appel, dans le brouillon de cet appel, est crédité (`group_count` = 2) ; `verifyBackup` accepte la sauvegarde.
- [x] Sans brouillon, groupe archivé : `NOT_FOUND`, rien d'écrit ; brouillon qui ne peut plus être repris : `NOT_FOUND`, brouillon gardé.
- [x] Groupe d'un autre brouillon (autre date, autre créneau, sans créneau, autre saison) ou d'une autre saison : `NOT_FOUND`.
- [x] Validation de `groupIds` ; appel sans créneau à deux groupes refusé.
- [x] Membre inscrit seulement à un groupe non appelé : `NOT_ENROLLED`.
- [x] ABS-04 : aucun nom dans les refus ni au journal.

## Tests attendus

- `src/data/sessionRecordCommon.test.ts` : lecture par les statistiques, l'export CSV et le rapport (sortie de `sessionRecord.test.ts`) ; règles des groupes appelés ci-dessus.
- `src/data/sessionRecord.test.ts` : tests multi-groupes réécrits avec `groupIds` ; validation de `groupIds`.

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
| Borne du nombre de groupes | 50 ; aucune ; celle de `validateSlot` | 50 (`ROLL_CALL_GROUPS_MAX`) | `validateSlot` n'a pas de borne ; une borne limite la taille des requêtes `IN (…)` | à relire |
| Codes des refus de `groupIds` | Codes existants ; nouveaux codes | `GROUP_REQUIRED` (vide, non entier, plus de 50, deux groupes sans créneau), `GROUP_DUPLICATE` (doublon) ; groupe non appelable : `NOT_FOUND` | Aucun nouveau code ; cas inatteignables depuis l'écran | à relire |
| « Au moins un groupe appelé encore actif » | Exiger un groupe reçu actif et lié au créneau, en plus du brouillon qui peut être repris ; seulement le brouillon | Les deux | Un appel ne peut pas créditer seulement des groupes archivés ou retirés ; les deux conditions coïncident quand l'écran envoie les groupes du brouillon (052b) | à relire |
| `RollCallDraft` et `DraftTarget` | Inchangés ici ; changés ici | Inchangés (052b) | Découpage du porteur | à relire |
| État intermédiaire de l'écran | N'envoyer que son groupe jusqu'au 052b ; envoyer tous les groupes du créneau | Son groupe seul | Cohérent avec la liste affichée (un groupe) ; un groupe du créneau non affiché n'est plus crédité | à relire |
| Type de sortie de `validateRollCall` | `groupIds: [number, ...number[]]` ; `number[]` et contrôle redondant dans le dépôt | Tuple non vide (`CalledGroups`) | Le typage strict garantit le premier groupe d'un appel sans créneau, sans code mort | à relire |

## Questions pour le porteur

- **Test existant hors du plan à changer : `src/domain/validation.test.ts`** (ticket en attente). Il construit un `RollCallInput` avec `groupId: 2` (l. 156) et vérifie `groupId: 0` → `GROUP_REQUIRED` (l. 220). Avec `groupIds`, le typage des tests (`tsc -p tsconfig.test.json`) échoue et 5 tests tombent (`GROUP_REQUIRED`) : `./scripts/test.sh` est rouge, et le hook pre-push bloque l'envoi. Le fichier n'était pas dans le plan : il n'a pas été changé.
  - Recommandé : remplacer ces deux lignes par `groupIds: [2]` et `groupIds: [0]`, sans changer aucune attente (11 fichiers de code au lieu de 10).
  - Autre : garder `groupId` dans `RollCallInput` à côté de `groupIds` jusqu'au 052b (double source, contraire au plan).
- Le commentaire de `src/staticChecks.test.ts` (l. 241-243) dit que `sessionRecord.ts` nomme les tables du brouillon pour « l'effacement à l'enregistrement » ; il les lit aussi désormais (groupes du brouillon de cet appel, jamais pour une statistique). Le test passe sans changement ; le commentaire est à mettre à jour sur un ticket si le porteur le veut.

## À reporter

- CHANGELOG : Appel : l'enregistrement crédite les groupes appelés ; un groupe ajouté au créneau pendant l'appel n'est pas crédité, un groupe archivé ou retiré pendant l'appel l'est s'il est dans le brouillon (RM-03, F-11).
- Architecture : §4.2, `recordSession` reçoit `groupIds` (groupes appelés) ; groupes crédités = groupes appelés, vérifiés contre le créneau et le brouillon de cet appel.
- 052b : `DraftTarget.groupIds`, `RollCallDraft.groupIds`, `target.groups`, `useRoster` multi-groupes ; `appel.tsx` envoie `target.groups`.
- 054b : reprise d'une préparation, même règle (groupes appelés).
- Fiche 052 : noter le découpage en 052a à 052d (intégration).

### Non vérifié

- Requêtes vérifiées sur `node:sqlite` seulement, jamais sur expo-sqlite ni sous Hermes.
- Aucun écran vu sur un appareil ; `appel.tsx` change d'une ligne, sans test d'écran nouveau.
- `./scripts/test.sh` rouge à cause de `src/domain/validation.test.ts` (voir « Questions pour le porteur ») : branche non poussée tant que la réponse manque.
