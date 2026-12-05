# 111p — Politique de confidentialité : « Reprendre » et cas `kept`

Statut : fait (#300) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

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

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111p | Date de version de la politique | (a) garder 2026-12-05, déjà la date du jour ; (b) autre | (a) | Règle de l'historique (111l) : la date suit le jour du changement, qui est le 2026-12-05 | à relire |
| 2026-12-05 | 111p | « Elle est effacée par « Tout effacer » » après la phrase complétée : « Elle » renvoie à l'ancienne base mise de côté ; la base restée à côté est aussi effacée par « Tout effacer » (liste « Effacer ») | (a) laisser la phrase telle quelle ; (b) la réécrire | (a) | Le porteur n'a décidé que l'ajout ; la phrase reste vraie pour les deux bases | à relire |
| 2026-12-05 | 111p | Tenir vrais `docs/CONFORMITE.md` (ligne du tableau « Reprise de l'ancienne version ») et le README (tableau « Vos données », ligne `presence.db`) pour le cas `kept` | (a) les compléter dans ce ticket ; (b) laisser | (a) | ABS-08 : même lot ; le 111l a fait de même ; une ligne de journal datée ajoutée au CONFORMITE | à relire |
| 2026-12-05 | 111p | Phrase M1 : citer aussi l'ancienne base restée à côté (cas `kept`) | (a) « hors l’ancienne base mise de côté ou restée à côté des données de Ki&La, effacée par « Tout effacer », ou avec la copie de secours après sa reprise » ; (b) texte du 2026-12-04 seul | (a) | Point relevé au contradicteur ; texte complet de M1 vrai pour les deux bases | décidée par le porteur le 2026-12-05 |
| 2026-12-05 | 111p | ADR-010, point 5, disait encore « `presence-illisible.db`, effacée seulement par Tout effacer » | (a) amendement daté au point 5 ; (b) laisser | (a) | Correction demandée à l'intégration ; reprend les décisions du porteur du 2026-12-04 (l'ancienne base reprise, `presence-illisible.db` ou `presence.db`, devient la copie de secours) ; fichier `docs/adr/ADR-010-reprise-presence.md` modifié en plus des fichiers prévus | à relire |
| 2026-12-05 | 111p | Paragraphe « Tant qu’elle existe… » : dire ce qui se passe si la promotion en copie de secours échoue | (a) ajouter « Si ce changement échoue, elle reste en place jusqu’à un nouvel essai ou « Tout effacer ». » ; (b) ne rien dire | (a) | Revue de sécurité : la promotion peut échouer (111m), l'ancienne base reste alors en place | décidée par le porteur le 2026-12-05 |
| 2026-12-05 | 111p | Copies temporaires du cache : citer la copie de l'ancienne base faite pour « Reprendre » | (a) « … fichier choisi pour une restauration ou un import, copie de l’ancienne base pour « Reprendre les anciennes données ». » ; (b) ne rien dire | (a) | Revue de sécurité : « Reprendre » copie l'ancienne base avant de l'ouvrir (111m) ; ponctuation : virgule, dans l'énumération existante ; README (copies temporaires, ancienne base, ancienne base mise de côté) et journal du CONFORMITE mis à jour | décidée par le porteur le 2026-12-05 |

## Questions pour le porteur

Aucune question ouverte. Le point sur la phrase M1 (cas `kept` absent) a été tranché par le porteur le 2026-12-05 (voir « Décisions »).

## À reporter

- CHANGELOG : « Politique de confidentialité : « Reprendre les anciennes données » et ancienne base restée à côté (cas `kept`) ; l'ancienne base reprise devient la copie de secours (111p, ABS-08). »
- ARCHITECTURE : aucune ligne (texte légal seulement).
- Page `site/privacy-policy/index.html` régénérée : à téléverser chez OVH après la fusion du jalon.

## Résultats

- Correction du 2026-12-05 après la revue de sécurité (échec de la promotion, copie temporaire de « Reprendre ») : test du texte exact mis à jour d'abord, vu en échec (2 tests), puis le texte ; page régénérée.
- Correction du 2026-12-05 (M1, journal du CONFORMITE, ADR-010) : test du texte exact mis à jour d'abord, vu en échec, puis le texte ; page régénérée.
- `legalReprise.test.ts` mis à jour d'abord (texte exact), vu en échec (2 tests), puis `privacy.ts` ; `node scripts/site.mjs` puis `--check` passent ; `./scripts/test.sh` vert.
- Non vérifié : le comportement décrit dépend du 111m (non fusionné à ce jour) ; le texte suppose sa livraison telle que décrite dans sa fiche.
