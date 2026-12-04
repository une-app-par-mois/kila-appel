# 109 — Conversion des lignes `presence` vers une base kila, vérifiée

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (écriture de toute la base, données de mineurs, règles SEC-06 et RM-04) · Trivial : non

Dépend de : 108, 108b · Lot : J6-4 · Fichiers touchés : `src/data/legacy/presenceMap.ts`, `src/data/legacy/presenceMap.test.ts`, `src/data/legacy/presenceConvert.ts`, `src/data/legacy/presenceConvert.test.ts`, `src/data/legacy/presenceConvertChecks.test.ts`, cette fiche — 6 fichiers.

Exigences : EX-44, EX-45 (convertisseur commun) ; RM-01 à RM-04, SEC-06 ; EX-38 ; ABS-03 (aucun champ ajouté), ABS-04.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 3). Réponses du porteur du 2026-12-04 : Q2 (a), Q3 (a).

## But et contexte

Transformer les lignes lues au 108 (et les réglages du 108b) en une base kila complète, écrite en **une transaction** dans une base kila **vide** à la dernière version du schéma (`LATEST_VERSION`), puis vérifier le résultat avant que quiconque s'en serve. Ce module ne connaît pas les fichiers de l'appareil : il reçoit une base ouverte (110 et 116 choisissent les chemins).

## À lire

- Analyse `migration-presence.md` § 3 (table de correspondance, règles métier) ; `docs/adr/ADR-010` (105)
- `src/data/migrations.ts`, `src/data/backupRows.ts` (`checkRows`), `src/data/backup.ts`, `src/data/sessionRecord.ts` (`group_count`, ticket 043d)
- `src/domain/` (règles SEC-06 des textes, RM-04 des dates), `src/data/localDates.ts`

## Ce qui change

- `presenceMap.ts` (pur, sans base) : ligne par ligne, selon le § 3 de l'analyse :
  - identifiants gardés partout ; statuts `validee/preparee/annulee/non_planifiee` → `recorded/prepared/cancelled/unscheduled` ; `retard/excuse` → `late/excused` ;
  - `group_count` = nombre de groupes de la séance, NULL s'il n'y en a aucun (règle du 043d) ;
  - `slots.schedule_from` = date **locale** de `creneau.cree_le` ; `archive_le`, `traite_le` → date locale ;
  - abandonnés (Q2 a) : `seance.lieu`, `seance.nom`, `couleur`, `actif`, horodatages (`cree_le`, `modifie_le`, `saisi_le`) ;
  - **corrections minimales (Q3 a)** : caractères invisibles ou de contrôle retirés des textes ; date facultative hors RM-04 → NULL ; fin d'inscription avant son début → ramenée au début ; chaque correction comptée par sorte, **sans nom ni valeur** ;
  - **refus (Q3 a)** : texte de plus de 100 caractères, texte obligatoire vide après correction, date obligatoire hors RM-04, clé étrangère rompue → la conversion entière est refusée avec une raison étiquetée (`trop_long`, `obligatoire`, `date`, `reference`), sans valeur.
- `presenceConvert.ts` : `convertPresence(target: Db, rows, settings)` → `{ ok: true, counts, corrections }` ou `{ ok: false, reason }`. Une seule transaction ; puis vérifications : comptes par table égaux aux lignes lues, `PRAGMA foreign_key_check` vide, `PRAGMA integrity_check` = `ok`, `checkRows` de la sauvegarde passe (la base convertie doit pouvoir être exportée). Une vérification en échec = refus. Aucun contrôle de `checkRows` n'est affaibli.

## Critères d'acceptation

- [ ] Chaque ligne du § 3 de l'analyse a son test (statuts, états, `group_count`, `schedule_from`, dates locales, identifiants gardés).
- [ ] Base `presence` fictive convertie : mêmes comptes, `foreign_key_check` vide, `integrity_check` ok, `checkRows` vert.
- [ ] Corrections : un nom avec un caractère invisible, une date de naissance en 1850, une inscription qui finit avant son début → base convertie, 3 corrections comptées, aucune valeur dans le résultat ni dans les journaux.
- [ ] Un nom de 101 caractères, une clé étrangère rompue → refus, base cible laissée vide (transaction annulée).
- [ ] Dates UTC des inscriptions gardées telles quelles (ce que `presence` affichait) ; horodatages convertis en date locale, testés sous deux fuseaux (`TZ`).
- [ ] Les 4 réglages du 108b écrits dans `settings`.

## Tests attendus (test d'abord)

- `presenceMap.test.ts`, `presenceConvert.test.ts`, `presenceConvertChecks.test.ts` vus en échec d'abord, sur `node:sqlite` (ADR-008), avec des bases `presence` **fictives** construites par `presenceFixture.ts` (108).
- Mesure de durée sur 3 saisons et 300 membres : au 112 (NF-08).

## Hors périmètre

- Copies de fichiers, ordre du démarrage, renommage (110). Restauration d'une `.jvpresence` (116). Messages à l'écran (111b).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-4.
- RM-02 de kila (« Excusé interrompt sans remettre à zéro ») et le calcul des séries de `presence` (`src/domain/presence.ts` de `presence`) : à comparer ; si une alerte traitée réapparaît une fois, c'est sans perte (décision automatique prévue, notée dans la fiche).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Conversion des données de l'ancienne version, corrigée au minimum et vérifiée (109). »
- Architecture : `src/data/legacy/presenceMap.ts` (pur), `presenceConvert.ts`.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Lignes orphelines** (contradicteur du 108) : si `presence` ne mettait pas `PRAGMA foreign_keys = ON`, de vraies bases pourraient avoir des lignes orphelines, et le refus `reference` bloquerait leur reprise. À confirmer au 113 ; le 108 laisse `foreign_key_check` à ce ticket.
- **Entrée** : `readPresence` (108) rend des lignes typées, textes de 64 Kio au plus, base de 50 Mo au plus.
