# 116 — Restaurer une sauvegarde `.jvpresence` de l'ancienne version

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (restauration, fichier extérieur, données de mineurs ; SEC-10) · Trivial : non

Dépend de : 109, 105b (maquette validée, état 4) · Lot : J6-5 · Fichiers touchés : `src/data/legacy/presenceBackup.ts` (vérification et conversion d'une `.jvpresence` dans une base kila temporaire), `src/data/legacy/presenceBackup.test.ts`, `src/hooks/restoreFlow.ts`, `src/hooks/useRestore.ts`, `src/hooks/useRestore.test.tsx`, `src/app/restauration.tsx`, `src/config/libelles/donnees.ts`, cette fiche — 8 fichiers.

Exigences : **EX-45** ; EX-20, EX-22 ; SEC-10 (copie vérifiée avant de remplacer, échec = base intacte) ; réponse du porteur du 2026-12-04 **Q5 (a)** (acceptées à la restauration, **avant** la publication de la 2.0.0).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5, Q5).

## But et contexte

Un utilisateur qui a changé de téléphone n'a que son fichier `kila-AAAAMMJJ-HHMM.jvpresence` (copie `VACUUM INTO` de la base 1.1.x, en clair, `user_version` 8). Les utilisateurs iPhone restent en 1.1.3 jusqu'au jalon 7 : leurs sauvegardes doivent pouvoir se lire sur Android.

## À lire

- `src/hooks/restoreFlow.ts`, `src/hooks/useRestore.ts`, `src/data/backupCheck.ts` (`verifyBackup`), `src/data/backup.ts` (`restoreBackup`)
- 108 (`readPresence`), 109 (`convertPresence`) ; maquette du 105b, état 4

## Ce qui change

- Le sélecteur de fichier laisse choisir un `.jvpresence` (vérifier le filtre de type actuel au plan).
- Le fichier choisi est copié (comme aujourd'hui, SEC-10) ; s'il n'est pas une sauvegarde kila, il est essayé comme base `presence` (108) ; reconnu, il est converti (109) dans une base kila **temporaire**, vérifiée, puis passée au flux de restauration existant (résumé, confirmation, remplacement). Aucun contrôle de `verifyBackup` n'est affaibli : la base temporaire convertie le passe comme n'importe quelle sauvegarde.
- Résumé avant remplacement : « sauvegarde de l'ancienne version », comptes, nombre de corrections (maquette, état 4).
- Les réglages ne sont pas repris d'une `.jvpresence` (MMKV n'est pas dans le fichier) : ceux de kila restent.
- Copies temporaires supprimées dans tous les cas.

## Critères d'acceptation

- [ ] `.jvpresence` fictive (jeu du 112 exporté par `VACUUM INTO`) restaurée : mêmes lignes qu'une reprise du même jeu.
- [ ] Fichier étranger, base `presence` en version 9, base illisible, `.jvpresence` avec un nom de 101 caractères : refus avec un message clair, données en place intactes.
- [ ] Sauvegarde kila : comportement d'avant inchangé (tests existants verts).
- [ ] Aucun nom ni valeur dans les journaux ; aucune copie temporaire restante.

## Tests attendus (test d'abord)

- `presenceBackup.test.ts`, `useRestore.test.tsx` vus en échec d'abord, sur `node:sqlite` et des fichiers **fictifs**.

## Hors périmètre

- Export au format `.jvpresence` (jamais). Reprise au premier lancement (110).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-5.
- Le jeu du 112 n'est pas encore fusionné au lot J6-5 : ce ticket construit ses `.jvpresence` fictives à partir de `presenceFixture.ts` (108).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Restauration d'une sauvegarde de l'ancienne version (`.jvpresence`) (116). »

## Actions du porteur hors du dépôt

- Valider le plan. Sur l'A55, à la piste interne : restaurer une `.jvpresence` fictive faite avec la 1.1.3.

## Résultats

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Libellés** (105b, maquette validée le 2026-12-04) : écran `restauration-ancienne` repris mot pour mot, avec ses comptes (membres · groupes · séances), « Dernière séance », les corrections par sorte et la phrase « Le lieu et le nom de chaque séance n'ont pas été repris. ».
- **« Dernière séance »** : lue dans les données converties.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Porteur (2026-12-04)** : une `.jvpresence` est aussi acceptée sur l'écran « Base illisible » (EX-22), avec la même carte « Sauvegarde de l'ancienne version ».
- **109** : la comparaison se fait avec `convertPresence` sur le même jeu ; une `.jvpresence` porte `user_version` 8, que `verifyBackup` prend aujourd'hui pour une version plus récente.
