# 044d — Noms : un caractère visible exigé, doublons invisibles à l'import

Statut : fait (PR #136 vers `main` ; PR #130 dans le groupe, après la relecture du porteur du 2026-11-29) · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; restauration refusée en entier, SEC-10 ; import CSV) · Trivial : non

Dépend de : 044c (même règle SEC-06 pour la saison, le créneau et le contact ; passe après lui, tous deux touchent `src/domain/validation.ts`) et **044e** (`hasInvisible` dans `src/domain/validation.ts` ; classe SEC-07 de `csvWrite.ts` à réaligner sur la liste élargie ; décision du porteur du 2026-11-28, séance de lancement du lot J3-6). Le 044c (fusionné, PR #125) a créé `visibleName` (privée, nom non vide sans invisible ; utilisée par `validateGroupName`, `validateSeason`, `validateContact`) et `optionalVisible` (lieu et nom du créneau) dans `src/domain/validation.ts` : la règle « au moins un caractère visible » s'ajoute dans `visibleName` (elle vaut alors aussi pour la saison et le contact) et dans `validateMemberName` ; `optionalVisible` (lieu et nom du créneau) est à trancher à la pré-analyse · Fichiers touchés : `src/domain/validation.ts` (`isInvisible`, règle « au moins un caractère visible »), `src/domain/memberImport.ts` (`nameKey`), leurs tests (`src/domain/validationInvisible.test.ts`, `src/domain/memberImport.test.ts`), `src/data/backupRowsInvisible.test.ts`, un test d'écran (`src/appTests/membersNameLength.test.tsx` ou `src/appTests/groups.test.tsx`) — environ 6 à 8 fichiers, à recompter à la pré-analyse

Créé le 2026-11-28 à l'intégration du lot J3-5 (décision du porteur du 2026-11-28, après la revue de sécurité du 044b, PR #113).

## Contexte

Le 044b a élargi la liste SEC-06 des caractères refusés dans un nom, en gardant U+200D (liaison des émojis composés) et U+FE0F (forme émoji). La revue de sécurité du 044b a relevé deux points hors de son périmètre :

- `src/domain/validation.ts` : un nom fait **seulement** de U+200D ou de U+FE0F (ou d'une suite des deux) passe `validateName` (non vide après `trim()`) et `isInvisible`, mais paraît vide à l'écran, dans l'export et dans le rapport ;
- `src/domain/memberImport.ts`, `nameKey` : la clé de comparaison des doublons (et des groupes du fichier) garde U+200D et les sélecteurs de variante ; « Dupont » et « Dupont » suivi de U+200D ou d'un sélecteur de variante donnent deux clés différentes, et l'import crée un second membre qui paraît identique.

Le porteur a aussi demandé que la liste refuse par défaut les autres caractères invisibles, et non plus seulement une liste de points connus.

## À lire

- Fiches 044b (décisions, limites) et 044c ; tickets 032 (noms de membre, `nameKey`), 044
- `docs/SECURITE.md` : SEC-06, SEC-10 ; Unicode : propriété `Default_Ignorable_Code_Point` (`DerivedCoreProperties.txt`)
- `src/domain/validation.ts` (`isInvisible`, `validateMemberName`, `validateGroupName`), `src/domain/memberImport.ts` (`nameKey`, `memberKey`, `groupIndex`)

## Ce qui change

- `src/domain/validation.ts` :
  - **un nom sans caractère visible est refusé** (après `trim()`, il ne reste que U+200C, U+200D, U+FE0F ou des espaces) : code à fixer à la pré-analyse (`NAME_INVALID_CHAR` ou `REQUIRED`), même texte pour la saisie, le dépôt, l'import et la restauration ;
  - `isInvisible` refuse **par défaut les caractères invisibles** (propriété Unicode `Default_Ignorable_Code_Point` et blancs de remplissage), écrits en clair dans le code, dont U+2800 (braille vide), U+17B4 et U+17B5 (voyelles khmères inhérentes), U+1D173 à U+1D17A (formats musicaux), les sélecteurs de variante U+FE00 à U+FE0E et U+E0100 à U+E01EF ; **gardés** : U+200C (antiliant, écritures persane et indiennes), U+200D et U+FE0F (émojis).
- `src/domain/memberImport.ts`, `nameKey` : U+200D et les sélecteurs de variante (U+FE00 à U+FE0F, U+E0100 à U+E01EF) sont **retirés de la clé** des doublons et des groupes, sans toucher au nom enregistré.
- Aucune migration : un nom déjà en base qui contient un caractère ajouté bloque l'export et la restauration jusqu'à sa correction (même limite que le 044 et le 044b, acceptée par le porteur ; à reposer si elle gêne).

## Critères d'acceptation

- [ ] SEC-06 : un nom de membre ou de groupe fictif fait seulement de U+200D, de U+FE0F, ou des deux, est refusé à la saisie (message sous le champ), dans le dépôt, à l'import (sur sa ligne) et à la restauration (SEC-10, `INVALID_DATA`).
- [ ] SEC-06 : U+2800, U+17B4, U+17B5, U+1D173, U+1D17A, U+FE00, U+FE0E, U+E0100, U+E01EF (bornes comprises) sont refusés dans un nom de membre et de groupe ; U+200C, U+200D et U+FE0F restent acceptés dans un nom qui a un caractère visible.
- [ ] Les émojis courants restent acceptés : drapeau français, pouce avec couleur de peau, cœur rouge (U+FE0F), touche 1 (U+FE0F, U+20E3), famille (U+200D), drapeau arc-en-ciel ; un nom persan fictif avec U+200C est accepté.
- [ ] EX-30 : « Dupont » et « Dupont » suivi de U+200D (ou d'un sélecteur de variante) sont un doublon à l'import ; un groupe du fichier écrit avec U+200D en plus est reconnu.
- [ ] Aucun nom ni texte saisi dans le message d'erreur ni dans le journal (ABS-04) ; points de code écrits en clair dans les tests (`src/__fixtures__/codePoints.ts`), jamais de caractère brut dans les sources.

## Tests attendus

- `src/domain/validationInvisible.test.ts` (tests nommés `SEC-06`), `src/domain/memberImport.test.ts` (`EX-30`), `src/data/backupRowsInvisible.test.ts` (`SEC-10`), un test d'écran.

## Hors périmètre

- Saison, créneau, contact (044c, qui reçoit la même liste par `isInvisible`) ; classe d'invisibles de `src/domain/csvWrite.ts` (SEC-07, 044e) : à réaligner si le 044d élargit la liste après lui (à vérifier à la pré-analyse).
- Normaliser ou nettoyer les noms déjà en base.

## Questions prévues

- **Réservée (zone sensible, SEC-06)** : plan à valider à la séance de lancement de son lot ; relecture du porteur avant la fusion dans le groupe.
- Pré-analyse : liste exacte des caractères « invisibles par défaut » retenus (table `Default_Ignorable_Code_Point` d'Unicode, écrite en clair), et ce qu'elle change pour SEC-07 (`csvWrite.ts`) après le 044e (le test de cohérence du 044e, `validateGroupName` / neutralisation, doit rester vert).

Reporté du lot J3-6 (2026-11-28, fiche 044e, PR #122) :

- **SEC-07 couvre déjà** `\p{Cf}` et `\p{Default_Ignorable_Code_Point}` (classe `SKIPPED` de `src/domain/csvWrite.ts`, décision du porteur du 2026-11-28) : les caractères « invisibles par défaut » que le 044d ajoute à `isInvisible` sont, pour la plupart, déjà neutralisés à l'export ; vérifier à la pré-analyse ceux qui n'y sont pas (U+2800, U+1D173 à U+1D17A, blancs de remplissage) et les ajouter à `SKIPPED` si besoin.
- Le test de cohérence de `src/domain/csvWriteInvisible.test.ts` (parcours de U+0000 à U+10FFFF, sortie exacte pour tout caractère refusé par `validateGroupName`) **doit rester vert** quand la liste SEC-06 s'élargit : il échoue si `SKIPPED` n'est pas mis à jour.
- `hasInvisible(text)` **existe** dans `src/domain/validation.ts` (044e, utilisé par l'aperçu de l'import) : il suit `isInvisible` et s'élargit avec lui ; vérifier que l'aperçu (`src/appTests/memberImportInvisible.test.tsx`) reste vert.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Constats de la revue de sécurité du 044b | Corriger dans le 044b ; ticket à part | Ticket 044d, après le 044c : nom sans caractère visible refusé ; U+200D et sélecteurs de variante retirés de la clé des doublons ; autres invisibles refusés par défaut, sauf U+200C, U+200D, U+FE0F | Le 044b reste dans son périmètre validé | décidée par le porteur le 2026-11-28 |
| Dépendance au 044e | — | Dépend aussi du 044e (`validation.ts`, `hasInvisible` ; SEC-07 de `csvWrite.ts`) | Deux tickets sur `validation.ts` : un à la fois | décidée par le porteur le 2026-11-28 |
| Q1 : liste refusée par `isInvisible` | Liste fermée de points connus ; tout `Default_Ignorable_Code_Point` | Tout `Default_Ignorable_Code_Point` plus U+2800, sauf U+200C, U+200D, U+FE0F, écrit en plages numériques sans `\p{…}` (Hermes non vérifié) ; étiquettes jusqu'à U+E0FFF ; test Node qui parcourt toute la propriété | Refus par défaut des invisibles, sans dépendre des propriétés Unicode du moteur | décidée par le porteur le 2026-11-29 |
| Code d'un nom sans caractère visible | `NAME_INVALID_CHAR` ; `NAME_REQUIRED` | `NAME_INVALID_CHAR` ; visible = ni refusé, ni U+200C, U+200D, U+FE0F, ni espace (`\s`), après `trim()` ; dans `visibleName`, `validateMemberName` | Le nom n'est pas vide, il contient des caractères invisibles : le message commun convient | décidée par le porteur le 2026-11-29 |
| Q2 : lieu et nom du créneau sans caractère visible | Refusé ; vidé (NULL) | Refusé (`optionalVisible`), et même règle à la restauration (`optionalLabel`) | Une saisie n'est jamais changée en silence | décidée par le porteur le 2026-11-29 |
| Q3 : clé des doublons (`nameKey`) | Retirer U+200D seul ; U+200D et U+200C | U+200D et U+200C retirés avant `trim()` et la réduction des espaces ; nom enregistré inchangé ; sélecteurs déjà retirés par `foldText` (test de non-régression) | « Dupont » suivi d'un liant est le même nom à l'écran | décidée par le porteur le 2026-11-29 |
| SEC-07 | — | U+2800 ajouté à `SKIPPED` (`csvWrite.ts`) ; test de cohérence du 044e inchangé et vert | Seul caractère ajouté hors de `\p{Default_Ignorable_Code_Point}` | décidée par le porteur le 2026-11-29 |
| Ancien test de `validation.test.ts` | — | U+2065 et U+206A passent des acceptés aux refusés ; U+205F et U+2070 deviennent les voisins acceptés | Conséquence de la décision Q1 (les deux sont `Default_Ignorable_Code_Point`), pas un contrôle affaibli | décidée par le porteur le 2026-11-29 |
| Q4 : aperçu de l'import (`apercu.tsx`) | Dans ce ticket ; ticket à part | Hors du ticket, ticket 044h à créer à l'intégration | Ticket borné en fichiers : 11 fichiers de code et de documentation plus la fiche, à cause de `combiningMarks.ts`, accepté à l'intégration | décidée par le porteur le 2026-11-29 |
| Retrait des liants dans `nameKey` | Expression avec l'échappement de U+200C ; filtre par numéro de point de code | Filtre par numéro (`KEY_JOINERS`, renommé à la correction de l'intégration) | Le formateur Biome récrit les échappements d'un littéral d'expression en caractères bruts, interdits dans les sources | à relire |
| Contrôle de `optionalLabel` | Garder `value !== ''` ; le retirer | Retiré : `hasVisible` refuse déjà le texte vide | Pas de condition redondante | à relire |
| Liste élargie après la revue de sécurité | — | U+13430 à U+1343F, U+16FE4 et U+1D159 ajoutés à `INVISIBLE` ; un texte fait seulement de marques combinantes (`\p{M}`), de liants (U+200C, U+200D, U+FE0F) ou d'espaces est refusé (`NAME_INVALID_CHAR`), pour les six textes et `optionalLabel`, par `hasVisible` ; un accent sur une lettre reste accepté (« é » décomposé, « Zoë » en NFD) ; marques écrites en plages numériques dans `src/domain/combiningMarks.ts` (Unicode 17.0 de Node 22), un test Node vérifie qu'elles couvrent exactement `\p{M}` ; le test exhaustif vérifie maintenant la liste refusée exacte | Une marque seule ne s'affiche pas comme un nom | décidée par le porteur le 2026-11-29 |
| U+FEFF dans `SKIPPED` (`csvWrite.ts`) | — | Remis : il ne sort d'aucune liste explicite de sécurité (retiré par erreur au premier commit) ; pas de test de comportement possible, U+FEFF étant déjà couvert par `\s` et `\p{Cf}` | Correction demandée à l'intégration | à relire |
| U+16FE4 et U+1D159 dans `SKIPPED` | Les ajouter ; modifier le test de cohérence du 044e | Ajoutés (ni `\p{Cf}` ni `Default_Ignorable_Code_Point`), comme U+2800 ; test de cohérence du 044e inchangé et vert ; U+13430 à U+1343F y étaient déjà par `\p{Cf}` | Même règle que la décision SEC-07 du porteur pour U+2800 : `SKIPPED` suit la liste SEC-06 | à relire |
| Cellule de groupe à clé vide (liants seuls) | Groupe introuvable signalé ; sans groupe | Sans groupe, sans signal, jamais rapprochée d'un groupe de l'appli (même un groupe ancien à clé vide) | Correction demandée à l'intégration : une cellule qui paraît vide est traitée comme vide ; élargie ensuite à toute cellule sans caractère visible (`!hasVisible` : U+2800, U+3164, U+200B seuls…), sans groupe et sans signal | à relire |
| Découpage du 044h (ajuste Q4) | 044h pour l'aperçu seul ; 044h pour l'aperçu et les écrans saison et contact | 044h couvre aussi les vérifications locales de `src/app/saisons/[id].tsx` (l.93) et `src/app/contacts/[id].tsx` (l.71), qui doivent utiliser la même règle que le domaine par une fonction commune exportée | Le domaine refuse déjà ces noms ; seul le message à l'écran diffère, facile à défaire | en attente du porteur |

## Questions pour le porteur

- **À la clôture (file du porteur, rien n'est changé dans ce ticket)** : un nom fait seulement d'un point de code non attribué (U+0378) ou à usage privé (U+E000) est accepté comme visible. Faut-il les refuser ?
  - Options : (a) les garder acceptés (recommandation : un caractère à usage privé peut être affiché par une police, et refuser les non attribués casserait les noms à chaque nouvelle version d'Unicode non connue de l'appli) ; (b) refuser les points non attribués et à usage privé seuls (un nom qui n'a qu'eux), en gardant ceux qui accompagnent un caractère visible ; (c) les refuser partout dans un nom.
  - Toute option autre que (a) élargit la liste SEC-06 : migration ou tolérance à la restauration après la publication.

## À reporter

- CHANGELOG : « Validation : un nom, une saison, un contact, un lieu ou un nom de créneau sans caractère visible est refusé ; tous les caractères invisibles par défaut d'Unicode, U+2800, U+13430 à U+1343F, U+16FE4 et U+1D159 sont refusés, sauf U+200C, U+200D et U+FE0F ; un texte fait seulement de marques combinantes est refusé aussi ; à l'import, un nom suivi de U+200C ou U+200D est reconnu comme doublon, et une cellule de groupe faite de liants seuls est sans groupe (ticket 044d). »
- ARCHITECTURE : « `src/domain/validation.ts` : `isInvisible` lit une table de plages numériques (`INVISIBLE` : `Default_Ignorable_Code_Point`, U+2800, U+13430 à U+1343F, U+16FE4, U+1D159, sans `\p{…}`) ; `hasVisible` (exporté, utilisé par `backupRows.ts`) exige un caractère visible, ni liant, ni marque combinante (table `src/domain/combiningMarks.ts`, données seules, générées et vérifiées par Node) ; `nameKey` de `memberImport.ts` retire U+200C et U+200D. Tout élargissement de la liste après la publication demandera une migration ou une tolérance à la restauration (un texte déjà en base bloquerait l'export et la restauration). »
- Ticket 044h à créer (Q4, décision du porteur du 2026-11-29) : aperçu de l'import (`src/app/import/apercu.tsx`) pour les noms touchés par la liste élargie et la règle du caractère visible ; et (décision « en attente du porteur ») vérifications locales des écrans saison (`src/app/saisons/[id].tsx` l.93) et contact (`src/app/contacts/[id].tsx` l.71), à aligner sur la règle du domaine par une fonction commune exportée.
- Prétest du jalon 3 sur l'A55 : saisir un nom fait seulement d'un émoji composé (famille) et d'un nom persan avec U+200C ; vérifier qu'ils passent sous Hermes.
- Prétest du jalon 3 sur l'A55 : vérifier `\p{M}` dans `foldText` (`src/domain/formats.ts`) sous Hermes (défaut antérieur au ticket : la recherche et la clé des doublons en dépendent) ; vérifier dans Excel la neutralisation d'une cellule qui commence par une marque combinante seule suivie de « = ».
- Avant le prétest : effacer ou vérifier les bases de test : une valeur enregistrée avant le 044d (caractère ajouté à la liste, ou texte sans caractère visible) bloque l'export et la restauration jusqu'à sa correction.
- CI : les deux tests exhaustifs (`validationInvisible.test.ts` : liste refusée exacte et `COMBINING_MARKS` égal à `\p{M}`) dépendent de l'Unicode de Node 22 (17.0) ; une montée de version d'Unicode demandera de régénérer `combiningMarks.ts` et de revoir la liste.
- 044h : l'erreur du contact (`src/app/contacts/[id].tsx`) s'affiche en tête du formulaire au lieu de sous le champ.
