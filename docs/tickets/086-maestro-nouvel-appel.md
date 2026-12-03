# 086 — Parcours Maestro du Nouvel appel par créneau ponctuel

Statut : à faire · Jalon : 5b · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : 085 · Fichiers touchés : `.maestro/appel-20-membres.yaml` (mesure NF-01), `.maestro/alerte-traitee.yaml`, `.maestro/brouillon-fermeture-forcee.yaml`, éventuellement `src/__fixtures__/e2eBackup.ts` (281 lignes) ou `scripts/e2e.sh` si un parcours a besoin d'une donnée de départ, cette fiche — 4 à 5 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-4, avec le 089 et le 090.

## Contexte

Trois parcours passent par l'ancien écran « Nouvel appel » (groupe, puis date ; vérifié) :

- `appel-20-membres.yaml` : « Nouvel appel » (l. 8), « Groupe E2E » (l. 16), puis l'appel chronométré (NF-01, l. 42) ; le chronomètre part de la liste des groupes (fiche 016) ;
- `brouillon-fermeture-forcee.yaml` : « Nouvel appel » (l. 6), « Groupe E2E » (l. 10) ;
- `alerte-traitee.yaml` : « Nouvel appel » (l. 42), « Minimes jeudi » (l. 46).

Après le 085, l'écran demande un début, une durée et des groupes, puis crée un créneau ponctuel : ces trois parcours doivent remplir le formulaire.

## À lire

- Fiches 016, 061, 071, 085 ; `scripts/e2e.sh`, `.maestro/config.yaml`, les trois parcours
- Fiche 090 (même lot) : libellé « Durée (minutes) », saisie « 90 »

## Ce qui change

- Les trois parcours remplissent le nouveau formulaire (groupes, début, durée), puis font leur appel comme avant.
- Sélecteurs qui marchent **avant et après le 090** (lancé en parallèle) : la durée tapée « 90 » (lue par l'ancien analyseur comme par le nouveau), le champ trouvé par une expression qui couvre « Durée » et « Durée (minutes) » ; le début tapé en « HH:MM » complet.
- NF-01 : le point de départ du chronomètre est revu (ouverture du formulaire, ou liste des groupes comme avant) et noté ; le seuil ne change pas.
- Le début saisi est toujours avant l'heure de l'appareil (refus du début futur, 085), y compris peu après minuit : la valeur est calculée ou le parcours est limité à une fenêtre horaire, comme le tag `calendrier`.

## Critères d'acceptation

- [ ] Les trois parcours sont verts sur l'émulateur seul (`ANDROID_SERIAL=emulator-5554`, 411x914, densité 160, `font_scale` 1.0).
- [ ] La mesure NF-01 reste dans le parcours, avec son point de départ noté (NF-01).
- [ ] Les autres parcours de la campagne ne sont pas touchés ; aucune sauvegarde ni jeu de données nouveau, sauf si `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).
- [ ] Aucun parcours sur le téléphone réel.

## Tests attendus

- `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh` limité aux trois parcours, puis la campagne complète si le temps le permet (sinon au 077).
- `./scripts/test.sh` vert.

## Hors périmètre

- `stage-plusieurs-groupes.yaml` (durée tapée « 90 » : 090).
- La campagne complète de fin de jalon (077).

## Questions prévues

- Point de départ du chronomètre NF-01 : décision automatique notée (le cadrage dit « de l'ouverture à l'enregistrement » ; la fiche 016 avait noté l'écart).
- Heure de début à saisir près de minuit : fenêtre horaire ou calcul, décision automatique.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Parcours Maestro qui passent par le Nouvel appel repris dans un ticket à part | — | Ticket 086, après le 085 | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien, aucun changement visible.

## Résultats
