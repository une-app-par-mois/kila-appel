# 067 — Saison : refuser des dates qui laisseraient l'appel en cours dehors

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (changement des dates d'une saison, dépôt `src/data/seasonsRepo.ts`, comme le 058b ; brouillon d'appel EX-14) · Trivial : non

Dépend de : aucun (jalon 4 fait) · Fichiers touchés (estimation de la clôture du jalon 4, à préciser à la séance de lancement) : `src/data/seasonsRepo.ts` (`expectDatesFit`, l. 50-61), `src/data/errors.ts` (code du refus, s'il est nouveau), `src/config/libelles/` (texte du refus), l'écran de la saison (`src/app/saisons/[id].tsx`), un test du dépôt et un test d'écran — environ 5 à 6 fichiers

## Contexte

Réponse du porteur à Q18 (séance de clôture du jalon 4, 2026-12-02) : **refuser le changement des dates d'une saison** tant qu'un appel en cours (`roll_call_drafts.date`) tomberait dehors. Jusque-là, le changement passait et l'appel en cours refusait ensuite de s'enregistrer (`DATE_OUTSIDE_SEASON`). Même règle que les séances (`SESSIONS_OUTSIDE_SEASON`) et les dates de ponctuel (`SLOT_DATES_OUTSIDE_SEASON`) : rien n'est effacé.

## À lire

- `docs/CADRAGE.md` « Zones sensibles » ; `docs/PRD.md` EX-01, EX-14
- Fiche 058b (refus `SESSIONS_OUTSIDE_SEASON`, dates de ponctuel) et 054b4 (ouverture d'un appel hors saison)
- `docs/DECISIONS.md` : ligne 058b « Point antérieur : réduire les dates d'une saison ne regarde pas l'appel en cours » et la réponse du 2026-12-02

## Ce qui change

- `seasonsRepo.update` refuse, dans la même transaction que les autres contrôles de dates, des dates qui laisseraient la date de l'appel en cours hors de la saison.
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

- Code d'erreur nouveau ou réemploi d'un code existant ; texte du refus (à poser au plan, zone sensible).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : changer les dates d'une saison est refusé si l'appel en cours en sortirait (Q18).
- Architecture : code du refus, s'il est nouveau.
