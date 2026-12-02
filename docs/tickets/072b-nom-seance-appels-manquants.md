# 072b — Nom d'une séance : champ `sessionName` (2/3), appels manquants

Statut : à faire · Jalon : 5 · Zone sensible : non (renommage d'un champ lu ; aucune requête ni écriture changée) · Trivial : non

Dépend de : **072** (fichier commun : `src/app/(tabs)/historique.tsx`) · Fichiers touchés (estimation de l'intégration du lot J5-2, à recompter à la séance de lancement) : `src/hooks/useMissingRollCalls.ts` (type `MissingRollCall`), `src/ui/MissingCalls.tsx` (titre et libellé du lecteur d'écran), `src/app/(tabs)/historique.tsx` (lignes « Appel manquant », l. 38), `src/hooks/useRollCall.test.tsx`, `src/appTests/homeStrip.test.tsx` (`missingLabel`), `src/data/sessionRecord.test.ts` (appels manquants, l. 193), cette fiche — 7 fichiers

Créé à l'intégration du lot J5-2 (2026-12-02, décision automatique), découpé avec le 072 et le 072c. Lot prévu : J5-3, après le 072.

## Contexte

Depuis le 066b, `MissingRollCall.groupName` porte le nom de la séance (`slotSessionName` : nom du créneau, sinon les groupes actifs joints). Même renommage que le 072, pour les appels manquants de l'accueil et de l'historique.

## À lire

- Fiches 066b et 072 ; `src/hooks/useMissingRollCalls.ts` ; `src/ui/MissingCalls.tsx`

## Ce qui change

- `groupName` → `sessionName` dans `MissingRollCall` et chez ses lecteurs (accueil, historique) ; commentaire du type corrigé.
- Aucun texte affiché ni libellé du lecteur d'écran ne change.

## Critères d'acceptation

- [ ] Plus aucun `groupName` dans `MissingRollCall` ni chez ses lecteurs ; `tsc` vert (CONV-01).
- [ ] Appels manquants de l'accueil et de l'historique : même nom et même libellé du lecteur d'écran qu'avant (EX-09, EX-17).

## Tests attendus

- Tests cités ci-dessus : attentes passées à `sessionName`, valeurs inchangées.
- `home.test.tsx` et `history.test.tsx` passent sans changement.

## Hors périmètre

- Types de l'historique et du détail (072) ; déplacement des fonctions pures (072c) ; noms du brouillon (066c).

## Questions prévues

- Aucune.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (aucun changement visible).
- Architecture : entrée du 066b : `MissingRollCall.sessionName`.
