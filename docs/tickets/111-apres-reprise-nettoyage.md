# 111 — Après la reprise : relances héritées, cache hérité, copie de secours effacée à la première sauvegarde

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (effacement, notifications, sauvegarde) · Trivial : non

Dépend de : 110 · Lot : J6-6 · Fichiers touchés (avant découpage) : `src/data/legacy/legacyCleanup.ts`, `src/data/legacy/legacyCleanup.test.ts`, `src/hooks/useStartupCleanup.ts`, `src/hooks/useStartupCleanup.test.tsx`, `src/hooks/useBackupExport.ts`, `src/hooks/useBackupExport.test.tsx`, `src/data/expoNotifications.ts`, `src/data/expoNotifications.test.ts`, cette fiche — 9 fichiers.

Exigences : EX-44, EX-21, EX-28, EX-29 ; ABS-04, ABS-05 ; réponse du porteur du 2026-12-04 **Q4 (a)**.

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 1.3, § 4).

## Périmètre après découpage (décision du porteur du 2026-12-04)

Le 111 ne garde que **les relances de l'ancienne version et l'état du canal**. Le cache hérité et l'effacement de la copie de secours après une sauvegarde vont au **111f** ; l'effacement après une suppression ou une correction au **111g**. Les sections ci-dessous qui en parlent ne valent plus pour ce ticket.

- Relances de la 1.1.3 (identifiants UUID) annulées à chaque passe de `sync`, même après un échec ; relances de Ki&La reprogrammées si `reminder_enabled` est repris ; aucune demande de permission (EX-29).
- Notification de la 1.1.3 touchée : n'ouvre rien (tests au démarrage à froid et appli ouverte).
- Décision du porteur : `getNotificationChannelAsync` entre dans la liste fermée d'expo-notifications (et `src/staticChecksNotifications.test.ts`) ; un canal `relances` coupé affiche le bandeau existant de la permission refusée, sans texte nouveau.
- `expoNotifications.ts` et son test sont à 300 lignes : fonctions pures dans un fichier voisin qui n'importe pas expo-notifications ; nouveaux tests dans un nouveau fichier.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## But et contexte

Après une reprise réussie (110) restent : des relances programmées par la 1.1.3 sur le même canal `relances` (texte sans nom, données `{type:'relance', creneauId, date}`) ; des fichiers de `presence` dans le cache (`restauration-*.jvpresence`, PDF, CSV) ; la copie de secours `presence-secours.db`, gardée jusqu'à la première sauvegarde faite dans kila (Q4 a), puis effacée.

## À lire

- `docs/adr/ADR-010` (105) ; 110
- `src/hooks/useStartupCleanup.ts`, `src/hooks/useBackupExport.ts`, `src/data/backup.ts`, `src/data/expoNotifications.ts` (`cancelAllReminders`, reprogrammation)

## Ce qui change

- Fin de reprise : toutes les relances programmées sont annulées puis reprogrammées par kila selon les réglages repris (108b). Aucune boîte de permission au démarrage (EX-29) ; le réglage affiche l'état effectif.
- Appui sur une notification héritée (données au format de `presence`, reçue avant le premier lancement) : ignoré sans erreur, l'appli s'ouvre sur l'accueil.
- `legacyCleanup.ts` : au démarrage, après la reprise, suppression des fichiers hérités du cache (`restauration-*.jvpresence`, exports de `presence`) par motif fixe, dans le dossier de l'appli seulement.
- **Q4 (a)** : après une sauvegarde **réussie** dans kila (fichier écrit et vérifié, `last_backup_at` posé), la copie de secours et ses annexes sont supprimées. Un échec de la sauvegarde ne supprime rien.

## Critères d'acceptation

- [ ] Après la reprise, plus aucune relance de `presence` n'est programmée ; celles de kila le sont si `reminder_enabled` est repris à vrai.
- [ ] Notification au format de `presence` touchée : aucune erreur, aucun nom (ABS-04).
- [ ] Cache hérité vidé au démarrage ; rien d'autre n'est supprimé (test avec des fichiers voisins fictifs).
- [ ] Copie de secours présente → première sauvegarde réussie → copie absente ; sauvegarde en échec → copie présente.

## Tests attendus (test d'abord)

- `legacyCleanup.test.ts`, `useStartupCleanup.test.tsx`, `useBackupExport.test.tsx`, `expoNotifications.test.ts` complétés, vus en échec d'abord. Données fictives.

## Hors périmètre

- Tout effacer, écran d'échec, message de reprise (111b).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-6.
- Les relances programmées par la 1.1.3 survivent-elles à la mise à jour d'Android ? Non vérifié (analyse § 1.3) ; le code les annule dans tous les cas ; vérifié sur l'émulateur au 113.

