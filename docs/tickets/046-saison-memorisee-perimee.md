# 046 — Période des statistiques : saison mémorisée périmée

Statut : fait (PR #136 vers `main` ; PR #128 dans le groupe, après la relecture du porteur du 2026-11-28) · Jalon : 3 · Zone sensible : **oui** (période exportée dans le CSV et le rapport PDF ; adresse reçue validée, SEC-06) · Trivial : non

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
| Plan (zone sensible) : où comparer les dates saisies à la saison | Saison passée par l'écran ; comparaison dans la lecture des hooks | Dans la lecture : `asSeason(choice, saison active, today)` compare à `seasonPeriod(saison, today)` ; `useExportPreview` et `useReportStats` appellent `resolvePeriod(asSeason(…), saison, jour)` là où ils relisent la saison et le jour ; `useStatsLoad` reçoit un paramètre de résolution (`resolvePeriod` par défaut), l'onglet et les écrans de groupe et de membre ne changent pas ; écrans : `useRef` de la saison et son `useEffect` retirés, choix libre envoyé tel que saisi ; `reads()` du rapport accepte, pour un choix libre, une période « Saison » aux mêmes dates | Saison et jour toujours ceux de la lecture, jamais une copie périmée | décidée par le porteur (2026-11-28) |
| Dates de l'adresse (`du`, `au`) égales à la saison du jour | Comparer aussi celles de l'adresse ; comparer seulement les dates retapées à l'écran | Seulement les dates retapées : les dates reçues de l'onglet restent libres (`seasonId` nul), comme dans l'onglet, même si une autre saison chevauche ces dates. Moyen : paramètre `typed` de `useExportPreview` et de `useReportStats` (fonction de résolution choisie selon l'origine) ; l'export passe `fields !== null` | Le premier choix (« aussi celles de l'adresse ») changeait le nombre de séances par rapport à l'onglet quand deux saisons se chevauchent | décidée par le porteur (2026-11-28), changée après contradiction et revue de sécurité |
| Rapport : « Dates… » choisi sans retaper, dates reprises de la période affichée | Retapées ; reçues | Retapées (`typed` vrai dès que l'écran remplit ou modifie les champs ; faux seulement pour les dates reçues de l'onglet, tant qu'elles ne sont pas modifiées) | Décision du 041 : « choisir Dates… sans rien changer ne change pas le rapport » ; test « dates égales à la saison du jour : lues Saison » | à relire |
| Fraîcheur des lectures (export et rapport) | Jour et compteur dans `StatsContext` ; dans une enveloppe interne du hook | Compteur de modifications dans `src/hooks/dataChanged.ts` (`dataVersion`, `useDataVersion`, incrémenté par `notifyDataChanged`), lu au début de chaque lecture. Rapport : `useStatsLoad` garde jour et compteur dans une enveloppe interne et rend `fresh` ; l'écran ne s'active que si `fresh`. Export : `version` dans l'aperçu, comparée au compteur actuel en plus de la `key` (défaut antérieur au ticket corrigé ici) | `StatsContext` inchangé : les tests existants de `useStats` restent tels quels et le ticket reste à 10 fichiers ; même garantie | à relire |
| Rapport : lecture gardée sous l'autre mode (revue de code 2) | Passer `typed` à `reads()` ; estampiller la lecture | Estampille : `useStatsLoad` garde avec chaque lecture le choix demandé (objet mémorisé `wanted`) et la résolution (`resolve`) ; `fresh` les compare, avec le jour et le compteur. Une lecture « Saison » gardée ne passe plus pour « Dates… », ni une lecture libre pour des dates retapées (de travers puis juste, ou à l'identique) | Même principe que la `key` de l'export ; `reads()` inchangé | à relire |
| Rapport : « Dates… » choisi pendant une relecture (revue de code 2) | Recopier la période gardée ; attendre la lecture fraîche | Attendre : l'écran garde le choix en cours de lecture (`waiting`), bouton désactivé, puis remplit les champs dès que la lecture est fraîche ; une saisie ou un autre choix annule l'attente | Jamais de dates périmées dans les champs | à relire |
| Export : période d'un aperçu périmé dans les champs (défaut antérieur, revue de code 2) | Reprendre seulement un aperçu `ready` ; reprendre un aperçu à jour pour la période | À jour pour la période : `useExportPreview` rend `period`, celle d'une lecture du même choix, du même jour et des mêmes données (`periodKey` sans le groupe, compteur) ; sinon les champs montrent les dates reçues (vides pour « Saison ») | `ready` seul aurait vidé les champs à chaque changement de groupe | à relire |
| Rapport : relecture en échec pendant l'attente de « Dates… » (revue 3) | Attendre une relecture réussie ; lever l'attente | Lever l'attente : l'erreur de lecture reste affichée (`waitFailed`) jusqu'au prochain choix ou à la prochaine saisie, les champs restent ceux reçus | Plus d'attente sans fin | à relire |
| Export : dates des champs pendant une relecture (revue 3, remplace la ligne « période d'un aperçu périmé ») | `useRef` dans l'écran ; dernière valeur lue gardée par `useLoaded` | Dernière valeur lue : `useExportPreview` rend sa période si elle a été lue pour le même choix (`choiceKey` : type, dates, `typed`), quels que soient le groupe, le jour et les données ; le bouton attend toujours un aperçu `ready` | Même effet qu'un `useRef`, sans état de plus ; plus de clignotement ni de date effacée à la frappe | à relire |
| Rapport : aperçu pendant la relecture qui suit une modification (revue 3) | Masquer ; garder | Garder : `useStatsLoad` rend `current` (même choix, résolution, lecture et jour) et `fresh` (en plus, même compteur de modifications) ; l'aperçu et l'état vide suivent `current`, le bouton `fresh`. Après minuit ou un changement de choix, l'aperçu disparaît comme avant | Plus de clignotement à chaque modification | à relire |
| Groupe dans l'estampille (revue 3) | Commentaire ; estampille | Estampille : `readStats` (qui porte le groupe ou le membre) est gardé avec la lecture et comparé dans `current` ; le rapport compare encore `groupId` | Trivial, aucune valeur d'un autre groupe ne passe pour actuelle | à relire |
| Test SEC-06 du rapport (`?du=a&du=b`) : « Dates… » choisi | Changer l'écran pour afficher « Dates… » avant toute lecture ; tester le choix par les champs affichés | Tester par les champs : ils ne s'affichent que pour « Dates… ». « Période » garde son libellé d'attente, car rien n'est lu (comportement existant de toute adresse invalide, cf. `report.test.tsx`, « dates reçues invalides ») | Hors périmètre : la fiche exclut de changer la saisie ou l'affichage des écrans | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (« Corrigé ») : Statistiques : après minuit ou une modification de la saison active, des dates retapées égales à l'ancienne saison restent des dates libres ; l'export CSV et le rapport PDF couvrent exactement la période affichée, et leur bouton attend la fin d'une relecture (EX-31, EX-32) ; date en double dans l'adresse du rapport testée (SEC-06) — ticket 046.
- ARCHITECTURE (journal) : 2026-11-28 (ticket 046) : `asSeason(choice, saison active, today)` (`src/domain/statsPeriod.ts`) compare à `seasonPeriod` du jour ; appelée dans la lecture de `useExportPreview` (`src/hooks/useAttendanceExport.ts`) et de `useReportStats` (`src/hooks/useStats.ts`, paramètre de résolution de `useStatsLoad`, `resolvePeriod` par défaut) pour les seules dates retapées (`typed`) ; compteur de modifications `dataVersion` / `useDataVersion` (`src/hooks/dataChanged.ts`) : l'aperçu de l'export (`version`) et les statistiques (`fresh` : jour et compteur de la lecture) ne sont prêts qu'à jour ; les écrans `src/app/stats/export.tsx` et `src/app/stats/rapport.tsx` ne gardent plus de saison en mémoire.
