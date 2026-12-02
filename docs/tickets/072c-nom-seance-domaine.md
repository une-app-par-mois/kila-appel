# 072c — Nom d'une séance (3/3) : fonctions pures dans `domain`, frise

Statut : à faire · Jalon : 5 · Zone sensible : non (déplacement de fonctions pures ; aucune requête ni écriture changée) · Trivial : non

Dépend de : **072b** (fichiers communs : `src/data/sessionsRepo.ts`, `src/hooks/useMissingRollCalls.ts`) · Fichiers touchés (estimation de l'intégration du lot J5-2, à recompter à la séance de lancement) : `src/domain/sessionNames.ts` (nouveau : `sessionName`, `slotSessionName`, `joined`, `closedName`, type `Named`), `src/domain/sessionNames.test.ts` (déplacé de `src/data/`), `src/data/sessionNames.ts` (garde `SLOT_NAME`, `SlotNamed` et `withGroups`), `src/data/sessionsRepo.ts` (import), `src/data/stripRepo.ts` (import ; `loadStrip` appelle `slotSessionName`), `src/hooks/useMissingRollCalls.ts`, `src/hooks/useRollCall.ts` et `src/app/seances/annuler.tsx` (imports), cette fiche — 9 fichiers ; `src/data/stripRepo.test.ts` en 10e si un cas de `loadStrip` manque

Créé à l'intégration du lot J5-2 (2026-12-02, décision automatique), découpé avec le 072 et le 072b. Lot prévu : J5-3, après le 072b.

## Contexte

Reports des revues du 066b :

- `src/data/sessionNames.ts` mêle une lecture de base (`withGroups`, fragment SQL `SLOT_NAME`) et quatre fonctions pures (`sessionName`, `slotSessionName`, `joined`, `closedName`), mieux placées dans `src/domain/` (§1 de l'architecture : le domaine est pur). Aujourd'hui `src/app/seances/annuler.tsx` importe `slotSessionName` de `data`, admis parce que la fonction ne lit pas la base (décision du 066b).
- `loadStrip` (`src/data/stripRepo.ts` l. 58-61) refait à la main ce que fait `slotSessionName` (tri `sortGroups`, groupes marqués actifs, `sessionName`) : une seule règle doit servir.

## À lire

- Fiches 066a et 066b (« À reporter ») ; `docs/ARCHITECTURE.md` §1 et entrées 066a, 066b ; `docs/CONVENTIONS.md` CONV-10
- `src/data/sessionNames.ts`, `src/data/stripRepo.ts`

## Ce qui change

- `sessionName`, `slotSessionName`, `joined`, `closedName` et le type `Named` passent dans `src/domain/sessionNames.ts`, avec leurs tests ; le fragment SQL `SLOT_NAME` et `withGroups` restent dans `src/data/sessionNames.ts`.
- Les importeurs (`sessionsRepo`, `stripRepo`, `useMissingRollCalls`, `useRollCall`, `annuler.tsx`) importent du domaine ; `annuler.tsx` n'importe plus rien de `data` pour le nom.
- `loadStrip` appelle `slotSessionName(slot.name, groupes actifs)`.

## Critères d'acceptation

- [ ] Aucune fonction pure du nom dans `src/data/` ; `src/domain/sessionNames.ts` n'importe ni React ni `data` (CONV-10).
- [ ] Frise, historique, détail, accueil et « Que s'est-il passé ? » : mêmes noms qu'avant (EX-09, Q17).
- [ ] `loadStrip` n'a plus sa copie de la règle.

## Tests attendus

- `src/domain/sessionNames.test.ts` (déplacé), plus un cas pour `slotSessionName` (tri et groupes actifs).
- `stripRepo.test.ts` et `homeStrip.test.tsx` passent sans changement (même libellé sur les pastilles des occurrences).

## Hors périmètre

- Renommage des champs (072, 072b) ; noms du brouillon (066c).

## Questions prévues

- `joined` emploie `joinFr` de `src/config/libelles/outils.ts` ; aucun fichier de `src/domain/` (hors tests) n'importe encore `config`. Options : (a) **recommandé** : le domaine importe `joinFr` de `config` (fonction pure ; CONV-10 n'interdit au domaine que React et `data`) ; (b) `joinFr` passe dans `src/domain/` et `config` le réexporte. À trancher au lancement après lecture du contrôle des imports ; décision automatique si la recommandation reste nette.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (aucun changement visible).
- Architecture : entrées 066a et 066b : fonctions pures du nom dans `src/domain/sessionNames.ts`, `SLOT_NAME` et `withGroups` dans `src/data/sessionNames.ts` ; retirer la mention des écrans qui importent les fonctions pures de `data`.
