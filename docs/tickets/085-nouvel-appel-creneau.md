# 085 — Nouvel appel : créer un créneau ponctuel d'une seule date, puis faire son appel

Statut : à faire · Jalon : 5b · Zone sensible : non (écriture par le dépôt des créneaux existant, `slotsRepo.create`, déjà validé ; aucune migration, aucune donnée nouvelle) · Trivial : non

Dépend de : 079 (maquette et EX-39 validées) · Fichiers touchés : `src/app/appel-libre.tsx` (110 lignes), `src/ui/SlotForm.tsx` (268 lignes) si ses champs sont réutilisés, `src/config/libelles/appel.ts` (110 lignes, `freeRollCall`), `src/hooks/useSlots.ts` (95 lignes, `create`, lecture seule) si besoin, `src/appTests/freeRollCall.test.tsx` (156 lignes), un nouveau test d'écran si `freeRollCall.test.tsx` dépasse 300 lignes, cette fiche — 5 à 7 fichiers. **Pas** `src/hooks/useRollCall.ts` (modifié par le 081 dans le même lot).

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décisions du porteur du 2026-12-03. Lot prévu : J5b-3, avec le 081 et le 088.

## Contexte

Aujourd'hui (vérifié), « Nouvel appel » sans séance à faire ouvre `/appel-libre` (`src/app/appel-libre.tsx`) : une date (aujourd'hui par défaut, l. 28), un groupe à choisir dans une liste, puis `/appel?groupe=&date=` (l. 36-37), un appel **sans créneau** (EX-39) dont l'heure est celle de l'ouverture. Contrôles : date lisible, jamais future, dans la saison active (l. 40-44) ; avertissement si un appel du groupe est déjà enregistré ce jour-là (l. 46-48, `isGroupRecorded`).

Le porteur veut que « Nouvel appel » crée un **créneau ponctuel d'une seule date** (mêmes champs que `SlotForm` : début, durée, plusieurs groupes, lieu, nom), puis ouvre son appel par `/appel?creneau=&date=`.

Ce que le code permet déjà (vérifié) :

- `slotsRepo.create` accepte un ponctuel dont les dates sont passées, dans la saison (`src/data/slotsRepo.ts` l. 200-220 : « passées, elles sont acceptées (elles réclameront un appel) ») ;
- l'enregistrement d'un appel de créneau est refusé avant l'heure de début (`canRecord`, `src/domain/sessionStates.ts` l. 39 ; EX-36) ;
- un brouillon sans créneau existant (mise à jour depuis une version antérieure, ou sauvegarde restaurée) se reprend toujours par `/appel?groupe=` (`draftRoute`, `src/hooks/useRollCall.ts` l. 173-179) : ce chemin reste.

## À lire

