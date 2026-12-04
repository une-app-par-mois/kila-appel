# 110a — Reprise au premier lancement (1/2) : étapes 1 à 6, témoin, nouvel essai après interruption

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (effacement de l'ancienne base, données de mineurs, ABS-05) · Trivial : non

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
| Issue de la reprise (décision prévue) | (a) rendue à l'appelant, jamais écrite sur le disque ; (b) gardée dans un fichier | (a) | Aucun compte ni état de plus sur le disque ; après une interruption, l'issue est `resumed`, sans comptes | à relire |
| Arrêt avant le message (décision prévue) | report au 111b | reporté (voir « À reporter ») | Si l'appli est tuée avant le message, l'issue est perdue | à relire |
| Règle d'effacement de la copie de secours (décision prévue) | 110a ; 111 et 111b | 111 et 111b | Hors de ce ticket : la copie de secours reste après la reprise | à relire |
| Contenu du témoin | (a) le nom de l'ancienne base à effacer, contrôlé contre la liste fermée `presence.db`, `presence-illisible.db` ; (b) vide | (a) | Un témoin laissé par une reprise depuis `presence-illisible.db` (111b) ne doit pas faire effacer `presence.db` au démarrage, ni laisser `presence-illisible.db` en place. Contenu inconnu : échec, rien n'est effacé | à relire |
| Écriture du témoin | (a) en `.tmp`, puis renommé ; (b) écrit sous son nom | (a) | Un témoin à moitié écrit bloquerait la reprise ; le `.tmp` est un reste effacé au nouvel essai | à relire |
| Vérification avant d'effacer l'ancienne base | (a) `kila.db` ouverte, `quick_check` et `user_version` à la dernière version, à chaque passage par l'étape 5, nouvel essai compris ; (b) se fier au témoin | (a) | La fiche 110 le demande au nouvel essai ; un fichier abîmé après le témoin donne un échec et garde `presence.db` | à relire |
| Interface de l'adaptateur | (a) les six opérations prévues, plus `read` (fichier MMKV, témoin) et `write` (témoin) ; (b) lecteur MMKV injecté à part | (a) | Une seule interface pour le 110b, chemins absolus | à relire |
| Fichier MMKV absent ou trop gros | (a) absent : défauts de l'ancienne version, aucune correction ; plus de 1 Mio : illisible (défauts, drapeau) ; (b) absent : illisible | (a) | Sans fichier, l'utilisateur voyait les défauts ; une erreur de lecture fait échouer la reprise (nouvel essai possible) | à relire |
| Causes d'échec | (a) `space`, `too_large`, `invalid` (tout le reste : refus de lecture ou de conversion, dont le `too_long` des limites de Ki&La, `NOT_EMPTY_TARGET`, erreur d'entrée-sortie) ; (b) une cause de plus pour les erreurs du programme | (a) | Les trois états prévus au 110b ; le journal garde le détail. `ENOSPC` d'une copie compte aussi comme `space` | à relire |
| Ordre des refus de `readPresence` | (a) valeur mal typée (`schema`) avant texte trop long (`too_large`) ; (b) l'inverse | (a) | Une valeur mal typée dit que le fichier n'est pas une base de l'ancienne version ; `too_large` ne vaut que pour une base par ailleurs conforme | à relire |
| Copie de travail | (a) toutes les annexes présentes (`-journal`, `-wal`, `-shm`), renommées comme elle ; (b) le `-journal` seul | (a) | Une base laissée en WAL serait sinon lue sans ses dernières pages | à relire |
| `sqliteCode` | (a) exporté de `presenceConvert.ts` ; (b) recopié | (a) | Une seule lecture du code de SQLite (deux formes : `errcode`, « Error code N ») ; un fichier de plus que prévu (10 en tout) | à relire |
| Déplacement de l'adaptateur node | (a) copie puis effacement ; (b) `renameSync` | (a) | `renameSync` n'est pas dans `src/node.d.ts` (non modifié) ; la copie puis l'effacement imite le repli non atomique d'Android 7 | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Reprise des données de l'ancienne version, étapes reprises après une interruption, ancienne base effacée seulement après la vérification et le témoin (110a). »
- Architecture : `src/data/legacy/presenceUpgrade.ts` (étapes de la reprise décidées par les fichiers présents, issue rendue à l'appelant), `presenceUpgradeFiles.ts` (interface de fichiers injectée, noms, copie de secours, témoin) ; `readPresence` a la cause `too_large`.
- **110b** : l'adaptateur expo implémente `LegacyFiles` (`exists`, `size`, `read`, `write`, `copy`, `move` sans écrasement, `remove` sans erreur si absent, `freeSpace`), chemins absolus ; `openDb` ouvre tel quel (`openExpoCopy`) ; `dir` sans `/` final. `upgradePresence` ne lève pas : `none` → ouvrir `kila.db` ; `kept`, `failed` → états du 111b ; `done`, `empty`, `resumed` → ouvrir `kila.db`. Disque plein d'une copie expo : à reconnaître dans l'adaptateur (code `ENOSPC` ou équivalent), sinon cause `invalid`.
- **111b** : `resumed` n'a pas de comptes (issue perdue si l'appli est tuée avant le message) ; un échec après le témoin (kila.db abîmée, témoin au contenu inconnu) se répète à chaque lancement sans rien effacer : « Commencer sans les anciennes données » doit aussi effacer le témoin. Avec `kila.db` présente et sans témoin, `upgradePresence` rend `kept` même pour `presence-illisible.db` : « Reprendre les anciennes données » doit traiter `kila.db` avant de l'appeler.
- **111** : effacement de la copie de secours (règle d'ADR-010 point 8) ; les annexes de `presence-secours.db` sont à effacer avec elle.

## Résultats

- Tests ajoutés : `presenceUpgrade.test.ts` (17 : reprise complète, journal sans nom, sans ancienne base, `kila.db` sans témoin intacte, `-journal` rejoué dans la copie de travail seulement, base vide, 0 octet, étrangère, plus de 50 Mo, texte de plus de 64 Kio, place libre, SQLITE_FULL sous ses deux formes, `NOT_EMPTY_TARGET`, `presence-illisible.db`, MMKV absent ou trop gros) ; `presenceUpgradeResume.test.ts` (23 : arrêt brutal et échec à chaque étape de 2 à 6, déplacement partiel, arrêt à l'ouverture de `kila-import.db`, témoin orphelin ou inconnu, `kila.db` abîmée après le témoin) ; `presenceReadLimits.test.ts` (`too_large`). Vus en échec avant le code.
- `./scripts/test.sh` vert.
- **Non vérifié** : adaptateur expo et `File.move` réel (110b) ; rejeu d'un `-journal` par expo-sqlite (seulement node:sqlite) ; `freeSpace` réel ; un vrai arrêt du processus (simulé par une promesse jamais tenue) ; une vraie base 1.1.3 (113).
