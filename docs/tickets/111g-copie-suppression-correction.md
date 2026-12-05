# 111g — Copie de secours effacée après une suppression ou une correction (organisation)

Statut : fait (#293) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111k · Lot : J6-6d · Fichiers touchés (estimation) : `src/hooks/safetyCopyTrigger.ts` (nouveau) et son test, `src/hooks/useMembers.ts`, `useContacts.ts`, `useGroups.ts`, `useSlots.ts`, `useSeasons.ts`, `useErase.ts` (purge), tests, fiche — environ 10 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Chaque suppression ou correction de l'organisation (membres, inscriptions, contacts, groupes, créneaux, saisons, purge) efface la copie de secours. Les séances et les présences sont au 111o (découpage du porteur du 2026-12-04).

## Critères d'acceptation

- Un test par déclencheur ; le nom d'un groupe et le commentaire de séance n'effacent rien.
- Effacement après l'écriture réussie, jamais avant ; échec : code au journal, nouvel essai au déclencheur suivant.
- La PR du jalon vers `main` vérifie que ce ticket est fusionné (ABS-05, politique du 114).

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111g | Plan de la zone sensible | (a) validé ; (b) corrections | (a) : effacement après l'écriture réussie, par la file `exclusive`, sans bloquer l'écran, ne rejette jamais ; point d'accroche commun `safetyCopyTrigger.ts` ; marque posée avant | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111g | Factoriser ou réutiliser le cycle marque, effacement, retrait | (a) réutiliser `eraseSafetyCopyAfterBackup` (`useStartupCleanup.ts`) tel quel ; (b) le renommer ou le déplacer | (a) : `afterErasingChange(db)` l'appelle ; ni `useBackupExport.ts` ni `useStartupCleanup.ts` modifiés | Même règle exacte que la sauvegarde (marque gardée sur `failed` et `skipped`) ; aucun fichier commun avec l'agent du 111l ; le nom parle de sauvegarde, à renommer plus tard si besoin | à relire |
| 2026-12-04 | 111g | Rejet inattendu du cycle (la fonction réutilisée ne rejette pas aujourd'hui) | (a) attrapé, code `LEGACY_SAFETY_TRIGGER_FAILED` ; (b) laissé remonter | (a) | « Ne rejette jamais » : un `void` ne doit pas laisser une promesse rejetée ; ABS-04 : un code seul | à relire |
| 2026-12-04 | 111g | Forme du branchement dans les hooks | (a) `change(…).then(thenEraseSafetyCopy(db))` ; (b) drapeau dans chaque `useChange` | (a) | `useChange` reste identique dans les cinq hooks ; l'effacement part après `notifyDataChanged()` et seulement si l'écriture a réussi | à relire |
| 2026-12-04 | 111g | Modification d'un créneau sans nombre de séances annoncé (`expected` absent : le dépôt efface sans compter) | (a) copie effacée ; (b) rien | (a) | Le nombre de séances effacées est inconnu ; ABS-05 penche pour l'effacement. L'écran passe toujours `expected` : cas des appels internes seulement | à relire |
| 2026-12-04 | 111g | Contact enregistré sans changement (le formulaire n'en compare pas les valeurs) | (a) copie effacée quand même ; (b) saisie comparée au contact déjà chargé | (b) : `useContact.update` normalise la saisie comme à l'enregistrement (`validateContact`) et la compare au contact chargé ; inchangée, rien n'est écrit ni effacé ; refusée, l'écriture part et rend son message comme avant | Même règle que la fiche d'un membre, qui n'écrit que si une valeur change (contradicteur) | changée après contradiction |
| 2026-12-05 | 111g | Moment où part la marque (revue de sécurité, point 1 : les tests ne voyaient pas un appel placé sous le verrou) | (a) `afterErasingChange` lance `eraseSafetyCopyAfterBackup` à l'appel même ; (b) après un tour de file de promesses | (a) : la marque part dès l'appel ; les tests notent `fileLock.holder()` à ce moment et le veulent `null` | Un appel placé avant `notifyDataChanged()` ou sous le verrou devient visible et fait échouer un test | à relire |
| 2026-12-04 | 111g | Purge : effacement sous le verrou commun `erase` ou après | (a) après sa libération, sans l'attendre ; (b) sous le verrou | (a) | Plan validé (sans bloquer l'écran) ; la file `exclusive` protège déjà les fichiers hérités ; un export ou une restauration peut reprendre tout de suite | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Modifié) : « La copie de secours de l'ancienne version et ses réglages sont aussi effacés après chaque suppression ou correction de l'organisation : membre modifié ou supprimé, retrait d'un groupe, inscription annulée, contact modifié ou supprimé, groupe, créneau ou saison supprimé, créneau modifié qui efface des séances, purge (111g). »
- `docs/ARCHITECTURE.md` : « `src/hooks/safetyCopyTrigger.ts` : point d'accroche des suppressions et des corrections (111g, 111o) ; `afterErasingChange(db)` pose la marque `legacy_safety_erase_pending`, efface par `eraseSafetyCopyLocked()` (via `eraseSafetyCopyAfterBackup`) et ne rejette jamais ; `thenEraseSafetyCopy(db)`, chaîné après l'écriture et `notifyDataChanged()`, lance l'effacement sans l'attendre (`useMembers`, `useContacts`, `useGroups`, `useSlots`, `useSeasons`, `useErase`). »
- Pour le 111o : brancher les séances et présences par `change(…).then(thenEraseSafetyCopy(db))`, ou `void afterErasingChange(db)` après `notifyDataChanged()` ; imiter `@/hooks/useStartupCleanup` (`eraseSafetyCopyAfterBackup`) dans les tests des hooks, comme `src/hooks/safetyCopyTriggers.test.tsx`.
- Code de journal nouveau : `LEGACY_SAFETY_TRIGGER_FAILED`.
- Sur un ticket : renommer `eraseSafetyCopyAfterBackup` (`useStartupCleanup.ts`), qui sert aussi aux suppressions et aux corrections (par exemple `eraseSafetyCopyAfterChange`), avec ses appels dans `useBackupExport.ts` et `safetyCopyTrigger.ts`.
- Pour le 111o : vérifier l'effet de `rewriteKeptSessions` (`slotsRepo.update`, créneau modifié avec `expected` à 0, donc sans effacement de la copie) sur les présences d'une séance préparée.
- Politique de confidentialité et déclarations des stores (ABS-08) : inchangées ; la politique décrit déjà l'effacement au premier des événements (`docs/CONFORMITE.md`, ligne « Reprise de l'ancienne version »).
- La PR du jalon vers `main` vérifie que ce ticket est fusionné (critère d'acceptation, ABS-05).

## Résultats

- Déclencheurs (un test `ABS-05` chacun, `src/hooks/safetyCopyTriggers.test.tsx`) : `useMember` `update` (donc aussi `updateOnLeave`), `remove`, `withdraw`, `cancel` ; `useContact` `update`, `remove` ; `useGroup` `remove` ; `useSlot` `remove` (rendu `null`), `update` écrite avec `expected > 0` ou sans `expected` ; `useSeasons` `remove` ; `useErase` `purgeNow` réussie. Chaque test vérifie que l'effacement part après le rechargement des écrans.
- Non-déclencheurs testés : membre créé, archivé, désarchivé, inscrit ; contact créé, contacts réordonnés ; groupe renommé, archivé, désarchivé ; créneau créé, modifié sans séance effacée (`expected` 0), modification ou suppression refusée (impact changé, rien d'écrit) ; saison créée, modifiée, activée ; conservation changée ; purge en échec ; écriture en échec (membre, contact, groupe, saison).
- Chemins d'écriture vérifiés et écartés :
  - `enrollmentsRepo.enroll`, `membersRepo.create`, `archive`, `unarchive`, `memberImportRepo` (création et désarchivage seulement) : rien n'est effacé ni corrigé ;
  - `groupsRepo.create`, `rename`, `archive`, `unarchive` : le nom d'un groupe est exclu (décision du porteur) ;
  - `seasonsRepo.create`, `createFirst`, `activate`, `update` : `update` refuse des dates qui laisseraient des données dehors (`expectDatesFit`), rien n'est effacé ;
  - `slotsRepo.create` ; `slotsRepo.update` avec `expected` 0 (les séances gardées peuvent changer d'heure : ce n'est ni une suppression ni une correction d'un membre ou d'un contact) ;
  - `settingsRepo` (conservation, relances, dates) ;
  - séances, appels, brouillons, présences, commentaire de séance : 111o ;
  - restauration : 111l ; Tout effacer : 111i (efface déjà les fichiers hérités).
- `afterErasingChange` (`src/hooks/safetyCopyTrigger.test.ts`) : marque, effacement puis retrait dans cet ordre ; retrait sur `erased` et `none`, marque gardée sur `failed` et `skipped` ; marque non posée : effacement quand même ; rejet inattendu : aucun rejet, code seul.
- Corrections après revue et contradiction (2026-12-05) :
  - contact enregistré sans changement : rien écrit, rien effacé (test `ABS-05`) ;
  - verrou commun libre au moment de l'effacement, vérifié à chaque déclencheur (`fileLock.holder()` noté par l'imitation) ; effacement sans fin : `purgeNow` et la suppression d'un groupe se terminent quand même ;
  - un `it.each` couvre l'écriture en échec de chaque déclencheur des hooks (membre modifié ou supprimé, retrait, annulation, contact modifié ou supprimé, groupe, créneau modifié ou supprimé, saison) ;
  - mutants tués, vérifiés un par un : effacement de la purge avant `notifyDataChanged()`, dans le `try` (verrou tenu), avec `await` ; `.finally` au lieu de `.then` (retrait d'un groupe) ; hooks qui attendent l'effacement.
  - fichiers : toujours les 10 mêmes.
- `./scripts/test.sh` vert (premier passage) : 298 suites, 5961 tests. Un premier passage a vu échouer le test de durée de `memberImportDuplicates.test.ts` (NF-08) sous une charge de 20 (agents en parallèle) ; il passe seul et au second passage complet.
- `./scripts/test.sh` vert après les corrections : 298 suites, 5969 tests.

## Reports du lot J6-6 (intégration du 2026-12-04)

- Décision du porteur du 2026-12-04 (114) : **toute suppression ou modification de présences** efface aussi la copie de secours : rétablir une séance annulée (`sessionStatesRepo.ts`), préparer à nouveau, séance préparée qui devient l'appel (`sessionRecord.ts`), modifier un statut d'une séance enregistrée (`sessionsRepo.ts`). Redécouper si le ticket dépasse 10 fichiers.

## Reports du lot J6-6c (séance du 2026-12-04)

- Réutiliser `eraseSafetyCopyLocked()` du 111k ; même règle de dernière copie et de cas `kept` que le 111l.

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Aucune mise de côté pour une suppression ou une correction : la copie de secours est effacée (`kila.db` garde les données reprises). La « règle de dernière copie » du 111l ne s'applique pas ici.
- La marque `legacy_safety_erase_pending` est posée avant l'effacement, pour que le nouvel essai au démarrage (111k) reprenne un effacement interrompu.
- Découpage en deux tickets : 111g (organisation) et 111o (séances et présences).
- Plan validé : effacement après l'écriture réussie, par la file `exclusive`, sans bloquer l'écran, ne rejette jamais ; point d'accroche commun `safetyCopyTrigger.ts` ; rien sur le nom d'un groupe, le commentaire de séance, l'archivage, l'annulation d'une séance.
- Déclencheurs de ce ticket (pré-analyse) : `members.update`, `members.remove`, `enrollments.withdraw`, `enrollments.cancel` ; contacts `update` et `remove` ; groupes `remove` ; créneaux `remove` et `update` qui efface des séances (`expected > 0`, sans toucher `slotsRepo.ts`) ; saisons `remove` ; purge (`purgeNow`).
