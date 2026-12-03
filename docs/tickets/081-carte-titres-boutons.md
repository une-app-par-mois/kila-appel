# 081 — Carte de séance : titre selon le moment, boutons Préparer, Faire l'appel, Voir la séance

Statut : fusionné dans le groupe (PR #225) · Jalon : 5b · Zone sensible : non (affichage de l'accueil ; une lecture de l'identifiant d'une séance, aucune écriture) · Trivial : non

Dépend de : 079 (maquette validée), 080 (ordre de l'accueil) · Fichiers touchés : `src/ui/RollCallEntry.tsx` (208 lignes), `src/hooks/useRollCall.ts` (261 lignes, `ProposedSession`), `src/config/libelles/accueil.ts` (142 lignes), `src/ui/SessionStrip.tsx` (186 lignes) ou `src/domain/strip.ts` (197 lignes) pour la pastille `now`, `src/appTests/home.test.tsx`, `src/appTests/homeStrip.test.tsx`, un nouveau test du domaine si une fonction pure du moment est ajoutée (par exemple dans `src/domain/occurrences.ts`, 203 lignes), cette fiche — 8 à 9 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décisions du porteur du 2026-12-03. Lot prévu : J5b-3, avec le 085 et le 088.

## Contexte

Aujourd'hui (vérifié) :

- la carte est titrée « Maintenant » quel que soit le moment (`src/ui/RollCallEntry.tsx` l. 140, `labels.home.now`, `src/config/libelles/accueil.ts` l. 54) ;
- avant comme après le début : « Annuler » et « Faire l'appel » (l. 158-180, tous deux vers `/seances/annuler` et `/appel?creneau=&date=`) ; l'écran d'appel s'ouvre de lui-même en préparation avant l'heure de début (`src/hooks/useRollCallTarget.ts` l. 166, EX-36) ;
- une fois l'appel enregistré : la ligne « Appel enregistré », **sans bouton** (l. 155-156) ;
- `ProposedSession` (`src/hooks/useRollCall.ts` l. 33-41) ne porte pas l'identifiant de la séance : il est lu par `reminderSessions` (l. 113), dont la requête ne rend que `slotId`, `date`, `state` (`src/data/sessionsRepo.ts` l. 155-160) ;
- la frise marque `now` la séance proposée ou en cours (`src/domain/strip.ts` l. 135-143 : `isProposed || live`), libellée « Maintenant » (`src/config/libelles/accueil.ts` l. 86), même finie depuis des heures. Une séance proposée déjà enregistrée y est « Fait » (état stocké, l. 128-133).

Le porteur veut un titre qui dit le moment, et toujours au moins un bouton sur une carte de séance ; un appui sur la carte elle-même ne fait toujours rien.

## À lire

- Maquette validée du 079 ; `docs/PRD.md` EX-09 (précisée au 079), EX-35, EX-36, EX-38
- `src/ui/RollCallEntry.tsx`, `src/hooks/useRollCall.ts` (`useProposedSession`, `newRollCallRoute`), `src/domain/occurrences.ts` (`proposedSession`, `closest`), `src/domain/strip.ts`, `src/ui/SessionStrip.tsx` (l. 87-91 : `/seances/[id]` pour une séance enregistrée)
- Fiche 074 (`useStackedRow`, seuils des mots : un libellé changé se remesure)

## Ce qui change

- **Titre de la carte** (section au-dessus de la carte), selon le moment, l'heure de début et la durée du créneau :
  - « En cours » : début passé, fin pas encore atteinte ;
  - « Plus tard aujourd'hui » : avant le début, le jour même ;
  - « À venir » : avant le début, un autre jour (aujourd'hui inatteignable : `proposedSession` ne propose jamais un jour futur, `src/domain/occurrences.ts` l. 165-168 ; le cas est couvert par le domaine, pas par l'écran) ;
  - « Terminée » : fin passée, sans appel ; suivie de sa date si ce n'est pas aujourd'hui (format à reprendre de la maquette) ;
  - « Appel enregistré » : séance enregistrée.
- L'heure et le nom de la séance restent dans la carte.
- **Boutons** (même rangée qui s'empile, `useStackedRow`, fiche 074) :
  - avant le début : « Annuler » et « Préparer » (vers `/appel?creneau=&date=`, qui ouvre la préparation) ;
  - à partir du début, sans appel : « Annuler » et « Faire l'appel » ;
  - appel enregistré : « Voir la séance », vers `/seances/[id]` (détail de l'historique). La ligne « Appel enregistré » sous la carte devient le titre.
- `ProposedSession` gagne l'identifiant de la séance enregistrée (`null` sinon).
- **Pastille `now` de la frise** : son libellé suit la même logique (décision automatique, voir Questions prévues).

## Critères d'acceptation

- [ ] Chacun des cinq titres s'affiche dans son cas, aux bornes exactes (début, fin = début + durée, minuit) (EX-09).
- [ ] « Terminée » porte la date quand la séance n'est pas d'aujourd'hui, et seulement alors.
- [ ] Toute carte de séance a au moins un bouton ; un appui hors des boutons ne fait rien (EX-09, décision du porteur du 2026-12-03).
- [ ] « Préparer » ouvre la préparation (EX-36) ; « Faire l'appel » ouvre l'appel ; « Annuler » ouvre « Que s'est-il passé ? » (EX-38) ; « Voir la séance » ouvre le détail de cette séance.
- [ ] Le seuil d'empilement de la rangée tient compte du mot le plus long des nouveaux libellés (« Préparer », « Voir la séance ») : aucun mot coupé à 320 dp ni en grande taille de texte (NF-05, NF-06).
- [ ] La pastille `now` de la frise et le titre de la carte disent la même chose pour la même séance (EX-35).
- [ ] « Nouvel appel » (`newRollCallRoute`) inchangé.

## Tests attendus

- **Jest** (vus en échec d'abord) :
  - domaine : fonction pure du moment (par exemple `sessionMoment(occurrence, durationMin, now, recorded)`), un test par cas et par borne, dont une séance qui passe minuit ; noms de test avec `EX-09` ;
  - écran (`home.test.tsx`) : titre et boutons de chaque cas sur des horloges fixées, routes poussées ; « Voir la séance » vers l'identifiant de la séance enregistrée ;
  - frise (`homeStrip.test.tsx`) : libellé de la pastille `now` dans chaque cas.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : captures de la carte avant, pendant et après une séance du jeu fictif (heure de l'émulateur changée si besoin, puis remise), lues à la main.
- **Prétest sur l'A55** : grande taille de texte, TalkBack sur la carte et les boutons.
- `./scripts/test.sh` vert.

## Hors périmètre

- Changer quelle séance est proposée (EX-09 inchangée sur ce point) : « À venir » reste donc invisible à l'écran.
- La carte « Appel en cours » (brouillon) et la carte sans séance (« Aucune séance à proposer. »), sauf écart dessiné au 079.
- L'onglet « Nouvel appel » (voir `docs/IDEES.md`, ligne du 2026-12-03).

## Questions prévues

- **Libellé de la pastille `now`** : décision automatique demandée par le porteur. Recommandation : les mêmes mots que le titre de la carte (« En cours », « Plus tard », « Terminée »), à vérifier dans 80 dp de pastille (fiche 076 : un mot de plus de 80 dp se coupe) ; état ajouté au domaine (`strip.ts`) ou libellé calculé dans `SessionStrip` : le plus simple.
- **Identifiant de la séance** : soit `id` ajouté à `reminderSessions` (`ReminderSession`, `src/domain/reminders.ts`, aussi lu par les relances), soit une lecture ciblée de la séance enregistrée dans `useProposedSession`. Recommandation : lecture ciblée, pour ne pas toucher au chemin des relances (zone sensible légère au 075). Décision automatique.
- Séance déjà préparée, avant le début : « Préparer » (recommandé, dessiné au 079).
- Format de la date de « Terminée » : celui de la maquette validée.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Titres selon le moment, boutons de la carte, « Voir la séance », identifiant dans `ProposedSession`, pastille `now` qui suit (libellé : décision automatique) | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Découpage : le ticket complet touche 15 fichiers (les titres changent cinq tests d'écran qui lisaient « Maintenant », `rollCall.test.tsx` trouve deux boutons « Nouvel appel »), au-delà de 10 | (a) 081 : fonction du moment, titres, « Préparer » (10 fichiers) ; 081b : « Voir la séance » (identifiant dans `ProposedSession`, lecture ciblée dans `sessionsRepo`) et « Nouvel appel » sur la carte sans séance (`RollCallEntry.tsx`, `useRollCall.ts`, `sessionsRepo.ts`, `home.test.tsx`, `rollCall.test.tsx`, fiche : 6 à 7 fichiers) ; 081c : pastille `now` de la frise (`strip.ts`, `strip.test.ts`, `SessionStrip.tsx`, `accueil.ts`, `homeStrip.test.tsx`, fiche : 6 fichiers) ; (b) tout dans le 081 (15 fichiers) | (a), 081 codé ici ; 081b et 081c à créer à l'intégration | 10 fichiers au plus par ticket (`CLAUDE.md`) ; les titres entraînent seuls les tests d'écran ; 081b et 081c sont indépendants l'un de l'autre | à relire |
| Carte « Appel enregistré » entre le 081 et le 081b | (a) titre « Appel enregistré », ligne du même texte retirée, sans bouton jusqu'au 081b ; (b) garder la ligne en plus du titre jusqu'au 081b | (a) | La maquette retire la ligne ; le bouton « Voir la séance » arrive au 081b, dans le même jalon. Ajuste pour un temps la décision du porteur « toujours au moins un bouton » (revue du 081) : la PR du jalon vers `main` attend le 081b | en attente du porteur |
| Titre et bouton d'une séance « À venir » (un autre jour) | (a) moment retiré du domaine et libellé « À venir » retiré, puisque `proposedSession` ne propose jamais une date future ; (b) « À venir » et « Préparer » gardés, comme la maquette | (a) (d'abord (b)) | Revue du 081 : code jamais atteint, donc code mort ; l'état, le libellé et « Préparer » reviendront si EX-09 change (maquette « États de la carte », carte « À venir ») | à relire |
| Où calculer le moment de la carte | (a) dans `useProposedSession`, avec l'heure qui a lu la séance (`moment`, `today` rendus à côté de `session`, `ProposedSession` inchangé) ; (b) au rendu de `RollCallEntry` | (a) (d'abord (b)) | Revue du 081 : au rendu, une heure invalide levait `INVALID_NOW` dans le composant, et le titre suivait la nouvelle heure avec l'ancienne séance pendant la relecture ; dans le hook, une erreur suit `loadFailed` | à relire |
| Nombre de fichiers après la revue | (a) 11 fichiers : `useRollCall.ts` ajouté par la correction de la revue ; (b) rester à 10 en gardant le calcul au rendu | (a) | La correction demandée passe par le hook ; `ProposedSession` reste inchangé pour ne pas toucher `useRollCall.test.tsx` (12e fichier, et 301 lignes) ; les deux tests de la revue vont dans `homeHeader.test.tsx`, `home.test.tsx` restant sous 300 lignes | à relire |
| Seuil d'empilement de la rangée « Annuler » / bouton principal | (a) mot du bouton principal à 73 dp (« Préparer », 69,6 en 17 pt + 3) pour les deux libellés ; (b) seuil propre à chaque libellé | (a) | Le seuil reste décidé par « Annuler » (empilement sous 327 dp, inchangé en texte normal) ; en grand texte, « Préparer » ne se coupe pas ; un seul seuil à retenir | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Accueil : la carte de la séance dit où l'on en est (Plus tard aujourd'hui, En cours, Terminée, avec sa date un autre jour, Appel enregistré) ; avant le début, « Préparer » remplace « Faire l'appel » (081). »
- Architecture : `sessionMoment` (`src/domain/occurrences.ts`) : moment d'une séance (enregistrée, en cours du début inclus à la fin exclue, plus tard avant le début, terminée) ; calculé par `useProposedSession` avec l'heure qui a lu la séance (`moment`, `today`), lu par la carte de l'accueil (`RollCallEntry`) ; le 081c l'utilisera pour la pastille `now`.
- Pour le 081b : noms de tests et commentaires qui parlent encore de la carte « Maintenant » : `src/app/seances/annuler.tsx`, `src/appTests/history.test.tsx`, `src/__fixtures__/e2eBackup.ts`.
- Tickets à créer : 081b et 081c (voir « Décisions », découpage).
- Parcours Maestro : les commentaires de `seance-annulee.yaml` (l. 3, 22), `seance-preparee.yaml` (l. 90) et `stage-plusieurs-groupes.yaml` (l. 93) parlent encore de la carte « Maintenant » ; leurs assertions ne lisent pas le titre (inchangées). À reprendre au 081b, qui touche la carte.

## Résultats

- Jest : `src/domain/sessionMoment.test.ts` (bornes, minuit, heure invalide ; vus en échec : `sessionMoment is not a function`) ; `home.test.tsx` : titres et boutons aux bornes (17:29, 17:30, 18:59, 19:00, lendemain), « Appel enregistré » sans ligne en double (10 tests rouges avant le code) ; `homeHeader.test.tsx` (revue) : titre gardé pendant la relecture d'une nouvelle minute, puis « Terminée » ; heure invalide → message d'échec de lecture, sans planter (les deux rouges sur le code d'avant la revue : titre déjà « Terminée », et `Date ou heure invalide (RM-04)` levée au rendu) ; `cancelSession`, `welcome`, `homeStrip` : titre lu selon le moment. `./scripts/test.sh` vert (4636 tests).
- APK de version construit, `scripts/audit-apk.js` : conforme (SEC-02), sans INTERNET.
- Émulateur (`emulator-5554`, 411x914, `adb install -r`, jeu fictif du calendrier, jeudi 3 déc.) : « En cours » (Poussins 00:00 – 23:59, « Annuler » et « Faire l'appel ») ; après son annulation, « Plus tard aujourd'hui » (Benjamins 23:59, « Annuler » et « Préparer ») ; après les deux annulations, « Maintenant » et « Aucune séance à proposer. » ; Poussins enregistré, « Appel enregistré » sans ligne en double ni bouton (bouton au 081b) ; jeux du jalon 1 et des statistiques : sans créneau, « Maintenant ». Conformes à la maquette « États de la carte », hors « Voir la séance » et « Nouvel appel » (081b) et pastille encore « Maintenant » (081c). « Terminée » non atteint sans changer l'heure (couvert par Jest).
- Maestro (copie sans désinstallation) : `appel-20-membres`, `seance-preparee`, `seance-annulee`, `alerte-traitee` : 4/4 réussis.
