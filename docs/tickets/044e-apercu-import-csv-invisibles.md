# 044e — Aperçu de l'import et export CSV : caractères invisibles

Statut : à faire · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; neutralisation des formules de l'export CSV, SEC-07 ; import CSV) · Trivial : non

Dépend de : 044b (fusionné : liste SEC-06 élargie) · Fichiers touchés : `src/domain/validation.ts` (`hasInvisible` exporté), `src/app/import/apercu.tsx`, `src/config/libelles/import.ts`, un test d'écran de l'aperçu (nouveau), `src/domain/csvWrite.ts`, `src/domain/csvWrite.test.ts` ou un nouveau test, `src/domain/validationInvisible.test.ts` — environ 7 fichiers

Créé le 2026-11-28 à la séance de lancement du lot J3-6 (décision du porteur du 2026-11-28) : reçoit les deux écarts sortis du 044c (aperçu de l'import et SEC-07 de `csvWrite.ts`).

## Contexte

- **Aperçu de l'import** : `src/app/import/apercu.tsx` affiche tel quel un nom de groupe inconnu lu dans le CSV (`unknownGroup` dans la section « Groupe introuvable », `keptWithoutGroup` sous un doublon gardé) ; un caractère comme U+202E y renverse l'affichage.
- **Export CSV** : la classe d'invisibles que `src/domain/csvWrite.ts` saute avant le premier caractère visible (SEC-07, neutralisation des formules : U+200B à U+200F, U+2060, U+FEFF, U+061C, U+202A à U+202E, U+2066 à U+2069) ne contient pas la liste élargie du 044b (U+00AD, U+034F, U+115F, U+1160, U+180E, U+2060 à U+2064, U+3164, U+FFA0, U+FFF9 à U+FFFB, U+E0000 à U+E007F).

## À lire

- `docs/SECURITE.md` : SEC-06, SEC-07 ; fiches 035 (aperçu de l'import), 036 (`csvWrite.ts`), 044, 044b, 044c, 044d
- `src/domain/validation.ts` (`isInvisible`, `validateGroupName`), `src/domain/csvWrite.ts`, `src/app/import/apercu.tsx`, `src/config/libelles/import.ts`, `src/__fixtures__/codePoints.ts`

## Ce qui change

- `src/domain/validation.ts` : `hasInvisible(text)` exporté (vrai si un caractère du texte est refusé par `isInvisible`), sans changer la liste.
- `src/app/import/apercu.tsx` et `src/config/libelles/import.ts` : un nom de groupe inconnu qui contient un caractère invisible **ne s'affiche pas** ; à la place : « Ligne N · Nom de groupe avec un caractère invisible : importé sans groupe ». Le doublon gardé reçoit le même texte, sans nom. Les autres noms restent affichés comme aujourd'hui.
- `src/domain/csvWrite.ts` (SEC-07) : **on neutralise toujours, on ne refuse jamais et on ne retire rien**. La classe sautée devient l'union de l'ancienne classe et de toute la liste SEC-06, avec le drapeau `u` (nécessaire pour U+E0000 à U+E007F), dans les deux expressions (début de cellule et après un séparateur).

## Critères d'acceptation

- [ ] SEC-06 : un nom de groupe inconnu contenant U+202E, lu dans un CSV fictif, ne s'affiche pas dans l'aperçu ; la ligne montre « Ligne N · Nom de groupe avec un caractère invisible : importé sans groupe » ; un doublon gardé reçoit le même texte, sans nom ; un nom de groupe inconnu sans caractère invisible reste affiché.
- [ ] SEC-07 : une cellule commençant par un caractère de la liste élargie suivi de `=`, `+`, `-` ou `@` est neutralisée dans l'export CSV ; rien n'est retiré ni refusé.
- [ ] SEC-07 : tout caractère refusé par `validateGroupName` (`NAME_INVALID_CHAR`) déclenche la neutralisation de `c + '='` (test de cohérence).
- [ ] Les tests SEC-07 existants repassent sans changement.
- [ ] Aucun nom ni texte saisi dans un message d'erreur ni dans le journal (ABS-04) ; points de code écrits en clair (`src/__fixtures__/codePoints.ts`), jamais de caractère brut dans les sources.

## Tests attendus

- SEC-07 d'abord : un test par caractère ajouté, devant `=`, `+`, `-` et `@` ; test de cohérence `validateGroupName` / neutralisation (dans `src/domain/csvWrite.test.ts` ou un nouveau test).
- `src/domain/validationInvisible.test.ts` : `hasInvisible` (tests nommés `SEC-06`).
- Test d'écran de l'aperçu (nouveau) : U+202E dans la colonne groupe d'un CSV fictif, nom non affiché, texte de remplacement, doublon gardé.

## Hors périmètre

- Saison, créneau, contact (044c) ; liste « invisibles par défaut » et doublons de `nameKey` (044d, qui devra garder SEC-07 aligné).
- Retirer ou refuser un caractère dans l'export CSV.

## Questions prévues

- Plan validé par le porteur le 2026-11-28 (séance de lancement du lot J3-6) ; relecture du porteur avant la fusion dans le groupe (zone sensible).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Création du ticket | Garder dans le 044c ; ticket à part | Ticket 044e : aperçu de l'import et SEC-07 de `csvWrite.ts`, sortis du 044c | Le 044c garde la saison, le créneau et le contact | décidée par le porteur le 2026-11-28 |
| Aperçu : nom de groupe inconnu invisible | Neutraliser le nom ; ne pas l'afficher | Non affiché : « Ligne N · Nom de groupe avec un caractère invisible : importé sans groupe » ; doublon gardé : même texte, sans nom ; autres noms affichés | Rien d'affiché ne peut renverser l'écran | décidée par le porteur le 2026-11-28 |
| SEC-07 : classe sautée | Ancienne classe ; liste SEC-06 seule ; union | Union de l'ancienne classe et de toute la liste SEC-06 (drapeau `u`) ; neutraliser toujours, ne jamais refuser ni retirer ; un test par caractère ajouté devant `=`, `+`, `-`, `@` ; test de cohérence avec `validateGroupName` ; tests existants inchangés | Aucune formule ne passe derrière un invisible ; le contenu exporté reste entier | décidée par le porteur le 2026-11-28 |
| Plan du 044e | — | Validé tel que décrit : tests SEC-07 d'abord ; `csvWrite.ts` reçoit le drapeau `u` et la classe élargie ; test d'écran de l'aperçu avec U+202E ; `hasInvisible` exporté de `validation.ts` ; textes dans `libelles/import.ts` | Zone sensible | décidée par le porteur le 2026-11-28 |

## Questions pour le porteur

## À reporter

- CHANGELOG : Import : un nom de groupe avec un caractère invisible n'est plus affiché dans l'aperçu ; export CSV : neutralisation des formules derrière tous les caractères invisibles (SEC-06, SEC-07).
- SECURITE.md (intégration) : SEC-07, classe d'invisibles alignée sur la liste SEC-06.
- Architecture : rien.
