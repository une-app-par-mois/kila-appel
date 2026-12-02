# 044c — Saison, créneau, contact : refuser les caractères invisibles

Statut : fait (PR #136 vers `main` ; PR #125 dans le groupe, après la relecture du porteur du 2026-11-28 ; lecteur d'écran et Hermes à vérifier au prétest) · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; restauration refusée en entier, SEC-10 ; textes affichés à l'écran, dans l'export CSV et le rapport PDF) · Trivial : non

Dépend de : 044b (liste SEC-06 élargie) et **043** (passe après lui : tous deux modifient `src/data/backupRows.ts`) · Fichiers touchés : `src/domain/validation.ts` (`validateSeason`, `validateSlot`, `validateContact`) et un test du domaine, `src/data/backupRows.ts` et un test (règles `seasons`, `slots`, `emergency_contacts`), `src/data/seasonsRepo.test.ts`, `src/data/slotsRepo.test.ts`, `src/data/contactsRepo.test.ts`, `src/app/saisons/[id].tsx`, `src/app/contacts/[id].tsx`, éventuellement `src/app/creneaux/[id].tsx` et un test d'écran — environ 10 fichiers, à recompter à la pré-analyse

Créé le 2026-11-28 à la séance de lancement du lot J3-5 (découpage du 044b validé par le porteur) : reprend la partie « saison, créneau, contact » de l'ancienne fiche 044b. Les deux écarts relevés à sa pré-analyse (aperçu de l'import, SEC-07 de `csvWrite.ts`) passent au **044e** (décision du porteur du 2026-11-28, séance de lancement du lot J3-6). Lot suivant.

## Contexte

Le 044 refuse les caractères de contrôle et de sens d'affichage (liste SEC-06, élargie au 044b) dans un nom de groupe. Le nom d'une saison, le nom et le lieu d'un créneau (`name`, `place`) et le libellé d'un contact d'urgence passent encore seulement par `validateName` ou `optional()` : un caractère comme U+202E y renverse l'affichage, à l'écran comme dans les fichiers exportés.

## À lire

- `docs/SECURITE.md` : SEC-06 (liste des caractères refusés), SEC-08, SEC-10 (restauration refusée en entier)
- Tickets 044 (règle des noms de groupe, décisions D1 à D9), 044b (liste élargie), 032 (noms de membre), 032b (erreur sous le champ), 043 (`backupRows.ts`)
- `src/domain/validation.ts` (`isInvisible`, `validateGroupName`, `optional`), `src/data/backupRows.ts` (`optionalLabel`)

## Ce qui change

- `src/domain/validation.ts` : `validateSeason` (nom), `validateSlot` (`name`, `place` quand ils sont remplis) et `validateContact` (libellé) refusent un caractère de la liste SEC-06 avec le code `NAME_INVALID_CHAR` ; `isInvisible` inchangé (liste du 044b).
- `src/data/backupRows.ts` : les règles `seasons`, `slots` (`optionalLabel`) et `emergency_contacts` appliquent la même règle ; une sauvegarde hors règle est refusée en entier par le refus existant `INVALID_DATA`, sans dire quelle ligne (même décision du porteur que le 044).
- `src/app/saisons/[id].tsx` : `toErrors` traduit aussi `NAME_INVALID_CHAR`.
- `src/app/contacts/[id].tsx` : l'erreur du libellé s'affiche sous le champ, et non plus en haut du formulaire.
- Fiche créneau : l'erreur de `name` ou `place` s'affiche sous le champ concerné (à vérifier à la pré-analyse).

## Critères d'acceptation

- [ ] SEC-06 : un nom de saison, un nom ou un lieu de créneau, un libellé de contact fictifs contenant U+202E (et un caractère de la liste élargie) sont refusés à la création et à la modification ; un émoji avec U+200D reste accepté.
- [ ] SEC-06, SEC-10 : une sauvegarde avec un tel texte dans `seasons`, `slots` ou `emergency_contacts` est refusée en entier (`INVALID_DATA`).
- [ ] NF-06 : le message s'affiche sous le champ et est annoncé au lecteur d'écran.
- [ ] Aucun nom ni texte saisi dans le message d'erreur ni dans le journal (ABS-04).

