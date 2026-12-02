# 066d — Texte « Cet appel ne peut plus être enregistré » : annuler et rétablir

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (nouveau hook de lecture du brouillon et liste du contrôle EX-14 élargie ; plan validé par le porteur le 2026-12-02) · Trivial : non

Dépend de : **065** (textes `labels.draft`) ; **après le 072c** (fichiers communs : `src/app/seances/annuler.tsx`, `src/hooks/useRollCall.ts`) · Fichiers touchés : `src/hooks/useRollCall.ts` (hook en lecture seule), `src/app/seances/annuler.tsx`, `src/ui/ClosedSession.tsx`, `src/staticChecks.test.ts` (les deux tests EX-14 du brouillon en sortent), `src/staticChecksDraft.test.ts` (nouveau), `src/appTests/cancelSession.test.tsx`, `src/appTests/historyStates.test.tsx`, cette fiche — 8 fichiers

Découpé du 066c le 2026-12-02, puis du 066d en 066d et [066e](066e-texte-appel-bloque.md) le même jour (décisions du porteur, plan de zone sensible validé). Reports d'origine : fiche 065 (revue de code) et section « Reports reçus » du 066c. Lot J5-3, en parallèle du 066e (aucun fichier commun).

## Contexte

Le 065 affiche « Cet appel ne peut plus être enregistré, seulement abandonné depuis l’accueil. » (`labels.draft.notRecordable`) quand le brouillon de la même séance ne peut plus être repris. Annuler (« Que s'est-il passé ? ») et rétablir (`ClosedSession.tsx`) disent encore « enregistrez-le ou abandonnez-le d’abord » (`sameSession`) dans ce cas, alors que l'enregistrement est impossible. Ces deux écrans ne lisent pas le brouillon : ils déduisent « brouillon de cette séance » du code `DRAFT_IN_PROGRESS` levé à l'appui.

Seul cas réel : un créneau à au moins deux groupes, dont ceux du brouillon sont archivés ou retirés et un autre reste actif. Sinon, `NOT_FOUND` passe avant (modèle : `rollCallSameSession.test.tsx` l. 83-107).

## Plan validé par le porteur (2026-12-02)

- **Accès** : un **nouveau hook en lecture seule** dans `src/hooks/useRollCall.ts` (par exemple `useDraftInProgress()`). Il s'appuie sur la lecture existante de `useDraft()` et ne rend que `{ slotId, date, resumable } | null` et l'état de la lecture : **aucune écriture, aucun statut, aucun identifiant de membre**. Un test de type le vérifie, comme au 057b (`historyCancelDraft.test.tsx` l. 62-71). Options écartées : `useDraft()` tel quel (il donne les écritures) ; un champ dans `useRollCallStart()`.
- **Aucun dépôt, aucune écriture, aucun code d'erreur nouveau** : `draftBusy`, `sessionStatesRepo` et `draftsRepo` ne changent pas.
- **EX-14** : les deux tests EX-14 du brouillon (`src/staticChecks.test.ts` l. 241-285, déjà à 300 lignes) sont **déplacés tels quels** dans `src/staticChecksDraft.test.ts`. Aucune vérification n'est retirée, le contrôle reste en égalité exacte (`toEqual`). La liste des importeurs gagne `src/app/seances/annuler.tsx` et `src/ui/ClosedSession.tsx`, chacun commenté « 066d (porteur, 2026-12-02) », et son titre devient « …, annuler et rétablir ».
- **Contre-épreuve durable** : la recherche passe dans une fonction. Une arborescence fictive dans un dossier temporaire, avec un troisième importeur non décidé, fait échouer le contrôle (modèle : `staticChecksFiles.test.ts`).

## Ce qui change

- Annuler et rétablir : au refus `DRAFT_IN_PROGRESS`, `notRecordable` si le brouillon lu a le même créneau, la même date et `resumable` faux. Sinon, ou si le brouillon n'est pas encore lu ou que la lecture échoue : `sameSession`, comme aujourd'hui.
- Le bouton reste affiché (décision du 065) ; le texte n'apparaît qu'au refus.

## Critères d'acceptation

- [ ] Annuler et rétablir affichent `notRecordable` pour un brouillon de la même séance qui ne peut plus être repris, et `sameSession` sinon (EX-14, Q16).
- [ ] Le hook n'expose ni écriture ni statut (test de type).
- [ ] Les contrôles EX-14 gardent toutes leurs vérifications ; seules les deux entrées décidées sont ajoutées ; la contre-épreuve échoue avec un troisième importeur.
- [ ] Aucun dépôt touché ; aucun nom dans un message ni un journal (ABS-04).

## Tests attendus

- `cancelSession.test.tsx` et `historyStates.test.tsx` : brouillon de la séance impossible à reprendre (deux groupes, un archivé) → `notRecordable`, bouton gardé, rien d'écrit. Repli : brouillon d'une autre séance → `sameSession`. Les tests du 065 restent.
- Test de type du hook.
- `staticChecksDraft.test.ts` : contrôle réel et contre-épreuve.

## Revue

`/security-review` et relecture du porteur avant la fusion dans le groupe.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : texte juste quand l'appel en cours ne peut plus être enregistré, aussi pour annuler et rétablir (Q16).
- Architecture : hook de lecture du brouillon ; liste EX-14 élargie (annuler, rétablir) ; nouveau fichier `staticChecksDraft.test.ts` (l. 110).
- `docs/SECURITE.md` : journal, contrôle EX-14 déplacé et élargi.
