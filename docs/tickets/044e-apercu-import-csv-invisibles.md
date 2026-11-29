# 044e — Aperçu de l'import et export CSV : caractères invisibles

Statut : fait (PR #136 vers `main` ; PR #122 dans le groupe, après la relecture du porteur du 2026-11-28 ; SEC-07 sous Hermes à vérifier au prétest) · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; neutralisation des formules de l'export CSV, SEC-07 ; import CSV) · Trivial : non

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
| SEC-07 : écriture des deux expressions `u` | Littéral `/…/u` ; `new RegExp(…, 'u')` avec une classe commune ; saut des invisibles écrit en code avec `isInvisible` | `new RegExp(String.raw…, 'u')`, classe commune `SKIPPED` utilisée par les deux expressions | Pour Jest, Babel récrit un littéral `u` en expression sans drapeau, qui manque un demi-caractère isolé placé après un séparateur (`a;` U+DFFF `=1` non neutralisé, vu au test) ; construite à l'exécution, l'expression est celle du moteur, sans réécriture. Syntaxe acceptée par `hermesc` du projet. Le saut en code avec `isInvisible` garderait SEC-07 aligné sans copie (utile au 044d), mais sort du plan validé | à relire |
| SEC-07 : contrôles C0, DEL, C1 et demi-caractères dans la classe | Plages `\u0000-\u001F`… ; propriétés `\p{Cc}` et `\p{Cs}` | `\p{Cc}` (exactement U+0000 à U+001F et U+007F à U+009F) et `\p{Cs}` (U+D800 à U+DFFF) | Mêmes caractères ; Biome refuse les plages de contrôles dans une expression (`noControlCharactersInRegex`), et la règle reste active | à relire |
| SEC-07 : test de cohérence, sens de « neutralisée » | Sortie égale à `'` + cellule ; sortie qui commence par `'`, rien retiré | Strict : pour tout caractère `c` refusé par `validateGroupName` (U+0000 à U+10FFFF), `c` + `=` donne exactement `'` + `c` + `=` et `a;` + `c` + `=1` donne exactement `a;` + `c` + `'=1` ; seule exception nommée, U+0009 en tête, qui donne `'` + tabulation + `'=` | Le test large laissait passer une insertion à la mauvaise place ; la tabulation est aussi un séparateur | changée après contradiction |
| Aperçu : forme de la ligne | Une seule ligne « Ligne N · … » ; titre « Ligne N » et détail, comme les autres lignes | Titre « Ligne N », détail « Nom de groupe avec un caractère invisible : importé sans groupe » | Même forme que les autres lignes de la section | décidée par le porteur le 2026-11-28 |
| Aperçu : cellule groupe sur plusieurs lignes | Texte de remplacement ; nom remis sur une ligne | Nom remis sur une ligne : tabulation, CR et LF ne déclenchent pas le texte de remplacement, le libellé (`shortGroup`) les réduit à une espace ; tout autre caractère invisible le déclenche | Une cellule « Poussins » + saut de ligne + « mercredi » n'a rien d'invisible à l'écran | changée après revue |
| SEC-07 : neutraliser plus large | Liste SEC-06 seule ; ajouter les formats et les ignorables par défaut | `SKIPPED` reçoit aussi `\p{Cf}` et `\p{Default_Ignorable_Code_Point}` (U+17B4 et les sélecteurs de variante sont des Mn, couverts par le second) ; syntaxe acceptée par `hermesc` | Aucune formule derrière un caractère qui ne se voit pas | décidée par le porteur le 2026-11-28 |
| SEC-07 : temps quadratique (antérieur au ticket) | Garder ; ne plus sauter la tabulation après un séparateur | `[,;\t](?:(?!\t)SKIPPED)*` : même résultat, la tabulation étant elle-même un séparateur ; 50 000 tabulations en moins de 200 ms | Une cellule de tabulations prenait plus de 2 s | décidée par le porteur le 2026-11-28 (revue) |

## Questions pour le porteur

## À reporter

- CHANGELOG : Import : un nom de groupe avec un caractère invisible n'est plus affiché dans l'aperçu ; export CSV : neutralisation des formules derrière tous les caractères invisibles (SEC-06, SEC-07).
- SECURITE.md (intégration) : SEC-07, classe d'invisibles alignée sur la liste SEC-06 (`\p{Cc}`, `\p{Cs}` et la liste élargie), expressions construites par `RegExp` ; vérifiée par `src/domain/csvWriteInvisible.test.ts` (un test par caractère ajouté, cohérence avec `validateGroupName` sur tous les points de code) ; aperçu de l'import : `src/appTests/memberImportInvisible.test.tsx`.
- 044d : toute modification de la liste SEC-06 met à jour `SKIPPED` dans `src/domain/csvWrite.ts` ; le test de cohérence échoue sinon.
- Vérifications sur le téléphone : sous Hermes, `neutralize` de `a;` + U+DFFF + `=1` donne `a;` + U+DFFF + `'=1` ; exporter un commentaire fait de U+202E puis `=1` et regarder la cellule dans le tableur.
- Architecture : rien.
