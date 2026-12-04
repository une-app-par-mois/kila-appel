# 111c — Restaurer une sauvegarde depuis « Reprise impossible »

Statut : en cours (corrections de la revue de sécurité et du contradicteur faites, en attente de la relecture du porteur) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b · Lot : J6-6b · Fichiers touchés (estimation) : `src/hooks/upgradeChoices.ts` (ou voisin), `src/ui/LegacyUpgrade.tsx`, écran de restauration, tests — 10 fichiers au plus

Exigences : EX-22, EX-20, EX-45, ABS-05 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Le bouton « Restaurer une sauvegarde » de l'écran « Reprise impossible » : sauvegarde Ki&La ou `.jvpresence`, l'ancienne base est mise de côté (`presence-illisible.db`, comme « Commencer sans »).

## Critères d'acceptation

- Restauration par la chaîne existante (EX-20, 116), sous le verrou commun, sans connexion ouverte avant.
- Décision du porteur : si une `kila.db` lisible existe déjà, la carte dit « remplacées » et le bouton est « Remplacer mes données » en couleur Marge ; sinon le texte de la maquette.
- Ancienne base mise de côté intacte (SHA-256), jamais effacée ici.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111c | Découpage du 111c | (a) 111c données et 111j écran ; (b) entier | (a) : le 111c garde la séquence sous le verrou, les choix sortis de `useDatabase.ts`, les tests et la fiche (10 fichiers au plus) ; `useRecovery`, `LegacyUpgrade`, `RestoreSummary`, libellés et layout vont au 111j | `restoreOverLegacy` est l'action que le 111j branchera, testée au niveau du hook : ce n'est pas du code mort | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111c | Copie de secours après la restauration | (a) effacée par le 111c ; (b) par le 111f, pour toutes les restaurations | (b) : critère retiré de la fiche | Une seule règle d'effacement, au 111f | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111c | « `kila.db` lisible » | (a) présence du fichier ; (b) ouverture d'essai | (a) : jamais ouverte tant que le témoin existe ; l'action rend `replaces` à l'écran | ADR-010 point 4 | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111c | Échec après la confirmation | — | Transaction annulée ; base vide créée fermée puis effacée ; une `kila.db` qui existait reste intacte ; issue `failed` (« Rien n'a été modifié ») | « Réessayer » relance une vraie reprise | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111c | Comment sortir les choix de `useDatabase.ts` sans cycle d'import | (a) fabrique `upgradeChoices(control)`, à qui `useDatabase.ts` confie son état et qu'il réexporte ; (b) `upgradeChoices.ts` importe `useDatabase.ts`, qui le réexporte (cycle) ; (c) importeurs changés | (a) | Aucun cycle ; `_layout.tsx` et les tests existants gardent leurs imports (10 fichiers au plus) | à relire |
| 2026-12-04 | 111c | Mise de côté de `presence.db` après la restauration | (a) rappeler `setAsideLegacy`, dont les effacements ne trouvent plus rien ; (b) exporter `setAside` | (a) | Seul le bloc d'effacement de `legacySetAside.ts` change (coordination avec le 111e) ; même issue `done`, `kept` ou erreur que « Commencer sans » | à relire |
| 2026-12-04 | 111c | Présence de `kila.db` illisible (erreur de lecture) | (a) avant la confirmation, annoncée « remplacées » ; dans la séquence, comptée présente (jamais effacée) ; (b) comptée absente | (a) | Par prudence : ni annonce trompeuse, ni effacement d'un fichier qui existe peut-être | à relire |
| 2026-12-04 | 111c | Autre choix pendant la vérification du fichier | (a) action refusée (`ignored`) hors de « Reprise impossible » au repos, garde revue à la confirmation : échec sans rien toucher ; (b) vérifiée au début seulement | (a) | « Commencer sans » ou « Réessayer » peut avoir abouti pendant le sélecteur | à relire |
| 2026-12-04 | 111c | Choix pendant la séquence | (a) état `pending` de « Reprise impossible » de la confirmation à la publication : « Réessayer » et « Commencer sans » sans effet ; (b) verrou commun seul | (a) | Même garde que « Commencer sans » | à relire |
| 2026-12-04 | 111c | Étape `done` de la restauration (écran) | (a) `{ kind: 'show', state: { step: 'done', … } }`, base publiée après le verrou rendu ; (b) `idle` comme la récupération | (a) | État `done` déjà prévu par `restoreFlow.ts` (l'écran part vers l'accueil) | à relire |
| 2026-12-04 | 111c | Réglages d'un `.jvpresence` quand `jvp.preferences` existe sans toutes les clés | (a) défauts de l'ancienne version pour les clés absentes, comme la reprise (`presenceSettings`) ; (b) défauts de Ki&La | (a) ; d'abord fichier absent, trop gros ou illisible : défauts de Ki&La. Ensuite, lecture de `readSettings` de la reprise : fichier absent, défauts de l'ancienne version (`presenceSettings(new Map())`) ; trop gros ou illisible, `presenceSettings(null)` ; seul un dossier des bases inconnu donne les défauts de Ki&La | Même lecture que la reprise du démarrage ; le repli sur les défauts de Ki&La n'était pas une décision du porteur (contradicteur) | changée après contradiction |
| 2026-12-04 | 111c | Recopie sans `kila.db` et arrêt brutal (constat 1 de la revue de sécurité) | (a) recopie dans `kila-import.db`, puis fermeture, renommage en `kila.db` sans écrasement et ouverture normale ; (b) recopie directe dans une `kila.db` créée | (a) ; `kila.db` existante : remplie en place, comme avant. Renommage en échec : import effacé, échec sans perte ; `kila.db` renommée qui ne s'ouvre pas : effacée, échec | Un arrêt brutal pendant la recopie ne laisse qu'un import, effacé par la reprise suivante (`removeLeftovers`, sans témoin) : vraie reprise et non `kept`, la décision « tout annuler, base vide effacée » tient | à relire |
| 2026-12-04 | 111c | Codes de journal | — | `LEGACY_RESTORE_FAILED_BEFORE_MARKER`, `_OPEN_FAILED`, `_FILL_FAILED`, `_RENAME_FAILED`, `_DROP_FAILED`, `_THREW`, `_ASIDE_DONE`, `_ASIDE_NONE`, `_ASIDE_KEPT`, `_ASIDE_FAILED`, `_ASIDE_FAILED_BEFORE_MARKER`, `_DONE` ; aucun chemin ni nom | ABS-04 | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- **CHANGELOG** : « Reprise : restaurer une sauvegarde (Ki&La ou ancienne version) depuis « Reprise impossible », partie données : effacement avant le témoin, restauration en une transaction (par `kila-import.db` quand `kila.db` manque), ancienne base mise de côté intacte (111c ; l'écran viendra au 111j). »
- **ARCHITECTURE** : « `src/hooks/upgradeChoices.ts` : choix de « Reprise impossible » (« Réessayer », « Commencer sans », « Restaurer une sauvegarde »), fabrique à qui `useDatabase.ts` confie son état et qu'il réexporte ; `src/data/legacy/expoLegacyRestore.ts` : adaptateurs expo de la restauration (effacement avant le témoin, présence de `kila.db`, mise de côté, réglages de `jvp.preferences`) ; séquence sous le verrou de la reprise dans `startupUpgrade.ts` (`restoreOverLegacyLocked`). »
- **DECISIONS** : les lignes du tableau « Décisions » ci-dessus.
- **Pour le 111j** (écran) : brancher `restoreOverLegacy(deps, ui)` (exporté par `useDatabase.ts`) sur « Restaurer une sauvegarde » de `LegacyUpgrade`.
  - `ui.show` reçoit `LegacyRestoreState` : `replaces` (confirmation et recopie) choisit « remplacées » et « Remplacer mes données » en Marge, sinon le texte et le bouton « Restaurer » de la maquette.
  - `ui.decide` : Annuler, le retour Android ou l'écran démonté rendent faux (comme `useRecovery`).
  - Issues : `declined` et `cancelled` reviennent à l'écran sans message ; `rejected` montre le refus de Restauration ; `failed` la carte « La restauration n'a pas abouti » / « Rien n'a été modifié » ; `done` : rien à afficher, la base publiée mène à l'accueil ; `ignored` : rien.
  - Boutons désactivés par `useFileLock()` (`restore`) et par `pending` ; retour Android bloqué pendant `restoring`.
  - `retryUpgrade` et `startWithoutLegacy` ne regardent pas `fileLock` : l'écran doit désactiver « Réessayer » et « Commencer sans » pendant le sélecteur et la vérification (la garde de l'action rend alors un échec sans rien toucher, mais le choix de l'encadrant serait perdu).
- **Pour le 111f** :
  - après une restauration réussie depuis « Reprise impossible », effacer la copie de secours (et `jvp.preferences` selon sa règle) ; le point d'accroche est la fin de `restoreOverLegacy`, après la publication ;
  - si `presence.db` est absente après une telle restauration (étape 6 de la reprise interrompue), la copie de secours est la dernière copie de l'ancienne base : la mettre de côté au lieu de l'effacer, ou poser la question au porteur.
- **Pour la clôture du lot** (à dire au porteur) : un `.jvpresence` restauré par-dessus une `kila.db` existante prend ses 4 réglages dans `jvp.preferences`, pas dans les réglages actuels de Ki&La (`kila.db` n'est pas lue tant que le témoin peut exister).

## Résultats

- Fichiers (10) : `src/data/legacy/legacySetAside.ts` (bloc d'effacement extrait en `clearUpgradeFiles`), `src/data/legacy/expoLegacyFiles.ts` (export de `expoFolder`), `src/data/legacy/expoLegacyRestore.ts` et son test, `src/hooks/startupUpgrade.ts` (`restoreOverLegacyLocked`), `src/hooks/upgradeChoices.ts`, `src/hooks/useDatabase.ts` (284 lignes), `src/hooks/upgradeChoicesRestore.test.tsx`, `src/hooks/upgradeChoicesGuards.test.tsx`, cette fiche.
- Tests : 12 sur les adaptateurs ; 9 sur la séquence (SHA-256 de `presence-illisible.db`, ouverture espionnée après l'effacement du témoin, Annuler et fichier refusé sans rien toucher, échecs de l'effacement, de l'ouverture de l'import, de la recopie, du renommage de l'import et de l'ouverture de `kila.db`, base fermée avant son effacement, `kila.db` existante intacte, arrêt brutal avant le renommage suivi d'une vraie reprise) ; 11 sur les gardes (double appel, hors de « Reprise impossible », nettoyage du démarrage attendu, verrou de la reprise, `ready` après le verrou rendu, « Commencer sans » pendant la confirmation, choix pendant la séquence, dossier perdu en cours de route, `replaces`, mise de côté en échec). Journal sans chemin ni nom vérifié à chaque test. `./scripts/test.sh` vert.
- Mutants de la revue tués : M4, M5, M6, M7, M8, M11, M13.
- Non vérifié : sur un appareil (aucun écran avant le 111j) ; `.jvpresence` restauré par l'action elle-même (la chaîne du 116 est testée à part) ; réglages lus dans un vrai `jvp.preferences` (chemin à confirmer au 113) ; renommage de l'import sur Android 7 (repli copie puis effacement).
