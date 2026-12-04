# 110 — Reprise au premier lancement : copie de secours, conversion, renommage, reprise après interruption

Statut : découpé en 110a et 110b (décision du porteur du 2026-12-04) ; reste la spécification détaillée · Jalon : 6 · Zone sensible : **oui** (ouverture de la base au démarrage, effacement de l'ancienne base, données de mineurs) · Trivial : non

Dépend de : 109 · Lot : J6-5 · Fichiers touchés : `src/data/legacy/presenceUpgrade.ts`, `src/data/legacy/presenceUpgrade.test.ts`, `src/data/legacy/presenceUpgradeResume.test.ts`, `src/data/legacy/expoLegacyFiles.ts` (adaptateur des fichiers), `src/data/legacy/expoLegacyFiles.test.ts`, `src/hooks/useDatabase.ts`, `src/hooks/useDatabaseLegacy.test.tsx`, cette fiche — 8 fichiers.

Exigences : EX-44, EX-22 ; ABS-05 ; SEC-11 ; réponses du porteur du 2026-12-04 Q2 (a), Q3 (a), **Q4 (a)** (`presence.db` supprimée après vérification ; copie de secours gardée jusqu'à la première sauvegarde dans kila).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 2, § 5, § 7).

## But et contexte

Au premier lancement de la 2.0.0, `presence.db` est dans le même dossier `SQLite/` que `kila.db`. **Piège** : si `kila.db` vide est créée avant la détection, les données sont ignorées en silence. La reprise doit donc passer **avant** `openAppDatabase`, ne jamais écrire `presence.db` avant la dernière étape, et pouvoir être interrompue (appli fermée, batterie) à n'importe quel moment sans état mêlé.

## À lire

- `docs/adr/ADR-010` (105) ; analyse § 2 (piège), § 7.1 (risques)
- `src/hooks/useDatabase.ts`, `src/data/open.ts`, `src/data/expoDb.ts` (`openExpoCopy`, `checkSystemPath`, suppression), `src/data/backupCheck.ts`
- 108, 108b, 109

## Ce qui change

Étapes, chacune décidée par les fichiers présents (dossier `SQLite/` de l'appli) :

1. **Détection**, avant toute ouverture de `kila.db` : `presence.db` présent et `kila.db` absent → reprise. Rien d'autre ne crée `kila.db` avant la fin.
2. **Copie de secours brute** : `presence.db` et ses fichiers annexes présents (`-journal`, `-wal`, `-shm`) copiés octet pour octet en `presence-secours.db` (et annexes au même nom), par un fichier temporaire puis un renommage ; **jamais écrasée** si elle existe déjà. `presence.db` n'est jamais ouvert par SQLite (un journal résiduel serait rejoué dans le fichier lui-même).
3. **Copie de travail** `presence-lecture.db` (depuis la copie de secours), lue par le 108 ; le fichier MMKV `jvp.preferences` lu par le 108b.
4. **Conversion** (109) dans `kila-import.db`, neuve ; un `kila-import.db` resté d'un essai précédent est supprimé et refait.
5. **Vérification** (109), puis **renommage** de `kila-import.db` en `kila.db`.
6. **Fin (Q4 a)** : `presence.db` et ses annexes supprimés, copie de travail supprimée ; la copie de secours reste (effacée au 111 à la première sauvegarde).

Reprise après interruption : `kila.db` présent et `presence.db` présent → la seule cause possible est un arrêt entre 5 et 6 : `kila.db` est ouvert et vérifié (`quick_check`), puis l'étape 6 est rejouée. (Le cas « ancienne base illisible, l'utilisateur a choisi de commencer sans elle » ne laisse pas `presence.db` sous ce nom : voir 111b.)

Refus (base illisible, version, schéma, valeur refusée, vérification en échec, disque plein) : rien n'est effacé ni modifié ; `kila-import.db` et la copie de travail sont supprimées ; `useDatabase` passe à un état d'échec de la reprise, affiché au 111b (EX-22). `useDatabase` expose aussi l'issue de la reprise (comptes, corrections) pour le message du 111b.

## Critères d'acceptation

- [ ] **Ordre** : test qui échoue si `kila.db` est créée avant la détection.
- [ ] **Un échec injecté à chacune des étapes 2 à 6, puis une relance** : résultat identique à une passe sans échec (mêmes lignes dans `kila.db`).
- [ ] `presence.db` identique octet pour octet (SHA-256) à l'original jusqu'à l'étape 6, dans tous les essais d'échec.
- [ ] Copie de secours jamais écrasée ; disque plein simulé à la copie → refus, rien de modifié.
- [ ] Fichier `-journal` résiduel : copié avec la copie de secours, rejoué seulement dans la copie de travail ; `presence.db` intact.
- [ ] Base `presence` illisible ou en version 9 : état d'échec, `presence.db` intact, aucune `kila.db` créée.
- [ ] Aucun nom ni valeur dans les journaux (ABS-04).

## Tests attendus (test d'abord)

- `presenceUpgrade.test.ts` et `presenceUpgradeResume.test.ts` sur `node:sqlite` et un système de fichiers en dossier temporaire (adaptateur injecté), vus en échec d'abord ; `useDatabaseLegacy.test.tsx` pour l'ordre au démarrage. **Bases `presence` fictives** (108), jamais une vraie.
- `expoLegacyFiles.test.ts` : chemins, refus d'un chemin hors du dossier de l'appli (`checkSystemPath`).
- Sur l'émulateur : au 113 (mise à jour réelle, arrêt forcé pendant la reprise).

## Hors périmètre

- Messages et écrans (111b). Relances héritées, cache, effacement de la copie de secours (111). Tout effacer (111b). Restauration `.jvpresence` (116).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-5.
- Atomicité du renommage par `File.move` d'expo-file-system 58 sur Android et iOS (même dossier) : à vérifier au plan dans le code de la bibliothèque ; si elle n'est pas garantie, arrêt et question.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Copie de secours (analyse : `VACUUM INTO`) | (a) copie brute des octets, fichiers annexes compris ; (b) `VACUUM INTO` depuis `presence.db` | (a), prévue au découpage | `VACUUM INTO` ouvre `presence.db` : un journal résiduel y serait rejoué, le fichier d'origine changerait avant la vérification | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Reprise des données de l'ancienne version au premier lancement, sans jamais toucher à l'ancienne base avant la vérification (110). »
- Architecture : `src/data/legacy/presenceUpgrade.ts` (étapes, reprise par les fichiers présents), `expoLegacyFiles.ts` ; `useDatabase` lance la reprise avant `openAppDatabase`.

## Actions du porteur hors du dépôt

- Valider le plan.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Règle d'effacement de la copie de secours et de `jvp.preferences` (décision du porteur du 2026-12-04, ABS-05 entière, ADR-010 point 8) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Remplace « à la première sauvegarde » partout dans cette fiche. (l. 7 et l. 30).

## Reports du lot J6-3 (intégration du 2026-12-04)

- **État de la reprise** (105b, 106) : ne jamais déduire que la reprise est faite de la seule présence de `kila.db`. Elle existe aussi après « Commencer sans les anciennes données », après une restauration depuis l'écran « reprise impossible », ou après un APK installé par-dessus `presence` entre le 106 et le 110 (`kila.db` vide). Une `kila.db` vide entraînerait sinon l'effacement de `presence.db`. L'état se lit sur les fichiers de l'ancienne version (ADR-010 point 4).
- **Copie de travail** (108) : elle emporte le `-journal` de l'original, renommé comme elle. `openExpoCopy` crée le fichier s'il manque : vérifier que la copie existe avant de l'ouvrir. Le rejeu d'un journal resté là avec `query_only = ON` n'a pas été vérifié.
- **Garde du chemin** (108) : `readPresence` ne refuse que le nom `presence.db` (casse, `/`, `?` et `#` de fin compris). La vraie liste blanche du dossier des copies est à faire ici.
- **expo-sqlite** (108) : `PRAGMA query_only`, `trusted_schema`, `ignore_check_constraints`, `page_count` et `page_size` n'ont été essayés que sous `node:sqlite`. À vérifier avec le SQLite embarqué.
- **Réglages** (108b) : seul le résultat de `presenceSettings` transite ; le lecteur est appelé avec `PRESENCE_SETTING_KEYS`, et la `Map` du lecteur n'est ni gardée, ni journalisée, ni écrite.
- **Texte trop long** (105b, 108) : un seul texte de plus de 64 Kio, ou une base de plus de 50 Mo, empêche toute reprise (rien n'est tronqué). Il ne reste alors que « Restaurer une sauvegarde » ou « Commencer sans les anciennes données ».
- **Libellés** (105b, maquette validée le 2026-12-04) : les écrans `reprise-en-cours`, `reprise-reussie`, `reprise-impossible`, `reprendre-anciennes` et la ligne de `parametres` sont repris mot pour mot.
- **Après « Reprendre les anciennes données »** (105b, Q1 du porteur) : l'ancienne base mise de côté devient la copie de secours (règle d'ADR-010 point 8), et la ligne disparaît de Paramètres.
- **« Dernière séance »** (105b) : la ligne de la sauvegarde de l'ancienne version est lue dans les données converties (aussi pour le 116).

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Découpage** (porteur) : 110a (étapes 1 à 6, témoin, nouvel essai après interruption, cause `too_large`), 110b (adaptateur expo, liste blanche, démarrage). Voir leurs fiches.
- **109** : `convertPresence(target, rows, settings, { today })` exige une base migrée (`LATEST_VERSION`) et vide, sinon `NOT_EMPTY_TARGET` (erreur de l’appelant). Toute erreur qui n’est ni un refus ni une contrainte remonte : le 110 reconnaît le disque plein (SQLITE_FULL, code 13 : `errcode` de node:sqlite, « Error code 13 » d’expo-sqlite) pour la variante « place manquante ». `PRAGMA foreign_keys = ON` reste sur la connexion. Une base sans saison active est acceptée.
- **Témoin et renommage** : décisions du porteur, voir la fiche 110a.
