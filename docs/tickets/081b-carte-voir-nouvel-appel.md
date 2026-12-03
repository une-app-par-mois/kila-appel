# 081b — Carte de séance : « Voir la séance » et « Nouvel appel » sur la carte sans séance

Statut : à faire · Jalon : 5b · Zone sensible : non (affichage de l'accueil ; une lecture de l'identifiant d'une séance, aucune écriture) · Trivial : non

Dépend de : 081 (fusionné, PR #225) · Fichiers touchés (estimation du découpage du 081) : `src/ui/RollCallEntry.tsx`, `src/hooks/useRollCall.ts` (`ProposedSession`, `useProposedSession`), une lecture ciblée de l'identifiant de la séance enregistrée (`src/data/sessionsRepo.ts` est à 299 lignes : nouvelle fonction dans un fichier à part, par exemple `src/data/sessionLookup.ts`, ou découpage noté dans `docs/IDEES.md` du 2026-12-01), `src/config/libelles/accueil.ts`, `src/appTests/home.test.tsx`, `src/appTests/rollCall.test.tsx`, cette fiche — 7 à 8 fichiers ; plus, si la limite le permet, les commentaires « carte Maintenant » de `src/app/seances/annuler.tsx`, `src/appTests/history.test.tsx`, `src/__fixtures__/e2eBackup.ts` et des parcours `seance-annulee.yaml`, `seance-preparee.yaml`, `stage-plusieurs-groupes.yaml` (sinon : « À reporter »).

Créé à l'intégration du lot J5b-2 (2026-12-03), découpé du 081 (décision automatique du 081, contradicteur d'accord). **La PR du jalon 5b vers `main` attend ce ticket** : sans lui, la carte « Appel enregistré » n'a pas de bouton (décision du porteur « toujours au moins un bouton », en attente du porteur dans la fiche 081).

## Contexte

Depuis le 081, la carte de la séance a un titre selon le moment (`sessionMoment`, calculé par `useProposedSession`). Il manque deux boutons de la maquette validée du 079 (catalogue « Accueil : états de la carte de la séance ») :

- carte « Appel enregistré » : bouton secondaire pleine largeur « Voir la séance », vers `/seances/[id]` (détail de l'historique) ; `ProposedSession` ne porte pas l'identifiant de la séance ;
- carte sans séance (« Aucune séance à proposer. ») : bouton secondaire « Nouvel appel », vers l'écran Nouvel appel (décision du porteur du 2026-12-03, EX-09 précisée au 079).

## À lire

- Fiche 081 (« Décisions », « À reporter ») ; maquette du 079 ; `docs/PRD.md` EX-09, EX-16
- `src/ui/RollCallEntry.tsx`, `src/hooks/useRollCall.ts`, `src/ui/SessionStrip.tsx` (route `/seances/[id]` d'une séance enregistrée)

## Ce qui change

- `ProposedSession` (ou ce que rend `useProposedSession`) porte l'identifiant de la séance enregistrée (`null` sinon), par une lecture ciblée qui ne touche pas au chemin des relances (`reminderSessions`).
- Carte « Appel enregistré » : bouton secondaire pleine largeur « Voir la séance ».
- Carte sans séance : texte gardé, bouton secondaire pleine largeur « Nouvel appel » (même route que l'onglet du même nom, `newRollCallRoute`).
- Commentaires et noms de tests qui parlent encore de la carte « Maintenant » quand elle a une séance : corrigés (liste ci-dessus).

## Critères d'acceptation

- [ ] Toute carte de séance a au moins un bouton ; un appui hors des boutons ne fait rien (EX-09, décision du porteur du 2026-12-03).
- [ ] « Voir la séance » ouvre le détail de cette séance-là.
- [ ] « Nouvel appel » de la carte sans séance ouvre le même écran que l'onglet ; les tests qui trouvent un bouton « Nouvel appel » restent univoques.
- [ ] Aucun mot coupé à 320 dp ni en grande taille de texte (NF-05, NF-06 ; seuil de la fiche 074 si la rangée change).

## Tests attendus

- Jest (vus en échec d'abord) : écran (`home.test.tsx`) : route de « Voir la séance » vers l'identifiant enregistré ; bouton « Nouvel appel » sur la carte sans séance ; lecture ciblée testée.
- Émulateur seul (`emulator-5554`, 411x914, `adb install -r`) : captures des deux cartes ; parcours Maestro qui lisent la carte.
- `./scripts/test.sh` vert.

## Hors périmètre

- La pastille de la frise (081c) ; quelle séance est proposée (EX-09).

## Questions prévues

- Aucune : maquette validée.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

## Résultats
