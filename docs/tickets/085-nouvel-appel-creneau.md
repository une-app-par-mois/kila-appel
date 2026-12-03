# 085 — Nouvel appel : créer un créneau ponctuel d'une seule date, puis faire son appel

Statut : fusionné dans le groupe (PR #227) · Jalon : 5b · Zone sensible : non (écriture par le dépôt des créneaux existant, `slotsRepo.create`, déjà validé ; aucune migration, aucune donnée nouvelle) · Trivial : non

Dépend de : 079 (maquette et EX-39 validées) · Fichiers touchés : `src/app/appel-libre.tsx` (110 lignes), `src/ui/SlotForm.tsx` (268 lignes) si ses champs sont réutilisés, `src/config/libelles/appel.ts` (110 lignes, `freeRollCall`), `src/hooks/useSlots.ts` (95 lignes, `create`, lecture seule) si besoin, `src/appTests/freeRollCall.test.tsx` (156 lignes), un nouveau test d'écran si `freeRollCall.test.tsx` dépasse 300 lignes, cette fiche — 5 à 7 fichiers. **Pas** `src/hooks/useRollCall.ts` (modifié par le 081 dans le même lot).

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décisions du porteur du 2026-12-03. Lot prévu : J5b-3, avec le 081 et le 088.

## Contexte

Aujourd'hui (vérifié), « Nouvel appel » sans séance à faire ouvre `/appel-libre` (`src/app/appel-libre.tsx`) : une date (aujourd'hui par défaut, l. 28), un groupe à choisir dans une liste, puis `/appel?groupe=&date=` (l. 36-37), un appel **sans créneau** (EX-39) dont l'heure est celle de l'ouverture. Contrôles : date lisible, jamais future, dans la saison active (l. 40-44) ; avertissement si un appel du groupe est déjà enregistré ce jour-là (l. 46-48, `isGroupRecorded`).

Le porteur veut que « Nouvel appel » crée un **créneau ponctuel d'une seule date** (mêmes champs que `SlotForm` : début, durée, plusieurs groupes, lieu, nom), puis ouvre son appel par `/appel?creneau=&date=`.

Ce que le code permet déjà (vérifié) :

- `slotsRepo.create` accepte un ponctuel dont les dates sont passées, dans la saison (`src/data/slotsRepo.ts` l. 200-220 : « passées, elles sont acceptées (elles réclameront un appel) ») ;
- l'enregistrement d'un appel de créneau est refusé avant l'heure de début (`canRecord`, `src/domain/sessionStates.ts` l. 39 ; EX-36) ;
- un brouillon sans créneau existant (mise à jour depuis une version antérieure, ou sauvegarde restaurée) se reprend toujours par `/appel?groupe=` (`draftRoute`, `src/hooks/useRollCall.ts` l. 173-179) : ce chemin reste.

## À lire

