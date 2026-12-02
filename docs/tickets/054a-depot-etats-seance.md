# 054a — Données : dépôt des états de séance et garde-fous

Statut : fait (PR #182 vers `main` ; PR #149 dans le groupe, 2026-11-30, relu par le porteur) · Jalon : 4 · Zone sensible : **oui** (états de séance, déclencheurs du 053, suppression d'une ligne au rétablissement) · Trivial : non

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
  - `prepare` est refusée aussi pendant l'appel de cette séance (`DRAFT_IN_PROGRESS`, rien d'écrit).
  - `cancel`, `unschedule` : ligne créée si absente ; une préparée change d'état et garde ses statuts ; enregistrée → `ALREADY_RECORDED` ; appel en cours de ce créneau à cette date → `DRAFT_IN_PROGRESS`, rien d'écrit.
  - `restore` (revérifié comme les autres écritures, refusé pendant l'appel de la séance) : annulée ou non planifiée → `prepared` si elle garde des statuts de membres encore inscrits (les autres présences sont effacées), sinon ligne supprimée (ABS-05).
  - Gardes d'état dans chaque écriture SQL (`expectChanged`).
  - `get(slotId, date)` : état, et statuts des membres encore inscrits à la date dans un groupe actif.
- `useSessionState(slotId, date)` : `notifyDataChanged()` après chaque écriture réussie, jamais après un refus ; heure lue au moment de l'action.
- Codes : `SESSION_CANCELLED`, `SESSION_UNSCHEDULED`, `SESSION_NOT_PREPARABLE`, `SESSION_NOT_STARTED` (utilisé au 054c), avec leurs textes.
- Garde-fous statiques (`staticChecksSessions.test.ts`, SQL normalisé) : ni `REPLACE INTO`, ni `OR REPLACE`, ni `ON CONFLICT REPLACE` ; aucun import de `src/__fixtures__` depuis l'appli ; seul `sessionRecord.ts` écrit `group_count` (hors `migrations.ts` et fixtures) ; dans `sessionStatesRepo.ts`, une seule chaîne nomme le brouillon (la lecture attendue) et aucune ne supprime un créneau ou une saison.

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
| Saison inactive | Refus partout ; rétablir admis | Même règle pour les trois actions : `NOT_FOUND` hors de la saison active, rétablir compris (test « rétablir puis annuler à nouveau ») | Contradicteur : une séance rétablie en saison inactive ne pouvait plus être annulée ni préparée | changée après contradiction |
| Préparation sans statut | Refus ; acceptée | Acceptée | Une séance peut être préparée sans excusé | à relire |
| Préparer alors qu'un appel est en cours | Refus ; brouillon ignoré | Refus `DRAFT_IN_PROGRESS`, rien d'écrit (même lecture que l'annulation) | `/code-review` : la ligne préparée faisait refuser l'enregistrement de l'appel en cours (`ALREADY_RECORDED`) | changée après revue |
| Annulée → non planifiée (et inversement) | Accepté ; refusé | Refusé (`SESSION_CANCELLED`, `SESSION_UNSCHEDULED`) | `canCancel` du 048 : « seulement après Rétablir » | à relire |
| Groupes d'une séance non enregistrée | Écrits à la création ; réécrits à chaque écriture | Réécrits à chaque écriture (préparer, annuler, non planifier) : groupes actifs du créneau | Fiche 054 : « groupes actifs du créneau à l'écriture » | à relire |
| Texte de `DRAFT_IN_PROGRESS` pour un refus d'annuler | Nouveau texte ; texte actuel | Texte actuel, « Un autre appel est en cours. » | Code imposé par le porteur ; l'écran du 056 pourra préciser son message | en attente du porteur |
| `get` | Toutes les présences ; inscrits encore valables | Séance non enregistrée : membres non archivés, inscrits à la date à un groupe actif du créneau (et de sa saison) ; séance enregistrée : tous ses statuts ; triés par identifiant | Même périmètre que `prepare` ; une séance enregistrée garde ses présences (EX-18), filtre retiré après la 2e passe de `/code-review` | changée après revue |
| Vérification d'inscription | Mise en commun maintenant ; dupliquée | Dupliquée (`checkEnrolled`, même requête que `sessionRecord.ts`) | `sessionRecord.ts` hors de ce morceau ; mise en commun au 054b | à relire |
| État inconnu en base (copie modifiée) | Traité comme absent ; refus | `NOT_FOUND` | SEC-10 : jamais traité comme modifiable | à relire |
| Heure passée au dépôt par le hook | Dernier relevé de `useLocalNow` ; lue au moment de l'action | Lue au moment de l'action (`new Date()`, `toIsoDate`, `toLocalTime`, comme `useRollCall`) ; la lecture ne dépend pas de l'heure et ne se relance pas chaque minute | Contradicteur et revue : le relevé (toutes les 15 s) pouvait laisser préparer une séance déjà commencée | changée après contradiction |
| Gardes d'état dans le SQL (revue de sécurité F1) | Lecture dans la transaction seule ; gardes dans chaque écriture | Gardes : `UPDATE … WHERE state = <état lu> AND state <> 'recorded'`, `DELETE`/`UPDATE … AND state IN ('cancelled', 'unscheduled')` au rétablissement, effacement des présences seulement sur une séance préparée ou fermée ; `expectChanged` (sinon `NOT_FOUND`, transaction annulée) | Défense en profondeur ; testé avec une base qui ment sur l'état lu | à relire |
| Rétablir : vérification de la séance (2e passe de `/code-review`) | État seul ; comme les autres écritures | Comme les autres écritures (`target` : date encore sur le créneau, saison active, groupe actif ; sinon `NOT_A_SLOT_SESSION` ou `NOT_FOUND`) ; refus `DRAFT_IN_PROGRESS` pendant l'appel de cette séance ; préparée à nouveau, ses groupes et son heure sont réécrits | Une date retirée du créneau ne doit pas redevenir une préparation ; un appel en cours ne doit pas être bloqué | changée après revue |
| Heure de début d'une séance non enregistrée (2e passe de `/code-review`) | Heure de la création ; heure du créneau à chaque écriture | Heure du créneau à chaque écriture d'une ligne existante (`start_time` dans l'UPDATE gardé) ; `season_id` jamais changé | Une seule heure de début : celle que `canPrepare` vient de vérifier | changée après revue |
| Statuts gardés au rétablissement (revue de sécurité F2) | Tous ; ceux de `get` | Même périmètre que `get` (membres non archivés, encore inscrits à la date à un groupe actif du créneau) ; les autres présences sont effacées ; aucune gardée → ligne supprimée | ABS-03, ABS-05 : rien de caché ne revient ; ce qui revient est ce qu'on voit | à relire |
| Séance non enregistrée qui porte un `group_count` (copie fabriquée, revue de sécurité F3) | Remettre `group_count = NULL` à l'écriture (demande de revue) ; refuser la séance (`NOT_FOUND`) sans rien écrire | Refus `NOT_FOUND` : la séance n'est ni préparée, ni annulée, ni rétablie | Remettre NULL écrirait `group_count` hors de `sessionRecord.ts`, contre le garde-fou décidé par le porteur | décidée par le porteur le 2026-11-30 (option 1) |
| Garde-fous statiques resserrés (revue de sécurité M2, F4) | Motifs bruts ; SQL normalisé | Chaînes normalisées (commentaires SQL retirés, blancs réduits) ; `ON CONFLICT REPLACE` ajouté, `migrations.ts` compris ; `group_count` cherché dans toute chaîne qui contient UPDATE ou INSERT ; dans `sessionStatesRepo.ts`, exactement une chaîne nomme le brouillon, égale à la lecture attendue, et aucune ne supprime un créneau ou une saison | Détecteurs testés (`OR/**/REPLACE`, `DELETE FROM main.roll_call_drafts`, forme n-uplet) | à relire |
| `SESSION_NOT_STARTED` déclaré ici sans usage avant le 054c | Retiré ; gardé | Gardé | Plan validé par le porteur : fichiers partagés touchés une seule fois | contestée, maintenue : plan du porteur |
| `seasonsRepo.ts` l. 46 (séances de tous états hors des dates de la saison) | Ici ; au 058 | Au 058 | Pré-analyse | à relire |
| ABS-08 | Note nouvelle ; note du lot J4-2 | Couvert par la note du lot J4-2 (aucune donnée personnelle nouvelle) | Pré-analyse | à relire |

## Questions pour le porteur

Le point bloquant EX-14 a été tranché par le porteur le 2026-11-30 (voir « Décisions »).

- **Répondue par le porteur le 2026-11-30 : option 1.** Séance non enregistrée qui porte un `group_count` (seulement une copie fabriquée ; revue de sécurité F3). Options :
  1. **(recommandé, appliqué)** la refuser (`NOT_FOUND`) sans rien écrire ; la sauvegarde qui la contient sera refusée au 059. Le garde-fou « seul `sessionRecord.ts` écrit `group_count` » reste entier.
  2. Remettre `group_count = NULL` dans l'écriture de `sessionStatesRepo.ts` : la séance redevient utilisable, mais le garde-fou doit admettre une exception (`group_count = NULL` hors de `sessionRecord.ts`).

  Facile à défaire : aucune donnée réécrite. Le choix 2 se ferait sur un ticket.

## À reporter

- CHANGELOG : Séances : préparer, annuler, non planifier et rétablir une séance, côté données (écrans aux 055 à 057) ; garde-fous contre `REPLACE INTO`, les imports de fixtures et l'écriture de `group_count` hors de l'enregistrement (F-13, EX-36, EX-38).
- ARCHITECTURE §4.2 : `src/data/sessionStatesRepo.ts` (états `prepared`, `cancelled`, `unscheduled` ; `group_count` NULL ; une transaction par écriture) et `src/hooks/useSessionState.ts` ; garde-fous de `src/staticChecksSessions.test.ts` ; `sessionStatesRepo.ts` lit l'existence du brouillon (liste EX-14).
- SECURITE : SEC-05 (requêtes paramétrées du dépôt, noms piégés testés) ; garde-fou statique contre `REPLACE INTO` et `OR REPLACE`, qui contourneraient les déclencheurs du 053.
- 054c : `canRecord` appliqué à l'écriture ; signature `recordSession(db, now, input)` ; code `SESSION_NOT_STARTED` (texte déjà posé ici).
- 054b : passage `prepared` → `recorded` par UPDATE dans la transaction ; `isRecorded`, la carte « Maintenant » et l'écran passent ensemble à `state = 'recorded'` ; `slotSessions` supprimé ; vérification d'inscription mise en commun (`checkEnrolled` de `sessionStatesRepo.ts` et de `sessionRecord.ts`) ; groupes appelés (règle du 052) ; `SESSION_CANCELLED` et `SESSION_UNSCHEDULED` à l'enregistrement.
- 058 : `seasonsRepo.ts` l. 46 (séances de tous états hors des dates de la saison).
- 059 (à poser au porteur, touche la règle stricte du 043d) : `checkRows` refuse une séance préparée qui porte Absent ou Retard, une séance non enregistrée qui porte un `group_count`, et une séance dont `season_id` diffère de celle de son créneau.
- 058 : séances préparées ou annulées orphelines quand un créneau est supprimé (`slot_id` mis à NULL) ou que sa date d'effet avance (`schedule_from`) : à effacer avec la confirmation (EX-07, ABS-05).
- ETAT et PR du jalon (revue de sécurité M1) : le jalon ne part vers `main` qu'avec le 054b et le 058 ; aucun écran du 055 au 057 n'est fusionné avant le 054b.
- 054b (revue de sécurité F6) : borne du nombre de statuts d'une préparation ou d'un appel ; mise en commun de `checkEnrolled`.
- 056, 057 : `get` rend l'état d'une séance d'une saison inactive alors que toute écriture y répond `NOT_FOUND` : les écrans masquent les actions hors de la saison active.
- 058 : `membersRepo.ts` l. 173 et `seasonsRepo.deletionImpact` l. 179-180 comptent les séances préparées et annulées dans les confirmations de suppression (filtrer sur `recorded` ou les compter à part).
- 056 : message de `DRAFT_IN_PROGRESS` au refus d'annuler (« Un autre appel est en cours. » ne convient qu'à moitié : c'est l'appel de cette séance).

### Non vérifié

- Tout passe par Jest et `node:sqlite` ; rien n'a tourné sur expo-sqlite ni sous Hermes, et aucun écran n'utilise encore le dépôt.
- Le garde-fou `group_count` ne voit que des noms de colonne écrits en toutes lettres : la restauration (`backup.ts`) copie les colonnes par une liste calculée et n'est pas contrôlée par lui.
- Le détecteur `REPLACE` repère `OR REPLACE` dans toute chaîne : une chaîne de texte qui contiendrait ces mots serait signalée (aucune aujourd'hui).
- Séance préparée dont le créneau change d'heure sans nouvelle écriture : `start_time` de la ligne reste l'ancien jusqu'à la prochaine écriture (058).
