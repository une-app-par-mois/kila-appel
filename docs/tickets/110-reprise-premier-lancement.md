# 110 — Reprise au premier lancement : copie de secours, conversion, renommage, reprise après interruption

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (ouverture de la base au démarrage, effacement de l'ancienne base, données de mineurs) · Trivial : non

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
