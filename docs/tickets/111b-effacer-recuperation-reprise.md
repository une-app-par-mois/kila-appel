# 111b — Tout effacer, écran de récupération et message de la reprise

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (Tout effacer, ABS-05 ; écran de récupération, EX-22) · Trivial : non

Dépend de : 110, 105b (maquette validée) · Lot : J6-6 · Fichiers touchés (avant découpage) : `src/hooks/useErase.ts`, `src/hooks/useEraseAll.test.tsx`, `src/hooks/useRecovery.ts`, `src/ui/Recovery.tsx`, `src/ui/recovery.test.tsx`, `src/app/reprise.tsx` (message de fin), `src/app/tout-effacer.tsx`, `src/config/libelles/reprise.ts`, `src/appTests/legacyUpgrade.test.tsx`, cette fiche — 10 fichiers.

Exigences : EX-22, EX-23, EX-44 ; ABS-04, ABS-05 ; SEC-11 ; réponses du porteur du 2026-12-04 Q3 (a) (corrections comptées sans nom), Q4 (a).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5 ; découpé du 111 de l'analyse pour rester sous 10 fichiers).


## Périmètre après découpage (décision du porteur du 2026-12-04)

Le 111b ne garde que **les écrans de la reprise au démarrage** : « Reprise en cours » (`upgrading`) et « Reprise impossible » (`upgradeFailed`) avec « Réessayer » (`retryUpgrade`) et « Commencer sans les anciennes données », branchés dans `src/app/_layout.tsx`. Il débloque la piste interne. Le reste va aux tickets : « Restaurer » depuis l'échec au **111c** ; message de réussite, `kept` et « Reprendre les anciennes données » au **111d** ; Tout effacer au **111e**. Les sections ci-dessous qui en parlent ne valent plus pour ce ticket.

