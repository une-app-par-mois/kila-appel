# 044h — Aperçu de l'import, saison et contact : la règle du caractère visible à l'écran

Statut : fait (PR #136 vers `main` ; PR #132 dans le groupe, après la relecture du porteur du 2026-11-29) · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; affichage d'un texte lu d'un fichier) · Trivial : non

Dépend de : 044d (fusionné, PR #130 : liste SEC-06 élargie, `hasVisible` exporté de `src/domain/validation.ts`, `ensureVisible` privée) · Fichiers touchés : `src/domain/validation.ts` (fonction commune exportée), `src/domain/validationInvisible.test.ts`, `src/app/import/apercu.tsx`, `src/appTests/memberImportInvisible.test.tsx`, `src/app/saisons/[id].tsx`, `src/app/contacts/[id].tsx`, un test d'écran (`src/appTests/invisibleTexts.test.tsx`, ou `src/appTests/seasons.test.tsx` et `src/appTests/contacts.test.tsx`) — environ 7 à 8 fichiers, à recompter à la pré-analyse

Créé le 2026-11-29 à l'intégration du lot J3-9 (décision du porteur du 2026-11-29, Q4 du 044d : l'aperçu de l'import hors du 044d ; élargi aux écrans saison et contact, décision « en attente du porteur » de la fiche 044d).

## Contexte

Le 044d a élargi la liste SEC-06 (tous les `Default_Ignorable_Code_Point`, U+2800, U+13430 à U+1343F, U+16FE4, U+1D159) et exige un caractère visible (ni liant, ni marque combinante seule, ni espace). Le domaine refuse ces textes, mais trois écrans gardent l'ancienne règle locale :

- l'aperçu de l'import (`src/app/import/apercu.tsx`) masque un nom de groupe par `hasInvisible` seul : une cellule faite seulement de marques combinantes ou de liants est encore affichée ;
- les contrôles locaux de l'écran saison (`src/app/saisons/[id].tsx`, l. 93) et de l'écran contact (`src/app/contacts/[id].tsx`, l. 71) testent `hasInvisible(texte.trim())` seul : un texte sans caractère visible passe l'écran et n'est refusé que par le domaine, avec un message à un autre endroit ;
- l'erreur du contact s'affiche en tête du formulaire au lieu de sous le champ du libellé (constat de la revue du 044d, à reproduire par un test d'abord).

## À lire

- Fiches 044d (décisions, « À reporter »), 044e (aperçu de l'import) et 044c (écrans saison et contact)
- `docs/SECURITE.md` : SEC-06
- `src/domain/validation.ts` (`hasInvisible`, `hasVisible`, `ensureVisible`)

## Ce qui change

- `src/domain/validation.ts` : une fonction commune **exportée** (nom à fixer à la pré-analyse), même règle que `ensureVisible` (`hasInvisible(texte) || !hasVisible(texte)`) ; `ensureVisible` l'utilise ; aucune règle nouvelle.
- `src/app/import/apercu.tsx` : `hidden = hasInvisible || !hasVisible`, sur le texte dont la tabulation, le CR et le LF sont déjà réduits à une espace (044e) ; un nom masqué n'est jamais affiché, seul le texte de remplacement.
- `src/app/saisons/[id].tsx` (l. 93) et `src/app/contacts/[id].tsx` (l. 71) : contrôle local par la fonction commune, sur le texte nettoyé par `trim()`.
- `src/app/contacts/[id].tsx` : l'erreur du libellé s'affiche sous le champ, comme les autres erreurs de champ, et non en tête du formulaire.

## Critères d'acceptation

- [ ] SEC-06 : dans l'aperçu de l'import, un nom de groupe fictif fait seulement de U+0301, de U+200D ou de U+2800 n'est pas affiché ; le texte de remplacement l'est ; « Zoë » en NFD reste affiché.
- [ ] SEC-06 : un nom de saison ou un libellé de contact fait seulement de U+0301 ou de U+200D est refusé par le contrôle local de l'écran, message sous le champ, rien d'enregistré ; un émoji composé (famille) reste accepté.
- [ ] SEC-06 : l'erreur du libellé d'un contact s'affiche sous le champ et est annoncée au lecteur d'écran.
- [ ] Les écrans et le domaine suivent la même fonction (aucune copie de la règle dans un écran).
- [ ] Aucun nom ni texte saisi dans un message ou le journal (ABS-04) ; points de code écrits en clair dans les tests (`src/__fixtures__/codePoints.ts`), jamais de caractère brut dans les sources.

## Tests attendus

- `src/domain/validationInvisible.test.ts` (fonction commune, tests `SEC-06`), `src/appTests/memberImportInvisible.test.tsx` (aperçu), un test d'écran pour la saison et le contact (`SEC-06`).

## Hors périmètre

- Élargir encore la liste SEC-06 (question U+0378 et U+E000 de la fiche 044d, posée à la clôture du jalon).
- Changer la règle du domaine, de l'import ou de la restauration.

## Questions prévues

- **Réservée (zone sensible, SEC-06)** : plan à valider à la séance de lancement de son lot ; relecture du porteur avant la fusion dans le groupe.
- La partie « écrans saison et contact » dépend d'une décision « en attente du porteur » (fiche 044d) : à confirmer à la séance de lancement.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Création du ticket (Q4 du 044d) | Aperçu dans le 044d ; ticket à part | Ticket 044h, après le 044d | Le 044d était déjà au-delà de 10 fichiers | décidée par le porteur le 2026-11-29 |
| Périmètre (ajuste Q4) | Aperçu seul ; aperçu et écrans saison et contact | Aperçu et écrans saison et contact, par une fonction commune exportée | Le domaine refuse déjà ces noms ; seul le message à l'écran diffère, facile à défaire | décidée par le porteur le 2026-11-29 (Q1 du lot J3-10 : confirme la décision du 044d) |
| Cellule de groupe sans caractère visible (Q2 du lot J3-10) | La signaler à l'aperçu ; suivre SEC-06 (sans groupe, sans signal) | Suivre SEC-06 : rien ne change dans `memberImport.ts` ; `hidden` de `apercu.tsx` passe quand même par la fonction commune, en défense en profondeur | Règle déjà validée au 044d | décidée par le porteur le 2026-11-29 |
| Critère corrigé (suite de Q2) | — | Critère 1 lu ainsi : une cellule de groupe faite seulement de U+0301, de U+200D ou de U+2800 n'affiche ni le nom ni « Groupe introuvable », et le membre est compté dans le bouton d'import ; « Zoë » en NFD reste affiché et signalé introuvable | Le texte de remplacement ne s'affiche pas : la ligne n'est pas signalée (SEC-06) | décidée par le porteur le 2026-11-29 |
| Plan (9 fichiers) et nom de la fonction | — | `isHiddenText(text)` = `hasInvisible(text) \|\| !hasVisible(text)`, exportée de `src/domain/validation.ts`, utilisée par `ensureVisible`, les écrans saison et contact (après le contrôle du vide, sur `trim()`) et l'aperçu ; tests dans `src/domain/validationVisibleText.test.ts` | Plan de zone sensible validé à la séance de lancement | décidée par le porteur le 2026-11-29 |
| Partie affichée d'un nom de groupe sans caractère visible (revue du 044h) | Dupliquer le plafond de 100 points de code dans l'écran ; exporter de `src/config/libelles/import.ts` la partie affichée (`shownGroup`, sans l'ellipse), utilisée aussi par `shortGroup` | Exporter `shownGroup` ; `hidden` contrôle la cellule entière et `shownGroup(group)` | Aucune copie de la règle ; l'ellipse, visible, ne doit pas compter. Le ticket passe à 11 fichiers (un de plus que la limite de 10 donnée à la correction) | à relire |
| Erreur du contact « en tête du formulaire » (constat de la revue du 044d) | — | Constat de la revue non reproduit : avec U+0301 seul et un téléphone valide, l'erreur s'affiche déjà sous le libellé, annoncée (`role="alert"`), rien d'écrit ni journalisé ; test de non-régression ajouté, vert dès le départ ; `contacts/[id].tsx` non modifié sur ce point | Le contrôle local du 044c et le renvoi de `NAME_INVALID_CHAR` vers le champ couvraient déjà le cas | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Sécurité (SEC-06) : les écrans saison et contact signalent dès le premier appui un nom sans caractère visible, et l'aperçu de l'import suit la même règle que le domaine (`isHiddenText`, ticket 044h).
- Architecture : `src/domain/validation.ts` exporte `isHiddenText`, la règle SEC-06 du caractère visible, commune au domaine (`ensureVisible`) et aux écrans (saison, contact, aperçu de l'import).
- Futur ticket : la règle du nom (vide, puis `isHiddenText` sur `trim()`) est recopiée dans les écrans saison et contact. Prévoir une fonction du domaine qui rende le code d'erreur d'un champ, comme l'écran du créneau qui appelle le domaine champ par champ.
- `docs/SECURITE.md` : SEC-06 et sa vérification sont complétés dans ce ticket ; la ligne d'historique du lot J3-10 (« relecture du porteur ») est à ajouter à l'intégration.
