# 111o — Copie de secours effacée après une suppression ou une correction (séances et présences)

Statut : fait (#298) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111g · Lot : J6-6e · Fichiers touchés (estimation) : `src/data/sessionsRepo.ts`, `sessionRecord.ts`, `sessionStatesRepo.ts`, `src/hooks/useHistory.ts`, `useSessionState.ts`, `useRollCall.ts`, `src/ui/ClosedSession.tsx` (seul chemin d'écran de « Rétablir »), tests, fiche — environ 10 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-04 (découpage du 111g décidé par le porteur à la séance du lot J6-6d).

## But

Chaque suppression ou correction d'une séance ou de présences efface la copie de secours, par le point d'accroche `safetyCopyTrigger.ts` du 111g.

## Critères d'acceptation

- Déclencheurs : suppression d'une séance (`useHistory.remove`) ; correction qui change un statut (pas le commentaire seul) ; `restore` d'un état de séance ; `prepare` qui remplace une préparation ; enregistrement d'une séance préparée qui devient l'appel. Les dépôts rendent l'information dans leur valeur de retour.
- Rien sur le commentaire de séance, l'annulation ou « non planifier », la première préparation, le premier appel, l'abandon d'un brouillon.
- Un test par déclencheur et par non-déclencheur (`ABS-05`).
- La PR du jalon vers `main` vérifie que ce ticket est fusionné (ABS-05, politique du 114).

## Décisions du porteur (2026-12-04, séance du lot J6-6d)

- Mêmes règles que le 111g : pas de mise de côté, marque posée avant l'effacement, plan validé.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111o | Savoir qu'une correction change un statut | (a) lecture des anciens statuts dans la transaction, `correct` rend `{ statusChanged }` ; (b) comparaison dans le hook | (a) | Pré-analyse ; lu dans la même transaction que l'écriture, gardes `expectChanged` inchangées | à relire |
| 2026-12-05 | 111o | Valeurs rendues par l'enregistrement d'un appel | (a) `recordSessionOutcome` et `sessionsRepo.recordCall` rendent `{ id, resumedPrepared }`, `recordSession` et `record` rendent toujours l'identifiant ; (b) un seul chemin : `recordSession` et `sessionsRepo.recordCall` rendent `{ id, resumedPrepared }`, `record` et `recordSessionOutcome` retirés | (b) | (a) laissait deux chemins pour la même écriture, dont un sans appelant dans l'appli (code mort) ; appelants et tests passés à `recordCall` et à `.id`, sans assertion retirée | changée après contradiction |
| 2026-12-05 | 111o | Préparation « remplacée » | (a) la séance était déjà préparée (même sans statut) ; (b) seulement si des statuts préparés sont effacés | (a) | Lecture littérale de la pré-analyse ; un effacement de trop est sans risque, un oubli non (ABS-05) | à relire |
| 2026-12-05 | 111o | Rétablir sans présence effacée | (a) efface toujours la copie ; (b) seulement si des présences partent | (a) | Pré-analyse ; une séance rétablie sans statut est supprimée (cascade) | à relire |
| 2026-12-05 | 111o | Déclencheur de « Rétablir » dans `ClosedSession.tsx` | (a) `void afterErasingChange(db)` après `notifyDataChanged()` dans l'écran ; (b) faire passer l'écran par `useSessionState` | (a) | Plus simple : le hook lit la séance au montage, l'écran ne s'en sert pas | à relire |
| 2026-12-05 | 111o | 300 lignes | (a) `correct` sorti dans `src/data/sessionCorrect.ts` (type `Correction` réexporté par `sessionsRepo`) ; (b) autre extraction | (a) | `sessionsRepo.ts` passait 300 ; `useRollCall.ts` est à 300 lignes tout juste | à relire |
| 2026-12-05 | 111o | Tests des déclencheurs | (a) `src/hooks/safetyCopySessions.test.tsx` (hooks, dépôts imités) et `src/appTests/closedSessionSafetyCopy.test.tsx` (écran, vraie base) ; (b) tout dans `safetyCopyTriggers.test.tsx` | (a) | `safetyCopyTriggers.test.tsx` approche 300 lignes ; `ClosedSession` demande le routeur | à relire |
| 2026-12-05 | 111o | Tests existants touchés par les nouveaux retours | (a) imitations et appels mis à jour : `recordCall` dans `useRollCallRecord.test.tsx`, `prepare` rend `{ replaced: false }` dans `useSessionState.test.tsx`, `recordCall(…)` et `.id` dans les tests des dépôts, `src/__fixtures__/e2eBackup.ts` et `scripts/e2e/sauvegarde-captures.mjs` ; (b) garder les anciens retours | (a) | Contrat des dépôts changé ; passage mécanique, aucune assertion retirée | à relire |

## Questions pour le porteur

- **Taille du ticket (zone sensible)** : 24 fichiers au lieu d'environ 10, par rapport à la branche du jalon : 8 fichiers de code (dont `sessionCorrect.ts`, nouveau, pour les 300 lignes), 3 fichiers de tests nouveaux, 12 fichiers de tests, de jeu d'essai ou de script de captures (`scripts/e2e/sauvegarde-captures.mjs`) passés mécaniquement à `recordSession` qui rend l'issue et à `recordCall(…)` (retrait de `sessionsRepo.record`, décision n° 2 changée après contradiction), la fiche. Options : (a) **recommandé** : garder un seul ticket, le dépassement vient des tests, d'une extraction et d'un renommage sans changement de règle ; (b) découper après coup (dépôts d'un côté, hooks et écran de l'autre). Question posée au porteur avec la fusion ; le code et les tests sont finis.

## À reporter

- **CHANGELOG** (section 2.0.0, « Ajouté ») : « La copie de secours de l'ancienne version est aussi effacée après la suppression d'une séance, une correction qui change un statut, une préparation remplacée, une séance rétablie ou l'appel d'une séance préparée — ticket 111o (PR #…). »
- **ARCHITECTURE** : « 2026-12-05, ticket 111o (PR #…) : séances et présences branchées sur `afterErasingChange` (`useSessionDetail.remove` toujours, `correct` si `{ statusChanged }`, `useSessionState.prepare` si `{ replaced }`, `restore` toujours, `useRollCall.record` si `resumedPrepared`, « Rétablir » de `ClosedSession.tsx`) ; `src/data/sessionCorrect.ts` (`correctSession`, sorti de `sessionsRepo`) ; `recordSession` et `sessionsRepo.recordCall` rendent `{ id, resumedPrepared }`, `sessionsRepo.record` retiré ; `sessionStatesRepo.prepare` rend `{ replaced }`. »
- **DECISIONS** : les huit lignes de la section « Décisions » ci-dessus.
- **QUESTIONS** : la taille du ticket (section « Questions pour le porteur »).
- Code sans écran : `useSessionState.restore` n'est appelé par aucun écran (« Rétablir » passe par `ClosedSession.tsx`) ; à retirer sur un ticket. Il efface la copie comme l'écran, et il est testé.
- Politique de confidentialité : inchangée (elle cite déjà les séances et les présences).

## Résultats

- Branche `ticket/111o-copie-seances`, partie de `groupe/jalon-6-publication-android` (f13ba39).
- `./scripts/test.sh` vert (voir le dernier commit de la branche).
- Tests ajoutés (`ABS-05`) : `src/data/sessionsErasingChanges.test.ts` (valeurs rendues sur une vraie base, dont le report J6-6d : groupe retiré du créneau par `slotsRepo.update` avec `expected` à 0, statut préparé gardé par `rewriteKeptSessions`, puis appel de la séance préparée : `resumedPrepared` vrai et statut préparé effacé) ; `src/hooks/safetyCopySessions.test.tsx` (un test par déclencheur et par non-déclencheur, écritures en échec comprises, effacement après le rechargement) ; `src/appTests/closedSessionSafetyCopy.test.tsx` (« Rétablir » réussi, refusé, et effacement sans fin non attendu).
- « Sans attendre » : un test par hook et un pour `ClosedSession` imitent un effacement qui ne finit jamais ; l'action rend quand même la main. Mutations `void` → `await` essayées sur les cinq branchements : toutes tuées.
- EX-18 : `correct` sur une séance préparée rend `NOT_FOUND`, ses statuts restent (garde `state = 'recorded'`).
- `rewriteKeptSessions` : aucun changement ; il garde les statuts d'une séance préparée, effacés ensuite à l'appel, qui efface alors la copie.
- Gardes F-13 et EX-14 (`draftBusy`, `refuseState`, `expectChanged`, `kept()`) inchangées : une lecture ajoutée dans `correctSession`, des valeurs rendues ailleurs.
- Non vérifié : sur un téléphone (pas d'émulateur) ; l'effacement réel des fichiers, testé au 111g (`safetyCopyTrigger.test`), est imité ici.

## Reports du lot J6-6d (intégration du 2026-12-05)

- Brancher les séances et présences par `change(…).then(thenEraseSafetyCopy(db))` (`src/hooks/safetyCopyTrigger.ts`, 111g), ou `void afterErasingChange(db)` après `notifyDataChanged()` ; imiter `@/hooks/useStartupCleanup` (`eraseSafetyCopyAfterBackup`) dans les tests des hooks, comme `src/hooks/safetyCopyTriggers.test.tsx`.
- La marque de blocage du 111l (`legacy_safety_shelter_pending`) couvre déjà ce chemin : `eraseSafetyCopyLocked(db)` rend `blocked` tant qu'elle est posée.
- Vérifier l'effet de `rewriteKeptSessions` (`slotsRepo.update`, créneau modifié avec `expected` à 0, sans effacement de la copie) sur les présences d'une séance préparée.
