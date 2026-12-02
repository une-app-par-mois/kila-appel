# 052c2 — Données : liste de l'appel lue en une seule requête (`listByGroups`)

Statut : fait (PR #182 vers `main` ; PR #160 dans le groupe) · Jalon : 4 · Zone sensible : non (lecture seule, aucune écriture changée) · Trivial : non

Dépend de : **052c** (sections de l'appel, fusionné, PR #158) · Découpé du 052c à l'intégration du lot J4-5 (décision automatique du 2026-11-30 : le 052c serait passé au-delà de 10 fichiers) · Fichiers touchés : `src/data/enrollmentsRepo.ts` (`listByGroups`), `src/data/enrollmentsRepo.test.ts` (258 lignes, ou un nouveau fichier de test), `src/hooks/useRollCall.ts` (`loadRoster`), `src/hooks/useRollCall.test.tsx` (simulation `listByGroups`) — environ 4 fichiers, fiche comprise : 5.

## Contexte

Depuis le 052b1, la liste d'un appel à plusieurs groupes est lue par `loadRoster` (`src/hooks/useRollCall.ts`) avec une lecture `enrollmentsRepo.listByGroup` par groupe appelé, jusqu'à 50. Sur expo-sqlite, chaque requête traverse le pont natif. Une seule requête `IN (…)` lit tous les groupes d'un coup (report du lot J4-4, NF-01).

Mesure du 052c sur `node:sqlite` (poste de développement, 20 inscrits par groupe, moyenne de 50 lectures), boucle contre `IN (…)` :

| Groupes | Boucle `listByGroup` | Une requête `IN (…)` |
| --- | --- | --- |
| 1 | 0,06 ms | 0,04 ms |
| 2 | 0,10 ms | 0,06 ms |
| 50 (1 000 inscrits) | 2,14 ms | 1,36 ms |

Sur expo-sqlite, l'écart est probablement plus grand (non mesuré).

## À lire

- Fiches 052b (052b1), 052c (ligne « Lecture de la liste en une requête `IN (…)` ») ; `docs/PRD.md` EX-34, NF-01 ; `docs/SECURITE.md` SEC-05, SEC-06
- `src/data/enrollmentsRepo.ts` (`listByGroup`, `current`, `GROUP_ENROLLMENT_COLUMNS`), `src/hooks/useRollCall.ts` (`loadRoster`, `useRoster`)

## Ce qui change

- `src/data/enrollmentsRepo.ts` : `listByGroups(groupIds, date)`, inscrits courants de plusieurs groupes à `date`, **mêmes filtres que `listByGroup`** (inscription courante, membre non archivé), une ligne par inscription avec son groupe, triées par nom ; requête paramétrée (SEC-05 : un marqueur `?n` par identifiant, aucune valeur dans le texte SQL) ; date validée ; **50 identifiants au plus** (même borne que l'appel et le créneau, `TOO_MANY_GROUPS` ou refus équivalent, à fixer au plan) ; identifiant non entier refusé ; liste vide : aucun accès à la base.
- `src/hooks/useRollCall.ts` : `loadRoster` appelle `listByGroups` une fois à la place de la boucle ; chaque membre une fois, ses groupes dans l'ordre demandé (comportement de la boucle gardé).
- `src/hooks/useRollCall.test.tsx` : simulation de `listByGroups` à la place de `listByGroup` (269 lignes après le lot J4-5 ; `enrollmentsRepo.test.ts` à 258 : nouveau fichier de test si la place manque).

Patchs de départ, préparés pendant le 052c et jamais appliqués (dossier de travail de la session, peut avoir été vidé) : `/tmp/claude-1000/-home-dim-Documents-repo-1appMois-kila-appel/615ded50-eac9-4456-83b4-2a3ba3b2ffc1/scratchpad/listByGroups.patch`, `listByGroupsTest.patch` et `loadRoster.patch` dans le même dossier. À relire avant usage : ils ne bornent pas le nombre d'identifiants.

## Critères d'acceptation

- [ ] NF-01 : la liste d'un appel est lue en une seule requête, quel que soit le nombre de groupes appelés (1, 2, 50) ; mesure refaite sur `node:sqlite` et notée dans la PR.
- [ ] Mêmes membres que la boucle : inscription future ou finie exclue, membre archivé exclu, membre de deux groupes une seule fois avec ses deux groupes (Q13), triés par nom.
- [ ] Plus de 50 identifiants refusés ; identifiant non entier refusé ; liste vide sans requête.
- [ ] SEC-05 (requête paramétrée), ABS-04 (aucun nom dans une erreur).
- [ ] `rollCall.test.tsx`, `rollCallSections.test.tsx` et `useRollCall.test.tsx` verts sans changement d'attente.

## Tests attendus

- Test du dépôt : filtres de `listByGroup` repris un par un, groupes mêlés, borne de 50, identifiant invalide, liste vide.
- `src/hooks/useRollCall.test.tsx` : une seule lecture pour un appel à plusieurs groupes.

## Hors périmètre

- Tri des noms de groupes (fait au 052c, `sortGroups`) ; mesure sur expo-sqlite (prétest du jalon).

## Questions prévues

- Code de refus au-delà de 50 identifiants (`TOO_MANY_GROUPS` existant, ou erreur de programmation sans code) : recommandation à donner au plan.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 052c | Faire la requête au 052c ; ticket à part | Ticket à part (052c2) | Le 052c passait au-delà de 10 fichiers | décision automatique du 2026-11-30 (intégration du lot J4-5), à relire |
| Refus au-delà de 50 identifiants, identifiant invalide, doublon | Erreur sans code ; `NOT_FOUND` (patch de départ) ; `validateGroupIds` | `validateGroupIds` : `TOO_MANY_GROUPS` (plus de 50), `GROUP_REQUIRED` (non entier, 0 ou négatif), `GROUP_DUPLICATE` (doublon), codes et libellés existants | Même borne et mêmes codes que l'appel et le créneau (052b2, « même borne partout ») ; aucun code nouveau | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| Ordre des contrôles | Identifiants puis date ; date puis liste vide puis identifiants | Date d'abord (`DATE_INVALID` même pour une liste vide), puis liste vide → `[]` sans requête, puis `validateGroupIds` (qui refuserait la liste vide) | La liste vide garde le comportement de la boucle (aucune lecture) ; une date fausse est toujours une erreur de programmation | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| Ordre des marqueurs | Identifiants `?1…?n` puis date ; date `?1` puis identifiants `?2…?n+1` | Date `?1`, identifiants `?2…?n+1` | `current(1)` réutilisé tel quel ; un marqueur par identifiant, aucune valeur dans le texte SQL (SEC-05, testé) | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| Ordre des lignes | Tri SQL ; `ORDER BY e.id` puis `byName` stable | `ORDER BY e.id` puis `byName`, comme `listByGroup` : à nom égal (même membre dans deux groupes), ordre des inscriptions | Même tri que `listByGroup` ; testé groupe par groupe contre `listByGroup` | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| `listByGroup` | Remplacée ; gardée | Gardée (fiche du groupe, `useMembers`, `groupsRepo`) | Elle a d'autres lecteurs | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| Groupes d'un membre dans `loadRoster` | Ordre des lignes lues ; ordre demandé | Ordre des groupes demandés (`indexOf`), chaque groupe une fois | Comportement de la boucle gardé ; testé avec des lignes dans le désordre et une inscription en double | décision automatique du 2026-11-30 (pré-analyse du lot J4-6), à relire |
| Liste de groupes invalide reçue par `loadRoster` (doublon, plus de 50, identifiant non entier) | Silencieuse comme la boucle ; erreur | Erreur : la lecture échoue, `ROSTER_LOAD_FAILED` est journalisé sans nom (ABS-04) et l'écran affiche le bandeau d'échec existant | Ces listes viennent de la base (groupes d'un créneau, d'un brouillon) déjà bornées à 50 et sans doublon ; un doublon donnait avant un membre avec deux fois le même groupe | décision automatique du 2026-11-30 (codeur du 052c2), à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Appel : la liste d'un appel à plusieurs groupes est lue en une seule requête (NF-01, EX-34).
- Architecture : `enrollmentsRepo.listByGroups(groupIds, date)` (1 à 50 groupes, `validateGroupIds`, une requête `IN (?2…)`), lu par `loadRoster` de `src/hooks/useRollCall.ts` à la place d'une lecture `listByGroup` par groupe.
- Mesure NF-01 refaite au 052c2 (`node:sqlite`, Node 22.23.3, poste de développement, 20 inscrits par groupe, base en mémoire, moyenne de 50 lectures après 10 de chauffe, trois passages, script jetable non commité) :

  | Groupes | Boucle `listByGroup` | Une requête `IN (…)` |
  | --- | --- | --- |
  | 1 (20 lignes) | 0,04 ms | 0,03 ms |
  | 2 (40 lignes) | 0,05 à 0,06 ms | 0,04 à 0,05 ms |
  | 50 (1 000 lignes) | 1,15 à 1,21 ms | 0,89 à 1,00 ms |

  Le tri par nom (collator `fr`) est compris dans les deux colonnes. Le gain réel est attendu sur expo-sqlite, où chaque requête traverse le pont natif : 50 traversées deviennent une.
- Non vérifié : mesure sur expo-sqlite et sur un téléphone (prétest du jalon) ; limite de marqueurs de SQLite non approchée (51 au plus, bien sous la limite de 32 766) ; appel réel à plusieurs groupes non rejoué sur un téléphone.