## Tests attendus

- Test du domaine (nommé `SEC-06`) ; `src/data/seasonsRepo.test.ts`, `src/data/slotsRepo.test.ts`, `src/data/contactsRepo.test.ts` ; règles `seasons`, `slots`, `emergency_contacts` de `backupRows` (tests nommés `SEC-10`) ; un test d'écran pour la saison et le contact.

## Hors périmètre

- Longueur maximale de ces textes ; migration des données déjà en base (décision du porteur du 044 : aucune migration, la prochaine modification force la correction).
- Numéro de téléphone (validé par sa propre règle).
- Aperçu de l'import et SEC-07 de `src/domain/csvWrite.ts` : ticket 044e.

## Questions prévues

- **Réservée (sécurité, zone sensible)** : plan à valider à la séance de lancement de son lot.
- Points relevés par la pré-analyse du 044 :
  - `src/app/saisons/[id].tsx` traduit les codes un par un (`toErrors`) : y ajouter `NAME_INVALID_CHAR` ;
  - `src/app/contacts/[id].tsx` affiche l'erreur en haut du formulaire au lieu de la mettre sous le champ ;
  - les créneaux passent par `optional()` (domaine) et `optionalLabel` (sauvegarde) ;
  - au-delà de 10 fichiers, découper le ticket avant de commencer.
- Limite acceptée par le porteur le 2026-11-28 (séance de lancement du lot J3-6, appli non publiée) : une sauvegarde contenant une saison, un créneau ou un contact avec un caractère invisible est refusée à l'export et à la restauration (`INVALID_DATA`) ; à écrire dans SEC-10 à l'intégration du 044c.

