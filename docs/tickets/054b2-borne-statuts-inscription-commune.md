# 054b2 — Données : borne du nombre de statuts et contrôle d'inscription commun

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (appel, correction, préparation ; RM-03, SEC-06, SEC-10) · Trivial : non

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

## Questions pour le porteur

## À reporter

- CHANGELOG : [une ligne]
- Architecture : [une ligne, ou « rien »]
