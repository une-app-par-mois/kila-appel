# 111l — Copie de secours après une restauration, dernière copie et cas `kept`

Statut : en attente du porteur (texte légal à relire, question Q1) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111k, 111j · Lot : J6-6d · Fichiers touchés (estimation) : `src/hooks/startupUpgrade.ts`, `upgradeChoices.ts`, `useRestore.ts`, `useDatabase.ts`, `useRecovery.ts` si besoin, `src/config/legal/privacy.ts`, `legalReprise.test.ts`, `site/privacy-policy/index.html`, tests, fiche — 12 à 13 fichiers (accepté par le porteur)

Exigences : EX-44, EX-20, ABS-05, ABS-08 ; ADR-010.

Créé le 2026-12-04 (découpage du 111f décidé par le porteur à la séance du lot J6-6c).

## But

Après toute restauration réussie (écran Restauration, écran de récupération du 014f, « Reprise impossible »), effacer la copie de secours par `eraseSafetyCopyLocked()` (111k), sauf quand elle est la dernière trace des anciennes données.

## Critères d'acceptation

- Écran Restauration : dans `useRestore.ts`, après `restoreBackup` et l'annulation des relances.
- Écran de récupération : dans `useRecovery.ts`, après la recopie réussie, avant la publication.
- « Reprise impossible » : à la fin de `restoreOverLegacy` (`upgradeChoices.ts`), après la publication.
- **Décision du porteur (J6-6c) : dernière copie.** Quand l'ancienne base a déjà disparu (`presence.db` et `presence-illisible.db` absentes, par exemple reprise interrompue à sa dernière étape), la copie de secours est **mise de côté** en `presence-illisible.db` (`setAsideSafety`) au lieu d'être effacée : depuis « Reprise impossible » (dans la séquence, sous la même file) et depuis l'écran de récupération juste après une reprise réussie (`done`, `empty`, `resumed`).
- **Décision du porteur (J6-6c) : cas `kept`.** Si la copie de secours doit être mise de côté alors que `presence-illisible.db` existe déjà (dont « Repartir de zéro » dans le cas `kept`), l'opération est refusée : rien n'est effacé, message existant « L'effacement n'a pas abouti. Réessayez. ».
- Un effacement en échec après une restauration réussie ne la défait pas ; code au journal avec l'étape.
- Politique de confidentialité (ABS-08) : la phrase des trois cas de mise de côté (`privacy.ts`, vers la ligne 98) est complétée de la mise de côté de la copie de secours après une restauration ; texte exact vérifié par `legalReprise.test.ts`, posé au porteur avant fusion.

## Décisions du porteur applicables (2026-12-04)

