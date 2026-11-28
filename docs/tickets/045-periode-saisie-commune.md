# 045 — Saisie de la période : code commun à l'export CSV et au rapport PDF

Statut : à faire · Jalon : 3 · Zone sensible : non (mise en commun sans changement de comportement) · Trivial : non

Dépend de : 041 (fusionné : `rapport.tsx`) · Fichiers touchés : `src/domain/statsPeriod.ts`, `src/domain/statsPeriod.test.ts`, `src/app/stats/export.tsx`, `src/app/stats/rapport.tsx` — 4 fichiers

Créé le 2026-11-28 à l'intégration du lot J3-6 (report de la revue du 041, PR #121 ; décision automatique : ticket au jalon 3, noté dans `docs/DECISIONS.md`).

## Contexte

Le 041 a recopié dans `src/app/stats/rapport.tsx` trois fonctions de `src/app/stats/export.tsx`, que la consigne du lot J3-6 interdisait de modifier :

- `checkFields` : dates saisies (JJ/MM/AAAA) vers un choix libre, ou erreurs sous les champs ;
- `received` : date reçue dans l'adresse (AAAA-MM-JJ) vers le champ, ou telle quelle si elle est illisible ;
- `asSeason` : dates égales à la saison résolue, la saison est gardée.

Les deux copies ne diffèrent que par leurs commentaires. Une correction faite dans l'une oublierait l'autre.

## À lire

- Fiches 037 (écran d'export, période reçue) et 041 (décisions « Saisie des dates », « Dates égales à la saison », « Retour à Dates… »)
- `src/domain/statsPeriod.ts` (`choiceError`, `PeriodChoice`, `StatsPeriod`), `src/domain/formats.ts` (`parseDisplayDate`, `toDisplayDate`, `isIsoDate`)

## Ce qui change

- `src/domain/statsPeriod.ts` : `checkFields`, `received` et `asSeason` exportés, avec les types `Fields` et `DateErrors`, sans changer leur comportement.
- `src/app/stats/export.tsx` et `src/app/stats/rapport.tsx` : les copies locales sont retirées, les deux écrans importent les fonctions communes.

## Critères d'acceptation

- [ ] Une seule définition de `checkFields`, `received` et `asSeason` dans `src/` ; aucune copie dans les écrans.
- [ ] Tests unitaires des trois fonctions dans `src/domain/statsPeriod.test.ts` : dates illisibles (erreur sous chaque champ), fin avant début (erreur sous « Au »), date reçue illisible gardée telle quelle, dates égales à la saison gardées en saison.
- [ ] Tests d'écran existants verts sans changement : `src/appTests/attendanceExport.test.tsx`, `attendanceExportEdges.test.tsx`, `report.test.tsx`, `reportEdges.test.tsx`.
- [ ] `./scripts/test.sh` passe.

## Tests attendus

- `src/domain/statsPeriod.test.ts` (nouveaux tests des trois fonctions) ; tests d'écran de l'export et du rapport inchangés.

## Hors périmètre

- Changer la saisie, les textes ou les erreurs des deux écrans ; mettre en commun d'autres parties des écrans (`keepGroup`, bandeau SEC-09, déjà partagé).

## Questions prévues

- Aucune : mise en commun sans changement de comportement.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Création du ticket et jalon | Reporter sans ticket ; jalon 3 ; jalon suivant | Ticket au jalon 3, hors zone sensible | Code recopié entre deux écrans du jalon 3 ; ticket court, sans dépendance restante | à relire |
| Classement en zone sensible | Hors zone sensible ; zone sensible légère | Zone sensible légère : classé zone sensible légère par le porteur le 2026-11-28 (plan validé, revue de sécurité puis relecture du porteur avant la fusion) | Décision du porteur à la séance de lancement du lot J3-7 | décidé par le porteur |
| Place des fonctions communes | Nouveau module ; `src/domain/statsPeriod.ts` | `src/domain/statsPeriod.ts`, mêmes noms, fonctions pures (la saison est passée par l'écran) | Plan validé ; la période des statistiques y vit déjà (`choiceError`, `PeriodChoice`) | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : « Statistiques : saisie de la période (dates, date reçue, saison gardée) commune à l'export CSV et au rapport PDF, sans changement de comportement (045). »
- ARCHITECTURE : « `src/domain/statsPeriod.ts` porte aussi la saisie de la période des écrans d'export et de rapport : `checkFields`, `received`, `asSeason` (types `Fields`, `DateErrors`). »