- « Commencer sans » met l'ancienne base de côté (`presence.db` → `presence-illisible.db`, annexes d'abord, sans écrasement, SHA-256 identique), après l'effacement de l'import et du témoin ; renommage interrompu terminé au démarrage suivant. Une `kila.db` lisible existante est ouverte telle quelle, jamais effacée.
- Décision du porteur : cause `too_large` : « Réessayer » masqué, 2e phrase « Vous pouvez restaurer une sauvegarde (de Ki&La ou de l'ancienne version), ou commencer sans les anciennes données. »
- Décision du porteur : base abîmée juste après `done` : avant « Repartir de zéro », `presence-secours.db` est renommée en `presence-illisible.db` (reprenable au 111d, effacée seulement par Tout effacer).
- La copie de secours suit la règle étendue (aucun effacement ici).
- Écran de reprise seulement si une ancienne base existe ; retour Android sans effet pendant la reprise ; aucun code ni nom de fichier à l'écran.
- Nouvelles actions dans des fichiers voisins (`useDatabase.ts` à 289 lignes, `Recovery.tsx` à 193).

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## But et contexte

Ce que l'utilisateur voit de la reprise, et ce que « Tout effacer » efface en plus. Les textes et la disposition viennent de la maquette du 105b, mot pour mot.

## À lire

- Maquette du 105b (états 2, 3 et 5) ; `docs/PRD.md` EX-22, EX-23, EX-44
- `src/hooks/useErase.ts`, `src/app/tout-effacer.tsx`, `src/hooks/useRecovery.ts`, `src/ui/Recovery.tsx`
- 110 (`expoLegacyFiles.ts`, états de `useDatabase`)

## Ce qui change

- **Tout effacer** (ABS-05) efface aussi, s'ils existent : `presence.db` et ses annexes, `presence-secours.db` et ses annexes, `presence-lecture.db`, `kila-import.db`, le fichier MMKV `jvp.preferences` et son `.crc`, l'ancienne base mise de côté (ci-dessous). L'écran liste ces éléments quand ils existent (maquette, état 5).
- **Reprise réussie** : écran `reprise` une seule fois, comptes et nombre de corrections, aucun nom (maquette, état 2).
- **Reprise impossible** (maquette, état 3) : « Réessayer » relance la reprise ; « Restaurer une sauvegarde » ouvre la restauration existante (kila, ou `.jvpresence` après le 116) ; le troisième bouton (choix du porteur à la séance de lancement du J6-3) met l'ancienne base de côté **sans la modifier** (renommage en `presence-illisible.db`, annexes comprises) et ouvre une base kila neuve ; ce fichier n'est effacé que par Tout effacer.
- Aucun message technique, aucun nom de fichier, aucun code SQLite à l'écran ni dans les journaux.

## Critères d'acceptation

- [ ] Tout effacer après une reprise : plus aucun fichier hérité dans le dossier de l'appli (test sur dossier temporaire avec tous les fichiers fictifs présents).
- [ ] Tout effacer sans fichier hérité : comportement d'avant inchangé (tests existants verts).
- [ ] Message de reprise affiché une fois, puis plus jamais ; textes identiques à la maquette ; TalkBack lit les comptes.
- [ ] Reprise impossible : les trois choix fonctionnent ; l'ancienne base mise de côté est octet pour octet identique (SHA-256).
- [ ] Grande taille de texte et 320 dp : aucun mot coupé (NF-05, NF-06).

## Tests attendus (test d'abord)

- `useEraseAll.test.tsx`, `recovery.test.tsx`, `legacyUpgrade.test.tsx` vus en échec d'abord. Données et fichiers fictifs.

## Hors périmètre

- Étapes de la reprise (110), nettoyage du cache et copie de secours après sauvegarde (111), restauration `.jvpresence` (116).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-6.

## Décisions

| date | ticket | question | options | choix | raison | état |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111b | Découpage du 111b (13 fichiers prévus, plus de 10) | (a) 111b données et 111h écrans ; (b) entier avec dérogation ; (c) libellés dans `recuperation.ts` | (a) : le 111b garde la mise de côté (`legacySetAside.ts`), le verrou commun et les actions de `startupUpgrade.ts`, le branchement expo et ses leurres ; le 111h prend le layout, les écrans, les libellés et `useDatabase.ts` | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111b | « Commencer sans » quand `presence-illisible.db` existe déjà | (a) rien n'est écrasé, `presence.db` reste en place (issue `kept`) et `kila.db` s'ouvre, puis `kept` au démarrage suivant ; (b) échec, l'écran reste | (a) | Rien n'est perdu ni écrasé (sans le témoin, `presence.db` n'est jamais effacée) ; (b) bloquerait l'utilisateur jusqu'au 111c | à relire |
| 2026-12-04 | 111b | Moment où un renommage interrompu est terminé | (a) avant chaque reprise, dans `expoUpgradePresence` (démarrage et « Réessayer ») ; (b) au démarrage seulement | (a) | « Réessayer » lirait sinon une `presence.db` privée de son `-wal` déjà renommé | à relire |
| 2026-12-04 | 111b | Source d'un renommage interrompu | (a) `presence.db` si elle existe, sinon `presence-secours.db` ; (b) le noter dans un fichier | (a) | La copie de secours n'est renommée que si `presence.db` n'existe plus (après la reprise) ; aucun fichier de plus | à relire |
| 2026-12-04 | 111b | Fin d'un renommage interrompu impossible | (a) reprise en échec (`invalid`), code `LEGACY_SET_ASIDE_FINISH_FAILED`, rien d'autre de touché ; (b) reprise lancée quand même | (a) | Une reprise sur une base privée de ses annexes donnerait des données fausses | à relire |
| 2026-12-04 | 111b | Annexes mises de côté sans leur base ni aucune source | (a) gardées telles quelles ; (b) effacées | (a) | Aucun effacement hors des cas prévus (ABS-05, Tout effacer au 111e) | à relire |
| 2026-12-04 | 111b | Verrou commun | (a) file d'attente : chaque opération attend la fin de la précédente ; (b) refus d'une opération pendant une autre | (a) | Un appui pendant la reprise n'est jamais perdu, et deux opérations ne se chevauchent jamais ; `runUpgrade` rend toujours la reprise en cours | à relire |
| 2026-12-04 | 111b | Copie de travail `presence-lecture.db` dans « Commencer sans » (revue de sécurité) | (a) effacée avec ses annexes, avec l'import, avant le témoin ; (b) laissée à la reprise suivante | (a) | — | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111b | Échec avant la disparition du témoin (revue de sécurité) | (a) issue distincte `failedBeforeMarker`, `kila.db` jamais ouverte alors (111h) ; (b) même issue que l'échec du renommage | (a) | ADR-010 point 4 : `kila.db` ne s'ouvre qu'une fois le témoin disparu | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111b | Nom de l'action verrouillée de `startupUpgrade.ts` (contradicteur, constat 7) | (a) `setAsideLegacyLocked` ; (b) `startWithoutLegacy`, homonyme de l'action de `useDatabase` | (a) | Deux fonctions du même nom prêtaient à confusion | changée après contradiction |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Commencer sans les anciennes données : l'ancienne base est mise de côté, intacte, sans rien écraser ; un renommage interrompu est terminé au lancement suivant (111b). »
- `docs/ARCHITECTURE.md` : « `src/data/legacy/legacySetAside.ts` : mise de côté de l'ancienne base et de la copie de secours en `presence-illisible.db` (annexes d'abord, sans écrasement) ; `src/hooks/startupUpgrade.ts` : verrou commun de la reprise et des mises de côté (111b). »
- `docs/PRD.md` : EX-23 citée avec les fichiers hérités (déjà prévu au 105, reste pour le 111e).
- 111d (revue du 111b) : « Reprendre les anciennes données » n'utilise pas `exclusive` tel quel : il doit être **refusé** pendant une reprise, pas mis en file ; quand `presence-illisible.db` redevient la copie de secours, annexes d'abord et base en dernier, avec un test ; si `presence-illisible.db` existe déjà, « Reprendre » part de celle-ci.
- 111e (revue du 111b) : effacement des fichiers hérités, annexes d'abord et base en dernier ; une annexe `presence-illisible.db-*` orpheline bloque « Commencer sans » et la reprise : à traiter.
- 111f (revue du 111b) : « Repartir de zéro » avec `kept` laisse `presence-secours.db` comme seule trace des données reprises ; à protéger de l'effacement automatique.
- `ETAT.md` : aucune construction sur la piste interne avant le 111e (décision du porteur du 2026-12-04).

## Actions du porteur hors du dépôt

- Valider le plan.

## Résultats

- 2026-12-04 (111b, données) : `legacySetAside.ts` (mise de côté, fin d'un renommage interrompu), verrou commun et actions `setAsideLegacyLocked` (ex-`startWithoutLegacy`), `setAsideSafetyCopy` dans `startupUpgrade.ts`, branchement expo (`expoSetAsideLegacy`, `expoSetAsideSafety`, `expoLegacyPresent`, fin du renommage dans `expoUpgradePresence`). Tests : `legacySetAside.test.ts` (16 après la revue : copie de travail effacée, `failedBeforeMarker`, ordre des sources de `finishSetAside` ; mutation `[SAFETY, LEGACY]` tuée), `expoLegacySetAside.test.ts` (10, leurres compris : `expoLegacyFiles.test.ts` est à 299 lignes), `startupUpgrade.test.ts` (6). `./scripts/test.sh` vert. Les écrans sont au 111h.

## Reports du lot J6-2 (intégration du 2026-12-04)

- Ligne « Reprendre les anciennes données » dans Paramètres, tant que `presence-illisible.db` existe : elle permet de réessayer la reprise des anciennes données depuis cette base (décision du porteur du 2026-12-04, EX-22). Code dans ce ticket.
- Libellé du troisième bouton : « Commencer sans les anciennes données » (EX-22).

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Libellés** (105b, maquette validée le 2026-12-04) : `reprise-impossible` (dont la variante « place manquante »), la phrase de `tout-effacer` et la ligne de `parametres` sont repris mot pour mot. La phrase d'aide ne promet rien sur l'effacement (« Seul Tout effacer les efface » retiré après contradiction).
- **Après « Reprendre les anciennes données »** (Q1 du porteur) : l'ancienne base mise de côté devient la copie de secours, et la ligne disparaît de Paramètres.
- **Texte trop long** (105b, 108) : une base refusée pour un texte de plus de 64 Kio ne laisse que « Restaurer une sauvegarde » ou « Commencer sans les anciennes données ».

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Dépend du 110b** (découpage du 110).
- **109** : raisons de refus `too_long`, `required`, `date`, `reference`, `phone`, `rule`, `verification` ; corrections `{ date, fin, invisible }` (maquette 105b) ; `settings.corrections` et `settings.unreadable`, à afficher ou non.
- **110a** : cause `too_large` (texte de plus de 64 Kio ou base de plus de 50 Mo) : ne pas proposer « Réessayer » en vain ; cause `space` : variante « place manquante ». Une `kila.db` sans témoin à côté de `presence.db` est un état à rendre ici (installation par-dessus, restauration depuis « reprise impossible »).
- **110b** : l'issue de la reprise (comptes, corrections) reste en mémoire seulement ; si l'appli est tuée avant le message, il est perdu.

## Reports du lot J6-5 (intégration du 2026-12-04)

- **Contrat** (décision du porteur du 2026-12-04, 110a) : « Restaurer une sauvegarde » et « Commencer sans les anciennes données » effacent d'abord `kila-import.db`, puis le témoin, et seulement ensuite font leur action ; le renommage de `presence.db` en `presence-illisible.db` emporte ses annexes. Un échec après le témoin à côté d'une `kila.db` se répète à chaque lancement sans rien effacer : ces deux choix en sont la sortie.
- **110a** : `resumed` rend le résumé gardé dans le témoin ; une ancienne base avec une saison seule donne `done` avec « 0 membres · 0 groupes · 0 séances » : décider de l'affichage ; causes `space`, `too_large` (texte trop long compris, en attente du porteur), `invalid`.
- **116** (contradicteur) : sur « reprise impossible », `useRecovery` fournit `settings()` depuis le lecteur MMKV du 108b quand le fichier se lit, sinon les valeurs par défaut de Ki&La (relance de l'ancienne version non coupée sans prévenir).

## Reports du lot J6-5b (intégration du 2026-12-04)

- `upgradeFailed` et `retryUpgrade()` (`useDatabase`) ne sont pas encore affichés : le layout montre la vue neutre de démarrage, sans bouton ; à brancher sur l'écran « Reprise impossible » (Réessayer, Restaurer, Commencer sans). `ready.upgrade` porte `none`, `kept`, `done`, `empty` ou `resumed` (message de la reprise).
- « Reprendre les anciennes données » passe par `runUpgrade` (`src/hooks/startupUpgrade.ts`), donc par le même verrou ; jamais d'appel direct à `upgradePresence`.
- Après `done`, si `openAppDatabase` donne `damaged`, « Repartir de zéro » efface la `kila.db` tout juste importée (ancienne base déjà effacée, il reste `presence-secours.db`) : prévoir un chemin.
- `useDatabase.ts` fait 289 lignes : ajouter les nouvelles actions dans `startupUpgrade.ts` ou un fichier voisin.
- Décision du porteur du 2026-12-04 : `kept` ouvre `kila.db` ; le signaler (message ou réglage) ici.
