# 073 — Ordre des groupes du résumé de restauration, garde de la frise, type exact du 057b

Statut : à faire · Jalon : 5 · Zone sensible : non (tri en mémoire d'une lecture existante, sans écriture ; deux tests ajoutés ou resserrés ; liste du contrôle EX-14 inchangée) · Trivial : non

Dépend de : aucun (066c, 072b, 072c et 066d faits) · Fichiers touchés (estimation de l'intégration du lot J5-3, à recompter à la séance de lancement) : `src/data/draftGroupName.ts` (tri par `sortGroups`), `src/data/draftGroupName.test.ts` (test d'ordre, vu en échec d'abord), `src/data/stripRepo.test.ts` (garde du libellé vide de `loadStrip`), `src/appTests/historyCancelDraft.test.tsx` (type exact, l. 62-71), cette fiche — 5 fichiers

Créé à l'intégration du lot J5-3 (2026-12-02, décision automatique) : regroupe trois reports. Le tri de `draftGroupName` est reporté pour la troisième fois (066c, puis 072b, puis 072c). Lot prévu : avant le 071 (campagne Maestro), dernier ticket de code du jalon 5.

## Contexte

- **(a) Ordre des groupes du résumé de restauration** (report du 066c, du 072b et du 072c). `src/data/draftGroupName.ts` joint les groupes de l'appel en cours dans l'ordre SQL binaire (`ORDER BY g.name, g.id`). Les quatre autres endroits qui nomment l'appel en cours (carte « Appel en cours », abandon, refus à l'ouverture, préparation) suivent `sortGroups` depuis le 066c. Exemple : « Poussins et Écureuils » au résumé, « Écureuils et Poussins » ailleurs. Le résumé garde les groupes joints, sans le nom du créneau (décision du porteur du 2026-12-02, fiche 066c).
- **(b) Garde de la frise sans test** (report du 072c). `loadStrip` (`src/data/stripRepo.ts` l. 56-60) ne rend pas de pastille quand `slotSessionName` donne un libellé vide (groupe au nom vide venu d'une sauvegarde). La garde a été remise après la revue du 072c, sans test : il aurait été le 11e fichier.
- **(c) Type exact du hook du 057b** (report du 066d). Le test de type de `useRollCallStart` (`src/appTests/historyCancelDraft.test.tsx` l. 62-71) compare des clés (`keyof`). Une fuite par union de types y passe. Le 066d verrouille `useDraftInProgress` par une égalité exacte (`Equals`, `src/staticChecksDraft.test.ts` l. 97-107) ; la même assertion s'applique au 057b.

## À lire

- Fiches 066c, 072c et 066d (« À reporter ») ; fiche 014e (résumé de restauration) ; fiche 057b
- `src/data/draftGroupName.ts`, `src/domain/attendance.ts` (`sortGroups`), `src/domain/sessionNames.ts`, `src/data/stripRepo.ts`
- `docs/ARCHITECTURE.md` : entrées « Tables du brouillon (EX-14) », « Nom d'une séance (066a) » et « « Annuler » dans l'historique (057b) »

## Ce qui change

- (a) `draftGroupName` lit aussi l'identifiant des groupes et les trie par `sortGroups` avant de les joindre ; les groupes restent joints (`joinFr`), sans nom de créneau. Aucune écriture, aucune autre table, aucun nouvel export ; la liste du contrôle EX-14 ne change pas.
- (b) Un cas dans `stripRepo.test.ts` : un créneau sans nom dont le seul groupe actif a un nom vide après `trim()` n'a pas de pastille.
- (c) Le test de type de `useRollCallStart` devient une égalité exacte (`Equals`), comme au 066d.

## Critères d'acceptation

- [ ] Le résumé de restauration joint les groupes de l'appel en cours dans l'ordre de `sortGroups` (EX-14, 014e), comme la carte « Appel en cours ».
- [ ] Aucun groupe supprimé ni nom de créneau dans le résumé ; `null` si plus aucun groupe, comme avant.
- [ ] `loadStrip` : pas de pastille au libellé vide (F-12, EX-09), vérifié par un test.
- [ ] Le test de type du 057b échoue si `useRollCallStart` rend un type élargi par une union.
- [ ] Aucun nom dans un message ni un journal (ABS-04).

## Tests attendus

- `draftGroupName.test.ts` : « Écureuils » et « Poussins » (ou « Aînés » et un nom accentué), vu en échec d'abord (ordre binaire), puis vert.
- `stripRepo.test.ts` : groupe au nom fait d'une tabulation, aucune pastille ; vu en échec sans la garde (mutation retirée aussitôt) ; les autres cas passent sans changement.
- `historyCancelDraft.test.tsx` : égalité exacte ; contre-épreuve à la main (union ajoutée au type rendu, `tsc` refuse), retirée aussitôt.

## Hors périmètre

- Le nom du créneau dans le résumé de restauration (le porteur garde les groupes joints, 2026-12-02).
- La relance (notification), qui garde aussi les groupes joints.

## Questions prévues

- Montage du test (b) : la base refuse un nom vide (`CHECK (length(trim(name)) > 0)`, `src/data/migrations.ts` l. 15), mais `trim` de SQLite ne retire que les espaces. Un nom fait d'une tabulation, écrit directement en base, passe le `CHECK` et devient vide pour `trim()` de JS : c'est le montage prévu, à confirmer au lancement (SEC-06 le refuse à la saisie et à la restauration).
- `src/data/draftGroupName.ts` importera `sortGroups` du domaine, comme `draftsRepo.ts` et `stripRepo.ts` depuis le 072c.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Montage du test (b) : nom fait d'une tabulation, ou nom vide écrit sous `PRAGMA ignore_check_constraints` ? | 1. nom vide `''`, contrainte `CHECK` levée le temps de l'écriture ; 2. tabulation (montage prévu) et `trim()` ajouté à la garde de `loadStrip` ; 3. tabulation, test seul | 1 | Le montage prévu ne teste pas la garde : `slotSessionName` ne `trim` pas les noms joints, un groupe nommé « \t » donne des pastilles au libellé « \t » (essayé : 6 pastilles). Seul un nom `''` rend un libellé vide, et la base le refuse : la contrainte est levée dans le test, puis remise. Option 2 changerait le comportement de la frise seule (les autres endroits montreraient « \t ») ; option 3 serait un test rouge | en attente du porteur (ajuste le montage prévu au lancement ; test seul, facile à défaire) |
| `draftGroupName.ts` importe `sortGroups` du domaine ? | 1. import de `@/domain/attendance` ; 2. tri recopié dans `data` | 1 | Usage établi (`draftsRepo.ts`, `stripRepo.ts` et une trentaine de fichiers de `data`) ; une seule règle de tri pour les cinq endroits qui nomment l'appel en cours | à relire |
| `ORDER BY g.name, g.id` de la requête de `draftGroupName` | 1. retiré ; 2. gardé | 1 | Le tri par `sortGroups` décide seul de l'ordre ; garder l'ordre SQL serait du code mort. La requête lit `g.id` en plus, rien d'autre | à relire |
| Type attendu de `route` dans l'égalité exacte du 057b | 1. écrit en entier (`'/'`, `'/appel-libre'`, `/appel` et ses deux formes de `params` telles que TypeScript les normalise, `null`) ; 2. repris de `ReturnType<typeof useNewRollCallRoute>` | 1 | Option 2 est tautologique : une union ajoutée à `route` passerait. Contrepartie : un changement de forme de la route casse ce test, à mettre à jour avec lui | à relire |

## Questions pour le porteur

Aucune question réservée. La première décision ci-dessus (montage du test (b)) est dans la file du porteur.

## À reporter

- **CHANGELOG** (Modifié) : « Le résumé de restauration range les groupes de l'appel en cours comme la carte « Appel en cours » (accents compris : « Écureuils et Poussins ») (073). »
- **ARCHITECTURE**, entrée « Tables du brouillon (EX-14) » : « `draftGroupName` lit l'identifiant et le nom des groupes de l'appel en cours et les joint dans l'ordre de `sortGroups` (073), comme les quatre autres endroits qui nomment l'appel en cours ; plus d'`ORDER BY` SQL. »
- **Observation, pour le porteur ou un ticket futur** : la garde de `loadStrip` ne joue que pour un nom exactement vide. Un groupe nommé d'espaces non ASCII ou d'une tabulation (impossible à la saisie et à la restauration, SEC-06 ; seulement par écriture directe en base) donne des pastilles au libellé blanc, ici comme sur la carte « Maintenant ». Pas de changement proposé : SEC-06 ferme l'entrée.

## Résultats

- (a) `draftGroupName.test.ts`, « Écureuils avant Poussins » : vu en échec avant le code (« Poussins et Écureuils », ordre binaire), puis vert.
- (b) `stripRepo.test.ts`, « seul groupe actif au nom vide » : vert ; mutation `groups.length > 0 && label` → `groups.length > 0` : le test échoue (6 pastilles au libellé vide), mutation retirée. Montage prévu (tabulation) essayé d'abord : 6 pastilles « \t », d'où la décision ci-dessus.
- (c) `historyCancelDraft.test.tsx`, égalité exacte : `tsc -p tsconfig.test.json` vert. Mutations retirées aussitôt : `inProgress` élargi par une union (`… | { slotId; date; comment: string | null }`) → refusée par l'égalité exacte, alors que l'ancien test `keyof`, remis à côté le temps de l'essai, l'acceptait ; `route` élargie par une union (`null | { draftId: number }`) → refusée.
- `./scripts/test.sh` vert : 226 suites, 4 546 tests.
- Fichiers : `src/data/draftGroupName.ts`, `src/data/draftGroupName.test.ts`, `src/data/stripRepo.test.ts`, `src/appTests/historyCancelDraft.test.tsx`, cette fiche (5).
