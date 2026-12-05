# 112 — Jeux de bases `presence` fictives et aller-retour complet

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (données de test de la reprise, sauvegarde, Tout effacer, restauration) · Trivial : non

Dépend de : 111 à 111g · Lot : J6-7 · Fichiers touchés : `src/data/legacy/fixtures/presenceSmall.ts`, `src/data/legacy/fixtures/presenceEdgeCases.ts`, `src/data/legacy/fixtures/presenceVolume.ts`, `src/data/legacy/fixtures/presenceUnreadable.ts`, `src/data/legacy/presenceRoundTrip.test.ts`, `src/data/legacy/presenceStats.test.ts`, `src/data/legacy/presenceVolume.test.ts`, cette fiche — 8 fichiers.

Exigences : EX-44, EX-20, EX-23 ; RM-01, RM-02 ; NF-08 ; critère du cadrage « sauvegarde → effacement → restauration identique ». Données **fictives** seulement.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5).

## But et contexte

Prouver, sur des jeux variés et **fictifs**, que la reprise ne perd rien de ce qui est gardé, que les statistiques ne bougent pas, et que la base reprise suit tout le cycle de kila.

## À lire

- 108 (`presenceFixture.ts`), 109, 110, 111, 111b
- `src/__fixtures__/` (jeux fictifs existants, tickets 043c et suivants), tests NF-08 existants (`*Volume.test.ts`)

## Ce qui change

Jeux, construits par code sur `presenceFixture.ts` (aucun fichier binaire commis) :

