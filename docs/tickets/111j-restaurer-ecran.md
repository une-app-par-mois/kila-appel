# 111j — Écran « Restaurer une sauvegarde » depuis « Reprise impossible »

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111c · Lot : J6-6c · Fichiers touchés (estimation) : `src/ui/LegacyUpgrade.tsx`, `src/hooks/useRecovery.ts` (ou voisin), `src/ui/RestoreSummary.tsx`, `src/config/libelles/reprise.ts`, `src/app/_layout.tsx`, tests d'écran — 10 fichiers au plus

Exigences : EX-22, EX-20, EX-45, ABS-05 ; ADR-010.

Créé le 2026-12-04 (découpage du 111c en 111c, données, et 111j, écran, décidé par le porteur à la séance du lot J6-6b).

## But

Brancher le bouton « Restaurer une sauvegarde » de l'écran « Reprise impossible » (maquette `reprise-impossible`) sur l'action `restoreOverLegacy(deps, ui)` du 111c, exportée par `useDatabase.ts`.

## Critères d'acceptation

- `ui.show` reçoit `LegacyRestoreState`. Si `replaces` est vrai (une `kila.db` existe ou sa présence ne peut pas être lue), la carte dit « remplacées » et le bouton est « Remplacer mes données » en couleur Marge. Sinon, le texte et le bouton « Restaurer » de la maquette.
- `ui.decide` : Annuler, le retour Android ou l'écran démonté rendent faux (comme `useRecovery`).
- Issues :
  - `declined` et `cancelled` : retour à l'écran sans message ;
  - `rejected` : le refus de l'écran Restauration ;
  - `failed` : la carte « La restauration n'a pas abouti » / « Rien n'a été modifié » ;
  - `done` : rien à afficher, la base publiée mène à l'accueil ;
  - `ignored` : rien.
- Boutons désactivés par `useFileLock()` (`restore`) et par `pending` ; retour Android bloqué pendant `restoring`.
- « Réessayer » et « Commencer sans » désactivés pendant le sélecteur et la vérification : `retryUpgrade` et `startWithoutLegacy` ne regardent pas `fileLock` (revue du 111c).
- Tests d'écran ; journal sans nom ni chemin.

## Décisions du porteur applicables (2026-12-04)

- Séance du lot J6-6 : « Reprendre » et « Restaurer » suivent la chaîne de restauration ; avec des données déjà présentes, la carte dit « remplacées ».
- Séance du lot J6-6b :
  - « `kila.db` lisible » veut dire « présente » : jamais ouverte tant que le témoin existe ;
  - un échec après la confirmation annule tout (« Rien n'a été modifié ») ;
  - la copie de secours n'est pas touchée ici (111l).
- Séance du lot J6-6c :
  - écart de maquette : quand `replaces` est vrai, la carte dit « Toutes les données actuelles de l'appareil seront **remplacées** par celles de ce fichier. » puis « Vos anciennes données restent sur l'appareil. », bouton « Remplacer mes données » en couleur Marge ; la note de la maquette `reprise-impossible` le dit ;
  - plan de zone sensible validé.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
