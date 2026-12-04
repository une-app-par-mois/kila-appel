# 110a — Reprise au premier lancement (1/2) : étapes 1 à 6, témoin, nouvel essai après interruption

Statut : fusionné dans le groupe (PR #272) · Jalon : 6 · Zone sensible : **oui** (effacement de l'ancienne base, données de mineurs, ABS-05) · Trivial : non

Dépend de : 109 (fusionné, PR #266) · Lot : J6-5 · Fichiers touchés (prévus) : `src/data/legacy/presenceUpgrade.ts` (coupé en deux si besoin), `src/data/legacy/presenceUpgrade.test.ts`, `src/data/legacy/presenceUpgradeResume.test.ts`, un adaptateur de fichiers `node:fs` dans `src/__fixtures__/`, `src/data/legacy/presenceRead.ts` et `src/data/legacy/presenceReadLimits.test.ts` (cause `too_large`), `docs/adr/ADR-010-reprise-presence.md` (point 4 précisé), cette fiche — 8 à 9 fichiers.

Exigences : EX-44, EX-22 ; ABS-05 ; SEC-11.

Créé à l'intégration du lot J6-4 (2026-12-04) : le ticket 110 est découpé en 110a et 110b (décision du porteur du 2026-12-04). **La fiche 110 reste la spécification détaillée** (« Ce qui change », critères, tests, reports des lots J6-2 à J6-4) ; cette fiche en prend la partie sans expo ni démarrage.

## Périmètre

- Étapes 1 à 6 de la reprise (ADR-010 point 4) sur un **adaptateur de fichiers injecté** (interface : existe, taille, copie, déplacement sans écrasement, effacement, place libre) et `node:sqlite` : copie de secours, copie de travail avec son `-journal`, lecture (108), conversion dans `kila-import.db` (109), vérification, témoin, renommage en `kila.db`, effacement de `presence.db`, puis du témoin.
- Décision de l'étape d'après les fichiers présents, et nouvel essai après interruption à chaque étape. `presence.db` n'est jamais ouverte par SQLite et n'est écrite qu'à l'étape 6.
- Le nom de la base source est un paramètre (`presence.db` au démarrage, `presence-illisible.db` pour le 111b).

## Décisions du porteur (2026-12-04)

- **Fichier témoin** (`reprise-a-terminer` dans le dossier des bases) : écrit après la vérification de `kila-import.db`, avant le renommage, effacé en dernier. **Sans témoin, `presence.db` n'est jamais effacée.** Une `kila.db` sans témoin n'est jamais touchée (installation par-dessus, restauration depuis « reprise impossible ») : l'état est rendu au 111b. L'ADR-010 point 4 est précisé dans ce ticket.
- **Renommage non garanti atomique** (Android 7, repli de la bibliothèque en copie puis effacement) : déplacement sans écrasement, couvert par le témoin. Au démarrage, témoin et `kila-import.db` présents : une `kila.db` éventuelle est une copie partielle, effacée, et le déplacement est rejoué.
- **Cause `too_large`** ajoutée à `readPresence` (108) pour un texte de plus de 64 Kio ou une base de plus de 50 Mo, pour que le 111b ne propose pas « Réessayer » en vain.

## Critères d'acceptation

- [ ] Un échec injecté à chaque étape de 2 à 6, puis un nouvel essai, donne les mêmes lignes qu'une reprise sans interruption.
- [ ] SHA-256 de `presence.db` identique jusqu'à l'étape 6 ; aucune ouverture SQLite de `presence.db`.
- [ ] `kila.db` vide à côté de `presence.db`, sans témoin : rien n'est effacé, rien n'est touché.
- [ ] Témoin, `kila-import.db` et une `kila.db` partielle : la `kila.db` partielle est effacée, le déplacement rejoué.
- [ ] Place manquante (contrôle avant toute écriture, SQLITE_FULL code 13 sous ses deux formes) : cause `space`, rien n'est effacé ; `NOT_EMPTY_TARGET` et toute autre erreur : échec générique, un code au journal.
- [ ] Ancienne base vide : reprise faite, issue `empty` ; `presence.db` de 0 octet ou étrangère : échec, rien n'est effacé.
- [ ] `readPresence` rend `too_large` pour un texte de plus de 64 Kio et une base de plus de 50 Mo.
- [ ] Journal : des codes `LEGACY_UPGRADE_*` et des comptes seulement (ABS-04).
- [ ] ADR-010 point 4 précisé (témoin) ; `./scripts/test.sh` passe.

## Hors périmètre (110b)

Adaptateur expo, liste blanche des chemins, contrôle statique des fichiers, branchement dans `useDatabase` avant `openAppDatabase` et test d'ordre au démarrage.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Marge de place libre (décision prévue) | (a) 3 × (ancienne base et annexes) + 10 Mio, 2 × si la copie de secours existe déjà ; (b) 3 × + 5 Mio ; (c) 4 × | (a) | Copie de secours, copie de travail et `kila-import.db` ; la marge couvre les journaux de SQLite et le fichier MMKV. Une copie de secours déjà faite n'est pas recomptée, pour ne pas bloquer un nouvel essai sur un disque presque plein. Contrôle avant toute écriture (seuls des restes de la reprise sont effacés avant) | à relire |
| Issue `empty` (décision prévue) | (a) statut `empty` quand toutes les tables hors réglages ont 0 ligne, avec les comptes ; (b) `done` avec un drapeau | (a) | Le 111b choisit son message sans recompter ; l'ancienne base est effacée comme pour `done` | à relire |
| Codes du journal (décision prévue) | `LEGACY_UPGRADE_START`, `_KEPT`, `_DONE`, `_EMPTY`, `_RESUMED`, `_FAILED_SPACE`, `_FAILED_TOO_LARGE`, `_FAILED_INVALID` (avec `stepId`, étape 1 à 6 de la fiche 110) | ce jeu | Codes et numéro d'étape seulement (ABS-04) ; les comptes sont déjà dans `LEGACY_CONVERTED` (109), les refus dans `LEGACY_DB_REJECTED_*` (108) | à relire |
| Issue de la reprise (décision prévue) | (a) rendue à l'appelant, jamais écrite sur le disque ; (b) résumé gardé dans le témoin | (b) | Résumé (comptes, corrections par sorte, drapeau des réglages, sans aucun nom) écrit dans le témoin, rendu par `resumed` au nouvel essai (EX-44) ; effacé avec le témoin | décidée par le porteur le 2026-12-04 |
| Arrêt avant le message (décision prévue) | report au 111b | reporté, réduit à la fenêtre entre l'effacement du témoin et l'affichage | Le résumé survit dans le témoin jusqu'à la fin de l'étape 6 | décidée par le porteur le 2026-12-04 |
| Règle d'effacement de la copie de secours (décision prévue) | 110a ; 111 et 111b | 111 et 111b | Hors de ce ticket : la copie de secours reste après la reprise | à relire |
| Contenu du témoin | (a) nom de l'ancienne base (liste fermée), taille et empreinte de `kila-import.db`, résumé ; (b) le nom seul | (a) | Constat élevé de la revue : un témoin resté là, puis une restauration Ki&La qui recopie une `kila.db` valide, faisait effacer `presence.db`. L'ancienne base n'est effacée que si `kila.db` a la taille et l'empreinte de l'import. Opération `digest` ajoutée à l'adaptateur (SHA-256 par `node:crypto` dans les tests ; expo-file-system 58 a `File.digest('SHA-256')`, sans dépendance) | décidée par le porteur le 2026-12-04 |
| Écriture du témoin | (a) en `.tmp`, puis renommé ; (b) écrit sous son nom | (a) | Un témoin à moitié écrit bloquerait la reprise ; le `.tmp` est un reste effacé au nouvel essai | à relire |
| Vérification avant d'effacer l'ancienne base | (a) `kila.db` ouverte, `quick_check` et `user_version` à la dernière version, à chaque passage par l'étape 5, nouvel essai compris ; (b) se fier au témoin | (a) | La fiche 110 le demande au nouvel essai ; un fichier abîmé après le témoin donne un échec et garde `presence.db` | à relire |
| Interface de l'adaptateur | (a) les six opérations prévues, plus `read` (fichier MMKV, témoin), `write` (témoin) et `digest` (empreinte de l'import) ; (b) lecteur MMKV injecté à part | (a) | Une seule interface pour le 110b, chemins absolus | à relire |
| Fichier MMKV absent, trop gros ou illisible | (a) absent : défauts de l'ancienne version sans `unreadable` ; présent mais trop gros ou illisible : défauts, `unreadable: true` ; la reprise continue dans tous les cas ; (b) absent : `unreadable` | (a) | La reprise des membres n'échoue jamais à cause de ce fichier (contradicteur) ; sans fichier, l'utilisateur voyait les défauts | décidée par le porteur le 2026-12-04 |
| Causes d'échec | (a) `space`, `too_large` (dont le `too_long` des limites de Ki&La, un nouvel essai serait vain), `invalid` (tout le reste : refus de lecture ou de conversion, `NOT_EMPTY_TARGET`, entrée-sortie) ; (b) `too_long` en `invalid` | (a) | Les trois états prévus au 110b ; le journal garde le détail. `ENOSPC` d'une copie compte aussi comme `space` | en attente du porteur (`too_long` en `too_large`, changée après contradiction) |
| Ordre des refus de `readPresence` | (a) valeur mal typée (`schema`) avant texte trop long (`too_large`) ; (b) l'inverse | (a) | Une valeur mal typée dit que le fichier n'est pas une base de l'ancienne version ; `too_large` ne vaut que pour une base par ailleurs conforme | à relire |
| Copie de travail | (a) toutes les annexes présentes (`-journal`, `-wal`, `-shm`), renommées comme elle ; (b) le `-journal` seul | (a) | Une base laissée en WAL serait sinon lue sans ses dernières pages | à relire |
| `sqliteCode` | (a) exporté de `presenceConvert.ts` ; (b) recopié | (a) | Une seule lecture du code de SQLite (deux formes : `errcode`, « Error code N ») ; un fichier de plus que prévu (10 en tout) | à relire |
| Déplacement de l'adaptateur node | (a) copie puis effacement ; (b) `renameSync` | (a) | `renameSync` n'est pas dans `src/node.d.ts` (non modifié) ; la copie puis l'effacement imite le repli non atomique d'Android 7 | à relire |
| Copie de secours partielle | (a) refaite si elle ne correspond pas à la source encore présente (mêmes annexes, mêmes tailles) ; (b) gardée dès que la base existe | (a) | Constat moyen de la revue : un arrêt pendant le déplacement non atomique de `presence-secours.db.tmp` laissait une copie partielle prise pour complète. La source, jamais ouverte, fait foi. ADR-010 point 4 précisé | décidée par le porteur le 2026-12-04 |
| Témoin illisible ou tronqué | (a) sans `kila.db` : témoin et restes effacés, reprise depuis l'étape 1 ; avec `kila.db` : échec, rien n'est effacé ; (b) finir le déplacement du `.tmp` du témoin | (a) | Le plus simple qui reste sûr : `presence.db` n'est jamais touchée, l'import est refait. Même chose pour un témoin lisible sans import ni `kila.db` | changée après contradiction |
| Témoin et erreur passagère (constat 4) | (a) `marked` vrai au départ, faux seulement après avoir constaté l'absence du témoin ; (b) faux au départ | (a) | Une erreur de `exists` sur le témoin ne doit rien effacer | à relire |
| Journal de l'effacement (constat 7) | (a) `LEGACY_UPGRADE_SOURCE_REMOVED` avec `stepId: 6` ; (b) rien | (a) | Trace de l'effacement de l'ancienne base, sans nom ; témoin illisible remis à zéro : `LEGACY_UPGRADE_MARKER_RESET` | à relire |
| Contrat et garde-fou de `kila.db` (constat A de la contre-revue) | (a) témoin et `kila-import.db` présents : une `kila.db` lisible (`quick_check`, `user_version` à la dernière version) n'est jamais effacée, échec ; seule une `kila.db` illisible est traitée comme une copie partielle ; (b) toute `kila.db` effacée | (a) | Après un échec puis « Commencer sans », des données saisies dans une nouvelle `kila.db` étaient effacées au lancement suivant. Une copie tronquée à la moitié de l'import échoue bien à `quick_check` (test) | décidée par le porteur le 2026-12-04 |
| Résumé et empreinte lus dans le témoin (revue, C) | (a) résumé reconstruit avec les seules clés attendues ; empreinte en 64 caractères hexadécimaux minuscules ; (b) objet relu tel quel | (a) | Une clé forgée (un nom) ne sort jamais. `File.digest('SHA-256')` d'expo-file-system rend de l'hexadécimal minuscule sur Android (`toHexString`) et iOS (`%02hhx`), relu dans le code de la bibliothèque installée | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Reprise des données de l'ancienne version, étapes reprises après une interruption, ancienne base effacée seulement après la vérification et le témoin (110a). »
- Architecture : `src/data/legacy/presenceUpgrade.ts` (étapes de la reprise décidées par les fichiers présents, issue rendue à l'appelant), `presenceUpgradeFiles.ts` (interface de fichiers injectée, noms, copie de secours, témoin) ; `readPresence` a la cause `too_large`.
- **110b** : l'adaptateur expo implémente `LegacyFiles` (`exists`, `size`, `read`, `write`, `copy`, `move` sans écrasement, `digest`, `remove` sans erreur si absent, `freeSpace`), chemins absolus ; `openDb` ouvre tel quel (`openExpoCopy`) ; `dir` sans `/` final. `upgradePresence` ne lève pas : `none` → ouvrir `kila.db` ; `kept`, `failed` → états du 111b ; `done`, `empty`, `resumed` (avec résumé) → ouvrir `kila.db`. Disque plein d'une copie expo : à reconnaître dans l'adaptateur (code `ENOSPC` ou équivalent), sinon cause `invalid`.
- **Contrat pour le 110b et le 111b** (décision du porteur du 2026-12-04) : tant que le témoin `reprise-a-terminer` existe, rien d'autre que `upgradePresence` ne crée, ne restaure ni n'ouvre `kila.db` ; « Restaurer une sauvegarde » et « Commencer sans les anciennes données » effacent d'abord `kila-import.db`, puis le témoin, et seulement ensuite font leur action ; un seul appel à `upgradePresence` à la fois (constat G) ; le renommage de `presence.db` en `presence-illisible.db` emporte ses annexes (constat D).
- **113** : vérifier sur une vraie 1.1.3 si `jvp.preferences` existe quand les réglages n'ont jamais été changés (absent : défauts sans `unreadable`).
- **111b** : `resumed` rend le résumé gardé dans le témoin ; l'issue n'est perdue que si l'appli est tuée entre l'effacement du témoin et l'affichage. Un échec après le témoin avec une `kila.db` (abîmée, qui n'est pas l'import, témoin illisible) se répète à chaque lancement sans rien effacer : « Restaurer une sauvegarde » et « Commencer sans les anciennes données » doivent aussi effacer le témoin. Une ancienne base avec une saison seule donne `done` avec « 0 membres · 0 groupes · 0 séances » : affichage à décider. Avec `kila.db` présente et sans témoin, `upgradePresence` rend `kept` même pour `presence-illisible.db` : « Reprendre les anciennes données » doit traiter `kila.db` avant de l'appeler.
- **SEC-11** (à l'intégration) : `presence.db`, la copie de travail et `kila-import.db` sont effacées fichier par fichier, sans écrasement des octets, comme dans « Repartir de zéro » (stockage privé chiffré par le système).
- **110b** : `digest` par `File.digest('SHA-256')` d'expo-file-system 58 : hexadécimal minuscule sur Android et iOS (relu dans le code installé), seul format accepté par le témoin ; à confirmer sur l'appareil.
- **111** : effacement de la copie de secours (règle d'ADR-010 point 8) ; les annexes de `presence-secours.db` sont à effacer avec elle.

## Résultats

- Tests : `presenceUpgrade.test.ts` (22 : reprise complète, journal sans nom et `SOURCE_REMOVED` à l'étape 6, sans ancienne base, `kila.db` sans témoin intacte, `-journal` et `-wal` emportés dans la copie de travail seulement, base vide, 0 octet, étrangère, plus de 50 Mo, texte de plus de 64 Kio, `too_long` en `too_large`, refus `verification` en `invalid`, marge de place libre à l'octet près (3 et 2 copies), place libre, SQLITE_FULL sous ses deux formes, `NOT_EMPTY_TARGET`, `presence-illisible.db`, MMKV absent, illisible ou trop gros) ; `presenceUpgradeResume.test.ts` (30 : arrêt brutal et échec à chaque étape de 2 à 6 avec le résumé rendu au nouvel essai, déplacement partiel avec annexe orpheline de `kila.db`, arrêt à l'ouverture de `kila-import.db`, `kila.db` valide qui n'est pas l'import, `quick_check` et `user_version` refusés chacun, témoin tronqué, à la source inconnue ou au résumé incomplet, témoin illisible avec `kila.db`, erreur passagère sur le témoin, témoin posé puis déplacement en échec, copie de secours partielle refaite, annexes de la copie de secours renommées avant la base) ; `presenceReadLimits.test.ts` (`too_large`). Vus en échec avant le code.
- Contre-revue : tests du contrat A (`kila.db` saisie après « Commencer sans », import resté là, gardée au même SHA), de la moitié d'un import refusée par `quick_check`, de `presence-illisible.db` désignée par le témoin, d'un résumé forgé avec une clé `nom`, d'une empreinte vide ou mal formée, d'une copie de secours avec un `-journal` que la source n'a pas, du fichier MMKV absent sans `unreadable`.
- Mutations tuées (contre-revue) : M10 (source du témoin), M6b (annexe en trop dans la copie de secours), M14 (effacement de la copie avec ses annexes avant recopie), résumé rendu brut, format de l'empreinte, contrat A, MMKV absent, vérification finale de `kila.db`.
- Mutations tuées (corrections de la revue) : ordre de la copie de secours, nombre de copies et `SPACE_MARGIN`, contrôle de l'empreinte, `marked` initial, effacement du témoin dans le `catch`, liste fermée des sources (`includes`), `quick_check`, `user_version`, tailles de la copie de secours, `too_long`, annexes de `kila.db` avant le déplacement.
- `./scripts/test.sh` vert.
- **Non vérifié** : adaptateur expo, `File.move` et `File.digest` réels (110b) ; rejeu d'un `-journal` ou d'un `-wal` par expo-sqlite (seulement node:sqlite) ; `freeSpace` réel ; un vrai arrêt du processus (simulé par une promesse jamais tenue) ; une vraie base 1.1.3 (113).