- Séance du lot J6-6 : copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression ; toute modification d'un membre ou d'un contact ; toute restauration ; Tout effacer. `jvp.preferences` gardé tant qu'une ancienne base non reprise existe. Liste blanche de noms fixes, erreurs sans chemin, effacement après l'opération qui le déclenche, jamais pendant une reprise ni tant que le témoin existe.
- Séance du lot J6-6b : la copie de secours est effacée après **toutes** les restaurations, y compris depuis « Reprise impossible » (le 111c ne l'efface pas).
- Séance du lot J6-6c : découpage du 111f en 111f (cache), 111k (sauvegarde, démarrage) et 111l (restaurations) ; plan de zone sensible validé (file `exclusive`, rien tant que le témoin existe, annexes puis base, arrêt au premier échec ; jamais `kila.db`, `presence.db`, `presence-illisible.db`).

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111l | Mise à l'abri de la copie avant d'effacer `kila.db` : une ou deux entrées de la file | (a) une action `shelterSafetyCopyLocked()` qui met de côté puis, sur `kept`, efface par `expoEraseSafetyCopy` dans la même entrée ; (b) `setAsideSafetyCopy()` puis `eraseSafetyCopyLocked()` | (a) ; `setAsideSafetyCopy` disparaît (seul appelant : `useDatabase.ts`) | Aucune autre opération ne s'intercale entre la mise de côté et l'effacement du doublon ; une seule action pour `resetDatabase` et `replaceDamagedDatabase` | à relire |
| 2026-12-05 | 111l | Doublon à effacer mais effacement `skipped` (témoin présent) | (a) échec : rien n'est effacé, `resetFailed` ; (b) on continue | (a) | La copie n'a pas été effacée : on resterait avec deux traces ; cas qui ne devrait pas arriver (le témoin a disparu avant toute ouverture de `kila.db`) | à relire |
| 2026-12-05 | 111l | « Reprise impossible » : la mise de côté de `presence.db` échoue après la restauration (`failed`, `failedBeforeMarker`) | (a) copie gardée, aucun effacement ; (b) effacement, `presence.db` étant sans doute encore là | (a) | Le renommage interrompu laisse un doute sur l'emplacement de l'ancienne base ; garder la copie ne perd rien, un nouveau passage l'effacera | à relire |
| 2026-12-05 | 111l | « Reprise impossible » : ancienne base disparue et aucune copie de secours (`none`) | (a) effacement lancé quand même ; (b) rien | (a) | Il efface `jvp.preferences` s'il ne reste aucune ancienne base, comme toute restauration (décision du porteur du lot J6-6) ; sinon il est sans effet | à relire |
| 2026-12-05 | 111l | Écran Restauration : où attendre l'effacement | (a) dans `apply`, après `notifyDataChanged`, verrou de fichiers encore tenu, avant l'état `done` ; (b) après `restoreOnce` | (a) | Rien ne peut lancer une autre restauration ou un export entre les deux ; l'effacement est court et ne rejette jamais | à relire |
| 2026-12-05 | 111l | Journal de la mise à l'abri quand il n'y a aucune copie | (a) rien (cas courant à chaque « Repartir de zéro ») ; (b) `LEGACY_SAFETY_ASIDE_NONE` comme avant | (a) ; les autres issues gardent leur code (`LEGACY_SAFETY_ASIDE_DONE`, `_KEPT`, `_FAILED`, puis les codes de l'effacement) | Un code par passage sans rien faire n'aide pas à diagnostiquer | à relire |
| 2026-12-05 | 111l | Tests qui imitent `@/data/expoDb` en partie, où le vrai adaptateur de mise de côté échoue | (a) `expoSetAsideSafety` imitée (`none`) dans `jest.setup.js`, comme `expoUpgradePresence` ; (b) compléter une dizaine de fichiers de test | (a) : 13e fichier, dans la limite acceptée ; les tests de l'adaptateur et le nouveau test d'intégration prennent le vrai par `jest.unmock` | Une ligne au lieu de dix fichiers ; même démarche que le 110b | à relire |
| 2026-12-05 | 111l | Apostrophes du texte légal | (a) typographiques (’), comme tout `privacy.ts` ; (b) droites, comme dans la fiche | (a) | Même graphie que le reste du document et que les tests au mot près | à relire |
| 2026-12-05 | 111l | Garde-fou « aucun appel “Locked” depuis la file » | (a) test qui lit `startupUpgrade.ts` sans commentaires et n'y trouve aucun appel `…Locked(` ; (b) seulement des tests de comportement | (a) et (b) : le test d'intégration finit aussi (un appel réentrant ne finirait jamais) | Demandé par la pré-analyse ; toutes les séquences sous la file vivent dans ce fichier | à relire |

## Questions pour le porteur

- **Q1. Texte légal (ABS-08), cas où une ancienne base est déjà mise de côté.** La phrase décidée dit « la base de Ki&La est abîmée et vous choisissez « Repartir de zéro » ou restaurez une sauvegarde : c'est alors la copie de secours qui est mise de côté ». Quand une ancienne base est déjà mise de côté, la copie, doublon, est effacée (votre décision du lot J6-6d). Le texte est posé tel que décidé ; à relire avant la fusion :
  - (a) **recommandé** : ajouter à la fin du paragraphe « Si une ancienne base est déjà mise de côté, la copie de secours, qui en est un doublon, est effacée. » ;
  - (b) garder le texte tel quel (le cas est rare, et l'ancienne base reste bien mise de côté).

## À reporter

- CHANGELOG (Modifié) : « La copie de secours de l'ancienne version est effacée après chaque restauration, sauf quand elle est la dernière trace des anciennes données : elle est alors mise de côté ; avant tout effacement d'une base abîmée, elle est mise de côté, ou effacée si une ancienne base l'est déjà (111l). »
- `docs/ARCHITECTURE.md` : « `src/hooks/startupUpgrade.ts` : `shelterSafetyCopyLocked()` (une entrée de la file `exclusive`) met la copie de secours de côté, ou l'efface si `presence-illisible.db` existe, avant tout effacement de `kila.db` (`resetDatabase`, `replaceDamagedDatabase`) ; `restoreSequence` rend `safety` (`kept` : copie mise de côté quand `presence.db` et `presence-illisible.db` manquent, ou gardée après un échec ; `erase` : `restoreOverLegacy` appelle `eraseSafetyCopyLocked()` après la publication) ; l'écran Restauration (`useRestore.ts`) appelle `eraseSafetyCopyLocked()` après une restauration réussie. Sous la file, appels `expo…` directs seulement (test de garde dans `upgradeChoicesSafety.test.tsx`) (111l). »
- `docs/DECISIONS.md` : les neuf lignes de la section « Décisions » ci-dessus.
- Codes de journal nouveaux : `LEGACY_RESTORE_SAFETY_ASIDE_DONE`, `_NONE`, `_KEPT`, `_FAILED` ; `LEGACY_SAFETY_ASIDE_DONE`, `_KEPT`, `_FAILED` (déjà existants) sont désormais écrits à tout effacement de `kila.db`, plus `LEGACY_SAFETY_ASIDE_NONE`.
- Politique de confidentialité (ABS-08) : `src/config/legal/privacy.ts` et `site/privacy-policy/index.html` (régénéré par `node scripts/site.mjs`) ; la page en ligne est à téléverser à la main chez l'hébergeur après la fusion. Déclarations des stores inchangées (aucune donnée collectée). Le texte est à montrer au porteur avant la fusion (avec Q1).
- `jest.setup.js` : `expoSetAsideSafety` imitée (`none`) par défaut.
- Le 111k peut sortir en version avec ce ticket.

## Résultats

- `./scripts/test.sh` vert : 298 suites, 5948 tests (Biome, tsc, Jest, couverture).
- Tests écrits d'abord et vus en échec : `src/hooks/upgradeChoicesSafety.test.tsx` (nouveau), `src/hooks/useRestoreSafety.test.tsx` (nouveau), `src/hooks/useDatabaseChoices.test.tsx` (règles du 111l, remplacent celles du 111h), `src/hooks/startupUpgrade.test.ts`, `src/config/legal/legalReprise.test.ts`.
- 13 fichiers touchés (limite acceptée).
- Non vérifié : aucun essai sur émulateur ni appareil ; le comportement d'expo-file-system réel est couvert par les tests existants de l'adaptateur, pas par ce ticket.

## Reports du lot J6-6c (intégration du 2026-12-04)

- **Décision du porteur** : à **tout** « Repartir de zéro », si `presence-secours.db` existe, elle est mise de côté (`presence-illisible.db`) au lieu de rester exposée ; si une base est déjà mise de côté, l'opération est refusée (rien n'est effacé, « L'effacement n'a pas abouti. Réessayez. »). Pas seulement juste après une reprise dans le même lancement : aussi quand la reprise a réussi lors d'un lancement précédent (revue de sécurité du 111k, constat 2).
- Appeler `eraseSafetyCopyLocked()` (`src/hooks/startupUpgrade.ts`, 111k) **après** l'opération, jamais depuis une fonction déjà sous la file `exclusive` ; dans une séquence déjà sous la file (`restoreSequence`), appeler `expoEraseSafetyCopy()` (`src/data/legacy/expoSafetyErase.ts`) directement. Issues : `erased`, `none`, `skipped`, `failed`.
- Les restaurations ne comptent plus sur le nouvel essai au démarrage (la marque `legacy_safety_erase_pending` ne revient pas d'un fichier) : chaque restauration efface ou met de côté la copie elle-même.
- Sans le 111l, la sauvegarde qui suit un « Repartir de zéro » ou une restauration efface encore la copie quand elle est la dernière trace : **le 111k ne sort pas en version sans le 111l**.
- Écran du 111j : sa carte affirme « Vos anciennes données restent sur l'appareil » ; la mise de côté de la dernière copie la garde vraie.

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Plan de zone sensible validé (pré-analyse du lot J6-6d).
- Récupération d'une base abîmée : la copie de secours est mise de côté **avant d'effacer `kila.db`**, dans `replaceDamagedDatabase` comme dans `resetDatabase`, à chaque passage, si elle existe et qu'aucune base n'est mise de côté ; aucun effacement de la copie après une recopie réussie depuis cet écran. Ferme « Repartir de zéro » après une recopie en échec (`acceptEmptyDatabase`) et « Réessayer » après `erased`. Écart accepté : une restauration depuis cet écran garde la copie de côté au lieu de l'effacer.
- « Repartir de zéro » (ou récupération) quand une ancienne base est déjà mise de côté : la copie de secours est effacée (doublon du même ancien `presence.db`), puis on repart de zéro. Remplace le refus décidé au lot J6-6c pour ce cas.
- Politique de confidentialité (ABS-08), phrase des cas de mise de côté : « L'ancienne base est mise de côté, intacte, dans l'espace privé de l'application, dans ces cas : elle ne peut pas être reprise et vous choisissez « Commencer sans les anciennes données » ; elle ne peut pas être reprise et vous restaurez une sauvegarde à la place ; la base de Ki&La est abîmée et vous choisissez « Repartir de zéro » ou restaurez une sauvegarde : c'est alors la copie de secours qui est mise de côté. La copie de secours est aussi mise de côté, au lieu d'être effacée, après une restauration depuis l'écran « Reprise impossible » si l'ancienne base a déjà disparu. » Texte montré de nouveau avant la fusion.
- Un seul ticket, 12 à 13 fichiers acceptés (le texte légal sort avec le comportement).
- Restauration depuis l'écran Restauration : effacement de la copie après réussite (`eraseSafetyCopyLocked`), jamais de mise de côté. « Reprise impossible » : mise de côté dans `restoreSequence` (appel direct, la file n'est pas réentrante) si `presence.db` et `presence-illisible.db` sont absentes, sinon effacement après publication.
