# 116 — Restaurer une sauvegarde `.jvpresence` de l'ancienne version

Statut : fusionné dans le groupe (PR #270) · Jalon : 6 · Zone sensible : **oui** (restauration, fichier extérieur, données de mineurs ; SEC-10) · Trivial : non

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
| Quand un fichier est-il « reconnu » comme sauvegarde de l'ancienne version ? | a) à la liste de ses tables (`membre`, `groupe`, `seance`, `presence`), lue dans `sqlite_master` de la copie, quelle que soit sa version ; b) à `user_version` 8 | a) : lecture des seuls noms, `query_only`, `trusted_schema` OFF, `ignore_check_constraints`, sur la copie seulement. Une ancienne version en version 4 à 7 ou 9 et plus reçoit « Cette sauvegarde de l'ancienne version ne peut pas être reprise » ; une sauvegarde Ki&La en version 8 garde « version plus récente » ; une base étrangère garde « n'est pas une sauvegarde » | Suivre la maquette (note 105b : « version ou schéma inconnus ») ; règle aussi les constats 1 et 5 de la revue de sécurité (une future sauvegarde Ki&La v8 prise pour l'ancienne version). Le choix des 4 tables (plutôt que les 12) laisse reconnaître une version plus ancienne à qui il manquerait une table | décidée par le porteur le 2026-12-04 (b, décision automatique d'avant, annulée) ; liste des 4 tables à relire |
| Quels réglages écrire dans la base convertie ? | a) les 4 réglages actuels de Ki&La ; b) les défauts de l'ancienne version | a) ; les autres clés suivent la règle d'une restauration (date de dernière sauvegarde et invitation vue effacées). Écran « Base illisible » : aucun réglage lisible, valeurs par défaut de Ki&La | Décision prévue à la pré-analyse ; un `.jvpresence` ne porte pas le fichier MMKV | à relire |
| « Dernière séance » : quelle date ? | a) dernière séance enregistrée de la base convertie ; b) dernière séance quel que soit son état | a), ligne masquée s'il n'y en a pas | Décision prévue à la pré-analyse (« lue dans les données converties », 105b) | à relire |
| Corrections annoncées | a) les trois sortes de la maquette ; b) aussi les réglages corrigés | a), seulement les sortes qui ont eu lieu | Décision prévue à la pré-analyse ; les réglages ne viennent pas du fichier | à relire |
| « Nom de 101 caractères » | a) nom d'un membre dans le fichier ; b) nom du fichier | a), refus `too_long` du 109, rien n'est tronqué | Décision prévue à la pré-analyse | à relire |
| Disque plein pendant la conversion ou la copie de la base convertie | a) état `failed` (« La restauration n'a pas abouti ») ; b) refus de l'ancienne version | a) ; la copie vers `verifiee.db` passe par un `copy` surveillé : si elle échoue, l'erreur remonte au lieu du `DAMAGED` de `verifyBackup` (non modifiée) | Décision prévue à la pré-analyse ; revue de sécurité, constat 3 | à relire |
| Fixture `presenceDb.ts` | a) non modifiée, `.jvpresence` fabriquées dans les tests par `VACUUM INTO` ; b) ajouter un assistant | a) ; la base illisible est le jeu d'exemple dont la dernière page est abîmée (pas `largePresence`, 26 s à écrire sur ce poste) | Décision prévue à la pré-analyse ; le test vérifie que le refus vient bien après le contrôle de version | à relire |
| Où porter les lignes de l'ancienne version jusqu'à la carte ? | a) dans le résumé (`summary.legacy`) ; b) une prop de plus sur chaque écran | a) : `restauration.tsx` et `Recovery.tsx` passent le résumé tel quel, aucun des deux n'est modifié | Moins de fichiers ; l'écran « Base illisible » montre la même carte sans changement (décision du porteur, EX-22) | à relire |
| Fichiers touchés différents de la fiche | a) `useRestoreLegacy.test.tsx` et `RestoreSummary.test.tsx` nouveaux, `restauration.tsx` et `useRestore.test.tsx` inchangés ; b) la liste de la fiche | a) | `useRestore.test.tsx` a 289 lignes (limite de 300) ; 9 fichiers en tout | à relire |
| Apostrophes des textes | a) apostrophe typographique (’) comme tous les libellés ; b) apostrophe droite de la maquette HTML | a) | Convention des libellés existants (`donnees.ts`) ; mots identiques à la maquette | à relire |
| Copies temporaires | a) la copie `restauration.db` déjà faite par `verifyBackup` est relue (refusée avant toute migration), puis `conversion.db` et `verifiee.db`, dans le sous-dossier effacé à la fin du cycle ; b) une nouvelle copie du fichier choisi | a) : en-tête et tables lus avant toute nouvelle copie, `settings()` appelé seulement une fois l'ancienne version reconnue ; un fichier étranger ne peut plus finir en « n'a pas abouti » | Revue de sécurité, constat 2 ; même règle d'effacement que la copie `restauration.db` (fin du cycle, et démarrage après un arrêt brutal) | changée après la revue de sécurité |
| Filtre du sélecteur | a) inchangé (`*/*`) ; b) filtre par extension | a) | Un `.jvpresence` est déjà sélectionnable ; un filtre par type MIME n'existe pas pour cette extension | à relire |

