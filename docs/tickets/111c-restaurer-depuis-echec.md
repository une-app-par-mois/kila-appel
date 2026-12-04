# 111c — Restaurer une sauvegarde depuis « Reprise impossible »

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b · Lot : J6-6b · Fichiers touchés (estimation) : `src/hooks/upgradeChoices.ts` (ou voisin), `src/ui/LegacyUpgrade.tsx`, écran de restauration, tests — 10 fichiers au plus

Exigences : EX-22, EX-20, EX-45, ABS-05 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Le bouton « Restaurer une sauvegarde » de l'écran « Reprise impossible » : sauvegarde Ki&La ou `.jvpresence`, l'ancienne base est mise de côté (`presence-illisible.db`, comme « Commencer sans »).

## Critères d'acceptation

- Restauration par la chaîne existante (EX-20, 116), sous le verrou commun, sans connexion ouverte avant.
- Décision du porteur : si une `kila.db` lisible existe déjà, la carte dit « remplacées » et le bouton est « Remplacer mes données » en couleur Marge ; sinon le texte de la maquette.
- Ancienne base mise de côté intacte (SHA-256), jamais effacée ici.
- La restauration efface la copie de secours (règle étendue).

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
