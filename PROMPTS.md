# Journal des prompts — Ki&La (appel)

Les prompts clés et les décisions, pour que chacun puisse reproduire la démarche. Données fictives uniquement.

## Bilan

- Temps total : [X h] · Sessions Claude Code : [X]
- Part du code générée par l'IA, estimée : [X %]
- Ce que l'IA a raté et que j'ai dû reprendre : [ ]

## Journal

### Mise en route et cadrage — 2026-11-26

**Prompt**

```text
Je veux refaire de zéro mon appli d'appel Ki&La (relevé de présence des séances de sport) avec la méthode de vibe coding : utilise le skill methode-vibe-coding. [...] L'ancienne version [...] sert uniquement de référence fonctionnelle : ne copie pas son code, et ne la modifie pas. [...] Pose-moi en QCM le niveau, puis le nom du dépôt, l'organisation et la visibilité [...]. Remplis docs/CADRAGE.md avec moi par questions courtes [...] sans jamais rien décider à ma place. Pose aussi le mode de CI en QCM. Liste ce que l'ancienne version faisait de bien et ce qu'elle faisait mal [...]. Toutes tes questions doivent être des QCM (2 à 4 options, ta recommandation en premier).
```

**Ce que l'IA a fait** : lecture de l'ancienne version par un sous-agent (documents, code, historique git), bilan de ce qui a marché ou coûté cher, création du dépôt depuis le modèle, cadrage puis PRD rédigés par QCM successifs, règles absolues ABS-01 à ABS-08 dans `CLAUDE.md`.

**Ce que j'ai corrigé ou refusé** : périmètre élargi à tout ce que faisait l'ancienne version (contre la recommandation d'une v1 resserrée), construit par jalons ; import par photo ajouté puis renvoyé en boîte à idées ; tablette ; « tout encadrant » plutôt que « entraîneur » ; préparer/annuler gardés dans leur version complète ; import CSV et exports en zone sensible ; cycle de sauvegarde vérifié sur Android réel seulement.

**Décision** : niveau renforcé, dépôt public `une-app-par-mois/kila-appel`, Expo + React Native + TypeScript, CI par jalon, pas de chiffrement applicatif. Cadrage et PRD validés le 2026-11-26.

### Ticket 001 : socle Expo et test.sh réel — 2026-11-26

**Prompt**

```text
Démarre le ticket 001 (docs/tickets/001-socle-expo.md), le premier du jalon 0, en mode de CI par jalon : plan court validé d'abord, versions de docs/ARCHITECTURE.md §2 revérifiées sur npm avant toute installation, test écrit d'abord et vu en échec ; une fois scripts/test.sh réel et vert, propose comment pousser les commits locaux de ticket/000-mise-en-route et ce qu'on fait de la PR n°1. Toutes tes questions sont des QCM.
```

**Ce que l'IA a fait** : versions revérifiées (aucun écart sur les paquets du §2) ; dépendances obligatoires d'expo-router et de Jest repérées et proposées ; test RM-04 vu en échec (11 échecs sur une coquille vide) puis vert ; `test.sh` réel, avec échec vérifié sur test faux, couverture basse, `.only` et promesse flottante ; `/code-review` (7 remarques mineures, toutes traitées).

**Ce que j'ai corrigé ou décidé** : branche du jalon 0 partie de `ticket/000` (`main` vide), PR n°1 fermée au profit de la PR du jalon ; `react-dom` épinglé en 19.3.0 ; années bornées de 1900 à 2100 ; scheme `kila://` retiré. L'IA avait affirmé à tort que pousser la branche du jalon passerait « vraiment » le hook : corrigé avant le push, limite notée.

### Ticket 002 : couche données et migration 1 — 2026-11-26 (zone sensible)

**Prompt**

```text
démarre le ticket 002
```

**Ce que l'IA a fait** : interface `Db` commune à `expo-sqlite` (appli) et `node:sqlite` (tests, ADR-008) ; migration 1 (16 tables `STRICT`, contraintes, cascades) ; deux `/code-review` et `/security-review`. La première revue a trouvé un défaut grave : `withExclusiveTransactionAsync` ouvre une nouvelle connexion sans clés étrangères, si bien que les cascades ne s'appliquaient pas dans les transactions. L'IA l'a reproduit par une imitation fidèle avant de le corriger (file de transactions sur la connexion principale). La deuxième revue a trouvé un ROLLBACK avalé et une poignée de transaction réutilisable.

**Ce que j'ai corrigé ou décidé** : séances gardées à la suppression d'un créneau ; brouillon d'appel en tables filles plutôt qu'en JSON, rattaché à sa saison ; relecture de la zone sensible avant fusion.

### Ticket 003 : garde-fous, thème et polices — 2026-11-26

**Prompt**

```text
démarre le ticket 003
```

**Ce que l'IA a fait** : thème lu dans `jetons.json` ; journal unique ; contrôles CONV-03, CONV-16, SEC-01 et SEC-03 par l'arbre syntaxique de TypeScript ; polices IBM Plex avec empreintes. La revue a trouvé que 3 polices sur 4 seraient introuvables sur iOS, parce que leur nom PostScript diffère du nom de fichier : confirmé avec `fc-scan`, fichiers renommés, et un test lit maintenant le nom dans chaque police.

**Ce que j'ai corrigé ou décidé** : j'ai lancé moi-même le téléchargement des polices (`!`), car l'IA n'en avait pas la permission ; journal sans erreur levée (`LOG_REFUSED`) et clés en liste blanche ; `expo-font` accepté pour son extension de build seulement, `loadAsync` et `useFonts` interdits.

### Ticket 004 : builds sur la CI et audit des permissions — 2026-11-26 (zone sensible)

**Prompt**

```text
démarre le ticket 004
```

**Ce que l'IA a fait** : APK de version construit en local puis par la CI ; `scripts/audit-apk.js` (permissions égales à une liste figée, sans INTERNET, sans sauvegarde système, sans lien profond) et `audit-ios.js` ; base ouverte au démarrage. Constats : Expo ajoute 4 permissions par défaut malgré `permissions: []`, et un scheme d'URL iOS dans tous les cas. L'audit a échoué quand une permission (`CAMERA`) a été ajoutée exprès, puis est repassé une fois celle-ci retirée. Sur mon Galaxy A55 : `DB_READY { version: 1 }` dans `adb logcat`. La revue a trouvé que la base pouvait être ouverte deux fois en parallèle, d'où une ouverture partagée.

**Ce que j'ai corrigé ou décidé** : binaire de test = APK de version avec la clé de débogage, et non `expo-dev-client` (qui exige INTERNET) ; migration vérifiée par `adb logcat` plutôt qu'à l'écran ; liste de permissions validée ; scheme iOS retiré par un plugin local.

### Fin du jalon 0 — 2026-11-26

**Prompt**

```text
tu peux fusionner la PR #5 (puis : « Vas y » pour la PR du jalon vers main)
```

**Ce que l'IA a fait** : PR du jalon vers `main`, la première exécution de la CI. Semgrep a refusé un gabarit placé en premier argument de `console.log` : faux positif en pratique, mais corrigé dans le code plutôt que masqué. Le build Android (17 min) et le build iOS sur `macos-26` (27 min) ont réussi dès le premier essai ; fusion en `--squash` une fois tout vert. Prétest : APK de la CI téléchargé (empreinte vérifiée), installé et relancé après une fermeture forcée sur l'émulateur Android 16.

**Ce que j'ai corrigé ou décidé** : l'IA a fusionné la PR #8 (correction Semgrep) sans `/code-review` préalable, contrairement à `CLAUDE.md` ; elle l'a signalé d'elle-même et lancé la revue après coup (aucune remarque). Réévaluation : moins de 2 h réelles pour 6 h prévues ; estimation de 1,5 h par ticket gardée, l'avance d'une semaine sert de marge.

### Décisions automatiques — 2026-11-27

**Prompt**

```text
Pour une très importante partie (très majoritaire) quand tu poses des questions, je ne fais que valider ta recommandation. [...] si lorsque je dois choisir par qcm on met en place la validation automatique de ta recommandation, on gagnerait du temps. [...] faire une note dans un document qui mémorise tes choix pour pouvoir à la fin remonter sur une potentielle erreur si nécessaire. On pourrait intégrer ce point au skill de vibe coding, qu'en penses-tu ?
```

**Ce que l'IA a fait** : `CLAUDE.md` (rôles, plan annoncé, « Arrête-toi et demande » resserré, § « Décisions automatiques »), `docs/DECISIONS.md`, section du modèle de PR. Exceptions gardées : sécurité, ABS, données et conformité, dépendance ou dépense, contradiction avec un document validé, zone sensible, action irréversible ou extérieure, choix sans recommandation nette.

**Ce que j'ai corrigé ou refusé** : rien.

**Décision** : « projet puis méthode » : Ki&La d'abord, puis une PR sur `une-app-par-mois/methode-vibe-coding`, relue par le porteur. Bilan au jalon : nombre de décisions annulées.

### Contradicteur — 2026-11-27

**Prompt**

```text
On peut ajouter un sous agent autonome pour être le contradicteur ?
```

**Ce que l'IA a fait** : sous-agent `.claude/agents/contradicteur.md` (lecture seule, sans le raisonnement de l'IA), lancé une fois par ticket avant la PR sur ses décisions automatiques ; suites selon le verdict dans `CLAUDE.md` ; états dans `docs/DECISIONS.md` ; modèle de PR.

**Ce que j'ai corrigé ou refusé** : rien.

**Décision** : premier usage sur le ticket 012b.

### File du porteur — 2026-11-27

**Prompt**

```text
Pour éviter de me demander trop souvent des décisions, est-ce pertinent d'ajouter un agent de décision ? Et / ou un agent médiateur ?
```

**Ce que l'IA a fait** :
- Elle a déconseillé les deux agents : les questions qui remontent sont celles réservées au porteur, et aucun agent ne peut les trancher.
- Elle a proposé deux règles : écarts mineurs avec la maquette en décision automatique, et file du porteur.
- Le porteur a choisi la file seule. Les choix sans recommandation nette et les ajustements de ses décisions, s'ils sont faciles à défaire, sont appliqués et posés en fin de jalon.

**Ce que j'ai corrigé ou refusé** : les écarts avec la maquette restent posés sur le moment.

### Travail par lot — 2026-11-27

**Prompt**

```text
Avant de passer aux tickets suivants, je veux voir avec toi comment optimiser le skill et le process de vibe coding. L'objectif est de réduire le temps de développement, pouvoir au maximum lancer des agents de code en parallèle pour plusieurs tickets. Avoir les questions par séance de questions, c'est-à-dire garder les questions en mémoire pour avoir des questions posées à un moment donné et pas sans arrêt.
```

**Ce que l'IA a fait** :
- Elle a mis en place le travail par lot : séance de lancement avec pré-analyse, au plus 3 agents de code en parallèle dans des worktrees, intégration par l'IA principale, séance de clôture.
- Elle a ajouté la file `docs/QUESTIONS.md`, un modèle de ticket avec les dépendances, les fichiers touchés et les sections tenues par l'agent, et les agents `pre-analyse` et `codeur`.

**Ce que j'ai corrigé ou refusé** : rien. Choix du porteur : dès maintenant ; cas réservés repoussés à la séance suivante, avec le ticket mis de côté ; 3 agents au plus.

### Premier lot en parallèle (013, 014, 015) — 2026-11-27

**Prompt** : « Vas-y » (après la mise en place du travail par lot).

**Ce que l'IA a fait** :
- **Séance de lancement** : trois pré-analyses, puis 11 questions posées en une fois. Résultat : découpage de 014 et 015, restauration par recopie, expo-file-system accepté, purge des membres.
- **Développement** : trois agents de code dans des worktrees.
- **Intégration** :
  - revue de code, contradicteur, et revue de sécurité pour 014 et 015 ;
  - corrections renvoyées aux agents (5 décisions changées) ;
  - fusions une par une, avec la branche du jalon fusionnée dans chaque branche suivante.
