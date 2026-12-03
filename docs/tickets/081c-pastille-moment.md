# 081c — Frise : libellé de la pastille du moment

Statut : à faire · Jalon : 5b · Zone sensible : non (affichage de la frise) · Trivial : non

Dépend de : 081 (fusionné, PR #225 : `sessionMoment`) · Fichiers touchés (estimation du découpage du 081) : `src/domain/strip.ts` (197 lignes), `src/domain/strip.test.ts`, `src/ui/SessionStrip.tsx`, `src/config/libelles/accueil.ts`, `src/appTests/homeStrip.test.tsx`, cette fiche — 6 fichiers.

Créé à l'intégration du lot J5b-2 (2026-12-03), découpé du 081. **La PR du jalon 5b vers `main` attend ce ticket** : sans lui, la frise dit « Maintenant » quand la carte dit « Terminée » (EX-35).

## Contexte

La frise marque `now` la séance proposée ou en cours (`src/domain/strip.ts` : `isProposed || live`), libellée « Maintenant », même finie depuis des heures. Depuis le 081, la carte de la séance dit le moment (« Plus tard aujourd'hui », « En cours », « Terminée »). Le porteur veut que la pastille suive « la même logique » (séance de lancement du 2026-12-03) ; libellé : décision automatique, recommandation du 079 et du 081 : « En cours », « Plus tard », « Terminée » (mesurés au 081 : tiennent dans 72 dp à 13 pt).

## À lire

- Fiches 081 et 076 (largeur des pastilles : un mot de plus de 80 dp se coupe) ; maquette du 079 (pastille « En cours » dessinée)
- `src/domain/strip.ts`, `src/ui/SessionStrip.tsx`, `src/domain/occurrences.ts` (`sessionMoment`)

## Ce qui change

- La pastille de la séance du moment dit « En cours », « Plus tard » ou « Terminée », selon `sessionMoment` ; une séance enregistrée reste « Fait » (état stocké).
- Le libellé lu au lecteur d'écran suit.

## Critères d'acceptation

- [ ] Pour la même séance, la pastille et le titre de la carte disent la même chose (EX-35, EX-09).
- [ ] Aucun libellé coupé dans la pastille, en taille de texte normale et grande (NF-05, NF-06, fiche 076).

## Tests attendus

- Jest (vus en échec d'abord) : domaine (`strip.test.ts`), un cas par moment et par borne ; écran (`homeStrip.test.tsx`).
- Émulateur seul (`emulator-5554`, 411x914, `adb install -r`) : capture de la frise ; parcours Maestro qui lisent la pastille « Maintenant ».
- `./scripts/test.sh` vert.

## Hors périmètre

- La carte (081, 081b).

## Questions prévues

- Libellé exact de la pastille : décision automatique (recommandation ci-dessus).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

## Résultats
