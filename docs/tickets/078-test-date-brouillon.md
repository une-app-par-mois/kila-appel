# 078 — Test des 51 groupes dépendant du jour

Statut : fusionné dans le groupe (PR #215) · Jalon : 5b · Zone sensible : non (un test ; aucun code de l'appli) · Trivial : oui

Dépend de : rien · Fichiers touchés : `src/appTests/slots.test.tsx`, cette fiche, le README des tickets, `ETAT.md`, `docs/DECISIONS.md`, `docs/IDEES.md` ; avec, dans la même PR, l'insertion du jalon 5b (`docs/PLAN.md`, fiche 077)

Créé le 2026-12-03 (décision du porteur : premier ticket du jalon 5b, avant tout le reste).

## Contexte

Le 2026-12-03 au matin, le test « EX-34 F-11 créneau existant à 51 groupes » de `slots.test.tsx` échoue à chaque passage. La veille au soir, il passait sur le poste comme en CI. Le hook de push lance `./scripts/test.sh` : il bloquait donc tout push.

Cause :
- Le jeu fictif (`src/__fixtures__/seed.ts`) crée un appel en cours daté en dur du **2026-12-02**, sur le créneau du mercredi.
- Retirer un groupe du créneau fait repartir son horaire d'aujourd'hui (`scheduleOf`, `slotSessions.ts`).
- Dès le 2026-12-03, l'appel en cours tombe donc avant le nouvel horaire. Le dépôt refuse alors la modification (EX-14, `expectDraftKept` : `DRAFT_IN_PROGRESS`), et l'écran affiche « Un appel est en cours sur ce créneau : enregistrez-le ou abandonnez-le d'abord. »

Ce refus est le comportement voulu. Le défaut est dans le test, qui dépendait du jour.

## Ce qui change

- Le test retire l'appel en cours du jeu fictif avant de modifier le créneau, puisque cet appel n'est pas son objet. Un commentaire explique pourquoi.
- Aucun code de l'appli ne change, et aucun autre test non plus.

## Critères d'acceptation

- [x] Le test passe le 2026-12-03, alors qu'il échouait avant la correction.
- [x] Le refus EX-14 du dépôt reste couvert par ses propres tests (058a, 067), qui n'ont pas été modifiés.
- [x] `./scripts/test.sh` est vert (4577 tests) ; la CI tournera sur la PR du jalon.

## Hors périmètre

- Les autres tests qui utilisent les dates fixes du jeu fictif. Aucun autre n'échoue aujourd'hui, mais rien ne garantit qu'ils ne casseront pas à une date future (voir « À reporter »).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Comment rendre le test indépendant du jour | (a) retirer l'appel en cours du jeu fictif dans ce test ; (b) figer la date du jour dans le test ; (c) dater l'appel du jeu fictif d'aujourd'hui | (a) | C'est le plus petit changement, et il n'affaiblit pas l'assertion du test (50 groupes au plus). (b) toucherait toute l'horloge de l'écran. (c) changerait le jeu fictif utilisé par une centaine de tests. | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : rien, aucun changement visible.
- **Idée** : un passage des tests sous une date décalée, par exemple dans un mois, repérerait les autres tests qui dépendent du jour. Ce serait à proposer au porteur comme ticket, puisqu'il modifierait un contrôle. Elle est notée dans `docs/IDEES.md`. Prochaine échéance connue : la saison du jeu fictif finit le 2027-07-31 ; au-delà, l'horaire qui repart d'aujourd'hui sort de la saison, et ce test pourrait de nouveau échouer.

## Résultats

- Avant la correction, le test lancé seul échoue avec le chemin `/creneaux/1` (l'écran reste ouvert) et le texte `labels.slotUpdate.draftInProgress` affiché.
- Après la correction : `slots.test.tsx` passe, 15 tests sur 15.