Reporté du lot J3-5 (2026-11-28, fiche 044b, PR #113) :

- `src/__fixtures__/codePoints.ts` (044b) : `char(...)` et `hexCodes(...)` pour écrire les points de code en clair dans les tests.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Textes concernés et refus de sauvegarde | — | Saison, créneau (`name`, `place`), libellé de contact ; même règle que le 044, sauvegarde refusée en entier par `INVALID_DATA` | Même règle partout (SEC-06, SEC-10) | décidée par le porteur le 2026-11-28 |
| Création du ticket et ordre | — | Découpé du 044b ; dépend du 044b ; passe après le 043 (`backupRows.ts`) | Plus de 10 fichiers en zone sensible ; un seul ticket à la fois sur `backupRows.ts` | décidée par le porteur le 2026-11-28 |
| Écarts de l'aperçu de l'import et de `csvWrite.ts` | Ticket à part ; ajoutés au 044c | Ajoutés au 044c (remplacé par la ligne suivante) | Même liste SEC-06, même famille de textes | décidée par le porteur le 2026-11-28 |
| Écarts de l'aperçu de l'import et de `csvWrite.ts` (séance de lancement du lot J3-6) | Garder dans le 044c ; ticket à part | Passés au 044e ; le 044c garde la saison, le créneau et le contact, au lot suivant | Ticket ramené à environ 10 fichiers en zone sensible | décidée par le porteur le 2026-11-28 |
| Sauvegarde avec une saison, un créneau ou un contact déjà en base qui contient un caractère invisible | Accepter la limite ; nettoyer ou migrer | Limite acceptée : refusée à l'export et à la restauration (`INVALID_DATA`), écrite dans SEC-10 à l'intégration du 044c | Appli non publiée | décidée par le porteur le 2026-11-28 |
| Plan du ticket (séance de lancement du lot J3-7) | — | `visibleName` privée (nom non vide, sans invisible) pour `validateGroupName`, `validateSeason`, `validateContact` ; `optionalVisible` pour `place` et `name` de `validateSlot` ; `optional()` inchangée (commentaire) ; `optionalLabel` de `backupRows.ts` refuse un invisible (`hasInvisible`) ; un test neuf par couche (dépôts, écrans) ; aucune migration | Même règle à la saisie, dans le dépôt et à la restauration (SEC-06, SEC-10) | décidée par le porteur le 2026-11-28 |
| Fiche créneau : erreur sous le champ | — | Contrôle champ par champ avec `place: null, name: null` dans les valeurs valides (sinon un lieu piégé faisait échouer les quatre autres champs) ; `place` et `name` ajoutés à `Field` et `CHECKS` ; erreur passée aux deux champs | Le message ne s'affiche que sous le champ en cause | décidée par le porteur le 2026-11-28 |
| Texte de l'erreur du lieu | — | « Le lieu contient un caractère invisible : effacez le champ et retapez le lieu. » (`labels.slotForm.placeInvalidChar`) ; saison, nom du créneau et contact gardent le texte commun de `NAME_INVALID_CHAR` | « Le nom » serait faux sous « Lieu » | décidée par le porteur le 2026-11-28 |
| Fiche contact et fiche saison | — | Contact : contrôle local (`hasInvisible` sur le texte nettoyé), message sous « Qui est-ce ? », et `NAME_INVALID_CHAR` renvoyé par le dépôt aussi sous le champ ; saison : `toErrors` envoie `NAME_INVALID_CHAR` sous le nom | NF-06 : message sous le champ, annoncé | décidée par le porteur le 2026-11-28 |
| Test de `seasonsRepo.update` | Attendre un rejet de promesse ; attendre une exception immédiate ; accepter les deux | Les deux acceptés : `await expect(async () => repo.update(…)).rejects` ; `seasonsRepo.ts` inchangé | Le test ne dépend pas de la forme du refus (synchrone aujourd'hui) | changée après contradiction |
| Fiche saison : nom et dates invalides ensemble | — | Nom contrôlé localement dans `save()` (vide, puis `hasInvisible` sur le texte nettoyé) avant le retour sur une date invalide ; les erreurs du nom et des dates s'affichent ensemble | Toutes les erreurs au premier appui (revue de code et de sécurité) | à relire |
| Fiche créneau : `NAME_INVALID_CHAR` renvoyé par le dépôt | Tester par un faux dépôt ; commenter le chemin | Lieu et nom recontrôlés dans le `catch` de `run` (`fieldErrors`, texte du lieu compris), `formError` seulement si aucun n'est fautif ; non testé, commentaire « inatteignable » dans le code | Le contrôle local de `save` refuse avant : un test devrait faire diverger le contrôle local et le domaine, trop artificiel | à relire |
| U+202E dans le test de sauvegarde | Garder la seule liste du 044b ; ajouter U+202E | U+202E ajouté à la liste de `backupRowsInvisible.test.ts` (membres et groupes compris) | Le critère d'acceptation cite U+202E pour la sauvegarde | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Saisons, créneaux, contacts : un nom, un lieu ou un libellé avec un caractère invisible est refusé, message sous le champ (SEC-06).
- SECURITE.md (intégration) : SEC-10, refus de sauvegarde pour la saison, le créneau et le contact, et limite acceptée (sauvegarde avec un tel texte déjà en base refusée à l'export et à la restauration).
- SECURITE.md (intégration) : SEC-06, saison (nom), créneau (lieu et nom, quand ils sont remplis) et libellé de contact : même liste refusée, à la saisie, dans le dépôt et à la restauration (`validateSeason`, `validateSlot`, `validateContact`, `optionalLabel`) ; texte propre au lieu ; tests `src/domain/validationInvisible.test.ts`, `src/data/invisibleTextsRepo.test.ts`, `src/data/backupRowsInvisible.test.ts`, `src/appTests/invisibleTexts.test.tsx` (ticket 044c).
- SECURITE.md (intégration), SEC-10 : la limite acceptée couvre aussi les caractères de contrôle de la liste SEC-06 (tabulation, saut de ligne au milieu d'un lieu collé depuis un tableur) : un lieu, un nom de créneau, un nom de saison ou un libellé de contact déjà en base qui en contient bloque l'export et la restauration de la sauvegarde tant qu'il n'est pas corrigé.
- Architecture : rien.
