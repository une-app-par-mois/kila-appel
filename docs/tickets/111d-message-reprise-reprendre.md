# 111d — Message « Vos données ont été reprises »

Statut : fait (#294) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111b, 111c, 111j · Lot : J6-6d · Fichiers touchés (estimation) : `src/app/reprise.tsx` (nouveau), `src/app/_layout.tsx`, `src/config/libelles/reprise.ts`, `src/hooks/useDatabase.ts` ou un module voisin (drapeau en mémoire), tests, fiche — environ 6 fichiers

Exigences : EX-44, EX-22, EX-45 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Le message « Vos données ont été reprises » (une seule fois, `done` et `resumed`), avec ses comptes. La séquence de « Reprendre les anciennes données » est au 111m, son écran et la ligne des Paramètres au 111n (découpage du porteur du 2026-12-04).

## Critères d'acceptation

- Message affiché une seule fois, comptes accordés (singulier et pluriel), lisibles d'un bloc par TalkBack ; `empty` : aucun message.
- Maquette de la reprise réussie respectée (« Continuer », « Faire une sauvegarde »).
- Aucun réglage écrit pour retenir l'affichage (ABS-03).

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111d | Comment retenir « une seule fois » ? | (a) drapeau en mémoire ; (b) réglage écrit | (a) : `offerUpgradeNotice` (`src/hooks/useUpgradeNotice.ts`) ne propose le message qu'une fois par lancement, pour `done` et `resumed`, mais pas un `resumed` vide (tous les comptes nuls hors `settings`, règle `isEmpty` exportée de `presenceUpgrade.ts`) ; « Continuer » ou « Faire une sauvegarde » le consomme ; ouverture en échec : code `UPGRADE_NOTICE_PUSH_FAILED`, l'accueil reste | ABS-03 : aucun réglage de plus ; au lancement suivant, la reprise finie n'a plus rien à annoncer (témoin et ancienne base effacés) ; un `resumed` vide est une reprise `empty` finie après une interruption | changée après contradiction (2026-12-05 : `resumed` vide exclu) |
| 2026-12-05 | 111d | Où vit le message ? | (a) route `src/app/reprise.tsx`, ouverte par `_layout.tsx` (`router.push`) une fois la pile montée ; (b) à la place de la pile, comme « Reprise en cours » | (a) | la pile est déjà prête ; « Continuer » revient à l'accueil sous le message, « Faire une sauvegarde » le remplace par Sauvegarde | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111d | Libellés | (a) `upgradeDone` dans `src/config/libelles/reprise.ts`, comptes et sortes de corrections factorisés dans `donnees.ts` (`countParts`, `correctionParts`) ; (b) copie des mots | (a) | un mot par notion : mêmes comptes et mêmes corrections que Restauration (116) | à relire (prévue par la pré-analyse) |
| 2026-12-05 | 111d | D'où viennent les comptes ? | (a) lus dans `kila.db` (membres, groupes, séances **enregistrées**) par `src/data/dataCounts.ts` ; (b) `summary.counts` de la reprise (séances de tout état) | (a) ; lecture en échec : le message sans la ligne des comptes, code `UPGRADE_NOTICE_LOAD_FAILED` | maquette et DECISIONS du 105b : « comptes d'EX-20 », les mêmes que Restauration, qui ne compte que les séances enregistrées ; `summary.counts.sessions` compterait aussi les séances préparées ou annulées | à relire |
| 2026-12-05 | 111d | Lecture d'un bloc par TalkBack | (a) ligne des comptes `accessible`, libellé « 1 membre, 3 groupes, 112 séances » ; (b) texte tel quel, avec « · » | (a) | un seul arrêt du lecteur d'écran, sans lire le point médian | à relire |
| 2026-12-05 | 111d | Retour Android sur le message | (a) comme « Continuer » (consomme, accueil) ; (b) sans effet ; (c) retour simple sans consommer | (a) | la maquette n'a pas de flèche ; le retour quitte le message comme « Continuer » | à relire |
| 2026-12-05 | 111d | `/reprise` ouvert sans message à annoncer (lien profond, déjà vu) | (a) l'accueil ; (b) écran vide | (a) | même règle que l'invitation à sauvegarder (014d) | à relire |
| 2026-12-05 | 111d | Pendant la lecture des comptes | (a) titre seul, puis tout l'écran ; (b) tout l'écran, comptes ensuite | (a) | TalkBack ne lit pas une carte qui change sous lui | à relire |
| 2026-12-05 | 111d | Corrections des réglages (`settings.corrections`, `unreadable`) | (a) non annoncées ; (b) une phrase de plus | (a) | la maquette n'a que les trois sortes (dates, fins d'inscription, caractères invisibles) ; rien d'absent n'est ajouté | à relire |
| 2026-12-05 | 111d | Destination des boutons | (a) maquette : « Faire une sauvegarde » → Sauvegarde (`/donnees`), « Continuer » → accueil ; (b) les deux vers Données (consigne du lancement) | (a) | la maquette fait foi (105b, DECISIONS du 2026-12-04) ; la consigne « les deux ouvrent Données » était une erreur de l'IA principale au lancement, ni un document validé ni une décision du porteur | à relire |
| 2026-12-05 | 111d | Retrait de la marque `legacy_safety_erase_pending` au début d'une reprise | (a) laissé au 111m ; (b) fait ici | (a) | la reprise du démarrage ne le demande pas (aucune marque possible avant la première ouverture de `kila.db`) ; c'est « Reprendre » (111m) qui en a besoin, et `startupUpgrade.ts` est hors de ce ticket | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (2.0.0, Ajouté) : « Message « Vos données ont été reprises », une seule fois après la reprise des anciennes données : comptes des membres, groupes et séances, corrections faites, « Faire une sauvegarde » et « Continuer » — ticket 111d (PR #…). »
- ARCHITECTURE (journal) : « 2026-12-05, ticket 111d (PR #…) : `src/app/reprise.tsx` (message « Vos données ont été reprises »), ouvert par `_layout.tsx` (`router.push('/reprise')`) une fois la pile montée si `offerUpgradeNotice(database.upgrade)` (drapeau en mémoire de `src/hooks/useUpgradeNotice.ts`, `done` et `resumed` seulement, consommé par « Continuer » ou « Faire une sauvegarde », jamais écrit : ABS-03) ; comptes d'EX-20 lus par `src/data/dataCounts.ts` (`countData`) ; `countParts` et `correctionParts` exportés par `src/config/libelles/donnees.ts`, partagés avec Restauration. »

- Dette : `countData` (`src/data/dataCounts.ts`) reprend `summarize` de `backupCheck.ts` : à réunir sur un ticket.
- Séance de clôture : les corrections des réglages (par exemple une conservation ramenée au défaut) ne sont pas annoncées par le message ; la maquette ne montre que trois sortes de corrections. Le porteur pourra décider s'il veut les voir (décision du 109).

## Résultats

- Corrections après revue et contradiction : `resumed` vide sans message ; retour Android puis `/reprise` rouvert sans message ; `offerUpgradeNotice` deux fois de suite (le second rend faux) ; nettoyage du démarrage retardé (aucun message avant sa fin) ; ouverture en échec (code au journal) ; `src/data/dataCounts.test.ts` (séance préparée et séance annulée non comptées). Mutations « retour sans `onContinue` » et « sans `WHERE state = 'recorded'` » tuées.
- `src/appTests/upgradeNotice.test.tsx` (12 tests au départ, 16 maintenant) : `done` (textes de la maquette, comptes, corrections, ordre des boutons), lecture d'un bloc (libellé sans « · »), accords singulier et pluriel, sans correction, `resumed`, `empty`/`none`/`kept` sans message, « Continuer » puis plus de message, « Faire une sauvegarde » vers `/donnees` puis plus de message, retour Android, aucun réglage écrit (ABS-03).
- Non vérifié : rendu sur un appareil et lecture réelle par TalkBack (pas d'émulateur pour ce ticket) ; reprise réelle d'une `presence` 1.1.3 (ticket 112).

## Reports du lot J6-6 (intégration du 2026-12-04)

- Décision du porteur du 2026-12-04 (114) : après une reprise réussie depuis « Reprendre », l'ancienne base mise de côté **devient la copie de secours** (maquette 105b) et suit la règle d'effacement ; elle n'est pas effacée tout de suite (le critère « Après réussite, l'ancienne base est effacée » est remplacé). `jvp.preferences` suit la même règle.
- « Reprendre » n'utilise pas `exclusive` tel quel : il est **refusé** pendant une reprise, pas mis en file.
- Quand `presence-illisible.db` redevient la copie de secours : annexes d'abord, base en dernier, avec un test.
- Si `presence-illisible.db` existe déjà (cas `kept` après une mise de côté), « Reprendre » part de celle-ci.
- La politique (114) décrit ce comportement : la tenir vraie.

## Reports du lot J6-6c (intégration du 2026-12-04)

- Précaution de la revue de sécurité du 111k : retirer la marque `legacy_safety_erase_pending` (`settingsRepo(db).clearSafetyErasePending()`) au début de toute reprise (« Reprendre les anciennes données »), pour qu'une marque restée après un effacement en échec n'efface pas la nouvelle copie de secours avant toute sauvegarde des données reprises.

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Le 111d est découpé en trois tickets : 111d (message), 111m (séquence de « Reprendre »), 111n (écran « Reprendre ? » et ligne des Paramètres).
