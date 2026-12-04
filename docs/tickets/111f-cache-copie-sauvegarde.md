# 111f — Cache laissé par l'ancienne version

Statut : fait (#289) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111e · Lot : J6-6c · Fichiers touchés (estimation) : `src/data/legacy/expoLegacyFiles.ts` (ou un adaptateur voisin) et son test, `src/hooks/cacheCopies.ts` et son test, `src/config/legal/privacy.ts`, `src/config/legal/legalReprise.test.ts`, `docs/adr/ADR-010-reprise-presence.md` (motifs), cette fiche — 10 fichiers au plus

Exigences : EX-44, ABS-05, ABS-08 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6). Redécoupé le 2026-12-04 à la séance du lot J6-6c : la copie de secours après une sauvegarde va au 111k, après une restauration au 111l.

## But

Les fichiers laissés par la 1.1.3 à la racine du cache (`.jvpresence`, `.csv`, `.pdf` de l'ancienne version) sont effacés au démarrage et après Tout effacer.

## Critères d'acceptation

- **Décision du porteur (J6-6c) : motifs exacts** tirés du code de la 1.1.3 (commit `33e19ac`, lecture seule, clone local `/home/dim/Documents/clone_repo/jitavision-presence-app` ; seuls des noms sont relevés, aucun code n'est recopié, le dépôt est « tous droits réservés »), écrits dans l'ADR-010 avec leur source ; vérifiés au 113 sur une vraie 1.1.3 dans l'émulateur.
- Racine du cache seulement, sans descendre dans les sous-dossiers ; des fichiers seulement, jamais un dossier ni un lien ; leurres intacts (SHA-256) ; les sous-dossiers de Ki&La (`sauvegardes/`, `exports/`, `Print/`, `DocumentPicker/`, `restauration/`) jamais touchés.
- Au démarrage dans le nettoyage existant (verrou `cleanup`), et après Tout effacer (verrou `erase`) ; un échec n'empêche pas les autres effacements ; erreurs sans chemin, codes seuls au journal.
- **Décision du porteur (J6-6c) : politique de confidentialité (ABS-08).** La phrase des copies temporaires (`privacy.ts`, vers la ligne 64) reçoit « y compris celles laissées par l'ancienne version » ; texte exact vérifié par `legalReprise.test.ts` ; texte posé au porteur avant fusion.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111f | Source des motifs du cache de la 1.1.3 | (a) dépôt 1.1.3 au commit `33e19ac`, lecture seule ; (b) noms donnés par le porteur ; (c) motifs larges | (a) : motifs dans l'ADR-010, point 12, vérifiés au 113 | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Politique de confidentialité, copies temporaires | (a) ajouter « y compris celles laissées par l'ancienne version » ; (b) inchangée | (a) : phrase validée ; texte exact vérifié par `legalReprise.test.ts`, page `site/privacy-policy/` régénérée | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Politique de confidentialité, section « Effacer » | (a) ajouter « copies laissées dans le cache » aux fichiers de l'ancienne version ; (b) inchangée | (a) : texte exact vérifié par `legalReprise.test.ts` | Tout effacer efface aussi ces copies | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Motif de la 1.0.0 | (a) ajouter `presences-AAAAMMJJ.csv` ; (b) 1.1.3 seule | (a) : format relevé à l'étiquette `v1.0.0` (commit `98e73a2`), noté dans l'ADR-010 | La 1.0.0 écrit son CSV à la racine du cache sous ce nom | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Lien vers un fichier, nommé comme un motif (Q1) | (a) accepter : seul le lien est effacé, jamais sa cible ; (b) module natif ou dépendance ; (c) ne rien effacer avant le 113 | (a) : écrit dans l'ADR-010 avec le cas d'une entrée remplacée par un dossier avant l'effacement | expo-file-system 58 ne distingue pas un lien d'un fichier ; cache privé, effacement sous verrou | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Annexes de SQLite des deux noms `.jvpresence` | (a) `-journal`, `-wal`, `-shm` acceptés après le nom exact ; (b) le nom seul | (a) | La 1.1.3 ouvre ces copies par SQLite dans le cache ; un arrêt brutal peut laisser un journal ; le nom de base reste exact | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111f | Partie « - groupe » du CSV et de la feuille PDF | (a) facultative, sans les caractères que la 1.1.3 remplace, caractères de contrôle acceptés ; (b) facultative, caractères de contrôle refusés ; (c) obligatoire | (a) | Changée après contradiction : la 1.1.3 ne ramène que les blancs, elle garde les autres caractères de contrôle (test avec U+001A) ; elle omet la partie si le nom du groupe est vide | à relire |
| 2026-12-04 | 111f | Forme Unicode des noms (« é » composé ou décomposé) | (a) nom ramené en NFC avant la comparaison ; (b) comparaison brute | (a) | Un système de fichiers peut rendre la forme décomposée ; à vérifier au 113 | à relire |
| 2026-12-04 | 111f | Journal quand rien n'est à effacer | (a) aucun code, `LEGACY_CACHE_CLEARED` seulement si un fichier a été effacé ; (b) un code à chaque démarrage | (a) | Pas de bruit à chaque démarrage ; l'échec garde son code | à relire |
| 2026-12-04 | 111f | Racine du cache absente ou illisible | (a) `Directory.exists` testé avant la liste ; faux : échec, `LEGACY_CACHE_CLEAR_FAILED` puis le code de l'appelant ; (b) liste vide prise pour un cache vide | (a) | Revue de sécurité : le module rend une liste vide sans erreur (`listFiles() ?: emptyList()`) ; l'imitation des tests fait de même | à relire |
| 2026-12-04 | 111f | Point d'appel | (a) sixième tâche de `clearCacheCopies`, déjà appelée au démarrage (verrou `cleanup`) et après Tout effacer (verrou `erase`) ; (b) deux appels séparés | (a) | Mêmes verrous, même règle « un échec n'empêche pas les autres » ; un échec écrit aussi `STARTUP_CLEANUP_FAILED` ou `ERASE_COPIES_FAILED` | à relire |
| 2026-12-04 | 111f | Où vivent la liste blanche et l'accès au cache | (a) motifs et tri dans `legacyCache.ts` (sans module natif), liste et effacement de la racine dans `expoLegacyFiles.ts` ; (b) un nouvel adaptateur autorisé à importer expo-file-system | (a) | Aucun contrôle statique changé : `expoLegacyFiles.ts` est déjà le seul fichier de `legacy/` autorisé ; `expoLegacyErase.ts` et `startupUpgrade.ts` (111k, 111l) non touchés | à relire |
| 2026-12-04 | 111f | Nombre de fichiers (12 au lieu de 10) | (a) garder le ticket entier ; (b) découper | (a) | Trois fichiers hors estimation : l'imitation partagée `src/__fixtures__/expoModules.ts` (liste et nom des entrées), `src/node.d.ts` (types des liens et dossiers des tests) et la page `site/privacy-policy/` régénérée | décidée par le porteur le 2026-12-04 |

## Questions pour le porteur

Aucune : Q1 (lien vers un fichier) a reçu sa réponse le 2026-12-04 (voir « Décisions »).

## À reporter

- **CHANGELOG** : « Cache : les fichiers laissés par l'ancienne version à la racine du cache (sauvegardes `.jvpresence`, exports CSV et PDF) sont effacés au démarrage et par Tout effacer ; la politique de confidentialité le dit (111f). »
- **ARCHITECTURE** : « `src/data/legacy/legacyCache.ts` : motifs exacts des fichiers de l'ancienne version (1.1.3, 1.0.0) à la racine du cache et leur effacement ; la racine n'est listée et effacée que par `expoClearLegacyCache` (`expoLegacyFiles.ts`), appelé par `clearCacheCopies` (démarrage, Tout effacer). »
- **113** : vérifier sur une vraie 1.1.3 dans l'émulateur les noms réels à la racine du cache (forme Unicode comprise), l'absence d'autre fichier de l'ancienne version à cette racine, et `LEGACY_CACHE_CLEARED` au premier démarrage de la 2.0.0.

## Résultats

- Motifs relevés dans le dépôt de l'ancienne version (lecture seule, aucun code recopié). Dans la 1.1.3 (`33e19ac`) : `src/data/sauvegarde.ts`, `src/app/donnees/export.tsx`, `src/hooks/useRapport.ts`, `src/domain/export.ts`, `src/domain/formats.ts`, `src/config/libelles.ts`. Dans la 1.0.0 (`v1.0.0`, `98e73a2`) : `src/app/donnees/export.tsx`, `src/domain/export.ts`, `src/data/sauvegarde.ts`. L'ancienne version n'écrit dans le cache qu'à sa racine, plus `Print/` (expo-print) et `DocumentPicker/` (sélecteur), déjà vidés par Ki&La.
- Tests : `src/data/legacy/legacyCache.test.ts` (motifs exacts de la 1.1.3 et de la 1.0.0, noms sans groupe, U+001A dans un groupe, leurres avec `?` ou `:` ; forme NFD ; ancrage ; leurres et sous-dossiers de Ki&La intacts par SHA-256 ; dossier, lien vers un dossier, lien vers un fichier (le lien disparaît, la cible reste), lien cassé ; échec partiel ; racine absente ; journal et erreurs sans chemin) ; `src/hooks/useStartupCleanup.test.tsx` (appel au démarrage, échec qui n'arrête pas les autres) ; `src/config/legal/legalReprise.test.ts` (deux phrases exactes).
- Mutants tués (essai manuel, chacun fait échouer `legacyCache.test.ts`) : racine non testée ; `entry.exists` retiré ; dossier accepté ; caractères de contrôle refusés dans le groupe ; `?` et `:` acceptés ; groupe obligatoire ; motif de la 1.0.0 retiré ; NFC retiré ; annexes retirées.
- Non vérifié : comportement réel sur Android (émulateur non lancé) ; noms réels d'une 1.1.3 installée (113).

## Reports du lot J6-6 (intégration du 2026-12-04)

- « Repartir de zéro » dans le cas `kept` laisse `presence-secours.db` comme seule trace des données reprises : la protéger de l'effacement automatique.

## Reports du lot J6-6b (intégration du 2026-12-04)

- Décision du porteur : la copie de secours est effacée par le 111f après **toutes** les restaurations, y compris depuis « Reprise impossible » ; le 111c ne l'efface pas.
- Point d'accroche pour la restauration depuis « Reprise impossible » : la fin de `restoreOverLegacy` (`src/hooks/upgradeChoices.ts`), après la publication de la base.
- Revue du 111c : si `presence.db` est absente après une telle restauration (étape 6 de la reprise interrompue), la copie de secours est la dernière copie de l'ancienne base : la mettre de côté au lieu de l'effacer, ou poser la question au porteur.
- Effaceur à réutiliser : `eraseSafetyCopy(files, dir, settingsPath, { keepSettings: 'whileLegacyBase' })` de `src/data/legacy/legacyErase.ts` (111e) ; il ne fait rien tant que le témoin existe et garde `jvp.preferences` tant que `presence.db` ou `presence-illisible.db` existe.

## Reports du lot J6-6c (séance du 2026-12-04)

- Les reports du J6-6 et du J6-6b sur la copie de secours ci-dessus vont aux 111k (sauvegarde, démarrage, `eraseSafetyCopyLocked`) et 111l (restaurations, dernière copie mise de côté, cas `kept` refusé).