## Questions pour le porteur

Aucune nouvelle. Le plan de zone sensible a été validé le 2026-12-04 ; la relecture du porteur et `/security-review` restent à faire avant la fusion.

## À reporter

- CHANGELOG (Ajouté) : « Restauration d'une sauvegarde de l'ancienne version (`.jvpresence`), aussi depuis l'écran « Base illisible » (116). »
- ARCHITECTURE (§4.3, restauration) : « `src/data/legacy/presenceBackup.ts` (116) : un fichier refusé par `verifyBackup` en `NOT_A_BACKUP` ou `NEWER_VERSION` est essayé comme `.jvpresence` sur la même copie : reconnu à ses tables (`sqlite_master`, sans rien évaluer), `readPresence`, conversion dans une base vide et migrée, puis `verifyBackup` sur la base convertie, seule à poser la marque de copie vérifiée. »
- **111b** (contradicteur du 116) : sur l'écran « reprise impossible », le fichier MMKV `jvp.preferences` existe encore. `useRecovery` devra fournir `settings()` à partir du lecteur MMKV du 108b quand il se lit, et les valeurs par défaut de Ki&La sinon, pour que la relance (active par défaut dans l'ancienne version) ne soit pas coupée sans prévenir. Rien n'est changé de ce côté dans le 116.

## Actions du porteur hors du dépôt

- Valider le plan. Sur l'A55, à la piste interne : restaurer une `.jvpresence` fictive faite avec la 1.1.3.

## Résultats

- `restoreFlow` : `verifyBackup` d'abord ; sur `NOT_A_BACKUP` ou `NEWER_VERSION`, `verifyLegacyBackup` avant d'effacer la copie du sélecteur. Nouvelle cause de refus `LEGACY_REFUSED`. Aucun contrôle de `verifyBackup`, `readPresence`, `convertPresence` ou `restoreBackup` n'est changé.
- Carte « Sauvegarde de l'ancienne version » et son refus, mot pour mot comme la maquette `restauration-ancienne` ; même carte sur l'écran « Base illisible ».
- Tests : `presenceBackup.test.ts` (17), `useRestoreLegacy.test.tsx` (11), `RestoreSummary.test.tsx` (5). Première version, vus en échec d’abord : le module absent, les 4 cas du cycle (carte, base illisible, nom de 101 caractères, disque plein) et les 4 cas de la carte ; les deux derniers tests du cycle (sauvegarde Ki&La, écran « Base illisible ») ont été écrits après le code. Tests existants de la restauration verts sans modification.
- Corrections après revue (2026-12-04) : reconnaissance par les tables (décision du porteur), copie de `verifyBackup` relue sans nouvelle copie, `settings()` après la reconnaissance, échec de la copie vérifiée en `failed`. Tests ajoutés et vus en échec sur l'ancien code : ancienne version v7 et v9 (`LEGACY_REFUSED`), sauvegarde Ki&La forcée en v8 (`NEWER_VERSION`), fichier étranger avec `settings()` qui lève (`NOT_A_BACKUP`, une seule copie), base convertie refusée (M7), ouvreur espion limité au sous-dossier (M17, M18), fermetures comptées (M25), copie de la base convertie impossible (`failed`). Mutations tuées, vérifiées à la main : M7, M17, M25, reconnaissance toujours vraie, `settings()` avant la reconnaissance, copie vérifiée prise pour un refus.
- Non vérifié : sur l'A55 (piste interne) avec une `.jvpresence` faite par la 1.1.3 ; ouverture d'une base créée par `openExpoCopy` (expo-sqlite) puis migrée, seulement sur node:sqlite ; durée sur un gros fichier ; rendu de la carte sur un écran étroit.

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Libellés** (105b, maquette validée le 2026-12-04) : écran `restauration-ancienne` repris mot pour mot, avec ses comptes (membres · groupes · séances), « Dernière séance », les corrections par sorte et la phrase « Le lieu et le nom de chaque séance n'ont pas été repris. ».
- **« Dernière séance »** : lue dans les données converties.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Porteur (2026-12-04)** : une `.jvpresence` est aussi acceptée sur l'écran « Base illisible » (EX-22), avec la même carte « Sauvegarde de l'ancienne version ».
- **109** : la comparaison se fait avec `convertPresence` sur le même jeu ; une `.jvpresence` porte `user_version` 8, que `verifyBackup` prend aujourd'hui pour une version plus récente.
