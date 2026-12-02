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

## Questions pour le porteur

## À reporter

## Résultats
