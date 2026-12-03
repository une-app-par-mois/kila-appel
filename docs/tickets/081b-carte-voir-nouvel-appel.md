# 081b — Carte de séance : « Voir la séance » et « Nouvel appel » sur la carte sans séance

Statut : fusionné dans le groupe (PR #228) · Jalon : 5b · Zone sensible : non (affichage de l'accueil ; une lecture de l'identifiant d'une séance, aucune écriture) · Trivial : non

Dépend de : 081 (fusionné, PR #225) · Fichiers touchés (estimation du découpage du 081) : `src/ui/RollCallEntry.tsx`, `src/hooks/useRollCall.ts` (`ProposedSession`, `useProposedSession`), une lecture ciblée de l'identifiant de la séance enregistrée (`src/data/sessionsRepo.ts` est à 299 lignes : nouvelle fonction dans un fichier à part, par exemple `src/data/sessionLookup.ts`, ou découpage noté dans `docs/IDEES.md` du 2026-12-01), `src/config/libelles/accueil.ts`, `src/appTests/home.test.tsx`, `src/appTests/rollCall.test.tsx`, cette fiche — 7 à 8 fichiers ; plus, si la limite le permet, les commentaires « carte Maintenant » de `src/app/seances/annuler.tsx`, `src/appTests/history.test.tsx`, `src/__fixtures__/e2eBackup.ts` et des parcours `seance-annulee.yaml`, `seance-preparee.yaml`, `stage-plusieurs-groupes.yaml` (sinon : « À reporter »).

Créé à l'intégration du lot J5b-2 (2026-12-03), découpé du 081 (décision automatique du 081, contradicteur d'accord). **La PR du jalon 5b vers `main` attend ce ticket** : sans lui, la carte « Appel enregistré » n'a pas de bouton (décision du porteur « toujours au moins un bouton », en attente du porteur dans la fiche 081).

## Contexte

Depuis le 081, la carte de la séance a un titre selon le moment (`sessionMoment`, calculé par `useProposedSession`). Il manque deux boutons de la maquette validée du 079 (catalogue « Accueil : états de la carte de la séance ») :

- carte « Appel enregistré » : bouton secondaire pleine largeur « Voir la séance », vers `/seances/[id]` (détail de l'historique) ; `ProposedSession` ne porte pas l'identifiant de la séance ;
- carte sans séance (« Aucune séance à proposer. ») : bouton secondaire « Nouvel appel », vers l'écran Nouvel appel (décision du porteur du 2026-12-03, EX-09 précisée au 079).

## À lire

- Fiche 081 (« Décisions », « À reporter ») ; maquette du 079 ; `docs/PRD.md` EX-09, EX-16
- `src/ui/RollCallEntry.tsx`, `src/hooks/useRollCall.ts`, `src/ui/SessionStrip.tsx` (route `/seances/[id]` d'une séance enregistrée)

## Ce qui change

- `ProposedSession` (ou ce que rend `useProposedSession`) porte l'identifiant de la séance enregistrée (`null` sinon), par une lecture ciblée qui ne touche pas au chemin des relances (`reminderSessions`).
- Carte « Appel enregistré » : bouton secondaire pleine largeur « Voir la séance ».
- Carte sans séance : texte gardé, bouton secondaire pleine largeur « Nouvel appel » (même route que l'onglet du même nom, `newRollCallRoute`).
- Commentaires et noms de tests qui parlent encore de la carte « Maintenant » quand elle a une séance : corrigés (liste ci-dessus).

## Critères d'acceptation

- [ ] Toute carte de séance a au moins un bouton ; un appui hors des boutons ne fait rien (EX-09, décision du porteur du 2026-12-03).
- [ ] « Voir la séance » ouvre le détail de cette séance-là.
- [ ] « Nouvel appel » de la carte sans séance ouvre le même écran que l'onglet ; les tests qui trouvent un bouton « Nouvel appel » restent univoques.
- [ ] Aucun mot coupé à 320 dp ni en grande taille de texte (NF-05, NF-06 ; seuil de la fiche 074 si la rangée change).

## Tests attendus

- Jest (vus en échec d'abord) : écran (`home.test.tsx`) : route de « Voir la séance » vers l'identifiant enregistré ; bouton « Nouvel appel » sur la carte sans séance ; lecture ciblée testée.
- Émulateur seul (`emulator-5554`, 411x914, `adb install -r`) : captures des deux cartes ; parcours Maestro qui lisent la carte.
- `./scripts/test.sh` vert.

## Hors périmètre

- La pastille de la frise (081c) ; quelle séance est proposée (EX-09).

## Questions prévues

- Aucune : maquette validée.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Où porter l'identifiant de la séance enregistrée | (a) à côté de `session` dans ce que rend `useProposedSession` (`recordedId`, comme `moment` et `today`), `ProposedSession` inchangé ; (b) champ de `ProposedSession` | (a) | Le ticket permet les deux ; (b) changeait le `toEqual` de `useRollCall.test.tsx` (299 lignes) et `newRollCallRoute` n'en a pas besoin | à relire |
| Quand lire l'identifiant | (a) seulement si la séance est enregistrée (lue par `reminderSessions`), par `recordedSessionId` (`src/data/sessionLookup.ts`) ; (b) à chaque lecture, `recorded` déduit de l'identifiant ; (c) ajouter `id` à `reminderSessions` | (a) | Une requête de plus seulement quand l'appel est fait ; (c) toucherait le chemin des relances, exclu par le ticket. `useRollCall.test.tsx` simule le nouveau module (une ligne, 300 lignes) | à relire |
| Route du « Nouvel appel » de la carte sans séance | (a) `/appel-libre` en dur : sur cette carte il n'y a ni brouillon (la carte « Appel en cours » la remplacerait) ni séance ; (b) appeler `useNewRollCallRoute` dans la carte ; (c) `newRollCallRoute(null, null)`, exportée | (c) (d'abord (a)) | Revue du 081b : la route de l'onglet, sans la recopier ; (b) relit le brouillon et la séance une seconde fois pour la même réponse | changée après revue |
| Libellé du bouton de la carte sans séance | (a) `labels.tabs.newRollCall` (« Nouvel appel », le texte de l'onglet) ; (b) nouveau libellé dans `accueil.ts` | (a) | Même écran, même mot ; un seul libellé ajouté à `accueil.ts` (`viewSession`) pour limiter le conflit avec le 081c | à relire |
| Tests qui cherchaient le bouton « Nouvel appel » sur l'accueil sans séance | (a) `rollCall.test.tsx` vise l'onglet dans la barre (`within` de `labels.tabs.label`), le bouton de la carte est testé dans `home.test.tsx` par `now-actions` ; (b) libellé du lecteur d'écran différent pour la carte | (a) | Les tests restent univoques sans changer le texte de la maquette ; aucun contrôle retiré | à relire |
| Séance enregistrée dont l'identifiant n'est pas retrouvé (effacée entre les deux lectures) ou dont la lecture échoue | (a) pas de bouton jusqu'à la relecture suivante ; (b) « Voir la séance » gardé, désactivé ; l'échec de la lecture ciblée est intercepté dans `useProposedSession` (`recordedId` nul, journal `RECORDED_SESSION_LOOKUP_FAILED` avec `slotId` seul, ABS-04) | (b) (d'abord (a)) | Revue du 081b : (a) laissait une carte sans bouton (décision du porteur « toujours au moins un bouton ») et un échec de cette lecture faisait échouer toute la proposition | changée après revue |
| Relecture de la proposition en échec, sans séance affichée (`loadFailed`) | (a) carte retirée : ni titre « Maintenant », ni « Aucune séance à proposer. », ni « Nouvel appel » ; le message d'échec de l'écran reste ; (b) titre « Maintenant » et texte, sans bouton, comme avant le ticket | (a) | Revue du 081b : on ne sait pas s'il y a une séance, le dire « aucune » serait faux. Avant le ticket, le texte s'affichait aussi dans ce cas : la revue demande de ne plus l'afficher, d'où le retrait de la carte entière plutôt qu'un titre seul. Une séance déjà affichée reste (`keepPrevious`). À la première lecture en échec, rien ne s'affichait déjà (`loaded` faux) | à relire |

## Questions pour le porteur

- **Deux boutons « Nouvel appel » sous TalkBack** (accueil sans séance : celui de la carte et l'onglet, même nom, même écran). Rien n'est changé pour l'instant ; à poser à la séance de clôture. Options : (a) garder ainsi (même nom, même destination : recommandé) ; (b) ajouter un `accessibilityHint` au bouton de la carte (texte à valider).

## À reporter

- CHANGELOG (Modifié) : « Accueil : la carte « Appel enregistré » a un bouton « Voir la séance » qui ouvre son détail ; sans séance à proposer, la carte a un bouton « Nouvel appel » (081b). »
- Architecture : `recordedSessionId` (`src/data/sessionLookup.ts`) : identifiant de la séance enregistrée d'un créneau à une date, lu par `useProposedSession` (`recordedId`) seulement quand l'appel est fait, hors du chemin des relances ; « Voir la séance » de la carte de l'accueil (`RollCallEntry`) ouvre `/seances/[id]`.
- Commentaires « carte Maintenant » restants (limite de 10 fichiers ; `rollCall.test.tsx` et `RollCallEntry.tsx` corrigés ici) : `src/app/seances/annuler.tsx` (l. 3, 83 ; rendu à la revue pour loger `homeSessionCard.test.tsx`), `src/appTests/homeNarrow.test.tsx` (l. 5 et noms des tests l. 86, 91, 96, 101, 106), `src/appTests/history.test.tsx` (l. 145, nom du test), `src/__fixtures__/e2eBackup.ts` (l. 184, 236), `src/data/stripRepo.ts` (l. 2), `.maestro/seance-annulee.yaml` (l. 3, 22, 129), `.maestro/seance-preparee.yaml` (l. 90), `.maestro/stage-plusieurs-groupes.yaml` (l. 93). Assertions inchangées : commentaires seuls.

## Résultats

- Jest (vus en échec d'abord) : `src/data/sessionLookup.test.ts` (enregistrée, préparée, annulée, non planifiée, sans séance, créneau inconnu, entrée invalide sans requête ; rouge : module absent) ; `home.test.tsx` : « Voir la séance » ouvre `/seances/<id>` de la séance enregistrée, « Nouvel appel » de la carte sans séance ouvre `/appel-libre` (rouges : bouton absent, `now-actions` introuvable) ; `rollCall.test.tsx` vise l'onglet dans la barre ; `useRollCall.test.tsx` simule le nouveau module. `./scripts/test.sh` vert (4680 tests).
- APK de version construit, `scripts/audit-apk.js` : conforme (SEC-02).
- Émulateur (`emulator-5554`, 411x914, densité 160, texte 1.0, `adb install -r`, jeu fictif du calendrier, jeudi 3 déc.) : carte « Appel enregistré » avec « Voir la séance » pleine largeur, secondaire ; l'appui ouvre le détail de Poussins du 03/12 ; après les deux annulations, « Maintenant », « Aucune séance à proposer. » et « Nouvel appel » pleine largeur, secondaire, qui ouvre l'écran Nouvel appel (appel sans créneau). Conformes à la maquette « États de la carte ».
- Maestro (copie sans désinstallation) : `seance-preparee`, `seance-annulee`, `stage-plusieurs-groupes`, `alerte-traitee` : 4/4 réussis.
- Non vérifié : 320 dp et grande taille de texte sur l'émulateur (bouton seul, pleine largeur, libellés courts : rangée inchangée, seuil du 074 non concerné) ; iOS ; lecteur d'écran (deux boutons « Nouvel appel » sur l'accueil sans séance : la carte et l'onglet).
- Revue du 081b (vus en échec d'abord, `src/appTests/homeSessionCard.test.tsx`) : identifiant introuvable → « Voir la séance » présent et désactivé (rouge : bouton absent) ; lecture ciblée en échec → séance gardée, bouton désactivé, journal `RECORDED_SESSION_LOOKUP_FAILED` avec `slotId` seul (rouge : « Appel enregistré » introuvable, toute la proposition échouait) ; relecture de la proposition en échec → ni « Aucune séance à proposer. » ni `now-actions` (rouge : texte affiché) ; hook : `recordedId` 7 si enregistrée, `null` et aucune lecture sinon. Rendu inchangé dans les cas nominaux : émulateur non relancé.
