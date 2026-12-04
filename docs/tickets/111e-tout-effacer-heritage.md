# 111e — Tout effacer : fichiers de l'ancienne version

Statut : en cours (données) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b, 111 · Lot : J6-6b · Fichiers touchés : `src/data/legacy/legacyErase.ts` et son test, `src/data/legacy/expoLegacyFiles.ts`, `src/data/legacy/expoLegacyErase.ts` et son test, `src/hooks/startupUpgrade.ts` et son test, `src/data/legacy/legacySetAside.ts` et son test, cette fiche (10 fichiers). L'écran est au 111i (découpage décidé par le porteur le 2026-12-04).

Exigences : EX-23, ABS-05, SEC-11 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Tout effacer efface aussi les fichiers de l'ancienne version : `presence.db`, `presence-secours.db`, `presence-lecture.db`, `kila-import.db`, `presence-illisible.db`, le témoin et ses `.tmp`, avec leurs annexes ; `mmkv/jvp.preferences` et `.crc`. Il écrit l'effaceur « copie de secours + `jvp.preferences` » que réutilisent les 111f et 111g.

## Critères d'acceptation

- Décision du porteur : ces fichiers sont effacés d'abord ; si l'un échoue, on s'arrête avant la base et l'écran dit « L'effacement n'a pas abouti. Réessayez. » (texte nouveau validé).
- Décision du porteur : l'écran affiche la phrase unique de la maquette si au moins un fichier hérité existe, sans nom technique.
- Tests : dossier fictif complet → plus aucun fichier hérité ; sans fichier hérité → comportement inchangé ; aucun nom ni chemin au journal.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| date | ticket | question | options | choix | raison | état |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111e | Découpage | (a) 111e données, 111i écran ; (b) un ticket | (a) : 111e = effaceur, adaptateur, verrou, annexe en double ; 111i = `useErase.ts`, écran, textes, SEC-11 | Environ 16 fichiers en tout | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111e | Verrous et ordre de l'effacement | — | `fileLock.acquire('erase')` (111i), puis `eraseLegacyLocked` sous la file `exclusive` de `startupUpgrade.ts`, qui ne rejette jamais ; (a) `kila-import.db`, `presence-lecture.db`, les `.tmp` de la copie de secours, `reprise-a-terminer.tmp` ; (b) le témoin ; (c) `presence.db`, puis `presence-illisible.db` ; (d) `eraseSafetyCopy` en mode « tout » ; annexes avant chaque base, arrêt au premier échec, fichier absent sans erreur | Plan validé | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111e | Liste blanche de l'effacement | — | `ERASABLE` = `LEGACY_NAMES` sans `kila.db` ni ses annexes ; second dossier : `mmkv/` à côté du dossier des bases, `jvp.preferences` et `jvp.preferences.crc` exacts ; adaptateur `expoEraseFiles` à deux opérations, `exists` et `remove` ; la lecture reste limitée à `jvp.preferences` (adaptateur de la reprise inchangé) | Plan validé ; un adaptateur à part garde intact le contrat de celui de la reprise (réglages en lecture seule, `kila.db` partielle effaçable) | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111e | Dossier des bases inconnu au moment de Tout effacer | — | Échec, sans chemin : arrêt avant la base, texte « Réessayez » (111i) | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111e | Annexe en double (sous le nom de la source et sous `presence-illisible.db-*`) | — | L'annexe de la source fait foi : l'annexe mise de côté est effacée, puis le déplacement rejoué ; une orpheline sans source reste gardée. Change la règle du 111b « jamais par-dessus un fichier existant » pour ce seul cas | Un déplacement non atomique interrompu pendant sa copie laissait une copie partielle qui bloquait « Commencer sans » et la reprise (« Destination déjà présente ») | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111e | Forme de l'option de l'effaceur réutilisable `eraseSafetyCopy(files, dir, settingsPath, { keepSettings })` | (a) `keepSettings: 'never' ou 'whileLegacyBase'`, le témoin vérifié dans les deux modes ; (b) un booléen calculé par l'appelant | (a) : `never` pour Tout effacer ; `whileLegacyBase` pour les 111f et 111g, qui garde `jvp.preferences` tant que `presence.db` ou `presence-illisible.db` existe ; rend `skipped` si le témoin existe | La règle reste en un seul endroit ; dans Tout effacer le témoin est déjà effacé à l'étape (b), et un témoin encore présent fait échouer l'effacement (défense) | à relire |
| 2026-12-04 | 111e | Journal de l'effacement des fichiers hérités | (a) un code par issue ; (b) un code par fichier ; (c) un code par issue, avec l'étape de l'échec | (c) : `LEGACY_ERASE_DONE`, ou `LEGACY_ERASE_FAILED` avec `stepId` (0 dossier inconnu, 1 fichiers de travail, 2 témoin, 3 anciennes bases, 4 copie de secours, 5 réglages ; sans `stepId` pour une erreur inattendue) ; en plus `LEGACY_ERASE_SETTINGS_ABSENT` quand `jvp.preferences` manque au moment de l'effacement | Contradicteur : savoir où l'effacement s'arrête et vérifier le chemin des réglages au 113, sans aucun nom ni chemin (ABS-04) | changée après contradiction (2026-12-04, (a) au départ) |
| 2026-12-04 | 111e | Où tester la présence de fichiers hérités pour la phrase de Tout effacer (111i) | (a) `expoLegacyFilesPresent` dans l'adaptateur, au 111e ; (b) au 111i | (a) : `ERASABLE` et les deux fichiers MMKV, par l'adaptateur de l'effacement ; lève si le dossier des bases est inconnu | Code de données, à côté de la liste blanche ; garde le 111i sous 10 fichiers | à relire |
| 2026-12-04 | 111e | L'effacement dit-il s'il a effacé quelque chose ? | (a) `eraseLegacy` rend `{ erased }`, et l'échec (`LegacyEraseFailure`) porte `step` et `erased` ; `eraseLegacyLocked` rend `{ outcome, erased }` ; (b) le relevé fait à l'ouverture de l'écran | (a) : un fichier compte s'il existait juste avant son effacement ; après une erreur inattendue, `erased` vaut vrai par prudence | Contradicteur : le relevé d'ouverture peut être faux ou en attente ; il ne sert plus qu'à la phrase (111i) | changée après contradiction (2026-12-04) |
| 2026-12-04 | 111e | Annexe en double quand `presence.db` et `presence-secours.db` existent toutes deux | (a) échec sans rien effacer ni déplacer ; (b) la source choisie fait foi quand même | (a) : l'annexe mise de côté n'est effacée que si la source est la seule candidate | Revue de sécurité, constat 4 : l'annexe peut venir d'une copie de secours mise de côté à moitié ; une reprise en échec vaut mieux qu'un fichier perdu | à relire |
| 2026-12-04 | 111e | Taille de `expoLegacyFiles.ts` (près de 300 lignes) | (a) l'effacement dans `src/data/legacy/expoLegacyErase.ts`, qui passe par `fileAt` et `guarded` exportés, sans importer expo-file-system ; `ERASABLE` y est écrite à partir des constantes des noms, et un test vérifie qu'elle égale `LEGACY_NAMES` sans `kila.db` ; (b) tout garder dans le fichier | (a) | Le contrôle statique n'autorise expo-file-system que dans `expoLegacyFiles.ts` | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Modifié) : « Tout effacer efface aussi les fichiers de l'ancienne version (ancienne base, copie de secours, fichiers de travail, réglages, ancienne base mise de côté) ; une annexe en double ne bloque plus la mise de côté de l'ancienne base (111e). »
- `docs/ARCHITECTURE.md` : « `src/data/legacy/legacyErase.ts` : effaceur des fichiers hérités (`eraseLegacy`) et de la copie de secours avec `jvp.preferences` (`eraseSafetyCopy`, réutilisé par les 111f et 111g) ; adaptateur `expoEraseFiles` dans `src/data/legacy/expoLegacyErase.ts` (`exists` et `remove`, liste `ERASABLE` sans `kila.db`, deux fichiers MMKV) ; `eraseLegacyLocked` sous la file `exclusive` de `startupUpgrade.ts` (111e). »
- À vérifier sur iOS (jalon 7) : `defaultDatabaseDirectory` d'expo-sqlite peut y valoir `nil` ; Tout effacer échouerait alors toujours (« Réessayez », étape 0).
- `docs/tickets/README.md` : ajouter le 111i (lot J6-6b, dépend du 111e).