- **Séance de clôture** : 6 questions (barre d'onglets à 5 places, « dont N retards », mode de journal, saisons commencées, écarts du 014).

**Ce que j'ai corrigé ou refusé** : rien. Les questions venaient des contradicteurs et des revues, pas d'erreurs de l'IA.

**Leçons** :
- Les pré-analyses trouvent la plupart des questions avant le code.
- Deux agents ont créé le même code d'erreur sous deux types : conflit résolu à l'intégration.
- Un agent a élargi un contrôle « si besoin » : le contradicteur l'a fait remonter au porteur.

### Lot 4 (014c, 014d, 015b) — 2026-11-27

**Prompt clé** : séance de lancement en 4 séries de QCM (découpages en 014c/014f et 015b/015f, détection d'une base abîmée, « Repartir de zéro », texte chiffré de la purge, plans de zone sensible), puis 3 agents de code en parallèle.

**Ce que l'IA a fait** :
- **Développement** : trois agents dans leurs worktrees, un par ticket.
- **Intégration** : revue de code, contradicteur, revue de sécurité pour 014c et 015b ; corrections renvoyées aux agents ; fusions une par une (PR #49 à #51), la branche du jalon fusionnée dans chaque branche suivante ; 1197 tests.
- **Suites** : nouveau ticket 014g (vidage du dossier d'export sous le verrou), notes reportées dans les fiches 014f et 015f, limite de « Repartir de zéro » dans SEC-11, nettoyage sous verrou dans SEC-10.

**Ce qui a été corrigé par les revues** :
- une base saine pouvait être classée « abîmée » (et proposée à l'effacement) : le porteur a tranché, « abîmée » seulement pour un fichier illisible, sinon « Réessayer » sans effacement ;
- « Garder » restait actif pendant la purge : confirmation figée (`busy`) ;
- au passage de minuit, la relecture faisait disparaître la section et la confirmation de purge ;
- tests manquants sur les gardes des membres de la purge ;
- les notes de la maquette du 015b attribuaient au porteur des décisions automatiques (contradicteur) ;
- blocage possible sur « Appel enregistré » en attendant la lecture des réglages de l'invitation (014d) : le retour n'attend plus la lecture.

**Ce que j'ai corrigé ou refusé** : deux réponses en cours de lot : le classement « abîmée » (ci-dessus) et la confirmation de purge sans le nom du groupe de l'appel en cours (contrôle EX-14 non élargi).

**Leçons** :
- Les intégrations des lots 2 et 3 avaient remplacé les lignes de `docs/DECISIONS.md` au lieu d'ajouter en bas : historique rétabli à ce lot.

### Lot 5 (014g, 017, 015f, 014f) — 2026-11-27

**Prompt clé** : séance de lancement en QCM (plans de zone sensible du 014g, du 015f et du 014f ; texte de Tout effacer ; mot « EFFACER » ; 014f gardé entier ; minimatch par `overrides`), puis agents de code en parallèle.

**Ce que l'IA a fait** :
- **Développement** : un agent par ticket, dans son worktree ; le 014g fusionné en premier, les autres ont récupéré la branche du jalon par une fusion.
- **Intégration** : revue de code, contradicteur, revue de sécurité pour 014g, 015f et 014f ; corrections renvoyées aux agents ; fusions une par une (PR #54 à #57) ; 1284 tests ; 41 décisions ajoutées à `docs/DECISIONS.md`.
- **Suites** : SEC-10 et SEC-11 complétées (vidage de l'export sous verrou, Tout effacer, limites des arrêts brutaux), nouveau ticket 018 (glob), relances à annuler par Tout effacer notées dans `docs/IDEES.md`, maquette régénérée.

**Ce qui a été corrigé par les revues** :
- « Rien n'a été effacé » s'affichait après un effacement réel quand la base neuve ne s'ouvrait pas : état `erased` et message propre (réponse 1 du porteur) ;
- le résultat `'ignored'` (base qui n'est plus abîmée au moment de remplacer) était silencieux : carte « La restauration n'a pas abouti » ;
- le double appui sur le bouton rouge de Tout effacer n'était pas testé : garde dans l'écran et test ;
- la liste des dossiers du cache était écrite deux fois (démarrage et Tout effacer) : `clearCacheCopies()` commun ;
- l'ancien accueil restait visible un instant après Tout effacer : compteur d'effacements lu par `useSetupProgress` ;
- minimatch 11 forcé partout cassait `test-exclude@6` (suite pourtant verte) : override limité à la plage vulnérable.

**Ce que j'ai corrigé ou refusé** : quatre réponses après les revues du 014f (état `erased`, titre et message de `restoreFailed`, effacement en échec pendant une restauration, deux phrases de la carte gardées) ; ticket à part pour glob ; **recette sur l'A55 des lots 4 et 5 non faite, décision du 2026-11-27 : « on poursuit malgré tout »** (liste dans `ETAT.md`).

**Leçons** :
- Une suite verte ne prouve pas qu'une dépendance forcée marche : le 017 l'a vu en chargeant `test-exclude@6` à la main ; critère repris dans le 018.

### Lot 6 (018, 016) — 2026-11-27

**Prompt clé** : séance de lancement du lot 018-016 (aller-retour de la sauvegarde par une sauvegarde fictive générée par le script et déposée dans Téléchargements ; émulateur seul, A55 « non vérifié » ; Maestro 2.12.0 local, statistiques désactivées ; override de glob limité comme au 017), puis deux agents de code en parallèle.

**Ce que l'IA a fait** :
- **Développement** : 018 (glob 14.0.6 par `overrides`, garde-fou `scripts/glob.test.js`, chargement de chaque paquet vérifié hors de la suite, APK audité) ; 016 (`.maestro/`, `scripts/e2e.sh`, générateur de sauvegarde fictive sans dépendance, campagne verte sur l'émulateur API 36).
- **Intégration** : revue de code et contradicteur ; corrections renvoyées aux agents ; fusions une par une (PR #60 et #61) ; 1304 tests ; 14 décisions ajoutées à `docs/DECISIONS.md` ; bilan des décisions du jalon 1 : 0 annulée.

**Ce qui a été corrigé par les revues** :
- le générateur de la sauvegarde fictive plantait en juillet et en août (saison de Bienvenue au 1er septembre suivant, appels dans le futur) : saison qui contient aujourd'hui ;
- garde-fous de versions : comparaison écrite en double (`scripts/lock-versions.js` commun), suffixe `+build` mal lu, entrée du verrou sans version qui faisait planter le fichier ;
- l'override sans borne haute pouvait redescendre en silence une future version de glob ou de minimatch : échec « ajuster l'override » ;
- parcours fragiles : feuille de partage repérée par un identifiant qui n'existe qu'à partir d'Android 14, sélecteur en anglais seulement, émulateur relié en TCP refusé, version de Node trop basse non signalée (22.15 au moins).

**Ce que j'ai corrigé ou refusé** : **NF-01, décision du porteur du 2026-11-27** : le scénario d'appel ordinaire (3 absents, 1 retard), le seuil de 30 s et le départ du chronomètre depuis la liste des groupes sont gardés tels quels (écart au cadrage « de l'ouverture à l'enregistrement » noté ; 24,9 s mesurées) ; recette sur l'A55 des lots 4, 5 et 6 non faite (liste dans `ETAT.md`).

**Leçons** :
- Maestro mesure surtout son propre coût (environ 2,2 s par appui) : sur l'émulateur, NF-01 se lit comme une alerte ; la mesure qui fait foi reste sur un téléphone.
- Une base d'un ancien build laisse l'accueil vide sans message : désinstaller avant chaque installation de test.

### Clôture du jalon 1 — 2026-11-27

**Prompt clé** : PR du jalon 1 vers `main`, correction des alertes de la CI, campagne Maestro sur l'APK de la CI, accord du porteur, fusion, puis séance de clôture (questions de `docs/QUESTIONS.md`, bilan des décisions).

**Ce que l'IA a fait** :
- **CI de la PR #63** : tout vert sauf Semgrep (`detect-non-literal-regexp` dans `purge.test.tsx`, RegExp construite depuis un paramètre de test) et CodeQL (« Incomplete multi-character sanitization » dans `authorOf`, `scripts/licences.js` : avec des chevrons imbriqués, `Alix Exemple <a<b>c>` donnait `Alix Exemplec>`). Ticket 019 : regex écrites en dur ; `authorOf` retire les groupes `<…>` et `(…)` caractère par caractère, imbrications comprises ; aucune règle désactivée.
- **Campagne Maestro** sur l'APK de la CI (`kila-apk-test`) : verte, appel de 20 membres en 23,5 s.
- **Fusion** de la PR #63 en squash après l'accord du porteur (`main` à `91ed684`) ; alertes Dependabot fermées (0 ouverte) ; branche `groupe/jalon-2-suivre-assiduite` créée depuis `main`.
- **Séance de clôture** : les deux questions du 015b posées ; ticket 020 créé ; tickets du jalon 1 passés à « fait ».

**Ce qui a été corrigé par les revues** : la première version du 019 coupait le nom d'auteur au premier « < » ou « ( » ; la revue l'a refusée (un auteur « (c) Acme Corp » ou avec une parenthèse au milieu perdait son nom).

**Ce que j'ai corrigé ou refusé** : réponses de clôture du 2026-11-27, qui annulent les deux décisions du 015b :
- confirmation de purge : avec un compte de 1, le possessif s'accorde (« son groupe », « son créneau ») ; au-delà, « ses 3 groupes » ;
- ligne de conservation : « Garder la dernière saison » pour 1 ; la phrase de la maquette pour 2 et plus.

**Bilan des décisions du jalon 1** : 2 annulées (les deux du 015b, par des accords) ; 9 changées après contradiction ; 27 changées après revue ; 3 décidées par le porteur ; 0 en attente.

**Leçons** :
- Corriger une alerte de sécurité plutôt que la classer : CodeQL avait raison sur un reste de chevron, et classer une alerte est un réglage extérieur réservé au porteur.
- La file du porteur a bien fonctionné : deux questions de texte n'ont rien bloqué, et la correction part sur un ticket.

### Lot J2-1 (021, 026, 023) — 2026-11-27

**Prompt clé** : séance de découpage du jalon 2 (dix tickets, 021 à 030 ; expo-notifications accepté par une décision datée du porteur), puis séance de lancement du lot J2-1 (plans des trois zones sensibles validés, QCM des questions de la pré-analyse), puis trois agents de code en parallèle.

**Ce que l'IA a fait** :
- **Développement** : 021 (séries d'absences en une requête SQL puis RM-02 dans le domaine, traitement des alertes, seuil de 2 à 10) ; 026 (expo-notifications 58.1.10 installé et verrouillé : `plugins/withoutFirebase.js`, `blockedPermissions` étendue, audit de l'APK durci, APK construit et audité en local, démarrage vérifié sur l'émulateur) ; 023 (taux RM-01, arrondi exact, parts de la barre, périodes, agrégats SQL d'une requête par écran, jeu fictif vérifié à la main).
- **Intégration** : revue de code, contradicteur, revue de sécurité (trois zones sensibles) ; corrections renvoyées aux agents ; fusions une par une (PR #68, #69, #70) ; 1449 tests ; 59 décisions ajoutées à `docs/DECISIONS.md`, 3 en attente du porteur mises en file.

**Ce qui a été corrigé par les revues** :
- **masquage des alertes** : un traitement ne couvrait la série que depuis sa première absence ; une correction qui coupait la série traitée, puis de nouvelles absences, la laissaient masquée : comparaison avec la **dernière** absence (scénarios a, b, c) ;
- **restauration vérifiée** : `alert_acks.streak_length` n'était pas contrôlé dans une sauvegarde ; entier ≥ 1, sinon le fichier est refusé ;
- **barre trompeuse** : un statut rare arrondi à 0 disparaissait de la barre ; tout statut non nul garde au moins 1 point (changée après contradiction) ;
- **filtre Saison** : deux saisons qui se chevauchent mélangeaient leurs séances ; « Saison » filtre par `sessions.season_id` en plus des dates ;
- **audit durci** : un `activity-alias`, une référence de ressource ou un composant gms non exporté passaient l'audit ; alias et cible contrôlés, références refusées (échec fermé), liste figée `config/composants-google-attendus.txt` ;
- **découverts en pré-analyse** (avant le code) : 8 bibliothèques natives sous **licence Google** (Android Software Development Kit License), hors de la liste du §7, et **ShortcutBadger** avec 16 permissions de lanceurs, tirés par expo-notifications et expo-application.

**Décisions du porteur** (2026-11-27) :
- expo-notifications accepté selon l'option A (Firebase retiré du manifeste, jamais initialisé), avec `POST_NOTIFICATIONS` et `RECEIVE_BOOT_COMPLETED` seules, sans alarme exacte ; iOS sans pastille ni habilitation ; « aucune donnée collectée » gardé, risque de l'index des SDK de Play noté ;
- licence Google acceptée pour ces 8 bibliothèques seulement ; ShortcutBadger accepté, ses permissions bloquées ;
- 026 fusionné dans le jalon avant le 028 (ABS-07 tenue au niveau du jalon) ;
- 021 : retraiter met à jour la date sur place (`ON CONFLICT … DO UPDATE SET acked_at = MAX(…)`) ; masquage à partir de la dernière absence ; restauration vérifiée ; ticket de 13 fichiers gardé entier ; ligne ABS-08 au journal de CONFORMITE ;
- 023 : membres comptés listés dans leur groupe ; maquette corrigée (« 13 séances », 64 %) ; filtre Saison par `season_id` ; suppression d'un groupe d'une séance commune documentée, à figer au jalon 4 (F-11).

**Leçons** :
- Lire les manifestes et les POM de chaque bibliothèque native avant d'accepter une dépendance : la licence et les permissions ne se voient pas dans `package.json`.
- Un audit par motifs se contourne par un alias ou une référence : l'échec fermé et une liste figée versionnée rendent tout ajout visible au diff.

### Lot J2-2 (022, 024, 027) — 2026-11-27

**Prompt clé** : séance de lancement du lot J2-2 (plan du 027 en zone sensible validé, QCM des questions de la pré-analyse, destination de « Voir ses contacts d'urgence » tranchée par le porteur), puis trois agents de code en parallèle.

**Ce que l'IA a fait** :
- **Développement** : 022 (section des alertes sur l'accueil, écran de l'alerte et « Marquer comme traitée », réglage du seuil, cases `SessionSquares`, recherche d'urgence ouverte par `?membre=<id>`) ; 024 (onglet Stats, écran Période, barre `AttendanceBar`) ; 027 (calcul pur des relances des 7 jours à venir, réglages désactivée par défaut et 30 min, textes de la maquette, test SEC-12 sur un jeu fictif lu par les dépôts).
- **Intégration** : revue de code, contradicteur, revue de sécurité du 027 ; corrections renvoyées aux agents ; fusions une par une (PR #72, #73, #74) ; 1526 tests ; 50 décisions ajoutées à `docs/DECISIONS.md`, 1 en attente du porteur mise en file.

**Ce qui a été corrigé par les revues** :
- **urgence limitée au membre** : la recherche pré-remplie avec le nom montrait aussi les homonymes (ou un « Martinez » pour « Martin ») : risque d'appeler le mauvais parent ; tant que la saisie n'est pas modifiée, seule la carte du membre s'affiche, sans `autoFocus` ;
- **fermeture de l'écran d'urgence par l'alerte** : l'écran d'alerte revenait à l'accueil dès que l'alerte n'était plus montrée, et fermait la recherche d'urgence ouverte par-dessus ; le retour n'a lieu que quand l'écran d'alerte a le focus ;
- **pile de navigation de l'écran Période** : `router.navigate` empilait un second `(tabs)`, un retour rouvrait l'écran Période ; retour par `router.dismissTo` vers `/stats`, testé par deux applications de suite ;
- **fenêtre de 7 jours des relances** : elle s'arrêtait à aujourd'hui + 6, la relance de la semaine suivante manquait dès que celle du jour était passée ; occurrences d'hier à aujourd'hui + 7, bornées par maintenant + 7 jours (ADR-007) ;
- **seuil des alertes** (contradicteur) : un seuil lu à part pouvait échouer sans message ou différer de celui de la liste ; `useAlerts` renvoie le seuil lu avec la liste.

**Incident** : disque plein pendant le lot ; chaque copie de travail des agents pesait de 4 à 12 Go ; 59 Go libérés avant de reprendre.

**Leçons** :
- Un écran qui navigue seul (retour automatique) doit vérifier qu'il a le focus : un écran ouvert par-dessus n'est pas le sien.
- Pré-remplir une recherche dans un écran d'urgence n'est pas neutre : le résultat doit désigner une seule personne.
- Surveiller la place libre avant de lancer trois agents en parallèle.

### Lot J2-3 (020, 025, 028a) — 2026-11-27

**Prompt clé** : séance de lancement du lot J2-3 (pré-analyse, QCM des questions prévisibles, plan du 028 en zone sensible ajusté et validé, découpage du 028 en 028a et 028b), puis trois agents de code en parallèle.

**Réponses du porteur au QCM du lot** :
- 020 : possessif à chaque compte de 1 (« son groupe, son créneau, sa séance et ses 3 présences ») ; « Garder la [1 ▾] dernière saison », le champ reste dans la phrase ;
- 025 : comptes accordés (« 6 présents », « 0 retard ») ; séance sans statut en case vide, libellé « Sans statut » ; « Archivé » ; états vides ; pas de légende des couleurs sur l'écran membre ; période en paramètre `periode=saison` ou `periode=mois` ;
- 028 : découpé en 028a (adaptateur et garde-fous) et 028b (reprogrammation, appui, Tout effacer) ; le 029 dépend seulement du 028a ; plan ajusté (liste fermée, nouveau contrôle statique, canal créé seulement relance activée et permission accordée, aucune demande de permission avant le 029, `reminderSessions`) ; relances affichées : on retire celles qui ne sont plus dues ; 028a gardé entier à 12 fichiers ;
- pour le 028b : `setNotificationHandler` ajouté (bannière et son appli ouverte, sans pastille), canal « Relances » en importance haute, retrait des relances affichées dont l'appel est fait.

**Ce que l'IA a fait** :
- **Développement** : 020 (accords de la confirmation de purge et de la phrase de conservation, 81 combinaisons de comptes testées) ; 025 (écrans des statistiques d'un groupe et d'un membre, case vide de `SessionSquares`, `statsPeriodParams.ts`, appui sur un groupe de l'onglet) ; 028a (adaptateur `expoNotifications.ts` en liste fermée, heures d'été et d'hiver, `reminderSessions`, contrôle `staticChecksNotifications.test.ts`, APK construit et audité en local).
- **Intégration** : revue de code, contradicteur, revue de sécurité du 028a ; corrections renvoyées aux agents ; fusions une par une (PR #77, #78, #79) ; 1653 tests ; 63 décisions ajoutées à `docs/DECISIONS.md` ; fiche 028b créée.

**Ce qui a été corrigé par les revues** :
- **contrôle statique contournable** (revue de sécurité du 028a) : un import par `node_modules/`, `import N = require()`, une clé écrite en chaîne, `jest.requireActual` ou un import relatif hors de `src/` passait le contrôle ; une fonction réseau d'expo-notifications restait donc appelable, avec un appel réseau possible sur iOS ; tous refusés, chacun vu en échec ; limite connue : un nom calculé (`obj[a + b]`) ;
- **tests dépendants du fuseau horaire** : `process.env.TZ` posé dans un fichier de test était sans effet sur les workers de Jest ; 7 tests échouaient en UTC, le fuseau de la CI, qui aurait échoué à la PR du jalon ; fuseau fixé en tête de `jest.config.js`, vérifié avec `TZ=UTC` et `TZ=America/New_York` ;
- **« Archivé » et la couleur Encre** (025, contradicteur) : « Archivé » manquait sur l'écran d'un membre ; les taux étaient en couleur Texte, 16 pt, alors que la charte met les chiffres en Encre (18 dans les listes, 26 pour le chiffre clé) ;
- **lecture en double** (020) : le lecteur d'écran lisait « Garder la » et « dernière saison » en plus du bouton qui lit la phrase entière ; les deux morceaux sont cachés au lecteur d'écran.

**Leçons** :
- Un contrôle statique par motifs se teste en cherchant à le contourner : chaque forme d'import (chemin, `require`, simulation de Jest) est une porte.
- Un test qui dépend de l'heure doit fixer son fuseau là où les workers démarrent, et passer aussi en UTC avant la PR.

### Lot J2-4 (028b, 028c, 029) — 2026-11-27

**Prompt clé** : séance de lancement du lot J2-4 (pré-analyse, QCM des questions prévisibles, plans des trois tickets en zone sensible, découpage du 028b en 028b et 028c), puis trois agents de code en parallèle.

**Réponses du porteur au QCM du lot** :
- 028b découpé en 028b (programmation) et 028c (appui sur la notification, Tout effacer, restauration), en parallèle, seul fichier commun `_layout.tsx` ;
- plans validés : reprogrammations une par une, la dernière demande gagne, reportées pendant un effacement ou une restauration ; canal créé seulement relance activée et permission accordée ; `setNotificationHandler` (bannière, liste, son, sans pastille) ; Tout effacer annule et retire toutes les relances, une restauration retire les affichées avant de reprogrammer ; cible d'un appui lue une fois au démarrage à froid, ignorée pendant le verrou ; permission demandée seulement à l'activation, après l'écran « Autoriser les notifications ? », iOS sans pastille ; APK reconstruit et audité ;
- relances affichées : retirer aussi celles dont tous les groupes sont archivés ou hors de la saison active ;
- 029 gardé entier (environ 12 fichiers) ; refus au dialogue et permission jamais demandée : état effectif avec bandeau (jamais demandée : interrupteur éteint, sans bandeau) ; mention « Le nom du groupe s'affiche sur l'écran verrouillé. » (écart de maquette accepté) ;
- placement pour éviter les conflits entre agents (clés de `relance.ts`, fonctions de l'adaptateur et du faux module, imports alphabétiques).

**Réponses du porteur en revue** : 029 fusionné après relecture ; 028c gardé entier à 12 fichiers ; 028b gardé entier à 13 fichiers ; annulation ciblée (`getAllScheduledNotificationsAsync` et `cancelScheduledNotificationAsync` ajoutées à la liste fermée) ; M1 corrigé dans le 028b (base effacée : tout annuler).

**Ce que l'IA a fait** :
- **Développement** : 029 (écrans `relance.tsx` et `permission-notifications.tsx`, `useReminderSettings`, `reminderPermissionState` et `requestReminderPermission`, ligne Relance de Paramètres) ; 028c (`useReminderTap`, `clearReminders` de Tout effacer, annulation et retrait après une restauration, réponse forgée refusée, imitation globale dans `jest.setup.js`) ; 028b (`useReminders`, `dueSessions`, `showRemindersInForeground`, annulation ciblée, `localDates.ts`, licences, APK reconstruit et audité).
- **Intégration** : revues de code, contradicteur et revues de sécurité des trois tickets ; corrections renvoyées aux agents ; fusions une par une (PR #82, #83, #84) ; 1741 tests ; 41 décisions ajoutées à `docs/DECISIONS.md`, 3 questions en file.

**Ce qui a été corrigé par les revues** :
- **appui perdu au démarrage** (028c) : un appui reçu pendant le nettoyage du démarrage (verrou `cleanup`) était ignoré ; il est mis en attente et ouvert une fois la pile montée ;
- **appui forgé par une autre appli** (revue de sécurité du 028c) : une appli tierce pouvait lancer l'activité avec une fausse notification push et ouvrir un appel ; `targetOfResponse` refuse le type `push` et exige l'identifiant `relance-<slotId>-<date>` ;
- **relances reprogrammées après Tout effacer** (028b, contradicteur) : une passe commencée avant l'effacement pouvait reprogrammer les relances des données effacées ; verrou, compte des effacements et base relus avant chaque écriture native ;
- **relance de la minute annulée** (028b) : tout annuler à chaque passe supprimait une relance due dans la minute, pas encore délivrée ; annulation ciblée des seules relances qui ne sont plus gardées (décision du porteur) ;
- **base effacée** (M1, 028b) : une base effacée qui ne se rouvre pas laissait les relances programmées ; à `erased` ou `restoreFailed`, tout est annulé et retiré (décision du porteur) ;
- **double appui** (029) : deux appuis sur « Continuer » ou deux bascules de l'interrupteur lançaient deux demandes ou empilaient deux écrans ; gardes et retour bloqué pendant la demande ;
- **permission illisible affichée comme activée** (029, contradicteur) : la ligne de Paramètres suivait la préférence alors que le 028b ne programme rien quand la lecture échoue ; elle suit l'interrupteur (« Désactivée »).

**Leçons** :
- Une passe asynchrone qui écrit dans le système doit revérifier ses conditions avant chaque écriture, pas seulement au départ.
- Tout point d'entrée qu'une autre appli peut atteindre (activité, notification) se traite comme une entrée non fiable.

### Ticket 030 et fin du développement du jalon 2 — 2026-11-27

**Prompt clé** : lancement du 030 (campagne Maestro du jalon 2, fiche `docs/tickets/030-maestro-jalon-2.md`) par un agent de code, puis revues, contradicteur, fusion (PR #86) et intégration documentaire.

**Réponses du porteur** : émulateur seul (`emulator-5554`, jamais `--appareil-reel`, A55 « non vérifié ») ; dialogue de permission du système piloté par Maestro (pas maintenant, autoriser, refuser) ; NF-08 relevé sur une sauvegarde de volume, sans seuil, à titre indicatif, jugé à l'œil sur l'A55 au prétest ; ticket gardé entier à 14 fichiers.

**Ce que l'IA a fait** : quatre parcours du jalon 2 (`alerte-traitee`, `statistiques`, `relance-reglage`, `volume-nf08`) après ceux du jalon 1, une sauvegarde fictive par parcours écrite par `e2eBackup.ts`, restauration commune en sous-parcours ; campagne **7/7 verte** sur l'émulateur (Android 16, API 36), appel de 20 membres en 25,4 s ; NF-08 indicatif sur 500 membres et 930 séances : accueil 1,07 s, Stats 2,95 s ; 1752 tests ; 19 décisions ajoutées à `docs/DECISIONS.md`, aucune question en file.

**Ce qui a été corrigé par les revues** :
- **campagne bloquée hors des dates** : un émulateur réglé hors du jeu du 023 (avant le 2026-11-25 ou après le 2027-07-31) faisait refuser toute la campagne ; seule la sauvegarde des statistiques n'est plus écrite et `e2e.sh` saute le parcours `statistiques` avec un avertissement (contradicteur) ;
- **contrôle de l'interrupteur qui ne vérifiait rien** : `checked: false` trouvait le titre, un texte jamais coché, donc toujours vrai ; l'état se lit sur la ligne « Relance » de Paramètres, et le contrôle a été vu en échec en l'inversant ;
- **contrôles des statistiques qui pouvaient attraper une ligne de groupe** : « 87 % » ou « 21 » cherchés par leur seul texte pouvaient tomber sur une ligne de groupe ; ils sont lus par position, sous leur titre et au-dessus de « Par groupe » ;
- **séances futures dans la sauvegarde de volume** : `volumeSeed` contenait 270 séances après le jour de l'appareil, que l'appli n'enregistre jamais ; elles sont retirées et la mesure porte sur 930 séances.

**Leçons** :
- Un contrôle de test se vérifie en le faisant échouer une fois : sinon il peut ne rien vérifier.
- Un jeu de test daté doit dire ce qu'il fait hors de ses dates, sans bloquer le reste.

### Clôture du jalon 2 — 2026-11-28

**Prompt clé** : PR du jalon 2 vers `main`, correction des alertes de la CI, campagne Maestro sur l'APK de la CI, fusion, puis séance de clôture (questions de `docs/QUESTIONS.md`, bilan des décisions).

**Ce que l'IA a fait** :
- **CI de la PR #88** : Semgrep (`detect-non-literal-regexp`) et CodeQL (espace de noms Android lu avec ses points comme jokers) signalaient `scripts/audit-apk.js` et des tests. Correctif par la branche `ticket/j2-correctif-analyse-statique` (PR #89, sans numéro de ticket, fusion validée par le porteur) : plus aucune RegExp construite dans le dépôt, espace de noms comparé tel quel ; aucune règle désactivée. Ensuite, CI toute verte sur le dernier commit (Semgrep, CodeQL, Android APK et audit, iOS simulateur, dépendances, gitleaks, tests).
- **Campagne Maestro** sur l'APK de la CI (run 46110229001) : 7 parcours sur 7 en 15 min 17 s sur l'émulateur.
- **Fusion** de la PR #88 en squash (`main` à `40d70bb`) ; tickets 020 à 030 passés à « fait ».
- **Séance de clôture** : les 6 questions de la file posées ; lignes de confirmation ajoutées en bas de `docs/DECISIONS.md`, sans toucher aux lignes d'origine.

**Ce qui a été corrigé par les revues** : la revue du correctif a trouvé un **défaut ancien** de l'audit SEC-02 : `allowBackup="false"` présent n'importe où dans la sortie de `aapt2` suffisait. L'attribut n'est plus lu que sur l'élément `application`, et doit valoir `false`.

**Ce que j'ai corrigé ou refusé** : rien à corriger. Le porteur confirme les 6 options appliquées (023 : « Ce mois » sans saison active ; 021 : retour à l'accueil pour un membre sans alerte ; 027 : un appel libre ne retire pas la relance ; 028c : relance illisible, appli ouverte, rien ne s'ouvre ; 028b : lecture en échec, rien n'est annulé ; 028b : relance désactivée ou permission retirée, les relances affichées dont l'appel manque restent). Il décide de fusionner **sans le prétest sur l'A55** : le prétest reste à faire, et chaque défaut devient un ticket du jalon 3.

**Bilan des décisions du jalon 2** : 204 décisions automatiques ; 11 changées après contradiction ; 0 contestée maintenue ; 0 annulée (2 depuis le début du projet, celles du 015b) ; 0 en attente.

**Leçons** :
- Durcir un contrôle de sécurité, c'est aussi relire ce qu'il vérifiait déjà : l'alerte sur une regex a fait trouver un contrôle d'`allowBackup` trop lâche, plus ancien que le jalon 2.
- La file du porteur a tenu : 6 questions n'ont bloqué aucune fusion, et aucune réponse n'a demandé de correction.

### Lot J3-1 (031, 032, 033) — 2026-11-28

**Prompt clé** : séance de lancement du premier lot du jalon 3 (pré-analyse, QCM, plans des trois tickets en zone sensible), puis trois agents de code en parallèle, revues et intégration.

**Réponses du porteur au QCM du lot** :
- contrat commun 031 ↔ 032 (`parseCsv` → lignes numérotées comme dans le tableur, liste fermée des refus, `MAX_CSV_BYTES`) ;
- caractères refusés dans nom et prénom élargis (U+0080 à U+009F, U+2028, U+2029, sens d'affichage), à l'import comme à la saisie ; même règle à la restauration (sauvegarde refusée en entier) ;
- 033 : `eraseAll.test.tsx` ajouté ; découpage de `expoFiles.ts` autorisé d'avance (un seul fichier de plus dans la liste fermée).

**Réponses du porteur en revue** : MacRoman repéré et refusé ; caractères invisibles supplémentaires refusés (U+061C, U+200B, U+200E, U+200F, U+FEFF, demi-caractères isolés ; U+200D accepté) ; doublon de l'appli laissé sur « Ignorer » inscrit au groupe du CSV et désarchivé (au 034) ; 032 et 033 gardés entiers à 12 fichiers ; fusion des trois tickets validée.

**Ce que l'IA a fait** :
- **Développement** : 031 (`csvDecode.ts`, `csvParse.ts`, fichiers piégés en octets) ; 032 (`importFields.ts`, `memberImport.ts`, `validateMember` à 100 points de code sans caractère invisible) ; 033 (`expoImportPicker`, `readFileBytes`, `expoExports.ts`, `fileLock.run`, `cache/exports/` vidé au démarrage et après Tout effacer).
- **Intégration** : revues de code, contradicteur et revues de sécurité des trois tickets ; corrections renvoyées aux agents ; fusions une par une (PR #93, #94, #95) ; 50 décisions ajoutées à `docs/DECISIONS.md` ; SEC-01, SEC-06 et SEC-10 complétés ; maquette de l'aperçu et du refus « ancien format Mac » mise à jour ; reports vers 032b, 034, 035, 037 et 040.

**Ce qui a été corrigé par les revues** :
- **numéros de ligne** (031) : un champ sur plusieurs lignes faisait avancer le numéro, et `MALFORMED` donnait la ligne de l'éditeur de texte ; tout est compté en lignes du tableur (« Ligne 17 » de l'aperçu), directive `sep=` non comptée ;
- **doublons quadratiques** (032) : chaque ligne était comparée à chaque membre (2 000 × 10 000 comparaisons figeaient l'aperçu) ; clé de nom rangée dans une `Map`, test de volume sous 2 s ;
- **erreur d'effacement qui pouvait laisser fuir un nom de fichier** (033, revue de sécurité) : l'échec d'effacement de la copie du sélecteur remontait l'erreur native, qui peut citer le chemin ; code seul (`IMPORT_COPY_CLEAR_FAILED`, `RESTORE_COPY_CLEAR_FAILED`), copie reprise au démarrage ; erreurs de lecture, d'écriture et de partage remplacées par des messages sans chemin ;
- **BOM écrits en caractère invisible** : l'outil d'écriture des agents a écrit un U+FEFF littéral (fiche du 031) au lieu de son nom ; retiré à l'intégration, à surveiller dans le code et les tests (préférer `\uFEFF` ou des octets).

**Leçons** :
- Un contrat entre deux tickets parallèles se fixe au lancement, avec un exemple chiffré (« Ligne 17 ») : les deux revues l'ont vérifié sans se parler.
- Une boucle sur des données importées se mesure au volume maximal permis (2 000 lignes, base pleine), pas au fichier d'exemple.

### Lot J3-2 (034, 036, 038) — 2026-11-28

**Prompt clé** : séance de lancement du deuxième lot du jalon 3 (pré-analyse, QCM, plans des trois tickets en zone sensible), trois agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration.

**Réponses du porteur au QCM du lot** :
- 034 : doublon archivé désarchivé seulement s'il est inscrit pendant l'import (texte de la maquette précisé) ;
- 036 : présences d'un groupe supprimé en « Sans groupe » dans l'export « Tous les groupes », jamais dans un export filtré ; EX-31 inchangée, l'encadrant filtre l'enfant dans le tableur (CONFORMITE §2.2) ;
- 038 : contrôle statique d'expo-print (noms refusés, argument écrit en entier) ; SEC-08 complétée à l'intégration.

**Réponses du porteur à la relecture** : doublon archivé désarchivé dès que le groupe du fichier est trouvé, inscrit ou non ; SEC-07 élargie à toute cellule (Q1) ; Q2 du 036 (séance à deux groupes dont l'un est supprimé) gardée comme limite connue, ticket 043 avec migration ; fusion des trois tickets validée.

**Ce que l'IA a fait** :
- **Développement** : 034 (`memberImportRepo.ts` : une transaction, aperçu recalculé dans la transaction, `IMPORT_STALE` ; `useMemberImport.ts`, `importSession.ts`) ; 036 (`csvWrite.ts`, `attendanceCsv.ts`, `attendanceExportRepo.ts`, NF-08 sur 120 000 lignes) ; 038 (expo-print 58.0.9, `withoutWebViewMetrics.js`, `auditWebViewMetadata`, `staticChecksPrint.test.ts`, APK local audité).
- **Intégration** : PR #98, #99, #100 fusionnées dans le groupe ; 47 lignes ajoutées à `docs/DECISIONS.md` ; SEC-01, SEC-02, SEC-07, SEC-08, SEC-10, SEC-12 et CONFORMITE complétés ; reports vers 035, 037, 040 ; ticket 043 créé.

**Ce qui a été corrigé par les revues** :
- **contournement du contrôle statique** (038, revue de sécurité) : un nom de module écrit entre parenthèses, `require(('expo-print/build/ExponentPrint')).default.print({ uri })`, échappait au contrôle ; tout nom de module non littéral est maintenant refusé partout, tests compris (« ABS-01 module non littéral »), avec `.print(…)` et un filet texte sur `'expo-print'` ;
- **registre des licences non régénéré** (038, contradicteur) : expo-print était déjà lié comme module natif, et `licences.js --check` aurait échoué à la PR du jalon ; régénéré dans le ticket, comme le demande CONFORMITE §7 ;
- **aperçu gardé après un abandon pendant la lecture** (034, revue de sécurité) : un abandon ou un écran démonté pendant la lecture laissait la session se remplir ensuite ; génération de session changée à chaque `clear`, vérifiée avant de remplir la session ;
- ordre de l'extension dans `app.json` inversé (le premier plugin déclaré a le dernier mot) ; « Sans créneau » suivi de l'heure ; lignes réduites aux colonnes reconnues avant de les garder en mémoire.

**Leçons** :
- Un contrôle statique se teste aussi contre les formes détournées d'un même appel (parenthèses, `as`, gabarit), pas seulement contre l'appel direct.
- Une dépendance native liée dans un ticket entre au registre des licences dans le même ticket, même si le code qui l'appelle vient plus tard.
- Une règle de données qui dépend d'une ligne supprimée en cascade ne se corrige pas dans une requête : il faut une trace dans le schéma (Q2, ticket 043).

### Lot J3-3 (035, 037, 039) — 2026-11-28

**Prompt clé** : séance de lancement du troisième lot du jalon 3 (pré-analyse, QCM, écarts de maquette, plans de 037 et 039 en zone sensible), trois agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration.

**Réponses du porteur au QCM du lot** :
- 035 : bouton « Inscrire M membres à leur groupe » quand N = 0 et M > 0 ; phrase du résultat à six compteurs (une partie à 0 disparaît) ; même rangée de deux boutons dans la liste vide ; colonnes reconnues non affichées (idée dans `docs/IDEES.md`) ; textes absents de la maquette validés ;
- 037 : plafond de 50 000 lignes ; textes des états (en cours, échec, groupe archivé, date) ;
- 039 : police du système pour le PDF (exception dans `design/CHARTE.md` §4).

**Réponses du porteur à la relecture** : 039 : légende P/R/E/A sous chaque tableau, « Aucun membre sur la période. », mention « Archivé », « Aucune présence comptée sur la période. » ; fusion de 037 et 039 validée.

**Ce que l'IA a fait** :
- **Développement** : 035 (`src/app/import/` : choix et refus, aperçu, résultat ; `FilterChip` en case à cocher) ; 037 (`useAttendanceExport.ts`, `src/app/stats/export.tsx`, plafond `MAX_EXPORT_ROWS`) ; 039 (`safeHtml.ts`, `reportHtml.ts`, `reportRepo.ts`, `rapport.ts`).
- **Intégration** : PR #103, #104, #105 fusionnées dans le groupe ; 48 lignes ajoutées à `docs/DECISIONS.md` ; SEC-08, SEC-09, SEC-10, SEC-12 complétés ; reports vers 039b, 040, 041, 043 ; ticket 044 créé (caractères invisibles dans les noms de groupe) ; maquette complétée (doublon archivé, nom du fichier CSV, légende du rapport).

**Ce qui a été corrigé par les revues** :
- **aperçu périmé exporté** (037, revues de code et de sécurité) : un appui juste après un changement de groupe ou de date pouvait exporter l'ancienne période ; chaque aperçu retient le choix pour lequel il a été lu, et le bouton reste désactivé tant qu'il ne correspond pas aux champs affichés ; le plafond est revérifié sous le verrou ;
- **repli silencieux sur « Tous les groupes »** (037, contradicteur) : un groupe sans séance sur la nouvelle période était remplacé par « Tous les groupes », ce qui élargissait l'export sans le dire ; le groupe reste choisi et l'état vide s'affiche, le repli ne vaut que pour un groupe supprimé ;
- **CSS échappée** (039, revue) : le gabarit échappait les apostrophes de la CSP et le `>` des sélecteurs ; la CSP et `reportCss` passent dans un en-tête de confiance (texte fixe, couleurs vérifiées, refusée si elle contient « < »), et un contrôle statique refuse l'appel direct `html(` ;
- **retours Android incohérents** (035, revue) : la touche Android menait aux membres depuis « Fichier non reconnu » et à l'écran de choix depuis le résultat, à l'inverse de la maquette ; retours alignés sur la maquette (`usePreventRemove`, `dismissTo` puis `push`).

**Leçons** :
- Un aperçu affiché à côté d'un bouton d'export doit dire pour quel choix il a été calculé ; sinon l'appui exporte ce qui était à l'écran une seconde plus tôt.
- Un repli « par défaut » qui élargit une sortie de données n'est jamais silencieux.
- Un gabarit qui échappe tout ne convient pas au CSS : le texte de confiance se sépare des données, puis un contrôle statique garde la frontière.
- Le retour Android se teste sur chaque écran (bouton, geste, touche), pas seulement le bouton « ‹ ».

### Lot J3-4 (039b, 032b, 044) — 2026-11-28

**Prompt clé** : séance de lancement du quatrième lot du jalon 3 (pré-analyse, QCM, plans de 039b et 044 en zone sensible), trois agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration.

**Réponses du porteur** : 039b : teinte claire calculée, lettre foncée ; 044 : sauvegarde hors règle refusée en entier, aucune migration, export bloqué par un groupe ancien accepté (appli non publiée), saison, créneau et contact au 044b ; liste SEC-06 élargie pour tous les noms au 044b (U+200D et U+FE0F acceptés) ; relecture et fusion de 044 et 039b validées.

**Ce que l'IA a fait** :
- **Développement** : 039b (`reportGrid.ts`, `reportGridRepo.ts`, styles dans `reportCss`) ; 032b (`memberNameError`, contrôle champ par champ dans les deux formulaires du membre) ; 044 (`validateGroupName`, dépôt et restauration).
- **Intégration** : PR #108, #109, #110 fusionnées dans le groupe ; 19 lignes ajoutées à `docs/DECISIONS.md` ; SEC-06, SEC-08, SEC-10 complétés ; reports vers 040 et 044b (découpage en 044b et 044c proposé).

**Ce qui a été corrigé par le contradicteur** (4 décisions changées) :
- texte de `NAME_INVALID_CHAR` : « effacez le champ et retapez le nom », l'encadrant ne voit pas le caractère à retirer ;
- `maxLength` retiré (au lancement) : il coupait un texte collé sans rien dire et le message n'apparaissait jamais ;
- colonne « Nom Prénom » unique de 40 mm, comme la maquette (039b) ;
- légende de la grille reprise de la maquette, construite à partir des lettres et des statuts (039b).

**Leçons** :
- Une limite de saisie qui coupe en silence empêche le message d'erreur d'apparaître : le contrôle se fait sur la valeur, pas sur le clavier.
- Un message d'erreur dit quoi faire avec ce que l'utilisateur voit, pas avec ce qu'il ne voit pas.

### Lot J3-5 (044b, 043, 040a, 043b, 040b) — 2026-11-28

**Prompt clé** : séance de lancement du cinquième lot du jalon 3 (découpages du 040, du 043 et du 044b, plans des cinq tickets en zone sensible), agents de code en parallèle puis en chaîne (043 → 043b, 040a → 040b), revues de code et de sécurité, contradicteur, puis intégration.

**Réponses du porteur** : migration 2 (option A) ; plafond provisoire de 1 000 000 caractères ; iOS en paysage, Android selon l'émulateur ; mesure sur l'A55 au prétest ; NULL accepté au 043, règle stricte au **043c** ; constats de la revue du 044b au **044d** ; dérogations à 11 fichiers (043, 040a, 043b) ; fusion du 040b avant la vérification des pages mélangées ; relecture et fusion des cinq tickets.

**Ce que l'IA a fait** :
- **Développement** : `isInvisible` élargi (044b) ; migration 2 et `group_count` (043) ; `printPdf`, `moveReport`, `clearPrint` (040a) ; `countsFor`, une seule écriture de RM-03 (043b) ; `useReport` sous le verrou `'report'` (040b).
- **Intégration** : PR #113 à #117 fusionnées dans le groupe ; 30 lignes ajoutées à `docs/DECISIONS.md` ; SEC-06, SEC-07, SEC-08, SEC-10, SEC-12 complétés ; fiches 043c et 044d ; reports vers 041 et 044c.

**Ce qui a été changé après contradiction ou revue** (4 décisions) :
- nom du PDF : `kila-rapport-<début>-au-<fin>.pdf`, à la période comme le CSV, et plus à la date du jour ;
- `record` compte les groupes écrits au lieu d'écrire 1 : sinon toute séance commune (F-11) aurait fait refuser les sauvegardes ;
- garde-fou de version gardé (`LATEST_VERSION = 2`, exception datée) au lieu d'être retiré ;
- rapport et grille lus dans une même transaction (revue de sécurité) : un membre supprimé entre les deux lectures apparaissait avec une grille vide.

**Leçons** :
- Une valeur « en dur » qui est vraie aujourd'hui devient fausse au premier cas futur prévu : on écrit ce qu'on compte.
- Deux lectures qui doivent se correspondre se font dans la même transaction, même sans écriture.

### Lot J3-6 (043c, 041, 044e) — 2026-11-28

**Prompt clé** : séance de lancement du sixième lot du jalon 3 (découpages du 043c en 043c et 043d, du 044c en 044c et 044e ; plans du 043c et du 044e en zone sensible), trois agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration.

**Réponses du porteur** : aperçu du rapport sur une seule carte aux vraies données ; « Dates… » avec Du et Au sous le champ ; nom de groupe invisible remplacé par « Ligne N » et un texte fixe, en titre et détail ; SEC-07 neutralisée sur l'union des listes, plus `\p{Cf}` et `\p{Default_Ignorable_Code_Point}` ; relecture et fusion des trois tickets, le 041 compris (partage en jeu).

**Ce que l'IA a fait** :
- **Développement** : `freezeGroupCount` dans les jeux fictifs, `GROUP_NAME` par `groupCount` (043c) ; écran « Rapport PDF », `useReportStats`, `ReportPreview` (041) ; `hasInvisible`, classe `SKIPPED` construite par `RegExp` (044e).
- **Intégration** : PR #120 à #122 fusionnées dans le groupe ; 27 lignes ajoutées à `docs/DECISIONS.md` ; SEC-06, SEC-07, SEC-09, SEC-10 complétés ; fiche 045 créée ; reports vers 043d et 044d.

**Points importants de la revue** :
- 041, **élargissement silencieux** : un groupe archivé hors de la période revenait à « Tous les groupes », et le PDF partait avec tous les groupes ; corrigé, le groupe reste choisi tant qu'il existe (comme `keepGroup` de l'export) ;
- 043c, **couverture du cas NULL** : une fois les jeux remplis, le test qui acceptait `group_count` NULL passait sur 1 sans que rien ne le signale ; couverture rétablie dans `fixturesBackup.test.ts`, tests à réécrire au 043d ;
- 044e, **test strict** : le test de cohérence vérifiait seulement que la sortie commence par `'` ; changé après contradiction en sortie exacte sur tous les points de code, qui attrape une insertion à la mauvaise place.

**Leçons** :
- Un repli « par défaut » sur un filtre de sortie de données est un élargissement : il se teste comme un refus.
- Quand on remplit des données de test, relire les tests qui couvraient le cas vide : ils peuvent passer à vide.

### Lot J3-7 (045, 044c) — 2026-11-28

**Prompt clé** : septième lot du jalon 3, lancé sans PR de lancement séparée (décision automatique, à relire) ; deux agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration documentaire.

**Réponses du porteur** : 045 classé en zone sensible légère (la saisie décide de la période exportée) ; plan du 044c validé en 10 fichiers, tests regroupés en 2 fichiers neufs ; texte propre au lieu ; limite de la sauvegarde bloquée étendue aux caractères de contrôle ; relecture et fusion des PR #124 et #125.

**Ce que l'IA a fait** :
- **Développement** : `checkFields`, `received`, `asSeason` communs dans `statsPeriod.ts` (045) ; `visibleName`, `optionalVisible`, `optionalLabel` qui refuse un invisible, erreur sous le seul champ en cause (044c).
- **Intégration** : 16 lignes ajoutées à `docs/DECISIONS.md` ; SEC-06 et SEC-10 complétés ; fiche 046 créée (saison mémorisée périmée) ; dépendance `visibleName` notée au 044d.

**Points importants de la revue** :
- 045, **date en double dans l'adresse** : un tableau faisait planter l'écran sur `trim` ; `received` n'accepte plus qu'une chaîne ;
- 045, **saison périmée** : `asSeason` compare à une saison gardée en mémoire, l'export peut contenir un jour de plus après minuit ; reporté au 046.

**Leçons** :
- Une mise en commun « sans changement de comportement » met au jour les défauts des deux copies : prévoir où les reporter.

### Lot J3-8 (043d, 046) — 2026-11-28

**Prompt clé** : huitième lot du jalon 3, deux tickets en zone sensible ; deux agents de code en parallèle, revues de code et de sécurité, contradicteur, puis intégration documentaire.

**Réponses du porteur** : plans des deux tickets validés ; relecture et fusion des PR #127 et #128.

**Ce que le porteur a corrigé** :
- 046 : les dates reçues de l'onglet restent libres ; seules les dates retapées sur l'écran d'export ou de rapport sont lues comme « Saison » (le premier choix changeait le nombre de séances quand deux saisons se chevauchent) ;
- 043d : la règle stricte de `group_count` ne s'applique qu'aux séances `recorded` (l'appli ne fige le nombre qu'à l'enregistrement).

**Ce que l'IA a fait** :
- **Développement** : règle stricte dans `backupRows.ts`, `isSessionState`, recontrôle testé avec témoins (043d) ; `asSeason` comparé à la saison du jour dans la lecture, lectures estampillées, bouton qui attend une lecture à jour (046).
- **Intégration** : 24 lignes ajoutées à `docs/DECISIONS.md` ; SEC-10 (règle stricte, limite définitive, limite provisoire retirée), SEC-09 (période exportée égale à la période affichée), SEC-06 (test d'écran du rapport) ; règle du jalon 4 dans ARCHITECTURE §4.2.

**Leçons** :
- Une règle de restauration doit suivre ce que l'appli écrit vraiment (ici, `record` seulement), sinon elle refuse des sauvegardes légitimes.
- Une lecture asynchrone se compare à ce qui a été demandé (choix, jour, données), pas seulement à son état « prêt ».

### Lot J3-9 (044d) — 2026-11-29

**Prompt clé** : neuvième lot du jalon 3, un ticket en zone sensible (SEC-06, SEC-07, SEC-10) ; un agent de code, revues de code en deux passes, contradicteur, revue de sécurité, puis intégration documentaire.

**Réponses du porteur** : plan validé (Q1 à Q4) ; relecture et fusion de la PR #130.

**Ce que le porteur a corrigé** : après la revue de sécurité, il a élargi la liste : hiéroglyphes (U+13430 à U+1343F), U+16FE4, U+1D159, et refus d'un texte fait seulement de marques combinantes (table `combiningMarks.ts`).

**Ce que l'IA a fait** :
- **Développement** : `INVISIBLE` en plages numériques, `hasVisible`, `nameKey` sans liants, `SKIPPED` aligné, tests exhaustifs sous Node.
- **Intégration** : 17 lignes ajoutées à `docs/DECISIONS.md` ; limites de SEC-06 et SEC-10 complétées ; fiche 044h créée ; 2 questions pour la file du porteur.

**Leçon** : une liste « refusée par défaut » se vérifie par un parcours exhaustif, mais ce parcours dépend de la version d'Unicode de l'outil de test.

### Lot J3-10 (044h) — 2026-11-29

**Prompt clé** : dixième lot du jalon 3, un ticket en zone sensible (SEC-06) ; un agent de code, `/code-review`, contradicteur (aucune décision contestée), revue de sécurité, puis intégration documentaire.

**Réponses du porteur** : Q1 « Aperçu + saison + contact » (confirme la décision en attente du 044d) ; Q2 : suivre SEC-06 (cellule sans caractère visible sans groupe, sans signal) plutôt que le critère de la fiche, critère 1 relu en conséquence ; plan validé ; relecture et fusion de la PR #132.

**Ce que le porteur a corrigé** : rien ; Q2 fait suivre SEC-06 contre le critère de la fiche.

**Ce que l'IA a fait** :
- **Développement** : `isHiddenText` exporté du domaine et utilisé par `ensureVisible`, `optionalLabel`, les écrans saison et contact et l'aperçu ; `shownGroup` exporté pour contrôler la partie affichée.
- **Intégration** : 9 lignes ajoutées à `docs/DECISIONS.md` ; question du périmètre répondue dans `docs/QUESTIONS.md` ; historique SEC-06 ; futur ticket de nettoyage dans `docs/IDEES.md`.

**Leçon** : contrôler la partie affichée d'un texte, pas seulement le texte entier : une troncature peut ne garder que des caractères invisibles.

### Lot J3-11 (042), fin du jalon 3 — 2026-11-29

**Prompt clé** : onzième et dernier lot du jalon 3, la campagne Maestro (hors zone sensible) ; un agent de code sur l'émulateur seul, `/code-review`, contradicteur (aucune des 7 décisions contestée), puis intégration documentaire.

**Réponses du porteur** : émulateur seul, aucune action sur l'A55 ; ouverture d'un CSV et d'un PDF sur l'ordinateur bloquante pour la fusion du jalon dans `main`, le reste du prétest sur l'A55 non bloquant ; fusion de la PR #134.

**Ce que le porteur a corrigé** : rien.

**Ce que l'IA a fait** :
- **Développement** : `import-csv` (deux encodages), `export-csv`, `rapport-pdf`, sous-parcours de la feuille de partage, générateur des CSV fictifs et son test ; 10 parcours sur 10 verts sur l'émulateur ; 12 fichiers au lieu de 7 (outillage de test).
- **Intégration** : 11 lignes ajoutées à `docs/DECISIONS.md` ; §8 de l'architecture ; jalon 3 à 27 tickets sur 27 ; bilan des décisions du jalon dans `ETAT.md`.

**Leçon** : ajouter des fichiers fictifs dans Téléchargements peut casser les parcours existants (fichier poussé hors de l'écran du sélecteur) : faire défiler plutôt qu'attendre.

### Clôture du jalon 3 — 2026-11-29

**Prompt clé** : PR du jalon 3 vers `main`, correction de l'alerte de la CI, campagne Maestro sur l'APK de la CI, contrôle bloquant du porteur (CSV et PDF sur l'ordinateur), fusion, puis séance de clôture (questions de `docs/QUESTIONS.md`, bilan des décisions, arbitrage des jalons 4 et 5).

**Ce que l'IA a fait** :
- **CI de la PR #136** : premier passage avec Semgrep bloquant (`detect-non-literal-regexp` dans `src/domain/validationInvisible.test.ts`, fonction `property(name)`). Correctif par la branche `ticket/047-semgrep-regexp-test` (PR #137, sans fiche, sans `/code-review` : un fichier de test, motifs constants, sans `nosemgrep`). Ensuite, CI 9/9 verte sur le dernier commit (`3d1395b`).
- **Campagne Maestro** sur l'APK de la CI (sha256 `07fa49e6…`) : 10 parcours sur 10 en 19 min 22 s sur `emulator-5554`.
- **Contrôle bloquant** : PDF créé par l'appli sur l'émulateur, récupéré par Impression > Enregistrer en PDF, ouvert sur l'ordinateur par le porteur ; `adb logcat` sans tentative de connexion pendant la création.
- **Fusion** de la PR #136 en squash (`main` à `4b1bddc`) ; 27 tickets passés à « fait » ; branche `groupe/jalon-4-calendrier-complet` partie de `main`.
- **Séance de clôture** : 3 questions de la file posées (la quatrième, 044h, était déjà répondue) ; 7 lignes ajoutées en bas de `docs/DECISIONS.md`, sans toucher aux lignes d'origine ; ligne des contacts d'urgence du cadrage alignée sur EX-05.

**Ce qui a été corrigé** : l'alerte Semgrep n'a été vue qu'à la CI de la PR du jalon, une fois les 27 tickets fusionnés : en mode par jalon, Semgrep ne tourne pas sur les branches de ticket, et ni les hooks ni `/code-review` ne l'avaient signalée.

**Ce que j'ai corrigé ou refusé** : rien à corriger dans le code. Le porteur confirme les options appliquées (035 : « Ignorer Léo Garcia » ; 044d : U+0378 et U+E000 acceptés comme visibles) et la recommandation du 043c (cadrage aligné sur EX-05). Il accepte le PDF réimprimé de l'émulateur pour le contrôle bloquant ; l'ouverture d'un CSV et l'orientation des pages du PDF passent au prétest sur l'A55, non bloquant. Il garde les jalons 4 et 5 en version 1.0 : environ 5 semaines d'avance couvrent la marge de 30 % manquante ; à revoir à la fin du jalon 4.

**Bilan des décisions du jalon 3** : 511 lignes de `docs/DECISIONS.md` (121 décidées par le porteur, 390 de l'IA) ; 47 changées après contradiction ; 13 changées après revue ; 0 contestée maintenue ; 0 annulée (2 depuis le début du projet, celles du 015b) ; 0 en attente après cette séance.

**Leçons** :
- En mode par jalon, une alerte d'analyse statique arrive à la toute fin, sur une branche qui rassemble 27 tickets : un test exhaustif écrit avec des RegExp construites aurait pu être signalé dès son ticket. Ne jamais construire de RegExp, même dans un test.
- Un contrôle « ouvert sur l'ordinateur » dépend des applis de partage de l'appareil : l'émulateur sans compte n'a aucune cible pour un CSV ; prévoir le chemin de récupération en même temps que le critère.

### Découpage du jalon 4 — 2026-11-30

**Prompt clé** : séance de découpage du jalon 4 (Calendrier complet : F-10, F-11, F-13) : analyse du code existant (schéma déjà prêt, code qui suppose partout un créneau hebdomadaire à un groupe), 14 questions en QCM, puis rédaction des fiches par un agent, sans code applicatif.

**Ce que l'IA a fait** :
- **Fiches** 048 à 061, avec 049b : le 049 du découpage validé touchait 17 fichiers (changer `SlotInput` fait bouger 7 tests), coupé en 049 (plusieurs groupes) et 049b (ponctuels) ; 6 fiches en zone sensible, plans à valider aux séances de lancement ; fichiers pleins (`sessionsRepo.ts` 299 lignes, `validation.ts` 288, `appel.tsx` 283, `creneaux/[id].tsx` 298, `staticChecks.test.ts` 300) contournés par de nouveaux fichiers.
- **Documents** : PRD (EX-07, EX-36, EX-38 précisées), PLAN (jalon 4 à 15 tickets et 24 h, jalon 5 réduit à F-14, totaux recomptés), README des tickets (ligne 047 ajoutée), maquette (un seul bouton « Nouveau créneau », Lieu sur le ponctuel, « Annuler » sur un appel manquant, ajout d'un membre dans un appel commun, phrase des séances effacées), 42 lignes ajoutées à `docs/DECISIONS.md`, Q11 à Q14 dans `docs/QUESTIONS.md`.

**Ce que j'ai corrigé ou refusé** : frise F-12 avancée au jalon 4 (Q1) ; migration 3 simple (Q2) ; préparation même le jour même (Q3) ; séances non enregistrées d'un créneau modifié effacées (Q4) ; annulation tant qu'aucun appel n'est enregistré, même depuis un appel manquant (Q5) ; un seul bouton « Nouveau créneau » (Q6) ; pas de motif (Q7) ; choix du groupe à l'ajout seulement à plusieurs groupes (Q8) ; ABS-08 sans changement (Q9) ; découpage validé (Q10).

**Leçon** : changer la forme d'une entrée partagée (`SlotInput`) fait bouger tous les tests qui la construisent ; compter ces fichiers dès le découpage, ou garder l'entrée compatible (choix fait pour `record` au 051).

### Lot J4-1 (048, 049, 053) — 2026-11-30

**Prompt clé** : premier lot du jalon 4, deux tickets en zone sensible (048 domaine des ponctuels et des états de séance, 053 migration 3) et un hors zone (049 créneaux à plusieurs groupes) ; trois agents de code en parallèle, `/code-review`, contradicteur, revue de sécurité des zones sensibles, puis intégration documentaire.

**Réponses du porteur** : plans du 048 et du 053 validés ; 053 : tout passage depuis `recorded` refusé, `recorded` → `prepared` compris ; 049 à 12 fichiers ; relecture et fusion du 048 (11 fichiers : deux aides de test retypées pour le type à deux cas) et du 053 (14 fichiers : tests adaptés au déclencheur ; déclencheur RM-03 aligné sur `checkRows`, présenté au porteur).

**Ce que l'IA a fait** :
- **Développement** : `SlotSchedule` à deux cas, dates d'un ponctuel, états de séance dans les appels manquants, les relances et la carte « Maintenant », `sessionStates.ts` (048) ; `slotRules.ts`, plusieurs groupes au dépôt, date d'effet avancée seulement si l'ensemble change (049) ; migration 3, deux déclencheurs, `forceState` pour les copies modifiées (053).
- **Intégration** : 48 lignes ajoutées à `docs/DECISIONS.md` ; Q11 reformulée ; ADR-003, ARCHITECTURE §4.1, §4.2 et journal, SEC-10 ; reports dans les fiches 049b, 050, 051, 054 (`slotSessions` supprimé, carte et écran ensemble à `state = 'recorded'`, `canRecord` dans `record()`, garde-fous statiques), 059 (contrôle croisé de D2).

**Ce qui a été corrigé** :
- 048 : 2 défauts importants trouvés par la 2e revue de code (carte « Maintenant » en désaccord avec l'écran d'appel pour une séance préparée ; séance en cours écartée quand une séance chevauchante est annulée) ; 3 décisions changées après contradiction (type à deux cas, « 7 jours glissants » et calcul des 7 jours en jours de calendrier).
- 049 : 1 défaut important trouvé par `/code-review` (l'écran à un seul choix retirait les autres groupes d'un créneau) : `keptGroupIds`.
- 053 : règle RM-03 du déclencheur alignée sur `checkRows` (une séance sans groupe passe avec NULL).
- Dépassements de fichiers des trois tickets posés au porteur et acceptés.

**Leçons** :
- Un type rendu plus strict (union à deux cas) casse les aides de test qui construisent l'ancien type : les compter au plan.
- Un déclencheur ajouté fait échouer les tests qui préparaient leurs données par une mise à jour interdite : inventorier ces tests avant d'estimer le nombre de fichiers.
- La base et le contrôle des copies doivent dire la même règle, sinon une sauvegarde valide devient impossible à reproduire dans l'appli.

### Lot J4-2 (049b, 051) — 2026-11-30

**Prompt clé** : deuxième lot du jalon 4, un ticket hors zone (049b créneaux ponctuels, règles et dépôt) et un en zone sensible (051 séance commune et brouillon) ; deux agents de code en parallèle, 049b fusionné en premier, puis second tour du 051 sur la branche du groupe ; `/code-review`, contradicteur, revue de sécurité du 051, puis intégration documentaire.

**Réponses du porteur** : plan du 051 validé (10 fichiers ; 11e seulement si `sessionRecord.test.ts` dépassait 300 lignes, non utilisé) ; supprimer un groupe efface toujours l'appel en cours qui le contient ; « groupes crédités = groupes appelés » tranché au 052, le 051 écrit les groupes actifs du créneau à l'enregistrement ; relecture et fusion du 051 validées.

**Ce que l'IA a fait** :
- **Développement** : `SlotInput` et `Slot` à deux cas, 1 à 60 dates dans la saison du créneau, type fixé, `slot_dates` lu et écrit pour un ponctuel (049b) ; `src/data/sessionRecord.ts` (`recordSession`), brouillon identifié par créneau et date, noms joints par `joinFr`, appels manquants qui nomment tous les groupes, casts retirés au second tour (051).
- **Intégration** : 40 lignes ajoutées à `docs/DECISIONS.md` ; Q15 ajoutée ; CONFORMITE §3 (note ABS-08, Q9) ; ARCHITECTURE §4.1, §4.2 et journal ; SECURITE (M1) ; reports dans les fiches 050, 052 (à découper), 054, 057, 058, 059 ; deux idées.

**Ce qui a été corrigé** :
- 049b : 3 constats importants de `/code-review` : 2 reportés au 050 (l'écran d'édition ouvre un ponctuel sans pouvoir l'enregistrer ; liste et titre à jour vide), 1 en file du porteur (Q15 : nouveaux groupes ou nouvelle heure d'un ponctuel) ; le refus d'un ponctuel à l'enregistrement, signalé aussi, est levé par le 051 fusionné juste après.
- 051 : revue de sécurité sans constat grave, **M1 corrigé** (groupes du créneau d'une autre saison écrits) ; 4 défauts importants en deux passes de `/code-review`, dont un introduit par une correction de la 1re passe (`resumable` aligné sur `sameCall` : un brouillon dont tous les groupes sont archivés se rouvrait sur un autre groupe, statuts perdus) ; 1 décision changée après contradiction (`groupId` du brouillon par nom, plus `Math.min`) ; 2 constats reportés au 052.

**Leçons** :
- Une correction de revue peut créer un défaut : refaire une passe de revue sur la correction elle-même, surtout en zone sensible.
- Deux tickets d'un lot qui partagent un contrat de type (`Slot`) : fusionner le fournisseur d'abord, puis un second tour court du consommateur, plutôt que des casts temporaires.
- Les reports d'un ticket de données vers l'écran qui suit font grossir sa fiche (052 : environ 12 fichiers) : compter ces reports à l'intégration et les découper au lancement.

### Lot J4-3 (052a, 050, 054a) — 2026-11-30

**Prompt clé** : troisième lot du jalon 4 ; à la séance de lancement, découper le 052 (environ 12 fichiers) et le 054 (environ 11, zone sensible), valider les plans de zone sensible ; trois agents de code en parallèle (052a, 050, 054a), fusionnés dans cet ordre ; `/code-review`, contradicteur, revue de sécurité du 052a et du 054a, relecture du porteur, puis intégration documentaire.

**Réponses du porteur** : 052 découpé en 052a (groupes appelés à l'enregistrement), 052b (brouillon et cible), 052c (écran à sections), 052d (ajout d'un membre, Q8) ; 054 découpé en 054a (dépôt des états, garde-fous), 054c (`canRecord`), 054b (séance préparée enregistrée) ; groupe appelé archivé ou retiré pendant l'appel crédité s'il est dans le brouillon ; pas de migration 4, garde-fou statique pour `group_count` ; annuler, préparer ou rétablir pendant un appel : refus `DRAFT_IN_PROGRESS` ; `sessionStatesRepo.ts` ajouté à la liste EX-14 ; « même borne partout » (50 groupes) ; cinq choix d'écran du 050 (« + date », « · Archivé », liste, noms complets, Plex Mono Medium) ; séance non enregistrée avec `group_count` refusée ; relectures et fusions du 052a et du 054a validées.

**Ce que l'IA a fait** :
- **Développement** : `groupIds` (groupes appelés) vérifiés contre le créneau et le brouillon de cet appel (052a) ; formulaire d'un créneau ponctuel ou multi-groupes, `DateChips`, liste à deux cartes (050) ; `sessionStatesRepo` et `useSessionState`, gardes d'état dans le SQL, garde-fous statiques sur le SQL normalisé (054a).
- **Intégration** : 86 lignes de `docs/DECISIONS.md`, Q16, fiches 052b, 052c, 052d, 054c, 054b, reports dans les fiches 055 à 060, ADR-003 (pas de migration 4), SECURITE, ARCHITECTURE, PLAN (20 tickets), ETAT.

**Ce qui a été corrigé** :
- 052a : deux passes de `/code-review` ; la borne de 50, contestée par le contradicteur, tranchée par le porteur (« même borne partout ») ; le brouillon contrôlé aussi dans la couche données (groupes reçus hors du brouillon refusés ; brouillon qui ne peut plus être repris : `DRAFT_IN_PROGRESS`, F2 de la revue de sécurité, l'envoi d'un groupe lié après coup effaçait ses statuts) ; ordre des refus rétabli en 2e passe (contrôle du brouillon après RM-05, longueur bornée avant `Array.from`).
- 050 : 2 décisions contestées par le contradicteur et changées (champ de date vide, titre d'un ponctuel) ; remarques mineures de revue corrigées ; tableau à trou refusé dans `slotRules.ts` (même motif que le 052a).
- 054a : point bloquant EX-14 (les deux listes interdisaient la lecture du brouillon) tranché par le porteur ; 4 défauts importants en deux passes de `/code-review` (préparer pendant un appel, `get`, rétablir revérifié, heure du créneau), la correction de rétablir n'ayant pas eu de 3e passe ; 2 décisions changées après contradiction ; l'agent a refusé, à raison, une consigne de revue qui aurait remis `group_count` à NULL hors de `sessionRecord.ts` et affaibli le garde-fou : question posée, tranchée par le porteur.

**Leçons** :
- Un garde-fou statique décidé par le porteur peut entrer en conflit avec une demande de revue : l'agent doit le signaler plutôt que d'ajouter une exception.
- Découper au lancement un ticket gonflé par les reports (052, 054) tient les morceaux sous 10 fichiers, mais chaque morceau suivant reçoit de nouveaux reports (052b déjà à environ 12) : recompter au lancement.

### Lot J4-4 (052b1, 052b2, 058a, 059) — 2026-11-30

**Prompt clé** : quatrième lot du jalon 4 ; à la séance de lancement, découper le 052b (environ 12 fichiers) et le 058, valider les plans de zone sensible du 052b1, du 058a et du 059, trancher la question `checkRows` du 059 ; agents de code en parallèle, chacun dans son worktree ; `/code-review`, contradicteur, revue de sécurité des trois zones sensibles, relecture du porteur, fusions dans l'ordre 052b2, 052b1, 058a, 059, puis intégration documentaire.

**Réponses du porteur** : 052b découpé en 052b1 (brouillon et cible) et 052b2 (borne de 50 du créneau), 052b2 ajouté au lot ; 058 découpé en 058a et 058b (lot J4-5) ; séances passées non enregistrées d'un hebdomadaire déplacé effacées ; modification qui rendrait impossible l'appel en cours refusée, y compris quand elle retire tous ses groupes ; textes des confirmations (« N séances préparées, annulées ou non planifiées de ce créneau seront effacées. », « Enregistrer les modifications ? ») ; trois refus de séances et contrôles du calendrier à la restauration, borne de 50 comprise ; 059 gardé à 14 fichiers ; créneau existant à plus de 50 groupes refusé en modification ; relectures et fusions validées.

**Ce que l'IA a fait** :
- **Développement** : `validateGroupIds` et `TOO_MANY_GROUPS` (052b2) ; groupes appelés tenus par le brouillon en base, `useRoster(groupIds, date, callKey)`, `readId`, file des écritures (052b1) ; `slotSessions.ts`, `updateImpact`, confirmations et nombre annoncé recompté (058a) ; nouveaux contrôles de `checkRows`, 5e jeu fictif (059).
- **Intégration** : 84 lignes de `docs/DECISIONS.md`, deux questions à poser plus tard, fiche 058b, reports dans les fiches 052c, 052d, 054b, 054c, textes du porteur dans `scripts/maquettes.mjs`, ARCHITECTURE, SECURITE, CONFORMITE, PLAN (22 tickets), ETAT.

**Ce qui a été corrigé** :
- 052b1 : cinq passes de `/code-review` et deux revues de sécurité ; le verrou local de l'écran ouvrait un nouveau cas à chaque passe (groupe supprimé gardé, écriture créatrice échouée) : remplacé à la 4e passe par le brouillon en base comme seule source, écritures sérialisées ; 5e passe : `readId`, « Enregistrer » qui attend la file, ordre « déjà enregistrée » puis borne.
- 058a : l'appel en cours pouvait être vidé de ses groupes par une modification du créneau (refus ajouté, confirmé par le porteur) ; un renommage réécrivait le passé (réécriture limitée à aujourd'hui et après, si l'heure ou les groupes changent) ; nombre annoncé recompté dans la transaction, confirmation redemandée s'il change.
- 059 : l'agent a dépassé la limite de 10 fichiers sans s'arrêter ; tranché par le porteur à 14 ; deux vérifications de `cascades.test.ts` passaient à vide sans la ligne `slot_dates` retirée de `seed` (contradicteur).
- 052b2 ajouté au lot pour éviter un export bloqué : le 059 refuse un créneau à plus de 50 groupes, qu'il fallait d'abord empêcher à la saisie.
- Des relecteurs ont changé de branche dans le dossier principal : consigne « ne pas changer de branche » ajoutée aux prompts de revue.

**Leçons** :
- Une conception qui demande une correction à chaque passe de revue (verrou local) est à remplacer, pas à rapiécer : chercher la source unique.
- Une règle de restauration (059) suppose que l'appli ne peut plus écrire le cas refusé : fusionner d'abord la borne à la saisie (052b2).

### Lot J4-5 (054c, 058b, 052c) — 2026-11-30

**Prompt clé** : cinquième lot du jalon 4 ; à la séance de lancement, valider les plans de zone sensible du 054c (`canRecord` à l'enregistrement) et du 058b (confirmations de membre et de saison, dates d'une saison réduites), trancher la question des dates de ponctuel hors saison et les écarts de maquette du 052c (titre, ordre, sous-titre, éléments gardés) ; agents de code en parallèle, chacun dans son worktree ; `/code-review`, contradicteur, revue de sécurité des deux zones sensibles, relecture du porteur, fusions dans l'ordre 058b, 054c, 052c, puis intégration documentaire.

**Réponses du porteur** : 054c en un seul ticket de 16 fichiers ; refus à l'appui sur « Enregistrer » avec le texte existant ; changement d'heure du créneau pendant un appel accepté ; plan du 058b validé, refus `SLOT_DATES_OUTSIDE_SEASON` ; 052c : sections par ordre alphabétique, titre au nom du créneau dès qu'il existe, sous-titre avec le lieu, éléments de l'appel d'un groupe gardés ; à la relecture : statuts d'une séance annulée non annoncés (accepté), date de ponctuel hors saison acceptée à la restauration (clôt 059 D10), texte « Des séances tombent hors de ces dates. » maintenu.

**Ce que l'IA a fait** :
- **Développement** : `recordSession(db, now: LocalNow, input)`, `canRecord` dans la transaction, une lecture de l'horloge à l'appui (054c) ; `deletionImpact` filtrés sur `recorded`, `expectDatesFit` avec les dates de ponctuel (058b) ; `RollCallList.tsx`, `sortGroups`, titre et sous-titre de l'appel, carte « Maintenant » aux groupes joints (052c).
- **Intégration** : 53 lignes de `docs/DECISIONS.md`, Q17 et Q18 ajoutées, question des dates de ponctuel fermée, fiche 052c2 (lecture de la liste en une requête, découpée du 052c), PRD EX-01, maquette « Appel de plusieurs groupes », ARCHITECTURE, PLAN (23 tickets), IDEES (TOCTOU de `remove`), reports dans les fiches 054b, 055, 052d, ETAT.

**Ce que le porteur a corrigé** :
- 054c : la règle de l'heure de début s'appliquait aussi à l'appel sans créneau (heure d'ouverture) ; contestée par le contradicteur, la revue de code et la revue de sécurité (un recul d'horloge bloquait l'enregistrement avec un message faux) ; le porteur a tranché à la relecture : règle réservée à l'appel d'un créneau.

**Ce qui a été corrigé en revue** :
- 052c : le titre nommait un groupe supprimé dont la section avait disparu, et l'accueil gardait l'ordre SQL binaire (« Poussins et élite ») : titre aux groupes des sections, comparateur `sortGroups` partagé (contradicteur).
- 058b : une date de ponctuel déjà hors des anciennes dates (sauvegarde restaurée) bloquait tout changement de dates de la saison : seules comptent les dates que le changement fait sortir.
- 052c : la lecture en une requête `IN (…)` aurait porté le ticket au-delà de 10 fichiers : sortie dans le 052c2.

**Leçons** :
- Une règle d'horloge sans heure prévue (appel sans créneau) crée des refus faux au premier recul d'horloge : la borner aux cas qui ont une heure de début.

### Lot J4-6 (052c2, 054b, 052d, 054b3, 054b4) — 2026-11-30 et 2026-12-01

**Prompt clé** : sixième lot du jalon 4 ; à la séance de lancement, valider le plan de zone sensible du 054b (reprise d'une séance préparée), trancher son découpage, la borne du nombre de statuts, le sort d'un brouillon face à une préparation et l'ordre des pastilles du 052d ; agents de code en parallèle (au plus trois), chacun dans son worktree ; `/code-review`, contradicteur, revue de sécurité des zones sensibles, relecture du porteur, fusions une par une (PR #160 à #164), puis intégration documentaire relancée depuis zéro après la pause.

**Réponses du porteur** : 054 découpé une fois de plus, en 054b (réduit), 054b2 (borne de 2 000 statuts, code `STATUS_INVALID`, `checkEnrolled` commun, lot suivant) et 054b3 (contrôles du brouillon, dans ce lot, module à part) ; brouillon refusé sur une séance annulée ou non planifiée ; date de l'appel sans créneau contrôlée ; au 055, préparation comme base et brouillon par-dessus ; pastilles du 052d dans l'ordre des sections.

**Ce que l'IA a fait** :
- **Développement** : `enrollmentsRepo.listByGroups` en une requête (052c2) ; reprise d'une préparée par UPDATE de la même ligne, refus `SESSION_CANCELLED` et `SESSION_UNSCHEDULED`, `slotSessions` retiré (054b) ; pastilles de choix du groupe dans Nouveau membre, paramètre `groupes` validé (052d) ; `draftChecks.ts` (date, état, inscription à la naissance du brouillon et à chaque statut) (054b3) ; `sessionState` à la place de `isRecorded`, refus à l'ouverture de l'appel (054b4).
- **Intégration** : 74 lignes de `docs/DECISIONS.md` (ajout seul), Q18 complétée, fiche 054b2, reports vers les fiches 055 et 054b, maquette « ajout-multi », ARCHITECTURE (`isRecorded` → `sessionState`), PLAN (26 tickets), IDEES, CHANGELOG, ETAT (point bloquant du 055).

**Ce que le porteur a corrigé ou découpé** :
- 054 découpé en trois (054b, 054b2, 054b3) à la séance de lancement, puis, à la relecture du 054b3, l'extension « refus à l'ouverture de l'appel » sortie en 054b4 (11 fichiers sinon), faite dans le même lot.
- Relecture du 054b : fusion acceptée, mais **le 055 est requis avant la PR du jalon vers `main`** (statuts préparés non affichés à l'écran d'appel).
- Pause demandée par le porteur le 2026-11-30 pour le quota (crédit à 94 %), avant tout push de l'intégration ; reprise le 2026-12-01 depuis zéro.

**Ce qui a été corrigé en revue** :
- 054b : garde d'état redondante des DELETE retirée. 052d : groupes déliés du créneau écartés, groupe unique figé, appui sur une pastille sans effet pendant l'enregistrement. 054b3 : SEC-10 aligné sur `sessionOf`. 054b4 : refus attendant les saisons, échec de lecture journalisé puis oublié.

**Leçons** :
- Un ticket de zone sensible qui frôle 10 fichiers se découpe dès le lancement ; une extension demandée à la relecture devient un ticket à part plutôt qu'un dépassement.

### Lot J4-7 (054b2, 055, 056) — 2026-12-01

**Prompt clé** : septième lot du jalon 4 ; à la séance de lancement, valider le plan de zone sensible du 054b2 (borne de 2 000 statuts, contrôles communs), le contenu de l'écran de préparation (055) et les écarts de maquette du 056 ; trois agents de code en parallèle, chacun dans son worktree ; `/code-review` high, contradicteur, revue de sécurité du 054b2, relecture du porteur, fusions une par une (PR #166, #167, #168 ; 056 après le 055), puis intégration documentaire.

**Réponses du porteur** : 054b2 en un seul ticket (10 fichiers, trois commits relus séparément), mise en commun étendue à la lecture de l'état de séance du brouillon (`draftChecks.checkSessionState`) ; écran de préparation avec lieu, « N groupes », sections et recherche, sans compteur, brouillon, commentaire ni ajout ; 056 : variante « choix » de `Button`, « Mer. » partout (maquette corrigée), « Annuler » caché sur la ligne de l'appel en cours ; 054b2 relu, fusion acceptée.

**Ce que l'IA a fait** :
- **Développement** : `invisibleText.ts` sorti de `validation.ts`, `STATUSES_MAX` en tête de `validateStatuses`, `sessionChecks.ts` (`checkEnrolled`, `refuseState`, `sessionToResume`, `activeSlot`, `oneOffDates`) (054b2) ; mode `prepare` figé à l'ouverture, `RollCallPreparation.tsx`, pastille « Attendu », relais vers l'appel si la séance commence avant l'appui (055) ; `seances/annuler.tsx`, « Annuler » sur la carte et les appels manquants, variante `choice` (056).
- **Découpages (décisions automatiques)** : 055 en 055 et 055b (plus de 10 fichiers) ; 056 gardé à 11 fichiers (dépassement dû aux décisions du porteur).
- **Intégration** : 55 lignes de `docs/DECISIONS.md` (ajout seul), file du porteur (brouillon d'un autre appel face à une préparation, Q12 complétée), fiches 055b et 054b5 (renommage `GROUPS_MAX`, conversion du jour partagée), risque du 056 dans la fiche 057, ARCHITECTURE (`sessionOf` → `sessionToResume`), SECURITE (SEC-06), PLAN (23 sur 28), CHANGELOG, ETAT.

**Contestations retenues** :
- Contradicteur : 054b2, `checkCallDate` passe par `activeSlot` ; 055, message « La séance a commencé : faites l'appel. » au relais, pas de relais vers l'appel si un autre brouillon existe (EX-14), « quitter sans enregistrer » posé au porteur avec Q12 ; 056, aide « Vacances, salle fermée… » lue une fois, heure dans le libellé « Annuler » de ligne.
- Revue de sécurité du 054b2 : copie unique par les indices, case vide, `null` ou non-objet refusées. Revue du 055 : refus passager pendant le chargement (garde ajoutée, sans test : au 055b) ; risque confirmé : jusqu'au 055b, l'appel d'une séance préparée efface les Excusés préparés.
- Aucune décision contestée maintenue, aucune annulée.

**Leçons** :
- Un risque connu laissé par un découpage (055b) se note comme point bloquant avant la PR du jalon et dans la liste de ce qu'il ne faut pas tester sur le téléphone.

### Lot J4-8 (054b5, 055b, 057) — 2026-12-01

**Prompt clé** : huitième lot du jalon 4 ; à la séance de lancement, trancher le périmètre du 054b5 (zone sensible ou non), les décisions « à relire » du lot J4-7 et le retour après « Rétablir la séance » ; trois agents de code en parallèle, chacun dans son worktree ; `/code-review` high et contradicteur sur chaque ticket, fusions une par une (PR #170 054b5, #171 055b, #172 057), puis intégration documentaire.

**Réponses du porteur** : 054b5 réduit à la conversion du jour (hors zone sensible), renommage `ROLL_CALL_GROUPS_MAX` → `GROUPS_MAX` reporté au prochain ticket de zone sensible qui touche `backupRows.ts` ; pendant le lot, `useRollCallStatuses.ts` (055b) ajouté à la liste du contrôle EX-14 ; l'historique y sera autorisé pour cacher « Annuler » sur la ligne de l'appel en cours (au 057b) ; après « Rétablir la séance », retour à l'écran précédent sans message (écart de maquette validé).

**Ce que l'IA a fait** :
- **Développement** : `WEEKDAYS` et `toWeekday` dans `occurrences.ts`, utilisés par trois dépôts et `slotRules.ts` (054b5) ; `appel.tsx` découpé vers `useRollCallStatuses.ts`, reprise de la préparation à l'heure de début (Excusés gardés, brouillon par-dessus), lecture rangée avec la clé de l'appel, refus du brouillon expliqués (055b) ; séances fermées dans l'historique, noms joints, `ClosedSession.tsx` et « Rétablir la séance » (057).
- **Découpage (décision automatique)** : 057 en 057 et 057b (11 fichiers avec l'autorisation EX-14) ; ordre de fusion 054b5 avant 055b (plus de fichier commun après le report du renommage).
- **Intégration** : 48 lignes de `docs/DECISIONS.md` (ajout seul), Q16 et Q17 élargies, fiche 057b, reports dans `docs/IDEES.md` et la fiche 060, en-tête du 054b5 corrigé, ARCHITECTURE, SECURITE (contrôle EX-14), PLAN (26 sur 29), CHANGELOG, ETAT.

**Contestations retenues** :
- Contradicteur du 057 : une séance fermée est nommée par ses groupes actifs, comme « Que s'est-il passé ? » (une même séance, un seul nom).
- Revues : 054b5, `slotRules.ts` inclus et `backupRows.ts` reporté ; 055b, lecture de la préparation en deux temps (D2), `sessionState` gardé (D14), lecture rangée avec la clé de l'appel (D15 : sinon les Excusés d'une autre séance étaient copiés), `errorMessage` seul (D16) ; 057, écran parent marqué « en cours » avant l'écriture, `useSessionState` abandonné.
- Aucune décision contestée maintenue, aucune annulée.

**Leçons** :
- Dans un test d'écran, un `findAll…` dans un `waitFor` laisse les tests suivants du fichier sans rendu : ne jamais imbriquer.
- Une lecture asynchrone liée à un appel se range avec sa clé : un écran resté monté peut changer d'appel.

### Lot J4-9 (057b, 060) — 2026-12-01

**Prompt clé** : neuvième lot du jalon 4 ; à la séance du lot, trancher le chevron des lignes d'appel manquant, la date et l'ordre des pastilles de la frise, et l'annulation d'une séance à venir ; deux agents de code en parallèle, chacun dans son worktree ; `/code-review` high et contradicteur sur chaque ticket, fusions une par une (PR #174 057b, #175 060), puis intégration documentaire.

**Réponses du porteur** : chevron retiré des lignes d'appel manquant (historique et accueil) ; pastilles datées « Mer. 26 » et rangées par date et heure ; annuler une séance d'un jour à venir hors du 060, ticket à suivre (fiche 062, jalon à placer).

**Ce que l'IA a fait** :
- **Développement** : « Annuler » sur les appels manquants de l'historique, caché sur la ligne de l'appel en cours, lue par `useRollCallStart` (créneau et date seulement), `historique.tsx` dans la liste du contrôle EX-14 et motif élargi (057b) ; frise des séances sur l'accueil, `strip.ts`, `stripRepo.ts`, `useStrip.ts`, `SessionStrip.tsx`, états calculés avec les fonctions de la carte et des appels manquants, centrage borné (060).
- **Intégration** : 38 lignes de `docs/DECISIONS.md` (ajout seul), Q17 complétée (frise), fiche 062, maquette de la frise « Mer. 26 », report dans `docs/IDEES.md` (appels sans créneau face à la carte « Aucun créneau déclaré »), ARCHITECTURE, SECURITE (contrôle EX-14), PLAN (28 sur 29), CHANGELOG, ETAT.

**Contestations retenues** :
- Contradicteur du 057b : `useDraft()` donnait tout le brouillon et ses écritures à l'historique ; accès réduit au créneau et à la date (D1).
- Contradicteur du 060 : une séance préparée le soir s'affichait « Maintenant » dès le matin ; Préparée passe avant Maintenant. Rayon des pastilles : jeton `champ` (12), comme la maquette.
- Aucune décision contestée maintenue, aucune annulée.

**Leçons** :
- Élargir une liste autorisée d'un contrôle statique peut exiger d'en élargir le motif, sinon le fichier sort de la détection : le contrôle devient plus strict, pas plus lâche.
- Une ligne qui gagne un bouton après une lecture garde une structure stable (un `right` vide d'abord), sinon le lecteur d'écran perd le focus.

### Lot J4-10 (062, 062b) — 2026-12-01

**Prompt clé** : dixième lot du jalon 4 ; à la séance de lancement, placer la fiche 062 et choisir l'entrée pour annuler une séance d'un jour à venir, maquette à l'appui ; 062 découpé en 062 et 062b, deux agents de code en parallèle sans fichier commun ; `/code-review` high et contradicteur sur chaque ticket, fusions une par une (PR #177 062, #178 062b), puis intégration documentaire.

**Réponses du porteur** : 062 au jalon 4, avant le 061 ; deux entrées (bouton « Annuler la séance » de la préparation, appui long sur la pastille « À venir » ou « Préparée » de la frise) ; aucun indice visuel sur la pastille ; EX-38 précisée au PRD.

**Ce que l'IA a fait** :
- **Développement** : bouton « Annuler la séance » sous « Enregistrer la préparation », retour à l'accueil de la pile par `dismissTo('/')` (aussi après l'enregistrement, défaut du 055 corrigé), boutons bloqués jusqu'à la relecture, maquette de la frise remise dans l'ordre des dates (062) ; appui long de 800 ms et action « Annuler la séance » au lecteur d'écran sur la frise (062b).
- **Intégration** : 33 lignes de `docs/DECISIONS.md` (ajout seul), EX-38 précisée au PRD, Q12 complétée (062, D4), fiche 061 complétée (parcours d'annulation), `docs/IDEES.md` (séances non planifiées au-delà de J+7), ARCHITECTURE, PLAN (30 sur 31, total 92), CHANGELOG, ETAT.

**Contestations retenues** :
- Contradicteur du 062 : `replace('/')` empilait un second accueil ; retour à l'accueil de la pile par `dismissTo('/')` (D2).
- Revue de code du 062b : à 500 ms, un appui simple un peu lent ouvrait l'annulation ; délai porté à 800 ms.
- Aucune décision contestée maintenue, aucune annulée.

**Leçons** :
- `router.replace('/')` depuis un écran empilé ajoute un accueil au lieu d'y revenir : revenir à la racine de la pile (`dismissTo`).
- Un appui long qui partage la cible d'un appui simple demande un délai plus long que le défaut, sinon un appui lent change d'action.

### Lot J4-11 (061), fin du développement du jalon 4 — 2026-12-01

**Prompt clé** : onzième et dernier lot du jalon 4, la campagne Maestro (hors zone sensible) ; un agent de code sur l'émulateur seul, `/code-review` high, contradicteur, fusion de la PR #180 dans le groupe, puis intégration documentaire.

**Réponses du porteur** : la campagne Maestro verte sur l'APK de la CI de la PR du jalon suffit à la fusion du jalon 4 ; prétest sur l'A55 non bloquant, ses défauts deviennent des tickets du jalon 5. APK local de 2c5b2ae installé sur l'A55 pour son prétest.

**Ce que l'IA a fait** :
- **Développement** : jeu fictif `kila-e2e-calendrier.db` (deux groupes, stage à J-1, J+2, J+3, séance du jour préparée la veille), parcours `stage-plusieurs-groupes`, `seance-preparee`, `seance-annulee` (tag `calendrier`), dates relatives passées par `e2e.sh`. **Campagne 13/13 verte en 24 min 7 s** sur l'émulateur ; appel de 20 membres 26,5 s ; les 10 parcours des jalons 1 à 3 sans retouche.
- **Intégration** : 15 lignes ajoutées à `docs/DECISIONS.md` (ajout seul) ; jalon 4 à 31 tickets sur 31 ; §8 de l'architecture ; CHANGELOG ; bilan des décisions du jalon dans `ETAT.md`.

**Ce que j'ai dû corriger** :
- La séance préparée n'était qu'ouverte : le parcours l'enregistre maintenant (critère « préparée puis enregistrée »), une seule séance à 2/3 dans l'Historique.
- Les dates du stage n'étaient vérifiées qu'en partie : la liste des créneaux exige les trois dates exactes (`DATES_STAGE`).
- Le glissement de la frise visait deux pastilles (le jour et J+7) : ancrage sur une pastille unique (`JOUR_J`).
- Fenêtre du jeu trop large (25/08–01/09) : ramenée au 29/08–01/09 (changée après contradiction).
- Le numéro de série de l'A55 était écrit dans la fiche (commit intermédiaire 776d3be) : retiré, absent du squash vers `main`.

**Bilan des décisions du jalon 4** : 612 lignes de `docs/DECISIONS.md` (98 décidées ou posées au porteur, 514 de l'IA) ; 27 changées après contradiction ; 46 changées après revue ; 2 contestées maintenues ; **0 annulée** (2 depuis le début du projet, celles du 015b) ; 20 lignes « en attente du porteur », pour la séance de clôture.

**Leçons** :
- Un sélecteur Maestro par texte partiel peut viser plusieurs pastilles d'une frise : ancrer sur une valeur unique passée par le script.
- Un numéro de série d'appareil n'a rien à faire dans une fiche : il reste dans l'historique de la branche, seul le squash l'efface de `main`.

### Clôture du jalon 4 — 2026-12-02

**Prompt clé** : PR du jalon 4 vers `main`, correction des alertes de la CI, campagne Maestro sur l'APK de la CI, fusion avec l'accord du porteur, preuve « A55 non touché », puis séance de clôture (questions de `docs/QUESTIONS.md`, bilan des décisions, seuil NF-08 en CI).

**Ce que l'IA a fait** :
- **CI de la PR #182** : Semgrep `bash.lang.security.ifs-tampering` sur `scripts/e2e.sh` (PR #183, branche `ticket/063-semgrep-ifs-e2e`, tags joints par `printf`, sans `IFS`) ; `npm audit` critique sur `cross-spawn` 7.0.6 (PR #184, branche `ticket/064-cross-spawn-7-1-2`, 7.1.2, décision du porteur). Toutes deux sans fiche ni `/code-review`, fusionnées dans le groupe. Test NF-08 de l'import en échec deux fois (2 027 et 2 110 ms pour 2 000), vert à la troisième relance ; environ 480 ms en local sur la branche et sur `main`. Ensuite, CI 9/9 verte sur `4b70de4`.
- **Campagne Maestro** sur l'APK de la CI (SHA-256 `0749cd41…`, identique au journal de la CI, audit SEC-02 conforme) : 13/13 en 24 min 4 s, sur l'émulateur seul.
- **Fusion** de la PR #182 en squash (`main` à `6e7b72e`) ; 31 tickets passés à « fait » ; branche `groupe/jalon-5-confort` partie de `main`.
- **Preuve A55** relevée en lecture seule : dernière mise à jour le 2026-12-01 à 11:50:01 (APK de prétest), aucune depuis.
- **Séance de clôture** : 10 questions de la file posées, plus celle du seuil NF-08 ; 15 lignes ajoutées en bas de `docs/DECISIONS.md` sans toucher aux lignes d'origine ; fiches 065 à 068 créées au jalon 5.

**Ce qui a été corrigé** : comme au jalon 3, l'alerte Semgrep n'a été vue qu'à la CI de la PR du jalon ; un test de mesure « indicative » à seuil strict a bloqué la CI sur un runner plus lent.

**Ce que j'ai corrigé ou refusé** : Q11 à Q15, la question du 059 (accepter pour l'instant) et celle du 055 (ne bloque pas) confirmées, rien à corriger. Q16 : texte propre pour la même séance (065). Q17 : **(b) nom du créneau d'abord, sinon les groupes joints**, partout, au lieu de l'option (a) appliquée (066) ; les lignes 052c, 057 et 060 sont remplacées par le porteur. Q18 : refus du changement des dates d'une saison sous l'appel en cours (067). Seuil NF-08 de l'import : 2 s sur le poste, 6 s en CI (068).

**Bilan des décisions du jalon 4** : 617 lignes de `docs/DECISIONS.md` (612 annoncées à l'intégration du lot J4-11 : 5 lignes plus récentes ajoutées au recompte) ; 100 décidées par le porteur ; 27 changées après contradiction ; 46 changées après revue ; 2 contestées maintenues (054a, 058b) ; **0 annulée** (2 depuis le début du projet, celles du 015b) ; 1 remplacée par le porteur (Q17) ; 0 en attente après cette séance.

**Leçons** :
- Une mesure de performance « indicative » ne doit pas bloquer la CI sur le seuil du poste : prévoir dès le ticket un seuil propre à la CI, décidé par le porteur.
- En mode par jalon, les alertes de Semgrep et de `npm audit` arrivent à la fin : prévoir des branches de correctif courtes, notées comme exceptions.

### Jalon 5 et sa clôture — 2026-12-02

**Prompt clé** : découpage du jalon 5 (F-14 et fiches 065 à 068), six lots de développement en parallèle, PR du jalon 5 vers `main`, campagne Maestro sur l'APK de la CI, fusion avec l'accord du porteur, puis séance de clôture (7 questions de `docs/QUESTIONS.md`, bilan des décisions).

**Ce que l'IA a fait** :
- **Jalon 5** : 18 tickets en six lots (J5-1 à J5-6, PR #187 à #211 dans le groupe) : noms de séance unifiés (nom du créneau d'abord), textes du refus pour la même séance, dates d'une saison sous l'appel en cours, podium d'un groupe (classement et écran), seuil NF-08 de l'import en CI, écrans étroits (boutons empilés, onglets et frise sans mot coupé) ; 067, 069, 066d et 075 relus par le porteur.
- **PR #213** : CI 9 travaux sur 9 verts sur `02aa85f` ; APK de la CI (SHA-256 `f413c285…`, identique au journal de la CI, audit SEC-02 conforme, INTERNET absente) ; campagne Maestro 13/13 en 23 min 7 s sur l'émulateur seul à 411x914 ; fusion en squash (`main` à `57db7bc`).
- **Séance de clôture** : 7 questions répondues ; `CLAUDE.md` modifié d'une ligne avec l'accord du porteur (section « Résultats ») ; 9 lignes ajoutées en bas de `docs/DECISIONS.md` sans toucher aux lignes d'origine ; branche `groupe/jalon-6-publication-android` partie de `main`.

**Ce qui a été corrigé** : la campagne du 071 avait tourné à 320 dp ; celle de la PR a été rejouée à 411x914 sur l'APK de la CI, taille désormais de référence. Les agents de code écrivaient une section « Résultats » non prévue par `CLAUDE.md` : la règle suit désormais la pratique, sur décision du porteur.

**Ce que j'ai corrigé ou refusé** : rien de refusé ; les 7 options recommandées retenues. D6 du 070 (cas du podium dessinés dans la maquette sans accord préalable) gardé, sous réserve d'un coup d'œil du porteur à `design/maquettes/index.html`, écran Statistiques.

**Bilan des décisions du jalon 5** : 174 lignes ajoutées à `docs/DECISIONS.md` pendant le jalon (lignes 1610 à 1783, dont les 15 de la clôture du jalon 4) ; **1 annulée** (076, « Nouvel appel » inchangé) ; 3 « en attente du porteur », toutes répondues ; 3 annulées depuis le début du projet.

**Leçons** :
- Fixer la taille de l'émulateur avant une campagne : un réglage laissé par un ticket (320 dp) change ce que la campagne vérifie, et 411x822 casse un sous-parcours.
- Une maquette qui fait foi ne se complète pas sans l'accord du porteur, même pour rendre visibles ses propres réponses : poser la question avant de dessiner.

### [Étape] — [AAAA-MM-JJ]

**Prompt**

```text
[le prompt, tel quel]
```

**Ce que l'IA a fait** : [ ]

**Ce que j'ai corrigé ou refusé** : [ ]

**Décision** : [ ]
