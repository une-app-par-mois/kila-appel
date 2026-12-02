# 065 — Texte du refus quand l'appel en cours est celui de la même séance

Statut : à faire · Jalon : 5 · Zone sensible : non si seuls les écrans choisissent le texte ; **oui** si un code d'erreur nouveau est levé par un dépôt (`src/data/sessionStatesRepo.ts`, `src/data/sessionRecord.ts`) : le plan est alors validé par le porteur · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation de la clôture du jalon 4, à préciser à la séance de lancement) : `src/config/libelles/commun.ts` (`DRAFT_IN_PROGRESS`, l. 85), `src/ui/ClosedSession.tsx` (« Rétablir la séance », 057), `src/hooks/useRollCallStatuses.ts` (refus du brouillon, 055b), l'écran « Que s'est-il passé ? » (`src/app/seances/annuler.tsx`, 056) et la préparation (055), leurs tests d'écran — environ 6 à 8 fichiers

## Contexte

Réponse du porteur à Q16 (séance de clôture du jalon 4, 2026-12-02) : **texte propre** quand l'appel qui bloque est celui de la même séance. Jusque-là, le code `DRAFT_IN_PROGRESS` affiche « Un autre appel est en cours. », faux dans ce cas : annuler, préparer ou rétablir une séance pendant son propre appel en cours, ou enregistrer un appel dont le brouillon ne peut plus être repris.

## À lire

- `docs/QUESTIONS.md` (historique Git, Q16) et `docs/DECISIONS.md` (lignes « Q16 », réponse du 2026-12-02)
- Fiches 052a, 052b, 054a, 055b, 056, 057
- `src/data/sessionStatesRepo.ts` (l. 134), `src/data/sessionRecord.ts` (l. 95), `src/data/errors.ts`

## Ce qui change

- Texte affiché quand l'appel en cours est celui de la même séance : « L'appel de cette séance est en cours : enregistrez-le ou abandonnez-le d'abord. »
- « Un autre appel est en cours. » reste pour un appel d'une autre séance.

## Critères d'acceptation

- [ ] Annuler, préparer ou rétablir une séance pendant son propre appel en cours affiche le texte propre (EX-14, F-13).
- [ ] Enregistrer un appel dont le brouillon ne peut plus être repris affiche le texte propre (EX-14).
- [ ] Un appel en cours d'une autre séance affiche toujours « Un autre appel est en cours. » (EX-14).
- [ ] Aucun nom dans un message ni un journal (ABS-04).

## Tests attendus

- Tests d'écran de chaque cas (vraie base `node:sqlite`, jeu fictif) : même séance, autre séance.
- À la main, sur l'A55 : le texte tient sur l'écran en grande taille de texte (NF-05).

## Hors périmètre

- Les règles du refus elles-mêmes (EX-14, inchangées).

## Questions prévues

- Faut-il un code d'erreur distinct (dépôt, zone sensible) ou l'écran sait-il déjà que le brouillon est celui de sa séance ? À trancher au plan.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : texte du refus quand l'appel en cours est celui de la même séance (Q16).
- Architecture : rien, ou le code d'erreur nouveau s'il est créé.
