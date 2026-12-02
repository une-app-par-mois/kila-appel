# 067 — Saison : refuser des dates qui laisseraient l'appel en cours dehors

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (changement des dates d'une saison, dépôt `src/data/seasonsRepo.ts`, comme le 058b ; brouillon d'appel EX-14) · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation, recomptée à la séance de lancement du lot J5-1) : `src/data/seasonsRepo.ts` (`expectDatesFit`, l. 50-61), `src/data/errors.ts` (code `DRAFT_OUTSIDE_SEASON`), `src/config/libelles/commun.ts` (texte du refus), l'écran de la saison (`src/app/saisons/[id].tsx`), un test du dépôt et un test d'écran — environ 5 à 6 fichiers

## Contexte

Réponse du porteur à Q18 (séance de clôture du jalon 4, 2026-12-02) : **refuser le changement des dates d'une saison** tant qu'un appel en cours (`roll_call_drafts.date`) tomberait dehors. Jusque-là, le changement passait et l'appel en cours refusait ensuite de s'enregistrer (`DATE_OUTSIDE_SEASON`). Même règle que les séances (`SESSIONS_OUTSIDE_SEASON`) et les dates de ponctuel (`SLOT_DATES_OUTSIDE_SEASON`) : rien n'est effacé.

## À lire

- `docs/CADRAGE.md` « Zones sensibles » ; `docs/PRD.md` EX-01, EX-14
- Fiche 058b (refus `SESSIONS_OUTSIDE_SEASON`, dates de ponctuel) et 054b4 (ouverture d'un appel hors saison)
- `docs/DECISIONS.md` : ligne 058b « Point antérieur : réduire les dates d'une saison ne regarde pas l'appel en cours » et la réponse du 2026-12-02

## Ce qui change

- `seasonsRepo.update` refuse avec le code nouveau `DRAFT_OUTSIDE_SEASON`, après les trois contrôles existants et dans la même transaction (requête paramétrée), des dates qui feraient sortir un brouillon de cette saison (`roll_call_drafts.season_id`, repris ou non) dont la date était dans les anciennes dates.
- Texte : « L'appel en cours tombe hors de ces dates : enregistrez-le ou abandonnez-le d'abord. »
- L'écran de la saison affiche le refus sous les dates, sans nom (ABS-04).

## Critères d'acceptation

- [ ] Réduire les dates d'une saison sous la date de l'appel en cours est refusé ; la saison et le brouillon restent tels quels (EX-01, EX-14).
- [ ] Des dates qui gardent l'appel en cours dans la saison passent (EX-01).
- [ ] Sans appel en cours, rien ne change (EX-01).
- [ ] Le refus est vérifié dans la transaction de l'écriture (SEC-05, requêtes paramétrées) ; aucun nom dans le message ni un journal (ABS-04).

## Tests attendus

- Test du dépôt sur `node:sqlite` : brouillon dans la saison, puis dates réduites (refus), dates élargies (accepté), sans brouillon (accepté).
- Test d'écran : texte du refus sous les dates.
- `/security-review` et relecture du porteur avant la fusion (zone sensible).

## Hors périmètre

- L'appel en cours lui-même (reprise, abandon : inchangés).
- Les dates de ponctuel et les séances (déjà refusées au 058b).

## Questions prévues

Pré-analyse et séance de découpage du jalon 5 (2026-12-02) : répondues par le porteur ; **plan de zone sensible validé** le 2026-12-02.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Code d'erreur | Code nouveau ; réemploi d'un code existant | Code nouveau `DRAFT_OUTSIDE_SEASON` | Refus distinct des séances et des dates de ponctuel | décidée par le porteur le 2026-12-02 |
| Texte du refus | — | « L'appel en cours tombe hors de ces dates : enregistrez-le ou abandonnez-le d'abord. », affiché sous les dates comme les autres refus de dates | Même place que `SESSIONS_OUTSIDE_SEASON` | décidée par le porteur le 2026-12-02 |
| Brouillons qui bloquent | Brouillon repris seul ; tout brouillon de la saison | Brouillons de cette saison (`roll_call_drafts.season_id`), qu'ils puissent être repris ou non, dont la date était dans les anciennes dates et sortirait des nouvelles | Un brouillon déjà hors des anciennes dates ne bloque pas un changement qui ne l'aggrave pas | décidée par le porteur le 2026-12-02 |
| Place du contrôle | — | Après les trois contrôles existants, dans la même transaction, requête paramétrée (SEC-05), rien au journal (ABS-04) | — | décidée par le porteur le 2026-12-02 (plan validé) |
| Apostrophes du texte du refus | Apostrophe droite, comme la réponse du porteur ; apostrophe typographique « ’ » | « ’ » (`L’appel`, `d’abord`) | Tous les textes de `libelles/commun.ts` l'emploient ; mot pour mot sinon | à relire |
| Test existant `seasonsRepo.test.ts` (« séances hors de la saison ») qui réduit la saison au 2026-11-25, sous le brouillon du jeu fictif (2026-12-02) | Retirer le brouillon avant ce cas ; changer le jeu fictif | Brouillon retiré juste avant ce cas, commentaire au ticket 067 ; ce que le test vérifie (séances) est inchangé | Conséquence attendue de la règle nouvelle ; le jeu fictif sert à d'autres tests | à relire |
| Tests du dépôt dans un fichier à part | Dans `seasonsRepo.test.ts` (254 lignes) ; `seasonsRepoDraft.test.ts` | `src/data/seasonsRepoDraft.test.ts` | Fichiers de 300 lignes au plus | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : changer les dates d'une saison est refusé si l'appel en cours en sortirait (Q18) ; rien n'est effacé.
- Architecture : code `DRAFT_OUTSIDE_SEASON` (`src/data/errors.ts`), levé par `seasonsRepo.update` (`expectDatesFit`, quatrième contrôle, même transaction).

## Résultats

- `seasonsRepo.update` : quatrième contrôle de `expectDatesFit`, après séances, dates de ponctuel et inscriptions ; une requête paramétrée sur `roll_call_drafts` (même saison, date dans les anciennes dates et hors des nouvelles) ; rien n'est effacé, rien n'est journalisé.
- Écran de la saison : le refus s'affiche sous les dates (`errors.form`), comme les trois autres.
- Tests : `src/data/seasonsRepoDraft.test.ts` (9 cas : refus fin et début avec saison et brouillon inchangés, bornes comprises, sans brouillon, brouillon déjà hors des anciennes dates, brouillon d'une autre saison, brouillon qui ne peut plus être repris, ordre des contrôles, renommage seul, message sans donnée) ; `src/appTests/seasons.test.tsx` (texte du refus sous les dates) ; `./scripts/test.sh` vert (4 452 tests).
- Non vérifié : sur un téléphone ; `/security-review` et relecture du porteur restent à faire (zone sensible).
