# 066a — Nom d'une séance (1/3) : dépôts, historique, détail, frise

Statut : à faire · Jalon : 5 · Zone sensible : non (lecture et affichage ; aucune écriture changée) · Trivial : non

Dépend de : aucun · Fichiers touchés (estimation, recomptée à la séance de lancement du lot J5-1) : `src/data/sessionNames.ts` (nouveau : `withGroups`, `joined`, `closedName` sortis de `sessionsRepo.ts`, et la règle du nom), `src/data/sessionNames.test.ts` (nouveau), `src/data/sessionsRepo.ts` (299 lignes : nom du créneau lu avec les séances, fonctions sorties), `src/data/stripRepo.ts` (import changé, nom du créneau), `src/domain/strip.ts` (commentaire de `label`), `src/data/sessionsHistory.test.ts` ou `src/data/sessionsHistoryStates.test.ts`, `src/appTests/historyStates.test.tsx`, `src/appTests/homeStrip.test.tsx`, cette fiche — 8 à 9 fichiers

Découpé du 066 le 2026-12-02 (décision automatique, séance de découpage du jalon 5). Contexte commun, portée et règle : fiche [066](066-nom-creneau-d-abord.md). Lot prévu : J5-1.

## Contexte

Q17 du jalon 4, réponse du porteur : une séance d'un créneau nommé porte le nom du créneau, sinon ses groupes joints. Ce ticket pose la règle unique et l'applique aux lectures des dépôts : historique, détail d'une séance, « Rétablir la séance », frise et son libellé pour le lecteur d'écran.

## À lire

- Fiche 066 (décisions du porteur du 2026-12-02) ; fiches 057 et 060
- `src/data/sessionsRepo.ts` (l. 95-112 : `withGroups`, `joined`, `closedName` ; l. 186-265 : lectures) ; `src/data/stripRepo.ts` ; `src/app/appel.tsx` l. 116 (nom de l'écran d'appel)

## Ce qui change

- `src/data/sessionNames.ts` : `withGroups`, `joined` et `closedName` sortis de `sessionsRepo.ts` ; une seule fonction pure du nom d'une séance : nom du créneau s'il n'est pas vide, sinon les règles actuelles (groupes joints ; groupes actifs pour une séance fermée ; `null`, donc « Groupe supprimé », s'il ne reste aucun groupe).
  - Créneau nommé dont tous les groupes sont archivés : le nom du créneau.
  - Créneau renommé : son nom actuel.
  - Créneau supprimé : les groupes joints.
- `sessionsRepo.ts` et `stripRepo.ts` lisent le nom du créneau (jointure paramétrée) et appellent la règle ; `stripRepo` importe de `sessionNames.ts`.
- `sessionsRepo.ts` repasse nettement sous 300 lignes.

## Critères d'acceptation

- [ ] Un créneau nommé porte son nom dans l'historique, le détail, « Rétablir la séance » et sur la pastille de la frise, et dans le libellé du lecteur d'écran de la pastille (EX-09, F-10, F-12, NF-06).
- [ ] Un créneau sans nom garde les groupes joints, et « Groupe supprimé » s'il n'en reste aucun (F-11, F-13).
- [ ] Créneau nommé aux groupes tous archivés, créneau renommé, créneau supprimé : règle de la fiche 066.
- [ ] Même nom que l'écran d'appel pour la même séance (EX-09).

## Tests attendus

- `src/data/sessionNames.test.ts` : la règle seule (nom vide, nom avec espaces seulement si la saisie le permet, groupes archivés, aucun groupe).
- Tests de dépôt (historique, frise) et d'écran (`historyStates`, `homeStrip`) : créneau nommé à plusieurs groupes, créneau sans nom, séance fermée sans groupe actif, créneau supprimé.

## Hors périmètre

- Accueil : carte « Maintenant », appels manquants, « Que s'est-il passé ? » (066b).
- Noms du brouillon (066c).
- Relance et résumé de restauration : groupes joints, inchangés (décision du porteur du 2026-12-02).

## Questions prévues

- Aucune réservée : portée et règle décidées par le porteur le 2026-12-02 (fiche 066).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : une séance d'un créneau nommé porte ce nom dans l'historique, le détail et la frise, comme à l'appel (Q17).
- Architecture : `src/data/sessionNames.ts` (nom d'une séance, sorti de `sessionsRepo.ts`).
