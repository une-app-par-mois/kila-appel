# 057 — Historique : séances annulées et non planifiées, rétablir

Statut : à faire · Jalon : 4 · Zone sensible : non (lecture et écran ; rétablir est écrit par le 054) · Trivial : non

Dépend de : **054b** (`useSessionState` vient du 054a ; aucun écran du 055 au 057 avant le 054b ; 054 découpé le 2026-11-30), **056** (`MissingCalls.tsx`, bouton « Annuler ») · Fichiers touchés : `src/data/sessionsHistoryRepo.ts` (nouveau : `history` sorti de `sessionsRepo.ts`, 299 lignes ; états et groupes joints), `src/data/sessionsHistoryStates.test.ts` (nouveau ; `sessionsHistory.test.ts` est à 283 lignes), `src/data/sessionsRepo.ts` (`history` délègue ; nom de groupe joint au lieu du plus petit identifiant, l. 66-68), `src/hooks/useHistory.ts`, `src/app/(tabs)/historique.tsx`, `src/app/seances/[id].tsx` (séance annulée ou non planifiée), `src/ui/ClosedSession.tsx` (nouveau : « Rétablir la séance »), `src/config/libelles/historique.ts`, `src/appTests/historyStates.test.tsx` (nouveau) — 9 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-5.

## Contexte

Maquettes « Historique » (lignes grises « Annulée », « Non planifiée ») et « Séance annulée : rétablir ». L'historique ne lit que les séances enregistrées (`sessionsRepo.ts` l. 220, 250) et nomme le groupe de plus petit identifiant.

## À lire

- `design/maquettes/` : « Historique », « Séance annulée : rétablir » (mises à jour le 2026-11-30) ; `design/CHARTE.md` (texte gris)
- Fiches 013 (historique), 054, 056 ; `docs/PRD.md` EX-16, EX-17, EX-18, EX-38

## Ce qui change

- Historique : les séances **annulées** et **non planifiées** de la période apparaissent à leur date (jusqu'à aujourd'hui ; une séance à venir annulée se voit sur la frise, 060), en gris, « Annulée · Poussins mercredi » et « Non planifiée · Adultes jeudi », **sans motif** (Q7) ; une séance préparée n'apparaît pas (EX-36) ; le filtre par groupe s'applique.
- Séance commune : groupes joints (« Poussins et Benjamins »), dans l'historique et le détail.
- Appel manquant de l'historique : bouton « Annuler » sur la ligne, comme l'accueil (056, Q5).
- Appui sur une ligne annulée ou non planifiée : écran « Rétablir la séance » (`src/ui/ClosedSession.tsx` dans `seances/[id].tsx`) : « Cette séance est marquée annulée. Elle ne réclame pas d'appel et ne compte pas dans les statistiques. » (ou « non planifiée »), bouton « Rétablir la séance » ; après rétablissement, retour à l'historique : la date redevient un appel manquant ou à venir, une préparation revient intacte (054).

- Reports du lot J4-2 (051, fusionné) : `src/hooks/useHistory.ts` filtre les appels manquants sur `m.groupId` (premier groupe actif seulement) : passer à `m.groupIds` (`MissingRollCall.groupIds`, 051), pour le filtre par groupe **et** pour `recentGroups` (groupes proposés dans le filtre) ; retirer le `slot as WeeklySlot` de `useHistory.ts` (l. 113) sur le type `Slot` à deux cas du 049b.
- Reports du lot J4-3 (054a, fusionné) :
  - `get` (`sessionStatesRepo`, 054a) rend l'état d'une séance d'une saison inactive alors que toute écriture y répond `NOT_FOUND` : masquer « Rétablir » hors de la saison active.
  - Refus `DRAFT_IN_PROGRESS` au rétablissement pendant l'appel de la séance : texte selon Q16 (`docs/QUESTIONS.md`).
- Report du lot J4-7 (056, fusionné, PR #168) : **risque actuel** : jusqu'à ce ticket, une annulation ou une non-planification faite par erreur (« Que s'est-il passé ? », carte « Maintenant » ou appel manquant de l'accueil) ne se défait pas à l'écran ; « Annuler » est caché sur la ligne de l'appel en cours (décision du porteur du 2026-12-01) : l'historique fait de même ; bouton de ligne avec la variante et le libellé lecteur d'écran du 056 (« Annuler, <groupes>, <date> · <heure> »).

## Critères d'acceptation

- [ ] EX-16, EX-38 : séances annulées et non planifiées distinguées dans l'historique, sans motif ; jamais dans les statistiques.
- [ ] EX-38 : rétablir depuis l'historique ; une séance passée rétablie redevient un appel manquant.
- [ ] Séance commune nommée par tous ses groupes.
- [ ] Report du lot J4-2 : un appel manquant d'un créneau commun apparaît sous le filtre de chacun de ses groupes.
- [ ] NF-05, NF-06 (« Annulée » écrit, pas seulement gris) ; écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/data/sessionsHistoryStates.test.ts` : états lus, préparée absente, filtre par groupe, groupes joints.
- `src/appTests/historyStates.test.tsx` : lignes grises, écran « Rétablir la séance », retour en appel manquant, bouton « Annuler » d'un appel manquant.

## Hors périmètre

- Frise (060).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q7 reportée (« · vacances » retiré de la maquette).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Motif d'une séance non planifiée (Q7) | Motif libre ; aucun | Aucun motif, dans l'historique comme ailleurs | ABS-03 ; choix du porteur | décidée par le porteur le 2026-11-30 |
| Séance à venir annulée dans l'historique | Affichée ; jusqu'à aujourd'hui seulement | Jusqu'à aujourd'hui ; la frise (060) montre les séances à venir | L'historique ne liste que le passé (EX-16) | prévue, à relire |
| Fichier plein (`sessionsRepo.ts`, 299 lignes) | Ajouter ; sortir `history` | `src/data/sessionsHistoryRepo.ts` | Fichiers de 300 lignes au plus | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Historique : séances annulées et non planifiées affichées à part, rétablissables ; séance commune nommée par tous ses groupes (F-13, EX-16, EX-38).
- Architecture : `src/data/sessionsHistoryRepo.ts`, `src/ui/ClosedSession.tsx`.