- Maquette validée du 079 (Nouvel appel) ; `docs/PRD.md` EX-39 réécrite au 079, EX-33, EX-34, EX-36, EX-38, NF-01
- `src/app/appel-libre.tsx`, `src/ui/SlotForm.tsx`, `src/app/creneaux/[id].tsx` (création d'un créneau, l. 175), `src/hooks/useSlots.ts`, `src/data/slotsRepo.ts` (`create`), `src/hooks/useRollCallTarget.ts`
- Fiches 049b (ponctuels), 054c (pas d'enregistrement avant le début), 010c (appel sans créneau)

## Ce qui change

- `/appel-libre` devient le formulaire d'un créneau ponctuel d'une seule date : **date** préremplie à aujourd'hui, modifiable vers le passé, jamais dans le futur, toujours dans la saison active ; **début** ; **durée** ; **groupes** (un ou plusieurs) ; **lieu** et **nom** facultatifs.
- Un texte dit que c'est un appel fait maintenant.
- Le jour même, un début après l'heure actuelle est refusé, sous le champ (l'appel ne s'enregistrerait pas, EX-36).
- Au bouton : création du créneau (`slotsRepo.create`, `today` = jour de la lecture), puis `/appel?creneau=<id>&date=<date>`.
- Si l'appel est abandonné, le créneau reste ; sa séance devient un appel manquant une fois finie et peut être annulée (EX-38).
- Le chemin `/appel?groupe=` reste pour reprendre un brouillon sans créneau existant.
- Aucune migration, aucune donnée nouvelle (ABS-03, ABS-08).

## Critères d'acceptation

- [ ] Le formulaire crée un créneau ponctuel d'une date avec les groupes, l'heure, la durée, le lieu et le nom saisis, puis ouvre son appel ; l'appel enregistré est rattaché à ce créneau (EX-39 réécrite, EX-33, EX-34).
- [ ] Date future refusée ; date hors de la saison active refusée ; date passée acceptée (EX-39).
- [ ] Le jour même, un début après maintenant est refusé avec un message sous le champ ; un début passé est accepté (EX-36).
- [ ] Chaque erreur s'affiche sous son champ, comme `SlotForm` (NF-06) ; aucune saisie dans un message ni un journal (ABS-04).
- [ ] Abandonner l'appel garde le créneau ; il peut être annulé (EX-38) ou supprimé depuis Créneaux (ABS-05).
- [ ] Un brouillon sans créneau d'avant la mise à jour se reprend toujours (EX-14).
- [ ] Aucune migration ; aucun champ nouveau (ABS-03).

## Tests attendus

- **Jest** (vus en échec d'abord, noms avec `EX-39`) : création puis route de l'appel ; refus de la date future, hors saison, du début après maintenant le jour même ; date passée acceptée ; plusieurs groupes ; brouillon sans créneau repris par `/appel?groupe=` ; créneau gardé après un abandon.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : un nouvel appel du jour à la main, captures lues ; les parcours Maestro qui passent par cet écran sont repris au 086 (ils échouent après ce ticket, c'est attendu et noté).
- **Prétest sur l'A55** : un appel improvisé, chronométré (NF-01).
- `./scripts/test.sh` vert.

## Hors périmètre

- Les parcours Maestro (086).
- Masque de saisie de la date de ce formulaire (089) ; masque de l'heure et durée en minutes (090, qui change `SlotForm` après ce ticket).
- L'onglet « Nouvel appel » qui ne mène jamais au formulaire quand une séance proposée attend son appel (`docs/IDEES.md`, 2026-12-03).
- Retirer les appels sans créneau déjà enregistrés : ils restent, affichés comme avant.

## Questions prévues

- **Réutiliser `SlotForm`** (sans bascule, avec un champ de date unique au lieu de `DateChips`) ou extraire ses champs communs : choix d'architecture interne, décision automatique ; contrainte des 300 lignes (`SlotForm.tsx` 268). Le 090 change les champs Début et Durée de `SlotForm` au lot suivant : la réutilisation les donne au Nouvel appel sans autre travail.
- **Avertissement d'un appel déjà enregistré ce jour-là** (décision du porteur du 2026-11-27, EX-39 actuelle) : la règle retenue au 079 s'applique. Recommandation : le garder pour chaque groupe choisi (`isGroupRecorded`, utilisé tel quel), sinon cette fonction devient du code mort et sa suppression toucherait `useRollCall.ts` (081, même lot).
- **Début prérempli à l'heure actuelle** (recommandé au 079, pour NF-01) ou vide : la maquette validée fait foi.
- Créneau gardé après un abandon : décision automatique recommandée par le porteur (voir Décisions).
- Créneau créé mais route de l'appel en échec : message sous le formulaire, créneau gardé (décision automatique).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Nouvel appel : créneau ponctuel d'une seule date (début, durée, groupes, lieu, nom), puis son appel ; date préremplie à aujourd'hui, modifiable vers le passé, jamais future, dans la saison ; début après maintenant refusé le jour même ; aucune migration ; EX-39 réécrite au 079 ; parcours Maestro au 086 | — | Voir « Ce qui change » | Séance de lancement du jalon 5b (date modifiable vers le passé : réponse du porteur) | décidée par le porteur le 2026-12-03 |
| Appel abandonné : sort du créneau créé | (a) le créneau reste, annulable (EX-38) ; (b) supprimé à l'abandon | (a) | Recommandation du porteur à la séance de lancement ; (b) effacerait une donnée sans confirmation | décision automatique recommandée par le porteur, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Nouvel appel : on crée une séance ponctuelle (date, début, durée, groupes, lieu, nom), puis on fait son appel (085). »
- Architecture : `/appel-libre` crée un créneau ponctuel ; `slot_id` nul ne vient plus que des appels sans créneau d'avant la mise à jour (ligne `sessions` du schéma).
- `docs/PRD.md` : EX-39 déjà réécrite au 079.

## Résultats