## Décisions

| date | ticket | question | options | choix | raison | état |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111 | Quel état rend un canal `relances` coupé, permission accordée ? | « blocked » ; « denied » | « blocked » | Les deux affichent le bandeau existant ; avec « denied », activer l'interrupteur passerait par l'écran « Autoriser les notifications ? » puis une demande du système sans effet (la permission est déjà accordée) ; seuls les réglages du téléphone rallument le canal, comme un refus définitif | à relire |
| 2026-12-04 | 111 | Lecture du canal en échec ? | la permission seule compte (code `REMINDER_CHANNEL_READ_FAILED`) ; « unknown » | la permission seule compte | « unknown » éteindrait l'interrupteur d'une relance qui marche peut-être ; l'échec est journalisé par un code seul (ABS-04) | à relire |
| 2026-12-04 | 111 | Quand lire le canal ? | seulement permission accordée ; toujours | seulement permission accordée | Permission refusée : le bandeau s'affiche déjà ; un appel natif de moins | à relire |
| 2026-12-04 | 111 | Le test SEC-03 « une notification qui n'est pas une relance n'est jamais annulée » (`useRemindersGuards.test.tsx`) contredit le périmètre validé | annulation de tout ce qui sort du plan, avec garde-fou ; garder l'annulation des seules `relance-…` | annulation de tout ce qui sort du plan, avec garde-fou : le test est remplacé par les tests des relances UUID, et un test (`expoNotificationsLegacy.test.ts`) exige que `scheduleNotificationAsync` ne soit appelée que par `scheduleReminders`, avec `reminderIdOf` | Seule la 1.1.3 a laissé d'autres identifiants ; un futur type de notification fait échouer le garde-fou | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111 | Où mettre l'imitation de `getNotificationChannelAsync`, `src/__fixtures__/expoModules.ts` étant à 300 lignes ? | sortir l'imitation d'expo-notifications dans `src/__fixtures__/expoNotificationsFake.ts`, réexportée par `expoModules.ts` ; tasser le fichier | fichier voisin réexporté | Aucun des 8 fichiers de test qui l'importent ne change ; code déplacé tel quel, plus `NONE` et la lecture du canal | à relire |
| 2026-12-04 | 111 | Où tester la passe de `sync` sur les relances UUID ? | `useRemindersGuards.test.tsx` (déjà touché par le test remplacé) ; `useReminders.test.tsx` | `useRemindersGuards.test.tsx` | Tient le ticket à 10 fichiers | à relire |
| 2026-12-04 | 111 | Retirer les relances de la 1.1.3 déjà affichées dans la barre de notifications ? | non (hors périmètre) ; oui | non | Le périmètre validé ne le demande pas ; touchées, elles n'ouvrent rien (testé) ; `dismissStaleReminders` ne retire que les notifications dont la cible se lit | à relire |
| 2026-12-04 | 111 | Journal des annulations en échec ? | une ligne par passe (`REMINDER_CANCEL_FAILED`, `failedCount`), écrite par `sync` ; une ligne par échec dans `cancelReminder` | une ligne par passe | Demandé à la revue ; `cancelReminder` ne journalise plus, son seul appelant compte les échecs ; un échec n'arrête pas les autres annulations | à relire |
| 2026-12-04 | 111 | Test de l'appui sur une notification de la 1.1.3 dans `reminderTap.test.tsx` ou seulement dans l'adaptateur ? | adaptateur seul (`lastReminderTarget` pour le démarrage à froid, `onReminderTarget` pour l'appli ouverte) ; les deux | adaptateur seul | Le garde-fou et `useReminders.ts` (identifiant par `reminderIdOf`) font passer le ticket à 11 fichiers ; `useReminderTap` n'agit que sur une cible non nulle, donc le test de l'adaptateur couvre les deux chemins ; à remettre sur un ticket si le porteur veut le test de bout en bout | à relire |
| 2026-12-04 | 111 | Comment tester le bandeau d'un canal coupé, jest-expo simulant iOS ? | Android posé juste avant le retour au premier plan ; Android dès l'ouverture | juste avant le retour au premier plan | L'imitation de React Native rend sous Android un interrupteur sans rôle `switch` ; le test suit le vrai parcours (l'encadrant revient des réglages du téléphone) | à relire |
| 2026-12-04 | 111 | La fausse expo-notifications, à la recréation d'un canal ? | garder l'importance existante si elle est plus basse ; écraser | garder la plus basse | Comme Android : l'appli ne relève pas une importance baissée par l'encadrant ; testé (canal coupé puis recréé par la passe : toujours « blocked ») | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Après la reprise : relances programmées par l'ancienne version annulées, relances de Ki&La reprogrammées si elles étaient activées ; un appui sur une ancienne notification n'ouvre rien ; canal de notifications « Relances » coupé : bandeau de permission refusée (111). »
- ARCHITECTURE (couche données) : « `src/data/reminderRules.ts` : règles pures de l'adaptateur des relances (cible validée d'une notification, identifiant `relance-…`, état de la permission avec le canal `relances`), sans import d'expo-notifications. `getNotificationChannelAsync` entre dans la liste fermée de `expoNotifications.ts` (porteur, 2026-12-04). `scheduledReminderIds` rend tous les identifiants programmés : `useReminders` annule à chaque passe tout ce qui n'est pas gardé, relances UUID de la 1.1.3 comprises, avec un garde-fou : `scheduleNotificationAsync` n'est appelée que par `scheduleReminders`, avec `reminderIdOf` (porteur, 2026-12-04). Les échecs d'annulation d'une passe sont journalisés en une ligne (`failedCount`). Le canal n'est lu que sur Android. Imitation de test : `src/__fixtures__/expoNotificationsFake.ts`. »
- SECURITE.md, SEC-03 : « `getNotificationChannelAsync` entre dans la liste fermée d'expo-notifications ; `targetOfResponse` devient `targetOfTapped` (`src/data/reminderRules.ts`) ; l'annulation porte désormais sur toute notification programmée hors du plan, relances de la 1.1.3 comprises, avec un garde-fou : seule `scheduleReminders` programme, avec `reminderIdOf` (111). »
- DECISIONS.md : la ligne 028b (« n'annuler que les relances qui ne sont plus prévues », identifiants `relance-…`) est ajustée : toute notification programmée hors du plan est annulée, avec garde-fou (porteur, 2026-12-04, 111).

## Actions du porteur hors du dépôt

- Valider le plan.

## Résultats

- Périmètre après découpage seulement (relances de la 1.1.3, appui, canal). 10 fichiers, `reminderTap.test.tsx` non touché après la revue (voir Décisions).
- Tests vus en échec d'abord : relances UUID annulées à chaque passe (activée, désactivée, permission refusée, annulation en échec rejouée, sans `cancelAll` ni demande de permission) ; canal coupé (adaptateur et bandeau du réglage). Appui sur une notification de la 1.1.3 (à froid et appli ouverte, aucun nom au journal) : déjà refusé, tests ajoutés seulement (adaptateur).
- Corrections de la revue (tests d'abord) : garde-fou de `scheduleNotificationAsync` ; canal en MIN, LOW, DEFAULT ou HIGH : « granted » ; canal non lu si la permission est refusée, ni sur iOS ; un échec d'annulation n'arrête pas les autres, une ligne de journal par passe ; `useReminders` utilise `reminderIdOf`. Mutations tuées : `importance !== HIGH`, `break` après un échec, lecture du canal sans `Platform.OS`, lecture du canal permission refusée, identifiant écrit à la main dans `scheduleReminders`.
- `./scripts/test.sh` vert : 281 suites, 5612 tests (après les corrections de la revue).
- Non vérifié : sur un vrai Android, l'importance rendue pour un canal coupé (`NONE` d'après le code natif d'expo-notifications 58.1.10) ; la survie des relances de la 1.1.3 à la mise à jour (113, émulateur).

## Reports du lot J6-2 (intégration du 2026-12-04)

- Règle d'effacement de la copie de secours et de `jvp.preferences` (décision du porteur du 2026-12-04, ABS-05 entière, ADR-010 point 8) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Remplace « à la première sauvegarde » partout dans cette fiche. (titre, l. 13, l. 25 ; le code d'effacement couvre tous ces événements).

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Relances de la 1.1.3** (revue de sécurité du 106) : la 1.1.3 programme ses relances avec des UUID, sur le même canal `relances`. `sync` annule à chaque passe tout identifiant programmé qui ne commence pas par `relance-` ; une annulation unique qui échoue les laisserait pour toujours. Test avec un identifiant UUID.
- **Canal `relances`** (revue de sécurité du 106) : l'utilisateur a pu le couper dans la 1.1.3. Le réglage de la relance montre l'état effectif du canal, pas seulement la permission.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Dépend du 110b** (découpage du 110). Une base convertie sans saison active est acceptée (109).

## Reports du lot J6-5 (intégration du 2026-12-04)

- **110a** : effacer les annexes de `presence-secours.db` avec elle (règle d'ADR-010 point 8).
