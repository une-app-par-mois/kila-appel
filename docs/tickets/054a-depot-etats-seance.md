# 054a — Données : dépôt des états de séance et garde-fous

Statut : poussé, à intégrer (revue, revue de sécurité et relecture du porteur avant fusion) · Jalon : 4 · Zone sensible : **oui** (états de séance, déclencheurs du 053, suppression d'une ligne au rétablissement) · Trivial : non

Dépend de : **048** (règles des états), **053** (déclencheurs) · Premier morceau du 054 (découpage du porteur du 2026-11-30 : 054a, 054c, 054b) · Lot : J4-3 (050, 052a, 054a)

Fichiers touchés (plan validé, 8 fichiers ; un 9e accepté par le porteur le 2026-11-30) : `src/data/sessionStatesRepo.ts` (nouveau), `src/data/sessionStatesRepo.test.ts` (nouveau), `src/data/sessionStatesReads.test.ts` (nouveau), `src/hooks/useSessionState.ts` (nouveau), `src/hooks/useSessionState.test.tsx` (nouveau), `src/data/errors.ts`, `src/config/libelles/commun.ts`, `src/staticChecksSessions.test.ts` (nouveau) ; `src/staticChecks.test.ts` (liste EX-14, 9e fichier).

## Contexte

F-13 : préparer une séance à venir, l'annuler ou la non planifier, la rétablir. Le schéma porte les quatre états (`sessions.state`) et l'index unique (créneau, date). La migration 3 (053) refuse en base tout passage depuis `recorded`. Ce morceau écrit le dépôt et le hook, sans écran (055 à 057). Il ne touche ni `sessionRecord.ts` (054c, 054b) ni `sessionsRepo.ts` (054b).

## À lire

- `docs/PRD.md` EX-36, EX-38, RM-03, RM-05 ; `docs/SECURITE.md` SEC-05, SEC-10
- `src/domain/sessionStates.ts` (048), `src/data/migrations.ts` (migration 3), fiche 054

## Ce qui change

- `sessionStatesRepo(db, now)` : chaque écriture dans `db.transaction`, requêtes paramétrées.
  - `prepare(slotId, date, statuses)` : saison active, date du créneau (`slotDates`, dates futures admises), au moins un groupe actif ; état relu dans la transaction ; `canPrepare` ; Présent et Excusé seulement ; membres inscrits à la date à un groupe actif du créneau ; ligne `prepared` créée (group_count NULL, groupes actifs) ou statuts remplacés en entier.
  - `cancel`, `unschedule` : ligne créée si absente ; une préparée change d'état et garde ses statuts ; enregistrée → `ALREADY_RECORDED` ; appel en cours de ce créneau à cette date → `DRAFT_IN_PROGRESS`, rien d'écrit.
  - `restore` : annulée ou non planifiée → `prepared` si elle a des statuts, sinon ligne supprimée (ABS-05) ; saison inactive admise.
  - `get(slotId, date)` : état, et statuts des membres encore inscrits à la date dans un groupe actif.
- `useSessionState(slotId, date)` : `notifyDataChanged()` après chaque écriture réussie, jamais après un refus.
- Codes : `SESSION_CANCELLED`, `SESSION_UNSCHEDULED`, `SESSION_NOT_PREPARABLE`, `SESSION_NOT_STARTED` (utilisé au 054c), avec leurs textes.
- Garde-fous statiques (`staticChecksSessions.test.ts`) : ni `REPLACE INTO` ni `OR REPLACE` ; aucun import de `src/__fixtures__` depuis l'appli ; seul `sessionRecord.ts` écrit `group_count` (hors `migrations.ts` et fixtures) ; aucune écriture du brouillon dans `sessionStatesRepo.ts`.

## Critères d'acceptation

- [x] EX-36 : préparée sans `group_count` ; Absent et Retard refusés ; la veille au soir et J+7 acceptés, J+8 et séance commencée refusés ; préparer à nouveau remplace.
- [x] EX-36 : une préparée n'est comptée nulle part (statistiques, historique, alertes, export, rapport, `hasRecorded`, `firstRecordedDate`) ; elle reste un appel manquant et sa relance part.
- [x] EX-38 : annuler sans ligne crée une annulée ; une préparée garde ses statuts ; une enregistrée est refusée par le dépôt et par la base ; un appel en cours bloque, rien n'est écrit ; rétablir rend la préparation intacte, ou supprime la ligne.
- [x] RM-03 : membre non inscrit `NOT_ENROLLED`, rien d'écrit. RM-05 : une ligne par créneau et par date.
- [x] SEC-05, ABS-04 : noms piégés, aucun nom dans les erreurs ni au journal.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage du 054, lot J4-3, plan, pas de migration 4, refus d'annuler avec un appel en cours, groupes appelés au 054b | — | Tels que décidés à la séance de lancement du lot J4-3 | Renvoi, pas de recopie | décidée par le porteur le 2026-11-30 |
| Lecture du brouillon pour `DRAFT_IN_PROGRESS` (les deux listes EX-14 de `staticChecks.test.ts` la bloquaient) | Ajouter `sessionStatesRepo.ts` à la liste 1 ; l'ajouter à la liste 2 et passer par `draftsRepo` | `sessionStatesRepo.ts` ajouté à la liste 1 (égalité exacte gardée, liste 2 inchangée) ; une seule lecture, `SELECT EXISTS (… roll_call_drafts WHERE id = 1 AND slot_id = ? AND date = ?)` ; garde-fou « aucune écriture du brouillon » dans `staticChecksSessions.test.ts` ; `staticChecks.test.ts` gardé à 300 lignes en resserrant deux commentaires, aucun contrôle retiré | Réponse du porteur : « Ajouter sessionStatesRepo » | décidée par le porteur le 2026-11-30 |
| Q12 : quand la préparation est-elle écrite ? | — | Le dépôt écrit la préparation entière en une fois, et une nouvelle préparation la remplace (recommandation notée) | Q12 toujours en attente du porteur, appliquée comme prévu | en attente du porteur |
| Codes d'un état bloquant | Un code ; `SESSION_CANCELLED` et `SESSION_UNSCHEDULED` | Deux codes ; préparer une enregistrée rend `ALREADY_RECORDED` | Message propre à chaque état (pré-analyse) ; refus selon l'état avant la règle du domaine | à relire |
| Date d'une séance à venir | `isSlotDate` ; `slotDates(slot, saison, date, date)` | `slotDates` | `isSlotDate` refuse les dates futures | à relire |
| Créneau sans groupe actif | Accepté ; `NOT_FOUND` | `NOT_FOUND`, aussi pour annuler | Une séance sans groupe ne se crédite pas (RM-03) | à relire |
| Saison inactive | Refus partout ; rétablir admis | Préparer et annuler : `NOT_FOUND` ; rétablir admis | Rétablir ne crée rien et rend une préparation intacte | à relire |
| Préparation sans statut | Refus ; acceptée | Acceptée | Une séance peut être préparée sans excusé | à relire |
| Préparer alors qu'un appel est en cours | Refus ; brouillon ignoré | Brouillon ignoré | Une préparation n'est pas un appel ; le brouillon est repris tel quel (EX-14) | à relire |
| Annulée → non planifiée (et inversement) | Accepté ; refusé | Refusé (`SESSION_CANCELLED`, `SESSION_UNSCHEDULED`) | `canCancel` du 048 : « seulement après Rétablir » | à relire |
| Groupes d'une séance non enregistrée | Écrits à la création ; réécrits à chaque écriture | Réécrits à chaque écriture (préparer, annuler, non planifier) : groupes actifs du créneau | Fiche 054 : « groupes actifs du créneau à l'écriture » | à relire |
| Texte de `DRAFT_IN_PROGRESS` pour un refus d'annuler | Nouveau texte ; texte actuel | Texte actuel, « Un autre appel est en cours. » | Code imposé par le porteur ; l'écran du 056 pourra préciser son message | en attente du porteur |
| `get` | Toutes les présences ; inscrits encore valables | Membres non archivés, inscrits à la date à un groupe actif du créneau (et de sa saison), triés par identifiant | Même périmètre que la vérification de `prepare` | à relire |
| Vérification d'inscription | Mise en commun maintenant ; dupliquée | Dupliquée (`checkEnrolled`, même requête que `sessionRecord.ts`) | `sessionRecord.ts` hors de ce morceau ; mise en commun au 054b | à relire |
| État inconnu en base (copie modifiée) | Traité comme absent ; refus | `NOT_FOUND` | SEC-10 : jamais traité comme modifiable | à relire |
| Lecture par le hook | Dépôt recréé chaque minute ; heure lue au moment de l'action | Heure gardée dans une référence : la lecture ne se relance pas chaque minute, l'écriture prend l'heure du moment | Pas de relecture inutile | à relire |
| `seasonsRepo.ts` l. 46 (séances de tous états hors des dates de la saison) | Ici ; au 058 | Au 058 | Pré-analyse | à relire |
| ABS-08 | Note nouvelle ; note du lot J4-2 | Couvert par la note du lot J4-2 (aucune donnée personnelle nouvelle) | Pré-analyse | à relire |

## Questions pour le porteur

Aucune : le point bloquant EX-14 a été tranché par le porteur le 2026-11-30 (voir « Décisions »).

## À reporter

- CHANGELOG : Séances : préparer, annuler, non planifier et rétablir une séance, côté données (écrans aux 055 à 057) ; garde-fous contre `REPLACE INTO`, les imports de fixtures et l'écriture de `group_count` hors de l'enregistrement (F-13, EX-36, EX-38).
- ARCHITECTURE §4.2 : `src/data/sessionStatesRepo.ts` (états `prepared`, `cancelled`, `unscheduled` ; `group_count` NULL ; une transaction par écriture) et `src/hooks/useSessionState.ts` ; garde-fous de `src/staticChecksSessions.test.ts` ; `sessionStatesRepo.ts` lit l'existence du brouillon (liste EX-14).
- SECURITE : SEC-05 (requêtes paramétrées du dépôt, noms piégés testés) ; garde-fou statique contre `REPLACE INTO` et `OR REPLACE`, qui contourneraient les déclencheurs du 053.
- 054c : `canRecord` appliqué à l'écriture ; signature `recordSession(db, now, input)` ; code `SESSION_NOT_STARTED` (texte déjà posé ici).
- 054b : passage `prepared` → `recorded` par UPDATE dans la transaction ; `isRecorded`, la carte « Maintenant » et l'écran passent ensemble à `state = 'recorded'` ; `slotSessions` supprimé ; vérification d'inscription mise en commun (`checkEnrolled` de `sessionStatesRepo.ts` et de `sessionRecord.ts`) ; groupes appelés (règle du 052) ; `SESSION_CANCELLED` et `SESSION_UNSCHEDULED` à l'enregistrement.
- 058 : `seasonsRepo.ts` l. 46 (séances de tous états hors des dates de la saison).
- 056 : message de `DRAFT_IN_PROGRESS` au refus d'annuler (« Un autre appel est en cours. » ne convient qu'à moitié : c'est l'appel de cette séance).

### Non vérifié

- Tout passe par Jest et `node:sqlite` ; rien n'a tourné sur expo-sqlite ni sous Hermes, et aucun écran n'utilise encore le dépôt.
- Le garde-fou `group_count` ne voit que des noms de colonne écrits en toutes lettres : la restauration (`backup.ts`) copie les colonnes par une liste calculée et n'est pas contrôlée par lui.
- Le détecteur `REPLACE` repère `OR REPLACE` dans toute chaîne : une chaîne de texte qui contiendrait ces mots serait signalée (aucune aujourd'hui).
- Séances d'un créneau dont l'heure a changé après la préparation : `start_time` de la ligne n'est pas réécrit (058).
