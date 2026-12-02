# 054b3 — Données : contrôles du brouillon d'appel

Statut : fait (PR #182 vers `main` ; PR #163 dans le groupe) · Jalon : 4 · Zone sensible : **oui** (brouillon d'appel EX-14, RM-03, RM-05, SEC-10) · Trivial : non

Dépend de : **052b1**, **052b2** (groupes appelés du brouillon), **054c** (états de séance à l'écriture) · Découpé du 054b par le porteur le 2026-11-30 (lancement du lot J4-6) · Fichiers touchés : `src/data/draftChecks.ts` (nouveau), `src/data/draftsRepo.ts`, `src/data/draftsRepoChecks.test.ts` (nouveau), cette fiche.

## Contexte

Reports du lot J4-4 (fiche 054b) : le dépôt du brouillon ne contrôlait ni la date de l'appel, ni l'état de la séance (RM-05), ni l'inscription du membre dont on écrit le statut (RM-03). L'écran les vérifie avant (`useRollCallTarget`), mais une cible forgée ou périmée faisait naître un brouillon qu'aucun enregistrement n'accepterait.

## À lire

- `docs/PRD.md` EX-14, EX-36, EX-38, EX-39, RM-03, RM-05
- Fiches 052b (brouillon et groupes appelés), 054b (reports J4-4), 054a (codes d'état)

## Ce qui change

- `src/data/draftChecks.ts` (nouveau) : `checkCallDate` (bornes de la saison ; créneau : `isSlotDate`, dates d'un ponctuel lues pour lui seul ; sans créneau : jamais futur), `checkSessionState` (enregistrée, annulée, non planifiée refusées, préparée acceptée ; appel de créneau seulement), `checkMemberCalled` (RM-03 avec `current(1)`, membre non archivé, liste de groupes vide refusée avant la requête).
- `src/data/draftsRepo.ts` :
  - `ensure` : `now` contrôlé sur chaque chemin (`AAAA-MM-JJTHH:MM`, date et heure valides, sinon `DATE_INVALID`) ;
  - à la naissance du brouillon seulement : forme des groupes, groupes appelés, date (`DATE_OUTSIDE_SEASON`, `NOT_A_SLOT_SESSION` ou `DATE_IN_FUTURE`), état de la séance, puis insertion ;
  - `setStatus` : inscription du membre contrôlée après `ensure`, sur les groupes rendus (groupe du brouillon archivé depuis compris).
- Chaque refus est levé dans la transaction : rien n'est écrit dans les tables du brouillon.

## Critères d'acceptation

- [x] EX-17, EX-33 : brouillon d'un créneau refusé hors de ses dates (`NOT_A_SLOT_SESSION`) ; ponctuel à sa date accepté.
- [x] EX-14 : hors saison refusé (`DATE_OUTSIDE_SEASON`), avec ou sans créneau.
- [x] RM-05, EX-38 : séance enregistrée (`ALREADY_RECORDED`), annulée (`SESSION_CANCELLED`), non planifiée (`SESSION_UNSCHEDULED`) refusées ; préparée acceptée (EX-36).
- [x] EX-39 : appel sans créneau jamais futur (`DATE_IN_FUTURE`) ; une séance du groupe déjà enregistrée ce jour ne le bloque pas.
- [x] Brouillon existant : contrôles de naissance non rejoués.
- [x] RM-03 : statut d'un membre non inscrit à un groupe appelé refusé (`NOT_ENROLLED`), rien d'écrit, autres statuts intacts.
- [x] `now` illisible : `DATE_INVALID`, rien d'écrit. SEC-05, ABS-04.

## Tests attendus

- `src/data/draftsRepoChecks.test.ts` : 29 cas (dates du créneau, saison, états de séance, préparée modifiée (SEC-10), appel sans créneau, brouillon existant, inscription, groupe archivé depuis, `now` illisible, liste de groupes vide, ABS-04).

## Hors périmètre

- Écrans et textes d'erreur propres (055) ; enregistrement d'une séance préparée (054b) ; écran d'appel (052d).

## Questions prévues

Réponses du porteur à la séance de lancement du lot J4-6 (2026-11-30) :

- Ticket découpé du 054b ; plan validé : contrôles dans un module à part (`draftChecks.ts`).
- Brouillon **refusé** sur une séance annulée (`SESSION_CANCELLED`) ou non planifiée (`SESSION_UNSCHEDULED`).
- Appel sans créneau : date contrôlée à la naissance du brouillon (`DATE_OUTSIDE_SEASON`, `DATE_IN_FUTURE`).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Contrôles dans un module à part | Dans `draftsRepo.ts` ; module à part | `src/data/draftChecks.ts` | Plan validé ; `draftsRepo.ts` reste sous 300 lignes | décidée par le porteur le 2026-11-30 |
| Séance annulée ou non planifiée | Brouillon accepté ; refusé | Refusé (`SESSION_CANCELLED`, `SESSION_UNSCHEDULED`) | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Date d'un appel sans créneau | Non contrôlée ; contrôlée à la naissance | Contrôlée (`DATE_OUTSIDE_SEASON`, `DATE_IN_FUTURE`) | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Date du jour des contrôles | Horloge lue dans le dépôt ; tirée de `now` | Les 10 premiers caractères de `now` | Une seule source d'instant (CONV-11), testable | à relire |
| Quand contrôler date et état | À chaque écriture ; à la naissance seulement | À la naissance seulement | Un brouillon commencé n'est pas perdu si le créneau ou l'heure change ensuite ; l'enregistrement recontrôle tout | à relire |
| RM-05 sans créneau | Contrôlé ; créneau seulement | Créneau seulement | RM-05 porte sur « créneau et date » ; plusieurs appels libres d'un groupe le même jour restent possibles | à relire |
| Groupes du contrôle d'inscription | Groupes reçus ; groupes du brouillon | Groupes du brouillon (rendus par `ensure`, archivés depuis compris) | Ceux du brouillon font foi (052b1) | à relire |
| Requête d'inscription d'un membre | Réutiliser `checkEnrolled` ; requête propre | Requête propre (`checkMemberCalled`), mise en commun avec le module du 054b2 à reporter | Le 054b touche `sessionRecord.ts` en parallèle | à relire |
| Texte affiché à l'écran pour ces refus | Texte propre ; `writeFailed` | Inchangé (`writeFailed`) ; texte propre reporté au 055 avec Q16 | Corrigé à la relecture : l'écran d'appel vérifie avant la date du créneau, une séance enregistrée et, sans créneau, la date ; il n'ouvre pas encore le refus d'une séance annulée, non planifiée ou d'un créneau hors saison (extension ci-dessous) : ces refus-là sont aujourd'hui atteignables et affichent `writeFailed` | à relire |
| Écran d'appel : refus à l'ouverture d'une séance annulée, non planifiée ou d'une date de créneau hors saison | Au 054b3 ; ticket à part | Extension du 054b3 demandée ; **non faite sur cette branche** : elle touche 7 fichiers de plus (11 en tout, plus de 10) | Le renommage de `isRecorded` en lecture d'état passe par `sessionsRepo.ts`, son test, `useRollCall.ts`, `useRollCallTarget.ts`, `useRollCallRecord.test.tsx`, `useRollCall.test.tsx` et un test d'écran ; découpage à décider par l'IA principale | décidée par le porteur le 2026-11-30 à la relecture |
| Codes d'erreur | Nouveaux ; existants | Existants seulement | Mêmes cas que l'écran et l'enregistrement | à relire |
| Horaire du créneau | Partagé ; lu une troisième fois | Lu dans `draftChecks.ts` (après `sessionRecord.ts` et `sessionStatesRepo.ts`), mise en commun à reporter | Fichiers des autres tickets du lot non touchés | à relire |
| Lectures de la saison et du créneau introuvables | Code d'erreur ; `expectFound` | `expectFound` (NOT_FOUND) sans branche propre | Lues juste avant dans la même transaction par `calledGroups` : branche inatteignable, pas de code mort | à relire |
| État de séance inconnu, préparée modifiée (SEC-10) | Pas de branche ; aligné sur `sessionOf` (054b) | Aligné : état inconnu, séance non enregistrée avec un `group_count` ou d'une autre saison que le créneau → `NOT_FOUND`, après `ALREADY_RECORDED` | Correction de la relecture ; même ordre de refus que l'enregistrement | changée à la relecture |
| Liste de groupes vide dans `checkMemberCalled` | Garder ; retirer avec son test | Gardée, commentée comme protection contre un `IN ()` (erreur de syntaxe SQL) | Inatteignable depuis `setStatus`, mais la fonction est exportée ; le coût est une ligne | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Appel : le brouillon refuse une date hors du créneau ou de la saison, une séance enregistrée, annulée ou non planifiée, et le statut d'un membre non inscrit aux groupes appelés (EX-14, RM-03, RM-05).
- Architecture : `src/data/draftChecks.ts`, contrôles du brouillon à sa naissance (date, état de la séance) et à chaque statut (inscription), appelés par `draftsRepo.ts`.
- Fiche 054b : les reports J4-4 « à la création du brouillon, contrôler `isSlotDate` et RM-05 ; `setStatus` vérifie l'inscription » sont faits au 054b3 (à retirer de la fiche).
- Mises en commun à placer : contrôle d'inscription (`checkMemberCalled`, `checkEnrolled` de `sessionRecord.ts` et `sessionStatesRepo.ts`, module du 054b2) ; lecture de l'horaire du créneau (trois copies).
- Écran d'appel (si l'extension reste au 054b3 ou passe à un ticket à part) : refus à l'ouverture d'une séance annulée, non planifiée, ou d'une date de créneau hors saison, même écran que `ALREADY_RECORDED` ; le 055 garde ce refus à l'ouverture ; le texte propre (au lieu de `writeFailed`) reste au 055.
- Non couvert : un brouillon restauré (ou né avant) sur une séance enregistrée depuis n'est pas recontrôlé à l'écriture (contrôles à la naissance seulement) ; l'enregistrement le refuse (RM-05).
