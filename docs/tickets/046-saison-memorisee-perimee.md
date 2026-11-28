# 046 — Période des statistiques : saison mémorisée périmée

Statut : à faire · Jalon : 3 · Zone sensible : **oui** (période exportée dans le CSV et le rapport PDF ; adresse reçue validée, SEC-06) · Trivial : non

Dépend de : 045 (fusionné, PR #124 : `asSeason` commun dans `src/domain/statsPeriod.ts`) · Fichiers touchés : `src/domain/statsPeriod.ts`, `src/domain/statsPeriod.test.ts`, `src/app/stats/export.tsx`, `src/app/stats/rapport.tsx`, un test d'écran de l'export (`src/appTests/attendanceExportEdges.test.tsx`) et du rapport (`src/appTests/reportEdges.test.tsx`) — environ 6 fichiers, à recompter à la pré-analyse

Créé le 2026-11-28 à l'intégration du lot J3-7 (report de la revue du 045, PR #124 ; décision automatique : ticket au jalon 3, en zone sensible, noté dans `docs/DECISIONS.md`).

## Contexte

`asSeason` (045) garde le choix « Saison » quand les dates saisies sous « Dates… » sont égales à la saison. Les deux écrans lui passent `season.current`, une saison gardée en mémoire (`useRef`) à la dernière lecture : elle peut être **périmée** après minuit ou après une modification de la saison active.

Des dates égales à l'**ancienne** plage deviennent alors « Saison », résolue sur la plage **du jour** : l'export CSV (ou le rapport) peut contenir un jour de plus que ce que l'écran affiche.

La revue du 045 a aussi relevé qu'aucun test d'écran du **rapport** ne couvre une date en double dans l'adresse (`?du=a&du=b`), corrigée au 045 dans `received` et testée sur l'écran d'export seulement.

## À lire

- Fiche 045 (décisions, « À reporter ») ; fiches 037 (période reçue) et 041 (« Dates égales à la saison »)
- `src/domain/statsPeriod.ts` (`seasonPeriod`, `asSeason`, `checkFields`, `received`), `src/app/stats/export.tsx` et `src/app/stats/rapport.tsx` (`season`, `useRef`)
- `docs/SECURITE.md` : SEC-06

## Ce qui change

- `asSeason` compare les dates saisies à `seasonPeriod(saison active, today)`, calculée au moment du choix, et non plus à la saison gardée en mémoire par l'écran.
- `src/app/stats/export.tsx` et `src/app/stats/rapport.tsx` : la saison en mémoire (`useRef`) n'est plus utilisée pour cette comparaison (à retirer si elle ne sert plus à rien d'autre).

## Critères d'acceptation

- [ ] Après un changement de jour (ou une modification de la saison active), des dates égales à l'ancienne plage restent un choix libre : la période exportée est exactement celle affichée.
- [ ] Des dates égales à la saison du jour restent « Saison » (décision du 041, inchangée).
- [ ] SEC-06 : une adresse du rapport avec une date en double (`?du=a&du=b`) affiche l'erreur sous le champ, sans planter (test d'écran neuf).
- [ ] Tests d'écran existants de l'export et du rapport verts.
- [ ] `./scripts/test.sh` passe.

## Tests attendus

- `src/domain/statsPeriod.test.ts` : `asSeason` avec une saison du jour différente de l'ancienne plage.
- Un test d'écran (export ou rapport) qui change le jour entre la lecture et le choix.
- `src/appTests/reportEdges.test.tsx` : date en double dans l'adresse du rapport.

## Hors périmètre

- Changer la saisie, les textes ou les erreurs des deux écrans.
- La relecture des chiffres de l'aperçu après minuit (hors de `asSeason`).

## Questions prévues

- **Réservée (zone sensible)** : plan à valider à la séance de lancement de son lot.
- Saison active lue au moment du choix : passée par l'écran (lecture déjà faite) ou relue ; à trancher au plan.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Création du ticket et jalon | Corriger dans le 045 ; ticket au jalon 3 ; jalon suivant | Ticket au jalon 3, en zone sensible | Défaut antérieur au 045, hors de son périmètre ; la période exportée est en jeu | à relire |

## Questions pour le porteur

## À reporter
