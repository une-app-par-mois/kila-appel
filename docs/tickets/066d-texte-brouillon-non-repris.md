# 066d — Texte « Cet appel ne peut plus être enregistré » : annuler, rétablir, appel bloqué

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (liste du contrôle EX-14 de `src/staticChecks.test.ts` élargie : décision du porteur du 2026-12-02 ; plan à valider au lancement du ticket) · Trivial : non

Dépend de : **065** (textes `labels.draft`) ; **après le 066c et le 072** (fichiers communs : `src/ui/ClosedSession.tsx` avec le 072, `useRollCallTarget.ts`, `RollCallPreparation.tsx` et `appel.tsx` avec le 066c) · Fichiers touchés (estimation, à recompter au lancement) : `src/app/seances/annuler.tsx`, `src/ui/ClosedSession.tsx`, `src/hooks/useRollCallTarget.ts`, `src/ui/RollCallPreparation.tsx`, `src/staticChecks.test.ts` (liste EX-14), `src/appTests/cancelSession.test.tsx`, `src/appTests/historyStates.test.tsx`, `src/appTests/rollCallSameSession.test.tsx`, cette fiche — environ 9 fichiers

Découpé du 066c le 2026-12-02 (décision du porteur, séance de lancement du lot J5-3). Reports d'origine : fiche 065 (revue de code) et section « Reports reçus » du 066c. Lot prévu : J5-3, après le 066c et le 072.

## Contexte

Le 065 affiche « Cet appel ne peut plus être enregistré, seulement abandonné depuis l’accueil. » (`labels.draft.notRecordable`) à l'enregistrement, à l'écriture du brouillon et à la préparation, quand le brouillon de la même séance ne peut plus être repris (par exemple, son groupe a été archivé). Quatre endroits disent encore autre chose dans ce cas :

- annuler (« Que s'est-il passé ? », `annuler.tsx`) et rétablir (`ClosedSession.tsx`) : « enregistrez-le ou abandonnez-le d’abord », alors que l'enregistrement est impossible ;
- l'écran d'appel bloqué par `useRollCallTarget` à cause de ce brouillon : « Reprenez-le » ;
- `otherDraft` dans `RollCallPreparation.start()` : même texte.

## Décision du porteur (2026-12-02)

Annuler et rétablir lisent le brouillon **par le hook existant**, et la liste du contrôle EX-14 de `src/staticChecks.test.ts` (fichiers autorisés à importer le dépôt ou un hook du brouillon) gagne ces deux entrées. **Aucun dépôt n'est modifié.** Option écartée : un code distinct levé par `draftBusy`, car il touche un dépôt.

## Ce qui change

- Annuler, rétablir : si le brouillon de cette séance (même créneau, même date) ne peut plus être repris, `notRecordable` ; sinon, le texte du 065.
- Écran d'appel bloqué par le brouillon de la même séance, impossible à reprendre : `notRecordable`. Même règle pour `otherDraft` de la préparation.
- Liste EX-14 : deux entrées de plus, chacune commentée avec ce ticket et la décision du porteur.

## Critères d'acceptation

- [ ] Les quatre endroits affichent `notRecordable` pour un brouillon de la même séance qui ne peut plus être repris, et gardent leur texte actuel sinon (EX-14, Q16).
- [ ] Le contrôle EX-14 garde toutes ses autres vérifications ; seules les deux entrées décidées sont ajoutées.
- [ ] Aucune écriture changée, aucun dépôt touché ; aucun nom dans un message ni un journal (ABS-04).

## Tests attendus

- Tests d'écran : annuler et rétablir avec un brouillon de la séance dont le groupe est archivé ; écran d'appel bloqué ; préparation.
- Contre-épreuve : une troisième entrée non décidée dans la liste EX-14 fait toujours échouer le contrôle.

## Questions prévues

- Plan de zone sensible à valider par le porteur au lancement du ticket.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : texte juste quand l'appel en cours ne peut plus être enregistré, aussi pour annuler, rétablir et l'écran d'appel bloqué (Q16).
- Architecture : liste EX-14 élargie (annuler, rétablir).
