# 108 — Lecture d'une base `presence` : reconnaissance du schéma 8 et lignes typées

Statut : fusionné dans le groupe (PR #261) · Jalon : 6 · Zone sensible : **oui** (fichier extérieur lu, données de mineurs, migrations) · Trivial : non

Dépend de : 105 · Lot : J6-3 · Fichiers touchés : `src/data/legacy/presenceTypes.ts`, `src/data/legacy/presenceSchema.ts`, `src/data/legacy/presenceSchema.test.ts`, `src/data/legacy/presenceRead.ts`, `src/data/legacy/presenceRead.test.ts`, `src/data/legacy/presenceReadLimits.test.ts`, `src/__fixtures__/presenceDb.ts`, cette fiche — 8 fichiers.

Exigences : EX-44, EX-45 (lecture commune), EX-22 (refus étiquetés, jamais de message technique) ; ABS-03, ABS-04 ; SEC-06 (rien n'est écrit ici, mais aucune valeur n'est journalisée).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 1 et § 5).

## But et contexte

Avant de convertir quoi que ce soit, il faut reconnaître une base `presence` 1.1.x à coup sûr et la lire en lignes typées. La base de `presence` est en `user_version` 8 (`VERSION_SCHEMA` vaut 8 dans toutes les versions publiées), schéma décrit au § 1.2 de l'analyse. Ce module ne lit **que des copies** : le chemin reçu n'est jamais `presence.db` lui-même (110 et 116 lui passent une copie).

## À lire

- `docs/adr/ADR-010` (105) ; analyse `migration-presence.md` § 1.1, § 1.2, § 1.4
- `src/data/backupCheck.ts` (`verifyBackup`, `schemaOf`, refus étiquetés : modèle à suivre), `src/data/open.ts`, `src/data/nodeDb.ts` (ADR-008)
- En lecture seule : `src/data/migrations/001_initial.ts` à `008_nom_creneau.ts` du dépôt `jitavision-presence-app`

## Ce qui change

