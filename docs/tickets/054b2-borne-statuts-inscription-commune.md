# 054b2 — Données : borne du nombre de statuts et contrôle d'inscription commun

Statut : fait (PR #182 vers `main` ; PR #166 dans le groupe) · Jalon : 4 · Zone sensible : **oui** (appel, correction, préparation ; RM-03, SEC-06, SEC-10) · Trivial : non

Dépend de : **054b** (reprise d'une séance préparée, `sessionOf`, fusionné, PR #161), **054b3** (`draftChecks.ts`, fusionné, PR #163) · Découpé du 054b par le porteur le 2026-11-30 (séance de lancement du lot J4-6) · Fichiers touchés (à préciser au plan) : `src/domain/validation.ts` (300 lignes, à découper d'abord), un nouveau module du domaine pour la borne des statuts, `src/data/sessionRecord.ts` (~298 lignes), `src/data/sessionStatesRepo.ts` (300 lignes), `src/data/sessionsRepo.ts` (correction EX-18), `src/data/draftChecks.ts`, un module commun du dépôt (inscription, horaire du créneau, codes d'état), `src/data/sessionRecordCommon.test.ts` (300 lignes, à alléger), un nouveau fichier de test — environ 9 à 10 fichiers, fiche comprise : redécoupage possible au plan.

## Contexte

Revue de sécurité F6 du 054a et F3 du 051 (SEC-06) : le nombre de statuts envoyés à l'appel, à la correction d'une séance (EX-18) ou à la préparation n'est pas borné ; chaque statut est parcouru avant le refus. Le porteur a fixé la borne le 2026-11-30 : **2 000 statuts au plus**, code **`STATUS_INVALID`**, refus **avant tout parcours**.

Le contrôle d'inscription (RM-03) existe en trois copies : `checkEnrolled` de `sessionRecord.ts` et de `sessionStatesRepo.ts` (dupliqué au 054a), puis `checkMemberCalled` de `draftChecks.ts` (054b3). Les codes d'état (`refuseState`) sont recopiés dans `sessionOf` (054b), et l'horaire du créneau est lu en trois copies (`sessionRecord.ts`, `sessionStatesRepo.ts`, `draftChecks.ts`).

## À lire

- `docs/PRD.md` EX-14, EX-18, EX-36, RM-03, RM-05 ; `docs/SECURITE.md` SEC-05, SEC-06, SEC-10
- Fiches 051 (F3), 054a (F6, `checkEnrolled`), 054b (décisions, « À reporter » : `refuseState` recopié), 054b3 (`checkMemberCalled`, horaire du créneau)

## Ce qui change

- **D'abord** : découper `src/domain/validation.ts` (300 lignes) avant d'y toucher.
- Borne de **2 000 statuts** au plus, refus `STATUS_INVALID` (code et libellé existants), contrôlée **avant tout parcours** des statuts, pour :
  - l'appel (`recordSession`) ;
  - la correction d'une séance enregistrée (EX-18, `sessionsRepo`) ;
  - la préparation (`sessionStatesRepo.prepare`).
- Mise en commun du contrôle d'inscription : `checkEnrolled` (`sessionRecord.ts`, `sessionStatesRepo.ts`) et `draftChecks.checkMemberCalled` (054b3) dans un seul module.
- Codes d'état recopiés dans `sessionOf` (`sessionRecord.ts`) : repris de `refuseState` (`sessionStatesRepo.ts`), une seule définition.
- Lecture de l'horaire du créneau (trois copies) mise en commun.
- `sessionStatesRepo.ts` (300), `sessionRecord.ts` (~298) et `sessionRecordCommon.test.ts` (300) : la mise en commun commence par les alléger ; aucun fichier au-delà de 300 lignes.

## Critères d'acceptation

- [ ] SEC-06 : 2 001 statuts refusés (`STATUS_INVALID`) à l'appel, à la correction et à la préparation, avant tout parcours (aucune lecture de membre) ; 2 000 acceptés ; rien d'écrit.
- [ ] RM-03 : mêmes refus `NOT_ENROLLED` qu'avant dans les trois chemins (appel, préparation, brouillon), tests existants verts sans changement d'attente.
- [ ] EX-36, EX-38 : codes d'état inchangés (`ALREADY_RECORDED`, `SESSION_CANCELLED`, `SESSION_UNSCHEDULED`, `NOT_FOUND` pour SEC-10).
- [ ] SEC-05 (requêtes paramétrées), ABS-04 (aucun nom dans une erreur).
- [ ] Fichiers à 300 lignes au plus.

## Tests attendus

- Borne : 2 000 et 2 001 statuts pour chacun des trois chemins ; refus avant tout parcours (aucune requête de membre).
- Module commun : inscription courante, inscription future ou finie, membre archivé, groupe non appelé, liste vide.
- Suites existantes (`sessionRecord*.test.ts`, `sessionStatesRepo*.test.ts`, `draftsRepoChecks.test.ts`) vertes sans changement d'attente.

## Hors périmètre

- Écrans (055 à 057) ; texte propre à la place de `writeFailed` (055) ; renommage `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` et `toWeekday` partagé (reports J4-4 de la fiche 054b, à placer au lancement).

## Questions prévues

- Plan à valider (zone sensible) à la séance de lancement ; nombre de fichiers et redécoupage éventuel (découpage de `validation.ts` à part ?).
- Borne et code décidés par le porteur le 2026-11-30 : 2 000, `STATUS_INVALID`.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 054b | Ticket entier ; 054b, 054b2, 054b3 | 054b2 : borne des statuts et mise en commun de `checkEnrolled`, lot suivant | Zone sensible relue plus facilement | décidée par le porteur le 2026-11-30 |
| Borne du nombre de statuts | Valeur et code à fixer | 2 000 au plus, `STATUS_INVALID`, refus avant tout parcours | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Plan (zone sensible) | Un ticket ; deux tickets | Un ticket, 10 fichiers, trois commits relus séparément (découpage de `validation.ts`, borne, mise en commun) ; mise en commun étendue à la lecture de l'état de séance du brouillon | Choix du porteur | décidée par le porteur le 2026-12-01 |
| Où placer la borne | Dans `validateStatuses` ; dans chaque dépôt | `validateStatuses` (`STATUSES_MAX = 2000`), seul point commun des trois chemins ; `sessionsRepo.ts` inchangé | Une règle, un endroit ; avant toute transaction | à relire (pré-analyse) |
| Entrée qui n'est pas un tableau | `STATUS_INVALID` ; erreur de type | `STATUS_INVALID`, même contrôle que la borne (`Array.isArray`) ; puis une seule copie par les indices (longueur lue une fois, chaque case et ses deux champs lus une fois dans un objet neuf), validée et rendue ; case vide, `null` ou autre chose qu'un objet : `STATUS_INVALID` | Code existant, libellé existant ; aucune exception non typée (`[null]`, `new Array(3)`, tableau à trous) ; aucune relecture contournable (accesseur qui change de valeur, itérateur propre, longueur qui varie) | changée après revue (revue de sécurité, 2026-12-01) ; à relire |
| Ordre des contrôles de l'appel | Statuts d'abord ; ordre inchangé | Ordre de `validateRollCall` inchangé (date, heure, groupes, créneau, statuts, commentaire) : 2 001 statuts et un groupe invalide → `GROUP_REQUIRED` | Aucun code de refus existant ne change ; toujours avant la base | à relire (pré-analyse) |
| Préparation : borne et filtre Présent/Excusé | Borne avant le filtre ; après | Borne avant `PREPARED_STATUSES` (dans `validateStatuses`, déjà appelé avant le filtre) | Le filtre parcourt les statuts : la borne doit le précéder | à relire (pré-analyse) |
| Découpage de `validation.ts` | Statuts ; caractères invisibles | Caractères invisibles dans `src/domain/invisibleText.ts`, sans changement ; `validation.ts` réexporte `hasInvisible`, `hasVisible`, `isHiddenText` | Bloc autonome (dépend seulement de `combiningMarks`) : aucun import circulaire ; les ~50 imports et `ROLL_CALL_GROUPS_MAX`, `AttendanceStatus`, `MemberStatus` restent à la même adresse (055 en parallèle) | à relire (pré-analyse) |
| `sessionOf` de `sessionRecord.ts` | Garder une enveloppe ; appel direct | Appel direct de `sessionChecks.sessionToResume`, aussi utilisé par `draftChecks.checkSessionState` ; même ordre de refus | Une seule lecture de l'état de séance, sans couche vide | à relire |
| `checkEnrolled` : listes vides | Groupes vides d'abord ; membres vides d'abord | Membres vides : accepté sans requête ; puis groupes vides : `NOT_ENROLLED` sans requête | Comportement de l'appel et de la préparation (liste vide admise) et du brouillon (un membre, groupes vides refusés) conservés | à relire |
| `checkMemberCalled` (brouillon) | Requête propre (`SELECT 1 … LIMIT 1`) ; `checkEnrolled(…, [memberId])` | `checkEnrolled(…, [memberId])`, réexporté par `draftChecks.ts` (`draftsRepo.ts` inchangé) | Même périmètre (membre non archivé, inscription courante, groupes donnés), même code `NOT_ENROLLED` | à relire |
| Créneau de la saison active | Lecture seule ; lecture et refus | `activeSlot` lit et refuse (`NOT_FOUND`), aussi pour `draftChecks.checkCallDate` | `calledGroups` filtre déjà la saison active dans la même transaction : aucun refus nouveau par `draftsRepo` (`draftsRepoChecks.test.ts` vert sans changement d'attente) ; une seule lecture du créneau | changée après contradiction (2026-12-01) ; à relire |
| Test des 2 000 statuts acceptés | Base simulée ; vraie base | Vraie base `node:sqlite`, 2 000 membres fictifs : appel sans créneau (EX-39), correction de cette séance, puis préparation du mercredi suivant | Vérifie le nombre de paramètres SQL (jusqu'à `?2002`) sur une vraie base | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Données : 2 000 statuts au plus à l'appel, à la correction et à la préparation (SEC-06), refus avant toute lecture ; contrôles d'inscription, d'état de séance et de créneau mis en commun (054b2).
- Architecture : `src/data/sessionChecks.ts` (nouveau) : contrôles communs de l'appel, de la préparation et du brouillon (inscription RM-03, état de séance, créneau de la saison active, dates d'un ponctuel), lectures seules ; `src/domain/invisibleText.ts` (nouveau) : caractères invisibles et texte visible (SEC-06), réexportés par `validation.ts`.
- `docs/SECURITE.md`, SEC-06 : nombre de statuts borné à 2 000 (`STATUSES_MAX`), entrée non tableau refusée, `STATUS_INVALID` avant tout parcours (tests `validation.test.ts`, `sessionStatusesMax.test.ts`).
- Hors ticket (après le 055) : renommage `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX`, `toWeekday` partagé.
- Brouillon (`setStatus`) : un statut par écriture, pas de borne (hors ticket, décision du plan).
- `docs/ARCHITECTURE.md` (vers la ligne 117) : remplacer `sessionOf` par `sessionToResume` (`sessionChecks.ts`).
- Limite de paramètres SQLite vérifiée par la revue de sécurité : SQLite 3.53.3 d'expo-sqlite 58, `SQLITE_MAX_VARIABLE_NUMBER` 32 766 ; le podspec iOS ne la redéfinit pas ; Android non vérifié sur le binaire.
- Non vérifié : une requête d'inscription peut porter jusqu'à `?2051` paramètres (date, 50 groupes, 2 000 membres) ; `?2002` testé sur `node:sqlite`, rien sur `expo-sqlite` (limite de l'appareil, A55).