- Maquette validée du 079 (Nouvel appel) ; `docs/PRD.md` EX-39 réécrite au 079, EX-33, EX-34, EX-36, EX-38, NF-01
- `src/app/appel-libre.tsx`, `src/ui/SlotForm.tsx`, `src/app/creneaux/[id].tsx` (création d'un créneau, l. 175), `src/hooks/useSlots.ts`, `src/data/slotsRepo.ts` (`create`), `src/hooks/useRollCallTarget.ts`
- Fiches 049b (ponctuels), 054c (pas d'enregistrement avant le début), 010c (appel sans créneau)

## Ce qui change

- `/appel-libre` devient le formulaire d'un créneau ponctuel d'une seule date : **date** préremplie à aujourd'hui, modifiable vers le passé, jamais dans le futur, toujours dans la saison active ; **début** ; **durée** ; **groupes** (un ou plusieurs) ; **lieu** et **nom** facultatifs.
- Un texte dit que c'est un appel fait maintenant.
- Le jour même, un début après l'heure actuelle est refusé, sous le champ (l'appel ne s'enregistrerait pas, EX-36).
- Au bouton : création du créneau (`slotsRepo.create`, `today` = jour de la lecture), puis `/appel?creneau=<id>&date=<date>`.
- Si l'appel est abandonné, le créneau reste ; sa séance devient un appel manquant une fois finie et peut être annulée (EX-38).
- Le chemin `/appel?groupe=` reste pour reprendre un brouillon sans créneau existant.
- Aucune migration, aucune donnée nouvelle (ABS-03, ABS-08).

## Critères d'acceptation

- [ ] Le formulaire crée un créneau ponctuel d'une date avec les groupes, l'heure, la durée, le lieu et le nom saisis, puis ouvre son appel ; l'appel enregistré est rattaché à ce créneau (EX-39 réécrite, EX-33, EX-34).
- [ ] Date future refusée ; date hors de la saison active refusée ; date passée acceptée (EX-39).
- [ ] Le jour même, un début après maintenant est refusé avec un message sous le champ ; un début passé est accepté (EX-36).
- [ ] Chaque erreur s'affiche sous son champ, comme `SlotForm` (NF-06) ; aucune saisie dans un message ni un journal (ABS-04).
- [ ] Abandonner l'appel garde le créneau ; il peut être annulé (EX-38) ou supprimé depuis Créneaux (ABS-05).
- [ ] Un brouillon sans créneau d'avant la mise à jour se reprend toujours (EX-14).
- [ ] Aucune migration ; aucun champ nouveau (ABS-03).

## Tests attendus

- **Jest** (vus en échec d'abord, noms avec `EX-39`) : création puis route de l'appel ; refus de la date future, hors saison, du début après maintenant le jour même ; date passée acceptée ; plusieurs groupes ; brouillon sans créneau repris par `/appel?groupe=` ; créneau gardé après un abandon.
- **Émulateur seul** (`ANDROID_SERIAL=emulator-5554`, 411x914) : un nouvel appel du jour à la main, captures lues ; les parcours Maestro qui passent par cet écran sont repris au 086 (ils échouent après ce ticket, c'est attendu et noté).
- **Prétest sur l'A55** : un appel improvisé, chronométré (NF-01).
- `./scripts/test.sh` vert.

## Hors périmètre

- Les parcours Maestro (086).
- Masque de saisie de la date de ce formulaire (089) ; masque de l'heure et durée en minutes (090, qui change `SlotForm` après ce ticket).
- L'onglet « Nouvel appel » qui ne mène jamais au formulaire quand une séance proposée attend son appel (`docs/IDEES.md`, 2026-12-03).
- Retirer les appels sans créneau déjà enregistrés : ils restent, affichés comme avant.

## Questions prévues

- **Réutiliser `SlotForm`** (sans bascule, avec un champ de date unique au lieu de `DateChips`) ou extraire ses champs communs : choix d'architecture interne, décision automatique ; contrainte des 300 lignes (`SlotForm.tsx` 268). Le 090 change les champs Début et Durée de `SlotForm` au lot suivant : la réutilisation les donne au Nouvel appel sans autre travail.
- **Avertissement d'un appel déjà enregistré ce jour-là** (décision du porteur du 2026-11-27, EX-39 actuelle) : la règle retenue au 079 s'applique. Recommandation : le garder pour chaque groupe choisi (`isGroupRecorded`, utilisé tel quel), sinon cette fonction devient du code mort et sa suppression toucherait `useRollCall.ts` (081, même lot).
- **Début prérempli à l'heure actuelle** (recommandé au 079, pour NF-01) ou vide : la maquette validée fait foi.
- Créneau gardé après un abandon : décision automatique recommandée par le porteur (voir Décisions).
- Créneau créé mais route de l'appel en échec : message sous le formulaire, créneau gardé (décision automatique).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Nouvel appel : créneau ponctuel d'une seule date (début, durée, groupes, lieu, nom), puis son appel ; date préremplie à aujourd'hui, modifiable vers le passé, jamais future, dans la saison ; début après maintenant refusé le jour même ; aucune migration ; EX-39 réécrite au 079 ; parcours Maestro au 086 | — | Voir « Ce qui change » | Séance de lancement du jalon 5b (date modifiable vers le passé : réponse du porteur) | décidée par le porteur le 2026-12-03 |
| Appel abandonné : sort du créneau créé | (a) le créneau reste, annulable (EX-38) ; (b) supprimé à l'abandon | (a) | Recommandation du porteur à la séance de lancement ; (b) effacerait une donnée sans confirmation | décision automatique recommandée par le porteur, à relire |
| Réutiliser `SlotForm` ou extraire ses champs | (a) `SlotForm` réutilisé, sans bascule, avec une prop `dateField` qui remplace le jour ou les dates par le champ de date unique ; (b) extraire les champs communs | (a) | Le 090 changera Début et Durée une seule fois pour les deux écrans ; `SlotForm.tsx` passe de 268 à 281 lignes | à relire |
| Vérification de la date unique | (a) par l'écran (même règles et messages qu'avant : date lisible, jamais future, dans la saison), le reste par `slotErrors` ; (b) par `DateChips`/`withNewDate` | (a) | Champ unique de la maquette, messages du Nouvel appel inchangés ; le dépôt revérifie la saison (`expectInSeason`) | à relire |
| Texte du refus d'un début après maintenant, le jour même (EX-36) | (a) « Le début doit être passé : l’appel s’enregistre à partir de l’heure de début. » ; (b) reprendre `SESSION_NOT_STARTED` (« La séance n’a pas commencé… ») | (c) « Le début ne peut pas être après maintenant. » (d’abord (a)), sous le champ Début | Revue du code : la minute actuelle est acceptée, « passé » était inexact | changée après contradiction |
| Avertissement « appel déjà enregistré » à plusieurs groupes | (a) groupes nommés dans l'ordre de la liste (par nom), joints par `joinFr` (« Poussins et Vétérans ») ; (b) le premier seulement | (a) | Texte de la maquette validée (« Un appel de Benjamins lundi et Poussins mercredi… ») ; `duplicateMessage` gardé tel quel | à relire |
| Sans saison active ou sans groupe | (a) textes actuels (« Aucune saison active… », « Aucun groupe… »), formulaire masqué ; (b) formulaire affiché, refus au bouton | (a) | Comportement d'avant gardé ; un formulaire qu'on ne peut pas enregistrer n'est pas montré (comme le D14 des créneaux) | à relire |
| Double appui sur « Faire l'appel » | (a) garde (`useRef`) et bouton désactivé dès le début de la validation, relâchés au refus, à l'erreur ou au retour sur l'écran, jamais après l'ouverture de l'appel ; (b) garde autour de la création seule | (a) (d'abord (b)) | Revue du code : avec (b), deux appuis pendant la vérification des appels déjà enregistrés créaient deux créneaux (test vu en échec) | changée après contradiction |
| Échec de la création | (a) message de l'erreur en tête de l'écran (`Screen`, comme les autres refus du dépôt), formulaire gardé ; (b) sous le bouton | (a) | Même place que les erreurs du dépôt de l'écran Créneau ; `router.push` ne peut pas échouer une fois le créneau créé | à relire |
| Tests du Nouvel appel | (a) nouveaux fichiers `newRollCallSlot.test.tsx` et `newRollCallSlotReturn.test.tsx` (retour au formulaire, double appui, appel en cours) ; `freeRollCall.test.tsx` garde EX-12 et le brouillon sans créneau repris par `/appel?groupe=` ; (b) tout dans `freeRollCall.test.tsx` | (a) | (b) dépasserait 300 lignes | à relire |
| Un autre appel en cours quand on valide le formulaire (Q1) | voir « Questions pour le porteur » | (a) : `appel-libre.tsx` ajouté à `READERS_ALLOWED` (existence seule) ; « Un autre appel est en cours. » en tête de l'écran, aucun créneau créé | Réponse du porteur | décidée par le porteur le 2026-12-03 : (a) |
| Retour au formulaire sans avoir touché un membre, puis nouvel appui | (a) l'écran garde l'identifiant du créneau qu'il vient de créer, avec la saisie et la date ; même saisie (groupes triés, lieu et nom sans espaces autour) : ce créneau est rouvert seulement s'il existe encore, n'est ni annulé ni enregistré, que sa séance n'est pas finie (début + durée à venir) et qu'aucun autre appel n'est en cours (son propre brouillon est repris) ; sinon il est oublié et le chemin normal reprend (refus EX-14, avertissement, création) ; une valeur changée : un nouveau créneau ; (b) un nouveau créneau à chaque appui | (a) | Revue du code : (b) créait des créneaux identiques ; conditions de la seconde revue (2026-12-03) ; la mémoire vit dans l'écran seul (rien en base) | à relire |
| Date et début figés à l'ouverture | (a) au retour sur l'écran (`useFocusEffect`), date et début remis à l'heure s'ils n'ont pas été modifiés à la main ; une saisie à la main est gardée ; (b) figés | (a) | Revue du code : un retour longtemps après proposait une heure dépassée | à relire |
| Remise à l'heure du début et créneau à rouvrir (les deux points de revue se croisent) | (a) un début laissé à l'heure proposée ne compte pas dans la comparaison : revalider sans rien changer rouvre le créneau créé, même si le début affiché a avancé ; (b) le début affiché compte : un retour une minute plus tard crée un autre créneau | (a) | Sinon la remise à l'heure recréerait les créneaux identiques que la revue veut éviter ; un début saisi à la main, la date ou toute autre valeur comptent toujours | à relire |
| Brouillon pas encore lu, ou lecture en échec (seconde revue) | (a) bouton inactif tant que le brouillon n'est ni lu ni en échec ; en échec : « Les données n’ont pas pu être lues… » (`labels.common.loadFailed`) en tête, rien créé ; (b) laisser passer | (a) | Sans lecture, le refus EX-14 ne peut pas être fait | à relire |
| « Faire un autre appel » après l'avertissement (seconde revue) | (a) saisie revalidée et appel en cours revérifié avant la création ; (b) création directe avec la saisie gardée | (a) | Un autre appel peut avoir commencé pendant que l'avertissement était ouvert | à relire |
| Refus du début après un changement de date | (a) changer la date efface le refus « début après maintenant » ; (b) gardé jusqu'au prochain appui | (a) | Revue du code : le refus dépend de la date | à relire |

## Questions pour le porteur

**Q1 — Un autre appel en cours quand on valide le Nouvel appel (contrôle EX-14).** L'onglet « Nouvel appel » mène toujours au brouillon quand il y en a un, mais ce chemin existe : on valide le formulaire, l'appel s'ouvre, on touche un membre (le brouillon naît), on revient au formulaire et on valide de nouveau. Un deuxième créneau ponctuel est alors créé, et l'appel ouvert refuse (« Un appel est en cours : … Reprenez-le ou abandonnez-le depuis l’accueil. »). Rien ne se perd, mais le créneau en trop reste (annulable, supprimable depuis Créneaux). Refuser avant de créer demande que `appel-libre.tsx` lise l'existence du brouillon (`useDraftInProgress`), donc qu'il entre dans la liste `READERS_ALLOWED` de `src/staticChecksDraft.test.ts` (chaque entrée y est une décision du porteur).

- (a) **recommandé** : ajouter `src/app/appel-libre.tsx` à `READERS_ALLOWED` (existence seule, comme l'accueil au 012b) ; au bouton, « Un autre appel est en cours. » en tête de l'écran, aucun créneau créé (test prêt : le refus vu en échec puis vert pendant ce ticket, avant le retrait) ;
- (b) garder le comportement actuel (créneau créé, appel refusé) ;
- (c) au retour sur le formulaire après une création, reprendre le même créneau au lieu d'en créer un autre (sans lire le brouillon ; plus de code, cas des valeurs changées à trancher).

Réponse : **décidée par le porteur le 2026-12-03 : (a)** (appliquée, test vu en échec puis vert).

## À reporter

- CHANGELOG (Modifié) : « Nouvel appel : on crée une séance ponctuelle (date, début, durée, groupes, lieu, nom), puis on fait son appel (085). »
- Architecture : `/appel-libre` crée un créneau ponctuel ; `slot_id` nul ne vient plus que des appels sans créneau d'avant la mise à jour (ligne `sessions` du schéma).
- `docs/PRD.md` : EX-39 déjà réécrite au 079.

## Résultats

- Jest : `src/appTests/newRollCallSlot.test.tsx` (12 tests `EX-39`, vus en échec avant le code : 12 sur 12) ; `freeRollCall.test.tsx` garde EX-12 et le brouillon sans créneau repris par `/appel?groupe=` (EX-14). `./scripts/test.sh` vert (233 suites, 4617 tests). Le test NF-08 de l'export a échoué une fois au hook `pre-push` pendant le build Gradle en parallèle (instabilité sous la charge déjà connue) ; vert au push suivant.
- Émulateur (`emulator-5554`, 411x914, densité 160, texte 1.0, APK de version, `adb install -r`), le 2026-12-03 : le Nouvel appel suit la maquette (texte d'aide, date, début à l'heure actuelle, durée 90, groupes, lieu, nom, « Faire l'appel »). Écart : libellé « Durée » au lieu de « Durée (minutes) », prévu au 090. Appel créé puis enregistré (créneau « Essai085 ») : il apparaît dans l'Historique, dans la frise (« Jeu. 03 · Essai085 · Fait ») et sur la carte de la séance. Début 23:59 le jour même : refusé sous le champ.
- Maestro (copie sans désinstallation) : `appel-20-membres`, `alerte-traitee` et `brouillon-fermeture-forcee` échouent comme prévu, à l'étape « Tap on <groupe> » suivie de « Membre…, Présent » : le groupe se coche au lieu d'ouvrir l'appel. Ils seront repris au 086.
- Corrections de la revue (2026-12-03) : `newRollCallSlotReturn.test.tsx` (9 tests). Vus en échec sur le code d'avant : double appui (deux créneaux), même créneau rouvert, date et début remis à l'heure, refus du début effacé par la date, appel en cours refusé avant la création, contrôle `READERS_ALLOWED` ; puis, sur la remise à l'heure, le même créneau rouvert après un début avancé. `./scripts/test.sh` vert (4624 tests). Émulateur, APK reconstruit : appel « Essai2 » ouvert à 12:25, retour à 12:28 : Début affiche 12:28 ; « Faire l'appel » sans rien changer rouvre l'appel de 12:25 (même créneau, pas de nouvel avertissement).
- Seconde revue (2026-12-03) : `newRollCallSlotReopen.test.tsx` (8 tests), tous vus en échec sur le code d'avant (appel déjà enregistré, séance annulée, créneau supprimé, autre brouillon, séance finie, ordre des groupes et espaces, brouillon illisible, confirmation de l'avertissement). Le bouton inactif tant que le brouillon n'est pas lu n'a pas de test Jest (la lecture est trop rapide pour être observée). Date et début initiaux lus une seule fois (`useState(fresh)`), sans test. Émulateur (APK reconstruit) : « Essai3 » créé après l'avertissement, retour puis « Faire l'appel » : le même appel se rouvre, sans nouvel avertissement. Après l'enregistrement, l'appli quitte le formulaire (accueil), et le retour Android sort de l'appli : on ne peut pas revalider le même formulaire après un enregistrement sur l'appareil. Ce cas est couvert par Jest (appel du créneau enregistré : l'avertissement revient). Un autre agent a changé les données de l'émulateur pendant le passage.
- Pas vérifié : le prétest chronométré sur l'A55 (NF-01) ; iOS ; un appel abandonné puis annulé sur l'appareil (couvert par Jest pour le créneau gardé).
