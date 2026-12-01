# 062 — Annuler une séance d'un jour à venir

Statut : à faire · Jalon : **à placer** (décision du porteur ; proposé : jalon 4, avant le 061) · Zone sensible : non (entrée d'écran ; l'écriture passe par « Que s'est-il passé ? », 056, et le dépôt du 054a, inchangés) · Trivial : non

Dépend de : **056** (écran « Que s'est-il passé ? », PR #168), **055** (écran de préparation, PR #167), **060** (frise, PR #175) · Créé à l'intégration du lot J4-9 (décision du porteur du 2026-12-01 : annuler une séance à venir est hors du 060, ticket à suivre) · Fichiers touchés (à préciser au plan, selon l'entrée choisie) : `scripts/maquettes.mjs` et `design/maquettes/index.html` (maquette de l'entrée, validée avant le code), `src/ui/RollCallPreparation.tsx` (entrée depuis l'écran de préparation) ou `src/ui/SessionStrip.tsx` (appui long sur la pastille), `src/config/libelles/` (libellé lecteur d'écran), un test d'écran, la fiche — environ 5 à 6 fichiers

## Contexte

EX-38 : annuler une séance est « possible tant que la séance n'a pas commencé ». Aujourd'hui aucun écran ne le permet pour une séance d'un jour à venir : « Annuler » n'existe que sur la carte « Maintenant » et sur les lignes d'appel manquant (056, 057b). La maquette de la frise montre une pastille « Mer. 03 Annulée » sans dire comment on y arrive. Le dépôt (`sessionStatesRepo.cancel` et `unschedule`, `canCancel`) et l'écran « Que s'est-il passé ? » (`/seances/annuler?creneau=&date=`) acceptent déjà une date future : il manque seulement une entrée. Une séance à venir annulée par erreur se rétablit déjà depuis la frise (060).

## À lire

- `docs/PRD.md` EX-38, EX-36, EX-35 ; `docs/CADRAGE.md` F-13
- `design/maquettes/` : « Accueil complet (frise et alertes) », « Préparation d'un appel », « Annuler une séance », « Séance annulée : rétablir »
- Fiches 055, 056 (« Annuler » de ligne, libellé lecteur d'écran), 057b, 060 (décisions, priorité des états, appuis)

## Ce qui change

- **Maquette d'abord** : l'entrée choisie est dessinée dans `scripts/maquettes.mjs`, `design/maquettes/index.html` régénéré (`node scripts/maquettes.mjs`), et validée par le porteur avant le code (CLAUDE.md : rien d'absent de la maquette n'est ajouté sans validation).
- Options d'entrée, à faire valider au porteur (recommandation en premier) :
  1. **Écran de préparation** (055) : bouton « Annuler la séance » sous « Enregistrer la préparation », qui ouvre « Que s'est-il passé ? » pour ce créneau et cette date. On y arrive déjà depuis la frise (pastilles « À venir » et « Préparée ») ; bouton visible, lu par le lecteur d'écran.
  2. **Appui long sur la pastille** de la frise : action d'accessibilité nommée (`accessibilityActions`) en plus, sinon l'entrée est invisible (NF-06).
  3. Les deux.
- Après l'annulation : retour à l'écran d'où l'on vient ; la pastille passe à « Annulée » (lecture de la frise après `notifyDataChanged`).

## Critères d'acceptation

- [ ] EX-38 : une séance d'un jour à venir (et du jour même avant l'heure de début) s'annule ou se marque non planifiée depuis l'entrée validée ; la frise l'affiche ensuite « Annulée » ou « Non planifiée » et elle se rétablit (060).
- [ ] Une préparation annulée puis rétablie revient intacte (EX-38).
- [ ] NF-06 : entrée lue par le lecteur d'écran, zone d'appui de 44 points.
- [ ] Écran comparé à la maquette validée, écarts listés dans la PR.
- [ ] Fichiers à 300 lignes au plus.

## Tests attendus

- Test d'écran (heure simulée) : entrée présente sur une séance à venir ; ouverture de « Que s'est-il passé ? » avec le bon créneau et la bonne date ; après l'annulation, pastille « Annulée ».
- Dans un test d'écran, ne jamais appeler `findAll…` dans un `waitFor` (décision d'outillage du 057).
- À la main : TalkBack et VoiceOver sur l'entrée.

## Hors périmètre

- Dépôt et écran « Que s'est-il passé ? » (inchangés).
- Annuler une séance au-delà de 7 jours (la frise s'arrête à J+7).

## Questions prévues

- **Placement** : jalon 4 (avant le 061, qui devrait alors couvrir ce parcours) ou jalon suivant ; décision du porteur, notée « à placer » dans `ETAT.md`.
- **Entrée** : écran de préparation, appui long sur la pastille, les deux ; avec la maquette à valider.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Annuler une séance à venir | Dans le 060 ; ticket à suivre | Ticket à suivre (ce ticket) | — | décidée par le porteur le 2026-12-01 (séance du lot J4-9) |

## Questions pour le porteur

## À reporter

- CHANGELOG : [une ligne]
- Architecture : [une ligne, ou « rien »]
