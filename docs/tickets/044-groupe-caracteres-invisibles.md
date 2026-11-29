# 044 — Noms de groupe : refuser les caractères invisibles

Statut : fait (PR #136 vers `main` ; PR #108 dans le groupe, après la relecture du porteur du 2026-11-28) · Jalon : 3 · Zone sensible : **oui** (validation des entrées, SEC-06 ; nom de groupe affiché à l'écran, dans l'export CSV et dans le rapport PDF) · Trivial : non

Dépend de : aucun (039 fusionné) · Fichiers touchés : `src/domain/validation.ts` et `src/domain/validation.test.ts`, `src/data/groupsRepo.ts` et son test, `src/data/backupRows.ts` et son test (restauration), éventuellement `src/config/libelles/` (texte d'erreur de la fiche groupe) — environ 6 fichiers, à préciser à la pré-analyse

Créé le 2026-11-28 à l'intégration du lot J3-3 (« À reporter » de la fiche 039, revue de sécurité du 039).

## Contexte

`isInvisible` (`src/domain/validation.ts`) refuse les caractères de contrôle et de sens d'affichage dans un nom de membre (SEC-06, ticket 032), mais un nom de groupe ne passe que par `validateName` (non vide, `trim()`). Un caractère de contrôle bidirectionnel comme U+202E renverse alors l'affichage du nom du groupe dans le rapport PDF (039) et à l'écran.

## À lire

- `docs/SECURITE.md` : SEC-06 (liste des caractères refusés), SEC-08, SEC-10 (restauration refusée en entier)
- Tickets 032 (règle des noms de membre), 006 et 006d (groupes), 039 (rapport)
- `src/domain/validation.ts` (`isInvisible`, `validateMemberName`), `src/data/groupsRepo.ts`, `src/data/backupRows.ts`

## Ce qui change

- `src/domain/validation.ts` : une règle de nom de groupe qui applique `isInvisible` (même liste que les noms de membre), à la création et au renommage d'un groupe.
- `src/data/backupRows.ts` : une sauvegarde dont un nom de groupe est hors de cette règle est refusée, comme pour les noms de membre (à confirmer à la pré-analyse).
- Fiche groupe : texte d'erreur si le nom contient un caractère invisible.

## Critères d'acceptation

- [ ] SEC-06 : un nom de groupe fictif contenant U+202E (ou un autre caractère de la liste de SEC-06) est refusé à la création et au renommage ; U+200D reste accepté.
- [ ] SEC-06, SEC-10 : une sauvegarde avec un tel nom de groupe est refusée en entier (si retenu).
- [ ] Aucun nom dans le message d'erreur ni dans le journal (ABS-04).

## Tests attendus

- `src/domain/validation.test.ts`, `src/data/groupsRepo.test.ts`, `src/data/backupRows.test.ts` (tests nommés `SEC-06`).

## Hors périmètre

- Longueur maximale d'un nom de groupe (D6) ; noms de saison, de créneau et libellé de contact (ticket 044b) ; migration des groupes déjà en base.

## Questions prévues

- **Réservée (sécurité, données)** : plan à valider à la séance de lancement (zone sensible).
- **Réservée** : une sauvegarde existante avec un nom de groupe hors règle : refusée en entier (comme les membres) ou nom nettoyé ; recommandation : refusée en entier, même règle que SEC-10 pour les membres.
- Groupe déjà en base avec un caractère invisible (recette) : l'appli n'est pas publiée, aucune migration prévue.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Sauvegarde avec un nom de groupe hors règle (SEC-10) | Refusée en entier ; nom nettoyé | Refusée en entier par le refus existant `INVALID_DATA`, sans dire quelle ligne | Même règle que les noms de membre (032) | décidée par le porteur le 2026-11-28 |
| Groupes déjà en base avec un caractère invisible | Migration ; aucune migration | Aucune migration ; le prochain renommage force la correction | Appli non publiée ; pas de migration en zone sensible sans besoin | décidée par le porteur le 2026-11-28 |
| Plan du ticket (zone sensible) | — | Plan validé, avec les décisions automatiques D1 à D7 | Séance de lancement du lot J3-4 | décidée par le porteur le 2026-11-28 |
| Saison, créneau (`name`, `place`), libellé de contact | Dans ce ticket ; ticket séparé | Ticket 044b, même règle et même refus de sauvegarde | Garder le 044 sous 10 fichiers | décidée par le porteur le 2026-11-28 |
| D1 : forme de la règle | Modifier `validateName` ; nouvelle fonction | `validateGroupName` exporté : `validateName` puis `NAME_INVALID_CHAR` (via `isInvisible`) ; `validateName` inchangé | Ne pas toucher aux autres noms (saison, créneau : 044b) | à relire |
| D2 : où appliquer la règle | Écran ; dépôt | `groupsRepo.create` et `groupsRepo.rename` appellent `validateGroupName` | Un seul point de contrôle, comme les membres | à relire |
| D3 : restauration | — | `backupRows.groups` utilise `same(validateGroupName(...))` ; tests SEC-06 et SEC-10 avec U+202E (refusé) et un émoji avec U+200D (accepté) | Même mécanisme que les autres règles de `backupRows` | à relire |
| D4 : texte d'erreur | Nouveau texte ; texte existant | Message de `NAME_INVALID_CHAR` inchangé | Même texte pour membres et groupes | contestée, changée dans le 032b |
| D5 : écrans du groupe | `maxLength` ou contrôle local ; erreur du dépôt | Pas de `maxLength` ni de contrôle local ; l'erreur s'affiche sous le champ ; un test d'écran | La règle reste dans le domaine | à relire |
| D6 : longueur maximale | 100 ; aucune | Pas de longueur maximale | Hors périmètre du ticket, non demandée | à relire |
| D7 : tests du domaine | `validation.test.ts` ; nouveau fichier | Nouveau fichier de test du domaine ; ABS-04 vérifié (aucun nom dans l'erreur ni le journal) ; 8 fichiers ; `isInvisible` et l'ordre des contrôles de `validateMemberName` inchangés | `validation.test.ts` déjà long ; aucune régression sur les membres | à relire |
| Export bloqué par un groupe déjà en base avec un caractère invisible (`verifyBackup` → `checkRows`) | Accepter ; nettoyer ou migrer | Accepté : l'export échoue tant que le groupe n'est pas renommé | Appli non publiée | décidée par le porteur le 2026-11-28 |
| D8 : aide `name` de `backupRows.ts` | La garder ; la retirer | Retirée avec l'import de `validateName` : les groupes étaient ses seuls appelants | Pas de code mort (CLAUDE.md) | à relire |
| D9 : test d'écran | Un test pour les deux écrans ; un test par écran | Deux tests dans `src/appTests/groups.test.tsx` (création, renommage) ; 8 fichiers au lieu de 7 | Un seul rendu par test, comme les autres tests d'écran | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Groupes : un nom de groupe avec un caractère invisible est refusé (SEC-06).
- Architecture : rien.
- SECURITE.md : SEC-06 couvre aussi les noms de groupe (création, renommage, restauration, ticket 044) ; historique des validations.
- SECURITE.md, limite de SEC-10 : un groupe déjà en base avec un caractère invisible fait échouer l'export (`verifyBackup` → `checkRows`) comme la restauration, jusqu'à son renommage ; accepté par le porteur le 2026-11-28 (appli non publiée).
- Fiche 044b : liste SEC-06 élargie (décision du porteur du 2026-11-28) à U+00AD, U+034F, U+115F, U+1160, U+180E, U+2060 à U+2064, U+3164, U+FFA0, U+FFF9 à U+FFFB et aux tags U+E0000 à U+E007F ; U+200D et U+FE0F restent acceptés. Non codé dans le 044.
