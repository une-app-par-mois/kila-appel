# 111p — Politique de confidentialité : « Reprendre » et cas `kept`

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111m (fusion juste après lui) · Lot : J6-6e · Fichiers touchés (estimation) : `src/config/legal/privacy.ts`, `src/config/legal/legalReprise.test.ts`, `site/privacy-policy/index.html` (régénérée par `node scripts/site.mjs`), fiche — environ 4 fichiers

Exigences : ABS-08, EX-44, EX-22 ; ADR-010.

Créé le 2026-12-05 (découpage du 111m décidé par le porteur à la séance du lot J6-6e).

## But

Rendre la politique de confidentialité vraie pour « Reprendre les anciennes données » (111m) et pour le cas `kept` (ancienne base restée à côté des données de Ki&La).

## Critères d'acceptation

- Les quatre changements ci-dessous, au mot près, testés par `legalReprise.test.ts` ; page du site régénérée et identique à la sortie du script.
- Version de la politique : la date du jour du changement (règle de l'historique, 111l).
- Déclarations des stores et `docs/CONFORMITE.md` : une ligne de journal datée ; aucune donnée nouvelle collectée.
- Texte exact montré au porteur avant la fusion.

## Décisions du porteur

- 2026-12-04 (séance du lot J6-6d) : « Tant qu'elle existe, ou tant que l'ancienne base est restée à côté des données de Ki&La, … » ; la phrase M1 devient « … effacée par « Tout effacer », ou avec la copie de secours après sa reprise ».
- 2026-12-05 (séance du lot J6-6e) : compléter aussi « Ils restent seulement dans la copie de secours, ou dans l'ancienne base mise de côté » → « … mise de côté ou restée à côté des données de Ki&La » ; et « elle devient la copie de secours » → « l'ancienne base reprise devient la copie de secours ».
- Découpage : ticket séparé du 111m, fusionné juste après lui (ABS-08 vérifié au niveau du jalon).

## Décisions

## Questions pour le porteur

## À reporter

## Résultats