- **vide** (version 8, aucune ligne) ;
- **petit club** (une saison, 3 groupes, 20 membres, créneaux récurrents, séances de chaque état, présences de chaque statut, contacts d'urgence) ;
- **cas limites** : séance sans groupe, créneau supprimé (`creneau_id` NULL), créneau ponctuel sur plusieurs dates, membre et groupe archivés, alerte traitée, contact « À préciser », valeurs hors SEC-06 et RM-04 corrigeables, inscription terminée avant son début, nom de 101 caractères (refus) ;
- **volume** : 3 saisons, 300 membres, une saison complète de séances (NF-08) ;
- **illisibles** : octets aléatoires, fichier tronqué, version 9.

Aller-retour (`presenceRoundTrip.test.ts`) : reprise (110) → export de sauvegarde kila → Tout effacer (111b) → restauration → mêmes lignes qu'après la reprise.

## Critères d'acceptation

- [ ] Chaque jeu valide passe la reprise ; chaque jeu illisible donne l'état d'échec, ancienne base intacte.
- [ ] Taux de présence par membre et par groupe identiques avant (calculés sur le jeu `presence`) et après (RM-01), sur le petit club et le volume.
- [ ] Aller-retour : mêmes lignes, table par table.
- [ ] Volume : durée de la reprise mesurée et notée ; seuil fixé selon NF-08 (seuil plus large en CI, comme au 068, décision du porteur du 2026-12-02).
- [ ] Aucune donnée réelle : noms visiblement inventés, aucune base venue d'un appareil.

## Tests attendus (test d'abord)

- Les trois fichiers de test, vus en échec d'abord sur les jeux avant le branchement complet. `./scripts/test.sh` vert.

## Hors périmètre

- Mise à jour réelle d'un APK (113).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-7.
- Seuil NF-08 de la reprise : décision automatique d'après la mesure, à relire.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| 2026-12-05 · Où placer les jeux ? | `src/data/legacy/fixtures/` (fiche) ; `src/__fixtures__/` (CONVENTIONS) | `src/__fixtures__/presenceSmall.ts`, `presenceEdgeCases.ts`, `presenceVolume.ts` | CONVENTIONS : données fictives dans `src/__fixtures__/` ; les jeux du 108 y sont déjà | à relire |
| 2026-12-05 · Fichier `presenceUnreadable.ts` ? | le créer ; réutiliser les aides du 108 | pas de fichier : `writeRandomBytes`, `truncateFile` sur `largePresence`, `buildPresenceDb({ version: 9 })` | les aides existent déjà ; un fichier de plus pour rien | à relire |
| 2026-12-05 · Volume du jeu | 300 membres (fiche) ; 500 membres et 3 saisons (NF-08) | 500 membres, 3 saisons, 10 groupes par saison, 40 séances par groupe et par saison (1 200 séances, 55 400 présences) | le PRD (NF-08) fait foi sur la fiche ; même forme que `volumeSeed` (023) | à relire |
| 2026-12-05 · Seuil NF-08 de la reprise | fixé avant ; fixé après la mesure | 3 s sur le poste, 9 s en CI (`process.env.CI` non vide) | mesure de 1,0 à 1,3 s sur le poste chargé ; marge ×3 en CI comme au 068 | à relire |
| 2026-12-05 · Nom de 101 caractères | dans le jeu des cas limites ; jeu à part | jeu à part (`tooLongNamePresence`), échec `too_large`, ancienne base intacte (SHA-256) | un seul nom trop long refuse toute la reprise : il rendrait le jeu des cas limites illisible | à relire |
| 2026-12-05 · Taux RM-01 « avant » | lus dans une autre implémentation ; calcul témoin écrit dans le test | témoin dans `presenceStats.test.ts`, sur les lignes `presence` des séances `validee`, avec la règle d'attribution RM-03 (inscrit à la date, ou séance d'un seul groupe) ; comparé à `statsRepo` (synthèse et détail de chaque groupe) | indépendant du code de l'appli ; vu en échec quand la règle de secours de RM-03 est retirée de `statsSql.ts` | à relire |
| 2026-12-05 · Corrections dans le petit club et le volume | en mettre ; n'en mettre aucune | aucune : les corrections (invisible, date, fin) sont dans le jeu des cas limites, une de chaque | le témoin des taux lit les lignes brutes ; une fin d'inscription corrigée changerait l'attribution RM-03 | à relire |
| 2026-12-05 · Réglages comparés après l'aller-retour | tous ; ceux de la sauvegarde | ceux de la reprise, plus `last_backup_at` écrit par l'export ; marques internes `legacy_safety_*` exclues | ces marques ne sont jamais dans une sauvegarde (111k, 111l) | à relire |
| 2026-12-05 · « Tout effacer (111b) » cité par la fiche | 111b ; 111e et 111i | `eraseLegacy` (111e) puis `eraseAll`, dans l'ordre de `tout-effacer.tsx` (111i) | le 111b ne traite pas l'effacement | à relire |
| 2026-12-05 · Lenteur du constructeur de bases fictives (`buildPresenceDb`, 108) : une écriture disque par ligne (petit club 9 s, fichier tronqué 13 s ; le volume aurait pris des minutes) | ne pas toucher `presenceDb.ts` (décision de lancement) ; un `BEGIN`/`COMMIT` autour des insertions | `BEGIN`/`COMMIT` ajoutés (3 lignes, fichier à 300 lignes) ; aucune donnée ni aucun jeu ajouté | même contenu, une seule écriture : la suite passe de 34 s à 4 s ; les tests du 108 au 111 restent verts | à relire (ajuste la décision « `presenceDb.ts` n'est pas agrandi ») |

## Questions pour le porteur

Aucune. Aucun défaut de l'appli trouvé : aucun code de l'appli modifié.

## À reporter

- CHANGELOG (Ajouté) : « Jeux fictifs de l'ancienne version et aller-retour complet de la reprise (112). »
- ARCHITECTURE (tests de la reprise) : « Jeux fictifs `presence` dans `src/__fixtures__/` (`presenceSmall`, `presenceEdgeCases`, `presenceVolume`) ; aller-retour reprise → sauvegarde → Tout effacer → restauration sur de vrais fichiers (`presenceRoundTrip.test.ts`), taux RM-01 comparés à un témoin (`presenceStats.test.ts`), durée NF-08 de la reprise (`presenceVolume.test.ts`, 3 s, 9 s en CI). »
- « Fichiers touchés » de la fiche : les jeux sont dans `src/__fixtures__/`, pas de `presenceUnreadable.ts`, et `src/__fixtures__/presenceDb.ts` est modifié (transaction) — 8 fichiers.
- DECISIONS.md : les dix lignes de la section « Décisions » ci-dessus.

## Actions du porteur hors du dépôt

- Valider le plan.

## Résultats

Développé le 2026-12-05 sur `ticket/112-jeux-presence-aller-retour`, partie de `groupe/jalon-6-publication-android` (8ed3ef1). Aucun code de l'appli modifié.

- **Aller-retour** (`presenceRoundTrip.test.ts`) : jeux vide, petit club et cas limites ; reprise (110a), `exportBackup`, `eraseLegacy` puis `eraseAll`, `verifyBackup` et `restoreBackup` ; mêmes lignes qu'après la reprise, table par table, triées sur la clé (`dumpKila`) ; mêmes comptes que l'ancienne base pour chaque table (EX-44). Après Tout effacer : plus aucun fichier de l'ancienne version ni de la reprise dans le dossier des bases et le dossier MMKV (EX-23), toutes les tables de Ki&La vides.
- **Illisibles** : octets aléatoires, fichier tronqué, version 9 → `invalid` ; nom de 101 caractères → `too_large`. Ancienne base et fichier de réglages intacts (SHA-256), pas de `kila.db`.
- **Taux RM-01** (`presenceStats.test.ts`) : par groupe et par membre de chaque groupe, identiques au témoin, sur le petit club (22 lignes membre-groupe, dont le changement de groupe et le secours de RM-03) et le volume (1 500 lignes, 1 108 séances enregistrées).
- **Volume NF-08** (`presenceVolume.test.ts`) : 500 membres, 3 saisons, 1 200 séances, 55 400 présences ; reprise mesurée à **1,0 à 1,3 s** (trois mesures, poste de développement chargé par d'autres agents) ; seuil 3 s, 9 s en CI.
- **Test d'abord** : le code de l'appli existait déjà (110a, 111e, 111i), les tests ont passé au premier lancement. Pour prouver qu'ils voient un défaut, mutations temporaires de l'appli, annulées ensuite : `eraseAll` sans `alert_acks`, copie de secours non effacée, `retard` lu comme `present` → 7 tests en échec ; règle de secours de RM-03 retirée de `statsSql.ts` → test du petit club en échec.
- **Non vérifié** : la série d'absences (RM-02) avant et après n'est pas comparée (déjà couverte par les tests des alertes sur des bases de Ki&La) ; ABS-04 n'est pas revérifié ici (`presenceUpgrade.test.ts`) ; aucune base venue d'un appareil ni mise à jour réelle d'APK (113) ; durée mesurée sur un poste, pas en CI ni sur téléphone.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **109** : taux RM-01 par membre et par groupe, avant et après ; durée sur 3 saisons et 300 membres (NF-08).