## Résultats

- 2026-12-04 (données) : tests vus en échec puis verts : `legacyErase.test.ts` (dossier complet effacé, `kila.db` et leurres intacts par SHA-256, ordre exact, arrêt au premier échec pour chacun des 31 fichiers, effaceur de la copie de secours dans ses deux modes), `expoLegacyErase.test.ts` (liste `ERASABLE`, présence de fichiers hérités nom par nom, refus de `kila.db`, des leurres, de `..` et d'un autre dossier, erreur native sans chemin, dossier des bases inconnu, aucun journal), `startupUpgrade.test.ts` (verrou commun avec la reprise, `failed` sans message), `legacySetAside.test.ts` (annexe en double, par `finishSetAside` et par « Commencer sans »). `./scripts/test.sh` vert (5736 tests).

## Reports du lot J6-6 (intégration du 2026-12-04)

- Effacement des fichiers hérités : annexes d'abord, base en dernier.
- Une annexe `presence-illisible.db-*` orpheline bloque « Commencer sans » et la reprise (`Destination déjà présente`) : à traiter.
- Ce ticket débloque la piste interne (décision du porteur du 2026-12-04).
- 2026-12-04, corrections de la revue de sécurité et du contradicteur : `stepId` et `erased` (tests de chaque étape), `LEGACY_ERASE_SETTINGS_ABSENT`, défense « témoin encore présent » testée (constat 3), annexe en double avec deux sources possibles en échec (constat 4), effacement déplacé dans `expoLegacyErase.ts` (`expoLegacyFiles.ts` revenu à 229 lignes). Mutations tuées : garde du constat 4 retirée, défense du témoin retirée, `stepId` retiré du journal, code des réglages absents retiré, `erased` jamais vrai.
