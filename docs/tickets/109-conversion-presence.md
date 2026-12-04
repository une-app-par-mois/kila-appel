# 109 — Conversion des lignes `presence` vers une base kila, vérifiée

Statut : fusionné dans le groupe (PR #266) · Jalon : 6 · Zone sensible : **oui** (écriture de toute la base, données de mineurs, règles SEC-06 et RM-04) · Trivial : non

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
| Bornes de longueur | 100 caractères pour tout texte (fiche) ; bornes de Ki&La par champ | Bornes de Ki&La : 100 pour nom et prénom d'un membre, 500 pour un commentaire de séance, aucune pour saison, groupe, contact, lieu et nom de créneau | Mêmes règles qu'à la saisie et qu'à la restauration (`checkRows`) ; pas de refus pour un nom de groupe qu'on pourrait saisir | à relire (plan validé) |
| Comptage des caractères invisibles | par texte ; par caractère | Par caractère | La maquette 105b fait foi (« 3 caractères invisibles retirés ») | à relire (plan validé) |
| Étiquette d'une vérification finale en échec | `verification` ; une étiquette par contrôle | `verification`, aussi pour un état ou un statut inconnu et une contrainte refusée par la base (SQLITE_CONSTRAINT) ; toute autre erreur remonte (ligne « Erreurs autres que les refus ») | L'écran (111b) n'a qu'un message pour ces cas ; aucune valeur ni message technique ne sort | à relire (plan validé) ; périmètre changé après contradiction |
| Jeu fictif | `samplePresence()` ; nouveau jeu | `samplePresence()`, modifié en mémoire dans les tests | Fixture du 108 à 297 lignes, non modifiée | à relire (plan validé) |
| Jour de la reprise | `today` en paramètre ; horloge lue | `today` en paramètre (`{ today }`) | Tests déterministes ; même contrat que `checkRows` | à relire (plan validé) |
| Identifiant des présences | gardé ; abandonné | Abandonné | La clé de Ki&La est `(session_id, member_id)`, unique aussi dans l'ancienne version | à relire (plan validé) |
| Série d'une alerte traitée | gardée ; recalculée | Gardée telle quelle (entier de 1 ou plus) | RM-02 : une alerte qui réapparaît une fois est sans perte | à relire (plan validé) |
| Taux RM-01 avant et après | ici ; au 112 | Au 112 | Mesure de bout en bout, avec la durée NF-08 | à relire (plan validé) |
| Fichier de réglages illisible | refus ; défauts du 108b avec un indicateur | Défauts du 108b ; `settingsUnreadable` (correspondance) et `settings.unreadable` (conversion) | Les réglages ne sont pas des données de membres ; 111b peut le dire | à relire (plan validé) |
| Base sans saison active | refus ; acceptée | Acceptée ; noté dans « À reporter » pour 110 et 111 | Ki&La admet zéro saison active (index unique partiel) | à relire (plan validé) |
| Étiquette des refus « tout le reste » (réponse du porteur) | `rule` ; `verification` ; une étiquette par cas | `rule` : Absent ou Retard sur une séance non enregistrée (maintenu, décidé par le porteur le 2026-12-04), ponctuel sans date ou avec plus de 60 dates, hebdomadaire avec des dates, jour hors 1 à 7, durée hors 1 à 1440, série à 0, deux saisons actives, `active` autre que 0 ou 1, lieu ou nom de créneau sans caractère visible ; et, changé après revue : créneau dont `actif` n'est pas 1, plus de 50 groupes sur un créneau ou une séance, identifiant de 0 ou moins, séance d'une autre saison que son créneau | Distingue une règle de Ki&La non tenue d'une vérification finale ; aucune valeur | à relire |
| `group_count` d'une séance non enregistrée | nombre de groupes (fiche) ; NULL | NULL ; nombre de groupes, ou NULL sans groupe, pour une séance enregistrée seulement | `checkRows` (ticket 059) refuse un nombre figé sur une séance non enregistrée : la base ne pourrait pas être exportée | à relire |
| Caractères invisibles d'un commentaire de séance | retirés ; gardés | Gardés ; seulement les espaces autour retirés, vide mis à NULL | Ki&La les admet dans un commentaire (EX-13) ; retirer un retour à la ligne changerait le texte sans nécessité (corrections minimales) | en attente du porteur |
| Invisibles d'un téléphone | refus ; retirés et comptés | Retirés et comptés, puis le format français est exigé ; les blancs (`\s`), partout dans le numéro, sont retirés avant et ne comptent pas (changé après revue) | Même règle que les autres textes ; un numéro valide n'est pas refusé pour un caractère qu'on ne voit pas | à relire |
| Heure de séance ou de créneau invalide | `date` ; `regle` | `date` | RM-04 couvre les dates et les heures | à relire |
| Format des horodatages de l'ancienne version | ISO 8601 strict ; tout ce que `Date` lit | ISO 8601 (`Z` ou décalage, secondes et millièmes facultatifs), format de SQLite `AAAA-MM-JJ HH:MM:SS` sans fuseau lu en UTC, ou date seule ; le jour est vérifié avant `Date` (qui accepterait un 30 février) | Format de `toISOString` et de `datetime()` de SQLite ; à confirmer sur une vraie 1.1.3 au 113 | changée après contradiction (format SQLite ajouté) |
| Création de créneau illisible | refus `date` ; début de saison | Refus `date` | `schedule_from` est obligatoire ; inventer une date d'effet changerait les appels réclamés (EX-08) | à relire |
| Test du second fuseau | `process.env.TZ` dans le test ; Jest enfant | Jest enfant lancé sur `presenceMapZone.test.ts` avec `TZ=America/New_York` ; `src/node.d.ts` déclare `env` pour `spawnSync` | Le fuseau est figé au démarrage du processus (jest.config.js le dit) ; changer `TZ` dans un test est sans effet (vu en essai) | à relire |
| Découpage des fichiers | 6 fichiers prévus ; 10 | 10 fichiers : `presenceClean.ts` (nettoyage et références), `presenceMapRules.test.ts` (refus), `presenceMapZone.test.ts` (fuseaux), `src/node.d.ts` | 300 lignes au plus par fichier ; un seul ticket, sans repli 109b | à relire |
| Corrections des réglages (108b) | ajoutées aux trois sortes ; rendues à part | À part : `settings.corrections` | La maquette 105b n'a que trois sortes de corrections ; 111b décidera de l'affichage | à relire |
| Date d'archivage (membre, groupe) ou de fin d'inscription illisible | vidée et comptée ; refus | Refus `date`, sans correction ; seule la date de naissance reste vidée et comptée | Une date vidée changerait l'état d'un membre ou d'une inscription | décidée par le porteur le 2026-12-04 |
| Erreurs autres que les refus | toutes en `verification` ; seules les contraintes | `Refused` et SQLITE_CONSTRAINT donnent un refus ; toute autre erreur (disque plein, erreur du programme) remonte à l'appelant après l'annulation, et le journal ne reçoit que `LEGACY_CONVERT_FAILED_SQLITE_<CODE>` ou `LEGACY_CONVERT_FAILED` | Un disque plein n'est pas une donnée invalide : le 110 doit montrer « place manquante » | changée après contradiction |
| Blancs autour d'un nom | comptés comme invisibles ; retirés d'abord | Retirés d'abord (`trim`), non comptés | Une tabulation ou un saut de ligne autour d'un nom n'est pas une correction visible | changée après revue |
| Contrôle de la base cible vide | avant la transaction ; dedans | Dans la transaction, avant la correspondance et les insertions | Rien ne peut s'écrire entre le contrôle et les insertions | changée après revue |
| Langue des étiquettes de refus | anglais (comme `LegacyRejectReason`) ; français (fiche) | Anglais : `too_long`, `required`, `date`, `reference`, `phone`, `rule`, `verification` ; codes du journal `LEGACY_CONVERT_REJECTED_<RAISON>` | Un mot par notion, en anglais dans le code, comme `LegacyRejectReason` du 108 | changée après contradiction |

## Questions pour le porteur

- Aucune question réservée. La seule décision en attente du porteur (invisibles gardés dans un commentaire de séance) se défait sur un ticket.

## À reporter

- CHANGELOG (Ajouté) : « Conversion des données de l'ancienne version, corrigée au minimum et vérifiée (109). »
- Architecture : `src/data/legacy/presenceMap.ts` (pur, correspondance), `presenceClean.ts` (pur, nettoyage, corrections comptées, références), `presenceConvert.ts` (écriture en une transaction et vérification dans une base Ki&La vide).
- **Pour 110** : `convertPresence(target, rows, settings, { today })` exige une base migrée (`LATEST_VERSION`) et vide, sinon elle lève `NOT_EMPTY_TARGET` (erreur de l'appelant), après l'annulation. Toute erreur qui n'est ni un refus ni une contrainte remonte aussi : c'est le 110 qui reconnaît le disque plein (SQLITE_FULL, code 13, `errcode` de node:sqlite ou « Error code 13 » d'expo-sqlite) pour la variante « place manquante » d'EX-22. Elle laisse `PRAGMA foreign_keys = ON` sur la connexion. Une base sans saison active est acceptée : le démarrage doit la traiter comme Ki&La le fait déjà.
- **Pour 111b** : raisons de refus `too_long`, `required`, `date`, `reference`, `phone`, `rule`, `verification` ; corrections `{ date, fin, invisible }` (maquette 105b) ; réglages `settings.corrections` et `settings.unreadable`, à afficher ou non.
- **Pour 112** : taux RM-01 par membre et par groupe, avant et après ; durée sur 3 saisons et 300 membres (NF-08).
- **Pour 113** : format réel des horodatages (`cree_le`, `archive_le`, `traite_le`) d'une vraie 1.1.3 ; lignes orphelines (`reference`) si l'ancienne version n'activait pas les clés étrangères ; vérifier si une séance validée puis annulée garde ses statuts Absent ou Retard (elle est refusée, `rule`, décision du porteur du 2026-12-04).

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

- Fichiers : `src/data/legacy/presenceClean.ts`, `presenceMap.ts`, `presenceConvert.ts` ; tests `presenceMap.test.ts`, `presenceMapRules.test.ts`, `presenceMapZone.test.ts`, `presenceConvert.test.ts`, `presenceConvertChecks.test.ts` ; `src/node.d.ts` (option `env` de `spawnSync`) ; cette fiche.
- Tests vus en échec d'abord (modules absents), puis verts : correspondance de chaque table, états et statuts, `group_count`, `schedule_from`, dates locales sous Europe/Paris et America/New_York, jour de la semaine copié, réglages, normalisations silencieuses, chaque sorte de correction, chaque raison de refus, annulation complète de la transaction sur chaque refus (base vide), vérification finale (groupe ou créneau d'une autre saison, doublon de clé, réglage hors valeurs), nouvel essai après un refus, base cible non vide ou pas à jour, aucune valeur dans le résultat ni dans `console.*`.
- Corrections après revue et contradiction : vérifications défensives (compte différent, `foreign_key_check` non vide, `integrity_check` en échec) testées par une enveloppe de `tx.query`, base laissée vide, et vues en échec par mutation ; disque plein simulé (node:sqlite et expo-sqlite) et erreur du programme : erreur remontée, base vide, code seul au journal.
- Non vérifié : aucune vraie base 1.1.3 (113) ; pas d'essai sur expo-sqlite (seulement `node:sqlite`, ADR-008).

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Lignes orphelines** (contradicteur du 108) : si `presence` ne mettait pas `PRAGMA foreign_keys = ON`, de vraies bases pourraient avoir des lignes orphelines, et le refus `reference` bloquerait leur reprise. À confirmer au 113 ; le 108 laisse `foreign_key_check` à ce ticket.
- **Entrée** : `readPresence` (108) rend des lignes typées, textes de 64 Kio au plus, base de 50 Mo au plus.