- `presenceSchema.ts` : description attendue des 12 tables du schéma 8 (colonnes, types, clés, index uniques) et fonction de comparaison **exacte** par `PRAGMA table_info`, `foreign_key_list`, `index_list` (pas par le texte SQL de `sqlite_master`) : une colonne en plus, en moins ou d'un autre type fait refuser.
- `presenceRead.ts` : `readPresence(openCopy, path)` → `{ ok: true, rows }` ou `{ ok: false, reason }` avec `reason` dans `illisible` (n'ouvre pas, `quick_check` en échec, chiffrée), `version` (`user_version` ≠ 8), `schema` (écart). Lignes typées par table, lues par requêtes fixes ; aucune valeur, aucun message SQLite dans un journal ni dans la raison (ABS-04).
- `presenceFixture.ts` : construit des bases `presence` **fictives** en version 8 sur `node:sqlite` (ADR-008). Voir « Questions prévues » pour la source du schéma.

## Critères d'acceptation

- [x] Une base fictive en version 8 est reconnue ; ses lignes sont rendues table par table.
- [x] Fichier tronqué, octets aléatoires (base SQLCipher simulée), fichier vide → `illisible`.
- [x] `user_version` 7 ou 9 → `version` ; colonne en plus ou en moins, table manquante → `schema`.
- [x] Base vide en version 8 → reconnue, zéro ligne.
- [x] Aucun nom, aucune valeur lue, aucun message SQLite dans les journaux (test qui capture `console.*`).

## Tests attendus (test d'abord)

- `presenceSchema.test.ts` et `presenceRead.test.ts` écrits d'abord, vus en échec : chaque critère ci-dessus. **Données fictives seulement** (noms inventés, aucune vraie base `presence`).

## Hors périmètre

- Conversion (109), lecture MMKV (108b), copies de fichiers sur l'appareil (110).

## Questions prévues

- **Licence (réservée au porteur)** : le dépôt `jitavision-presence-app` est sous « tous droits réservés » (Jita Vision) et kila-appel sous MIT, public. Recopier le SQL des migrations 001 à 008 de `presence` dans `presenceFixture.ts` publierait ce code sous MIT. Options : (a) **schéma de la version 8 réécrit dans le dépôt à partir de sa description** (tables, colonnes, clés), comparaison par `PRAGMA` ; la fidélité au vrai fichier est vérifiée au 113 sur une base produite par l'APK `presence` 1.1.3 (recommandé : rien de protégé n'est publié) ; (b) le porteur autorise la reprise du SQL des migrations 001 à 008 sous MIT ; (c) jeux construits hors du dépôt.
- Plan de zone sensible à valider à la séance de lancement du lot J6-3.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| 7e fichier | (a) `presenceTypes.ts` à part ; (b) tout dans `presenceSchema.ts` | (a) : description des 12 tables et type des lignes dans `presenceTypes.ts`, comparaison dans `presenceSchema.ts` | `presenceSchema.ts` dépassait 300 lignes ; le plan prévoyait ce 7e fichier si nécessaire | à relire |
| Fichier tronqué | (a) refusé par la première lecture, plus une page abîmée pour `quick_check` ; (b) chercher une coupe que seul `quick_check` voit | (a) | SQLite refuse tout fichier plus court que la taille écrite dans son en-tête (« malformed » dès `user_version`) : aucune coupe n'atteint `quick_check`. Le jeu « dernière page abîmée » (en-tête et schéma intacts) prouve que `quick_check` refuse avant toute lecture de ligne | à relire |
| Entier hors de la portée sûre de JavaScript (au-delà de 2^53 − 1) | (a) refus `schema` ; (b) accepté | (a) | expo-sqlite le rendrait faussé sans erreur (identifiant changé) ; même famille que la valeur mal typée | à relire |
| Table virtuelle portant un nom attendu | (a) refus `schema` (le SQL de la table doit commencer par `CREATE TABLE`) ; (b) ignorer | (a) | une table virtuelle exécute un module à la lecture ; refus de principe, sans évaluer le texte SQL | à relire |
| Index unique partiel ; `on_update` et `match` des clés | (a) comparés ; (b) ignorés | (a) | comparaison exacte demandée ; l'ancienne base n'en a aucun et vaut `NO ACTION` / `NONE` partout | à relire |
| Table interne en plus (`sqlite_stat1`…) | (a) refus `schema` (liste fermée) ; (b) `sqlite_stat1` et `sqlite_stat4` tolérées par leur nom exact, jamais lues | (b), d'abord (a) | un `ANALYZE` (outil extérieur, version future) suffirait à bloquer toute reprise, alors que ces tables ne portent aucune donnée ; toute autre table en plus reste refusée | changée après contradiction |
| Emplacement du jeu fictif | (a) `src/__fixtures__/presenceDb.ts` ; (b) `src/data/legacy/presenceFixture.ts` (fiche) | (a) | `tsconfig.json` exclut `src/__fixtures__/` de l'appli : un fichier qui importe `node:sqlite` ne peut pas vivre dans `src/data/legacy/` (même raison que `nodeDb.ts`) | à relire |
| Plafond du fichier | (a) `page_count × page_size` au plus `MAX_BACKUP_BYTES` (environ 50 Mo), refus `unreadable` avant `quick_check` ; (b) aucun | (a) | même plafond que la sauvegarde ; `quick_check` et la lecture d'un fichier énorme bloqueraient l'appli (revue de sécurité) | à relire |
| Plafond d'un texte | (a) 64 Kio en octets UTF-8 (`length(CAST(c AS BLOB))`), refus `schema` ; (b) aucun | (a) | aucun nom, lieu ou commentaire réel n'en approche ; évite de charger un texte géant en mémoire (revue de sécurité). Un texte trop long empêche toute reprise : risque déjà signalé par la maquette 105b | à relire |
| CHECK du fichier | (a) `PRAGMA ignore_check_constraints = ON` avec `query_only` et `trusted_schema` ; (b) rien | (a) | `quick_check` évalue sinon les CHECK écrits dans le fichier (expression coûteuse ou qui lève une erreur) ; les CHECK sont déjà hors de la comparaison | à relire |
| Chemin `presence.db` passé à `readPresence` | (a) erreur levée avant toute ouverture ; (b) rien | (a) | ADR-010 point 4 : l'original n'est jamais ouvert par SQLite ; erreur de l'appelant, comme `SAME_PATH` de la sauvegarde | à relire |
| Journal d'une lecture réussie | (a) `LEGACY_DB_READ` avec un compte par table (`membersCount`…) ; (b) rien | (a) | comptes seulement (ABS-04), utiles pour vérifier « rien n'est perdu » au 109 | à relire |
| Clés étrangères rompues dans les lignes | (a) laissées à la vérification de la conversion (109) ; (b) `foreign_key_check` ici | (a) | le plan de 108 ne le prévoit pas ; la vérification de 109 fait déjà les mêmes contrôles que la sauvegarde (ADR-010 point 4.3) | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Lecture d'une base de l'ancienne version (`presence` 1.1.x), sur une copie, refus sans message technique (108). »
- Architecture : `src/data/legacy/presenceTypes.ts` (description des 12 tables du schéma 8, type des lignes), `presenceSchema.ts` (comparaison exacte par PRAGMA), `presenceRead.ts` (lecture d'une copie : `unreadable`, `version`, `schema`) ; jeux fictifs dans `src/__fixtures__/presenceDb.ts`.
- Pour le 110 :
  - la copie de travail doit emporter le `-journal` de l'original, renommé comme elle ;
  - `openExpoCopy` crée le fichier s'il manque : vérifier l'existence de la copie avant de l'ouvrir ;
  - le rejeu d'un journal resté là avec `query_only = ON` n'a pas été vérifié ;
  - la garde de `readPresence` ne refuse que le nom `presence.db` (casse, `/`, `?` et `#` de fin compris) : la vraie liste blanche du dossier des copies vient avec le 110.
- Pour le 113 :
  - confirmer sur une vraie base 1.1.3 la conformité du schéma (et la présence éventuelle de `sqlite_stat1`) ;
  - vérifier `foreign_keys` et les lignes orphelines (`foreign_key_check`) sur une vraie base : sert au refus `reference` du 109.

## Actions du porteur hors du dépôt

- Répondre à la question de licence avant le lancement du lot.

## Résultats

- **Vérification hors dépôt (2026-12-04)** : migrations 001 à 008 lues dans le clone de l'ancienne version, appliquées à une base en mémoire (`node:sqlite`), comparées par `matchesPresenceSchema` : **conforme** (12 tables, `user_version` 8). Témoin : une description altérée (clé étrangère de `seance.creneau_id`) est bien refusée. Script dans `.tmp-x/`, non commité.
- Tests écrits d'abord, vus en échec (39 sur 39), puis verts ; le test « page abîmée » et le test « colonne calculée » ont aussi été vus en échec en retirant `quick_check` et le contrôle de `hidden`.
- Corrections après la revue de sécurité et le contradicteur : 14 tests ajoutés, vus en échec avant le code (CHECK évalué par `quick_check`, PRAGMA posés d'abord, fichier de plus de 50 Mo, texte de plus de 64 Kio, `ANALYZE`, cinq variantes du nom `presence.db`) ; le test du texte de `sqlite_schema` (table déclarée autrement que par `CREATE TABLE`) a été vu en échec en retirant ce contrôle.
