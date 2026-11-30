# 054b4 — Appel : refus à l'ouverture d'une séance annulée, non planifiée ou hors saison

Statut : à faire · Jalon : 4 · Zone sensible : non (lecture et écran, aucune écriture) · Trivial : non

Dépend de : **054b**, **054b3** · Découpé du 054b3 par le porteur le 2026-11-30 (relecture du 054b3) · Fichiers touchés : `src/data/sessionsRepo.ts`, `src/data/sessionsRepo.test.ts`, `src/hooks/useRollCall.ts`, `src/hooks/useRollCallTarget.ts`, `src/hooks/useRollCall.test.tsx`, `src/hooks/useRollCallRecord.test.tsx`, `src/appTests/rollCallRefused.test.tsx` (nouveau), cette fiche.

## Contexte

Depuis le 054b, `isRecorded` ne compte que les séances `recorded` : l'écran d'appel s'ouvre sur une séance annulée ou non planifiée, puis chaque appui échoue (`writeFailed`), car le 054b3 refuse le brouillon. Une date hebdomadaire du créneau avant le début de la saison s'ouvre aussi, et le brouillon la refuse (`DATE_OUTSIDE_SEASON`).

## À lire

- `docs/PRD.md` EX-14, EX-36, EX-38, RM-05
- Fiches 054b (reports vers le 055), 054b3 (décisions, À reporter), 055 (« l'appel ne s'ouvre pas »)

## Ce qui change

- `sessionsRepo.isRecorded` remplacé par `sessionState(slotId, date)` : état de la séance du créneau à cette date, `null` sans séance (requête paramétrée).
- `useRollCall` : `sessionState` à la place de `isRecorded`.
- `useRollCallTarget` (appel de créneau seulement) : refus à l'ouverture, avec les textes existants et le même écran que `ALREADY_RECORDED` :
  - date hors des bornes de la saison : `DATE_OUTSIDE_SEASON` ;
  - séance annulée : `SESSION_CANCELLED` ; non planifiée : `SESSION_UNSCHEDULED` ;
  - séance préparée : l'appel s'ouvre (EX-36) ; appel sans créneau inchangé.
- Aucun texte, bouton ni élément nouveau.

## Critères d'acceptation

- [x] EX-38, RM-05 : séance annulée ou non planifiée : refus à l'ouverture, sans liste ni bouton d'appel, aucun brouillon écrit.
- [x] EX-14 : date hebdomadaire avant le début de la saison : `DATE_OUTSIDE_SEASON` à l'ouverture.
- [x] EX-36 : séance préparée : l'appel s'ouvre.
- [x] RM-05 : séance enregistrée : refus inchangé.
- [x] SEC-05 : requête paramétrée ; ABS-04 : aucun nom dans les journaux.

## Tests attendus

- `src/appTests/rollCallRefused.test.tsx` (nouveau) : annulée, non planifiée, avant la saison, enregistrée, préparée, ABS-04.
- `src/data/sessionsRepo.test.ts` : `sessionState` selon l'état (préparée, annulée, non planifiée, aucune, enregistrée), date forgée (SEC-05).
- `src/hooks/useRollCallRecord.test.tsx`, `src/hooks/useRollCall.test.tsx` : renommage, sans ligne nette ajoutée.

## Hors périmètre

- Texte propre à la place de `writeFailed` pour les refus du brouillon restés atteignables (055, avec Q16).
- Écran de préparation (055) ; appel sans créneau (inchangé).

## Questions prévues

Décision du porteur du 2026-11-30 (relecture du 054b3) : ticket découpé du 054b3 ; refus à l'ouverture d'une séance annulée, non planifiée, ou d'une date hors saison, même écran que `ALREADY_RECORDED`, textes existants ; une séance préparée s'ouvre ; appel sans créneau inchangé.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 054b3 | Extension au 054b3 ; ticket à part | Ticket à part (054b4) | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Lecture de l'état | Garder `isRecorded` et ajouter une lecture ; remplacer | `isRecorded` remplacé par `sessionState` (état ou `null`) | Une seule lecture, pas de code mort ; approche de la pré-analyse | à relire |
| Ordre des refus à l'ouverture | Ordre actuel ; aligné sur `sessionRecord` | Aligné : créneau, saison active, bornes de la saison, date du créneau, groupes, état de la séance, nombre de groupes, brouillon | Même refus à l'ouverture qu'à l'enregistrement ; le contrôle des groupes (NOT_FOUND) reste après la date du créneau, comme avant | à relire |
| `NOT_A_SLOT_SESSION` avant le chargement des saisons | Affiché tout de suite ; attendre les saisons | Attendre les saisons | Sinon une date à la fois hors saison et hors créneau afficherait un refus puis l'autre | à relire |
| État inconnu dans `sessionState` | Contrôle `isSessionState` ; typé par le CHECK | Typé par le CHECK de `sessions.state`, sans branche | Branche inatteignable (la restauration rejoue `isSessionState`, SEC-10) : pas de code mort ; même choix que `reminderSessions` | à relire |
| Séance non enregistrée modifiée (SEC-10 : `group_count` présent, autre saison) | Refus à l'ouverture ; inchangé | Inchangé : s'ouvre, le brouillon la refuse (`writeFailed`) | Copie modifiée d'une sauvegarde seulement ; aucun texte prévu ; le 055 reprend les textes | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Appel : une séance annulée, non planifiée, ou une date du créneau hors de la saison, est refusée dès l'ouverture de l'écran d'appel, comme une séance déjà enregistrée (EX-14, EX-38, RM-05).
- Architecture : `sessionsRepo.isRecorded` remplacé par `sessionState` (état de la séance du créneau à une date, `null` sans séance), lu par `useRollCallTarget` à l'ouverture de l'appel (054b4).
- Fiche 055 : le refus à l'ouverture d'une séance annulée ou non planifiée est fait (054b4) ; il reste le texte propre au lieu de `writeFailed` pour les refus du brouillon encore atteignables.
- Fiche 054b : la décision « Écran d'appel d'une séance annulée ou non planifiée » (refus à « Enregistrer ») est remplacée par le refus à l'ouverture du 054b4.
- `docs/ARCHITECTURE.md` ligne du 048 : mention de `isRecorded` devenue `sessionState`.
- Non couvert : une séance annulée ou non planifiée pendant que l'écran d'appel est ouvert n'est pas relue (état lu une fois par séance) ; le brouillon puis l'enregistrement la refusent.
