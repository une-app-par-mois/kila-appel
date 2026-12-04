# 108 — Lecture d'une base `presence` : reconnaissance du schéma 8 et lignes typées

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (fichier extérieur lu, données de mineurs, migrations) · Trivial : non

Dépend de : 105 · Lot : J6-3 · Fichiers touchés : `src/data/legacy/presenceSchema.ts`, `src/data/legacy/presenceSchema.test.ts`, `src/data/legacy/presenceRead.ts`, `src/data/legacy/presenceRead.test.ts`, `src/data/legacy/presenceFixture.ts`, cette fiche — 6 fichiers.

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

- [ ] Une base fictive en version 8 est reconnue ; ses lignes sont rendues table par table.
- [ ] Fichier tronqué, octets aléatoires (base SQLCipher simulée), fichier vide → `illisible`.
- [ ] `user_version` 7 ou 9 → `version` ; colonne en plus ou en moins, table manquante → `schema`.
- [ ] Base vide en version 8 → reconnue, zéro ligne.
- [ ] Aucun nom, aucune valeur lue, aucun message SQLite dans les journaux (test qui capture `console.*`).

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

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Lecture d'une base de l'ancienne version (`presence` 1.1.x), sur une copie, refus sans message technique (108). »
- Architecture : `src/data/legacy/presenceSchema.ts`, `presenceRead.ts`, `presenceFixture.ts`.

## Actions du porteur hors du dépôt

- Répondre à la question de licence avant le lancement du lot.

## Résultats
