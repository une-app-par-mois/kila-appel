# 092 — Bouton « Urgence » : libellé lu qui commence par le mot affiché

Statut : à faire · Jalon : 5b · Zone sensible : non (libellé du lecteur d'écran) · Trivial : oui

Dépend de : 080 (fusionné, PR #223) · Fichiers touchés : `src/config/libelles/membres.ts` (`emergency.entry`), `src/appTests/homeHeader.test.tsx`, cette fiche — 3 fichiers.

Créé à la séance de clôture du jalon 5b (2026-12-03), sur la réponse du porteur à la question du 080.

## Contexte

Le bouton « Urgence » de l'en-tête de l'accueil (080) est lu « Contact d'urgence : rechercher un membre ». Le libellé lu ne commence pas par le mot affiché : la commande vocale (« Appuyer sur Urgence », Voice Access) peut ne pas trouver le bouton (WCAG 2.5.3, « Étiquette dans le nom »).

## Ce qui change

- Libellé lu : « Urgence : rechercher le contact d'un membre » (décision du porteur du 2026-12-03). Rien ne change à l'écran.

## Critères d'acceptation

- [ ] Le libellé lu du bouton commence par son texte affiché, « Urgence » (NF-06, WCAG 2.5.3).
- [ ] Les tests qui trouvent le bouton par son nom passent sans changement (ils lisent `labels.emergency.entry`).

## Tests attendus

- Jest, vu en échec d'abord : le nom accessible du bouton commence par le texte affiché.
- `./scripts/test.sh` vert.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Libellé lu du bouton « Urgence » | (a) « Urgence : rechercher le contact d'un membre » ; (b) garder « Contact d'urgence : rechercher un membre » (maquette) | (a) | Commande vocale (WCAG 2.5.3) | décidée par le porteur le 2026-12-03 |

## Questions pour le porteur

## À reporter

## Résultats
