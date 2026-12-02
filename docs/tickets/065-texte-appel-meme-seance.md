# 065 — Texte du refus quand l'appel en cours est celui de la même séance

Statut : à faire · Jalon : 5 · Zone sensible : non (les écrans choisissent le texte, aucun code d'erreur nouveau ; décision du porteur du 2026-12-02) · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation, recomptée à la séance de lancement du lot J5-2) : `src/config/libelles/appel.ts` (`labels.draft` : les deux textes ; `commun.ts` non touché), `src/ui/ClosedSession.tsx` (« Rétablir la séance », 057), `src/hooks/useRollCallStatuses.ts` (refus du brouillon, 055b), l'écran « Que s'est-il passé ? » (`src/app/seances/annuler.tsx`, 056) et la préparation (055), leurs tests d'écran — environ 6 à 8 fichiers

## Contexte

Réponse du porteur à Q16 (séance de clôture du jalon 4, 2026-12-02) : **texte propre** quand l'appel qui bloque est celui de la même séance. Jusque-là, le code `DRAFT_IN_PROGRESS` affiche « Un autre appel est en cours. », faux dans ce cas : annuler, préparer ou rétablir une séance pendant son propre appel en cours, ou enregistrer un appel dont le brouillon ne peut plus être repris.

## À lire

- `docs/QUESTIONS.md` (historique Git, Q16) et `docs/DECISIONS.md` (lignes « Q16 », réponse du 2026-12-02)
- Fiches 052a, 052b, 054a, 055b, 056, 057
- `src/data/sessionStatesRepo.ts` (l. 134), `src/data/sessionRecord.ts` (l. 95), `src/data/errors.ts`

## Ce qui change

- Texte affiché quand l'appel en cours est celui de la même séance : « L'appel de cette séance est en cours : enregistrez-le ou abandonnez-le d'abord. »
- Brouillon de la même séance qui ne peut plus être repris (enregistrement refusé, `sessionRecord` l. 95 ; écriture du brouillon refusée en cours d'appel, `useRollCallStatuses`) : « Cet appel ne peut plus être enregistré, seulement abandonné depuis l'accueil. »
- « Un autre appel est en cours. » reste pour un appel d'une autre séance.
- Textes dans `labels.draft` (`src/config/libelles/appel.ts`) ; aucun code d'erreur nouveau, dépôts non touchés.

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

Pré-analyse et séance de découpage du jalon 5 (2026-12-02) : répondues par le porteur. Aucun code d'erreur nouveau : les écrans savent si le brouillon est celui de leur séance et choisissent le texte ; pas de zone sensible.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Code d'erreur distinct ou choix par l'écran | Code nouveau levé par un dépôt (zone sensible) ; l'écran choisit le texte | L'écran choisit le texte ; aucun code nouveau, dépôts non touchés | Pas de zone sensible, moins de fichiers | décidée par le porteur le 2026-12-02 |
| Texte pour annuler, préparer ou rétablir pendant l'appel de la même séance | — | « L'appel de cette séance est en cours : enregistrez-le ou abandonnez-le d'abord. » | Réponse à Q16 du jalon 4 | décidée par le porteur le 2026-12-02 |
| Texte quand le brouillon de la même séance ne peut plus être repris (enregistrement refusé, `sessionRecord` l. 95 ; écriture du brouillon refusée en cours d'appel, `useRollCallStatuses`) | — | « Cet appel ne peut plus être enregistré, seulement abandonné depuis l'accueil. » | Le seul geste possible est l'abandon depuis l'accueil | décidée par le porteur le 2026-12-02 |
| Où vivent les textes | `libelles/commun.ts` ; `labels.draft` (`libelles/appel.ts`) | `labels.draft`, dans `src/config/libelles/appel.ts` ; `commun.ts` non touché | Textes propres au brouillon ; évite un fichier commun avec le 067 | décidée par le porteur le 2026-12-02 |

## Questions pour le porteur

## À reporter

- CHANGELOG : texte du refus quand l'appel en cours est celui de la même séance (Q16).
- Architecture : rien, ou le code d'erreur nouveau s'il est créé.
