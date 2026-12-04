# 110a — Reprise au premier lancement (1/2) : étapes 1 à 6, témoin, nouvel essai après interruption

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (effacement de l'ancienne base, données de mineurs, ABS-05) · Trivial : non

Dépend de : 109 (fusionné, PR #266) · Lot : J6-5 · Fichiers touchés (prévus) : `src/data/legacy/presenceUpgrade.ts` (coupé en deux si besoin), `src/data/legacy/presenceUpgrade.test.ts`, `src/data/legacy/presenceUpgradeResume.test.ts`, un adaptateur de fichiers `node:fs` dans `src/__fixtures__/`, `src/data/legacy/presenceRead.ts` et `src/data/legacy/presenceReadLimits.test.ts` (cause `too_large`), `docs/adr/ADR-010-reprise-presence.md` (point 4 précisé), cette fiche — 8 à 9 fichiers.

Exigences : EX-44, EX-22 ; ABS-05 ; SEC-11.

Créé à l'intégration du lot J6-4 (2026-12-04) : le ticket 110 est découpé en 110a et 110b (décision du porteur du 2026-12-04). **La fiche 110 reste la spécification détaillée** (« Ce qui change », critères, tests, reports des lots J6-2 à J6-4) ; cette fiche en prend la partie sans expo ni démarrage.

## Périmètre

- Étapes 1 à 6 de la reprise (ADR-010 point 4) sur un **adaptateur de fichiers injecté** (interface : existe, taille, copie, déplacement sans écrasement, effacement, place libre) et `node:sqlite` : copie de secours, copie de travail avec son `-journal`, lecture (108), conversion dans `kila-import.db` (109), vérification, témoin, renommage en `kila.db`, effacement de `presence.db`, puis du témoin.
- Décision de l'étape d'après les fichiers présents, et nouvel essai après interruption à chaque étape. `presence.db` n'est jamais ouverte par SQLite et n'est écrite qu'à l'étape 6.
- Le nom de la base source est un paramètre (`presence.db` au démarrage, `presence-illisible.db` pour le 111b).

## Décisions du porteur (2026-12-04)

- **Fichier témoin** (`reprise-a-terminer` dans le dossier des bases) : écrit après la vérification de `kila-import.db`, avant le renommage, effacé en dernier. **Sans témoin, `presence.db` n'est jamais effacée.** Une `kila.db` sans témoin n'est jamais touchée (installation par-dessus, restauration depuis « reprise impossible ») : l'état est rendu au 111b. L'ADR-010 point 4 est précisé dans ce ticket.
- **Renommage non garanti atomique** (Android 7, repli de la bibliothèque en copie puis effacement) : déplacement sans écrasement, couvert par le témoin. Au démarrage, témoin et `kila-import.db` présents : une `kila.db` éventuelle est une copie partielle, effacée, et le déplacement est rejoué.
- **Cause `too_large`** ajoutée à `readPresence` (108) pour un texte de plus de 64 Kio ou une base de plus de 50 Mo, pour que le 111b ne propose pas « Réessayer » en vain.

## Critères d'acceptation

- [ ] Un échec injecté à chaque étape de 2 à 6, puis un nouvel essai, donne les mêmes lignes qu'une reprise sans interruption.
- [ ] SHA-256 de `presence.db` identique jusqu'à l'étape 6 ; aucune ouverture SQLite de `presence.db`.
- [ ] `kila.db` vide à côté de `presence.db`, sans témoin : rien n'est effacé, rien n'est touché.
- [ ] Témoin, `kila-import.db` et une `kila.db` partielle : la `kila.db` partielle est effacée, le déplacement rejoué.
- [ ] Place manquante (contrôle avant toute écriture, SQLITE_FULL code 13 sous ses deux formes) : cause `space`, rien n'est effacé ; `NOT_EMPTY_TARGET` et toute autre erreur : échec générique, un code au journal.
- [ ] Ancienne base vide : reprise faite, issue `empty` ; `presence.db` de 0 octet ou étrangère : échec, rien n'est effacé.
- [ ] `readPresence` rend `too_large` pour un texte de plus de 64 Kio et une base de plus de 50 Mo.
- [ ] Journal : des codes `LEGACY_UPGRADE_*` et des comptes seulement (ABS-04).
- [ ] ADR-010 point 4 précisé (témoin) ; `./scripts/test.sh` passe.

## Hors périmètre (110b)

Adaptateur expo, liste blanche des chemins, contrôle statique des fichiers, branchement dans `useDatabase` avant `openAppDatabase` et test d'ordre au démarrage.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
