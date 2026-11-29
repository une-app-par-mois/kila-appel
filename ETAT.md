# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-11-29 (clôture du jalon 3)

## En cours

**Découpage du jalon 4** (Calendrier complet : F-10, F-11, F-13 ; 4 tickets prévus, 7 h de porteur) sur la branche `groupe/jalon-4-calendrier-complet`, partie de `main` à `4b1bddc`. Rappel pour le découpage : F-13 doit figer `group_count` à tout passage d'une séance à `recorded` (043d).

**Jalon 3 fait** : PR #136 fusionnée dans `main` en squash le 2026-11-29 (`4b1bddc`), 27 tickets. CI 9/9 verte sur le dernier commit (`3d1395b`), après le correctif Semgrep de la PR #137. Campagne Maestro sur l'APK de la CI : **10 parcours sur 10** en 19 min 22 s sur l'émulateur. Contrôle bloquant fait : PDF de l'émulateur, réimprimé, ouvert et jugé correct par le porteur ; CSV ouvert sur l'ordinateur et orientation du PDF reportés au prétest sur l'A55, non bloquant. Clôture : branche `ticket/cloture-jalon-3` ; `docs/QUESTIONS.md` vidée ; jalons 4 et 5 gardés en version 1.0 (décision du porteur du 2026-11-29, à revoir à la fin du jalon 4).

**Bilan des décisions du jalon 3** (`docs/DECISIONS.md`, 511 lignes du découpage du jalon 3 à la fusion du 042) : 121 décidées par le porteur ; 47 changées après contradiction ; 13 changées après revue ; 0 contestée maintenue ; **0 annulée** (2 depuis le début du projet, au 015b) ; 0 en attente du porteur après la séance de clôture.

Jalon 2 fait (PR #88, sans le prétest sur l'A55, décision du porteur du 2026-11-28) ; jalon 1 fait (PR #63) ; jalon 0 fait (PR #7).

## Prochaines étapes (dans l'ordre)

1. **Découpage du jalon 4** : fiches F-10, F-11, F-13, pré-analyse, séance de lancement du premier lot.
2. **Prétest des jalons 2 et 3 sur l'A55**, par le porteur, **non bloquant** (désinstaller Ki&La avant d'installer l'APK de la CI) :
   - jalon 2 : base abîmée et restauration depuis l'écran de récupération (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques d'un groupe et d'un membre (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appui appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume du 030 ;
   - jalon 3 : **CSV ouvert sur l'ordinateur** (Excel ou LibreOffice ; aucune cible locale sur l'émulateur sans compte) ; **orientation des pages du PDF** sur le fichier d'origine (synthèse en portrait, grille en paysage ; sinon `orientation()` de `src/hooks/useReport.ts` rend `'landscape'`) ; refus « Rapport trop long » et cache vidé après le partage (procédure de la fiche 041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) venu de Drive et de Gmail ; CSV et PDF envoyés à soi-même ; un CSV réenregistré par Excel (« CSV UTF-8 » puis « CSV (séparateur : point-virgule) ») importé ; pages de grille du PDF lisibles sur l'ordinateur (paysage, blocs d'environ 25 séances, noms répétés) ; **plafond du PDF** (saison complète, environ 650 000 caractères, et trois saisons, environ 3,9 millions ; NF-08) ; **partage du PDF** avec Gmail, Drive et WhatsApp (fichier effacé dès la fin de `shareAsync`) ; **migration 2** sur la base de recette (une base de la version 1 s'ouvre, `group_count` rempli) ; **SEC-07 sous Hermes** (commentaire U+202E puis `=1`, cellule neutralisée par `'`) ; **rendu de U+202E** dans l'aperçu de l'import ; export et rapport après minuit et après une modification de la saison active (046) ; **avant le prétest, effacer ou vérifier les bases de test** (une valeur enregistrée avant le 044d bloque l'export et la restauration) ; **Hermes** : `\s` et `\p{M}` dans `foldText` (`src/domain/formats.ts`), nom fait seulement d'une famille en émoji et nom persan fictif avec U+200C acceptés (044d) ; **Excel** : cellule qui commence par une marque combinante seule suivie de « = » (neutralisation, 044d) ; **mémoire et durée de l'export CSV** sur une sauvegarde fictive de 120 000 lignes (`volumeSeed`, à préparer pour le porteur).
   Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, onglet Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
3. Ensuite : vérifications iPhone avant le jalon 7 (restauration réelle puis `tmp/` vide ; `Caches/expo-sharing-tmp/` ; Inbox vidée ; build iOS avec expo-notifications et expo-print ; UTI CSV et PDF ; CSP du rapport en rendu réel ; rapport tout en paysage) ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur, app-template à suivre.

## Points d'attention

- **Prétest sur l'A55 des jalons 2 et 3 à faire, non bloquant** (liste ci-dessus) : le jalon 2 est dans `main` sans lui (décision du porteur du 2026-11-28) ; chaque défaut trouvé devient un ticket, classé selon PLAN §5. Le jalon 3 est dans `main` avec le seul contrôle du PDF sur l'ordinateur (décision du porteur du 2026-11-29).
- **Mémoire et durée de l'export CSV à mesurer sur l'A55** (sauvegarde fictive de 120 000 lignes, à préparer) ; `attendanceExportRepo.groups(period)` passe par la requête `OVERVIEW` des statistiques : durée à mesurer aussi.
- **Envoi différé vers Drive** : une appli qui lit le fichier après la fermeture de la feuille de partage pourrait trouver le sous-dossier déjà effacé (037, 040b ; sur Android, le PDF est effacé dès la fin de `shareAsync`) ; à essayer au prétest sur l'A55.
- Limite connue (035) : M de « Inscrire M membres à leur groupe » compte aussi un membre déjà inscrit au groupe trouvé (l'aperçu du 034 ne connaît pas les inscriptions) ; le bouton peut être actif sans rien écrire. Correction possible dans le domaine ou le dépôt du 034, sur un ticket.
- Limite connue (032b) : un membre dont le nom stocké dépasse 100 caractères ne peut plus être modifié sur un autre champ (le dépôt revalide tout le membre), et le message s'affiche sous le champ modifié ; données de recette seulement.
- Limite connue (044, acceptée par le porteur le 2026-11-28) : un groupe déjà en base avec un caractère invisible bloque l'export et la restauration de la sauvegarde tant qu'il n'est pas renommé (SEC-10).
- Limite connue (044b, acceptée par le porteur le 2026-11-28) : la limite de l'export bloqué s'étend aux membres (nom déjà en base avec un caractère de la liste élargie) ; les drapeaux faits de tags (Écosse, Angleterre, Pays de Galles) sont refusés dans un nom.
- Limite connue (044c, acceptée par le porteur le 2026-11-28) : une saison, un créneau ou un contact déjà en base avec un caractère invisible ou de contrôle (tabulation, saut de ligne d'un lieu collé depuis un tableur) bloque l'export et la restauration (`INVALID_DATA`), sans indiquer la ligne.
- Limite connue (044d) : une valeur enregistrée avant le 044d (caractère ajouté à la liste, ou texte sans caractère visible) bloque l'export et la restauration jusqu'à sa correction ; après la publication, tout élargissement de la liste demandera une migration ou une tolérance à la restauration.
- Tests exhaustifs du 044d (`validationInvisible.test.ts`) : ils dépendent de l'Unicode de Node 22 (17.0) ; une montée de version demandera de régénérer `src/domain/combiningMarks.ts`.
- **Jalon 4 (F-13)** : tout passage d'une séance à `recorded` doit figer `group_count` à ce moment-là ; sinon la sauvegarde suivante est refusée (règle stricte du 043d, ARCHITECTURE §4.2).
- Limite définitive (043, 043d) : une séance dont un groupe a été supprimé avant la migration 2 garde le nombre de groupes relevé après la suppression (trace perdue, bases de recette seulement) ; `group_count` NULL reste admis sur une séance non enregistrée.
- Limite (046) : pendant une relecture qui suit minuit ou un changement de choix, les champs de « Dates… » de l'export sont vides un instant ; passage de minuit réel et retour au premier plan non vérifiés sur appareil.
- Limites du rapport (040b) : plafond provisoire de 1 000 000 caractères de HTML, à mesurer sur l'A55 (précontrôle en nombre de cases si le téléphone sature avant le refus) ; légende d'un grand bloc seulement sous sa dernière page physique ; iOS tout en paysage, à revoir au jalon 7.
- Test NF-08 du rapport (039) : limite de 2 s, marge d'environ 4 fois ; un runner de CI chargé pourrait le rendre instable. Un test a aussi échoué une fois sous charge pendant le 044e, non identifié.
- SEC-07 (044e) : expressions `\p{Cf}`, `\p{Cs}`, `Default_Ignorable_Code_Point` compilées par `hermesc`, jamais exécutées sous Hermes.
- Outil d'écriture des agents : un U+FEFF littéral a été écrit dans une fiche au lot J3-1 ; à surveiller (écrire `\uFEFF` ou des octets).
- Hook pre-push : il lance `scripts/test.sh` sur la **copie de travail**, pas sur les commits envoyés ; la CI reste la vérification qui fait foi.
- `noFloatingPromises` est une règle expérimentale (nursery) de Biome 2.6.9 : à surveiller à chaque mise à jour de Biome.
- `npm audit` : 0 vulnérabilité depuis le 018 (glob) et le 017 (minimatch), par `overrides` limités à la plage vulnérable ; CI à `--audit-level=high`.
- `@expo/devtools` est dans le bundle de production : client WebSocket d'expo-sqlite, appelé seulement si `__DEV__` ; INTERNET absente du binaire. Pas une violation d'ABS-01.
- **Lancer Claude Code depuis `kila-appel/`** : depuis le dossier parent, les interdictions de `.claude/settings.json` ne s'appliquent pas.
- Calendrier (publication Android fin janvier 2027) : jalons 4 et 5 gardés en version 1.0 (décision du porteur du 2026-11-29), environ 5 semaines d'avance ; à revoir à la fin du jalon 4 si un retard apparaît.
- Campagne Maestro du jalon 3 : `export-csv` et `rapport-pdf` ne tournent que du 2026-11-25 au 2027-07-31 (tag `statistiques`) ; secours des libellés de la feuille de partage jamais utilisé (Android 16 montre le nom du fichier).
- iOS : aucun appareil Apple ni Mac ; publication iOS après un test sur un vrai iPhone (jalon 7).
- DSA : déclarer Jita Vision commerçant avant le 1er février 2027.
- Registre des licences (EX-42, jalon 6) : y faire figurer les polices IBM Plex (OFL 1.1, `assets/fonts/SOURCES.md`).
- `node:sqlite` est expérimental dans Node 22 : avertissement à chaque test de données, sans effet.
- Index des SDK de Play : Firebase Messaging présent dans le binaire (inactif, retiré du manifeste) peut être signalé à la soumission (CONFORMITE §3).
- Questions ouvertes : migration 1 à lancer sur le téléphone (ticket 004, fin d'ADR-008) ; signature iOS sans EAS (jalon 7) ; tranche 16-17 et politique Familles (soumission Play).
- `main` protégée (ruleset vérifié) ; hooks Git activés ; Dependabot ouvre ses PR vers `main` (builds Android et iOS, environ 30 min).
- Branche locale `essai/lot-2-apk` (APK d'essai 014b + 015c), non poussée, gardée (pas de suppression de branche).

## Non vérifié

- **Bases de test à effacer** (Galaxy A55, émulateur) : une base d'un ancien build (migration 1 sans `slots.schedule_from`) fait échouer la création d'un créneau et donne un accueil vide. **Désinstaller Ki&La avant d'installer** un nouvel APK.
- Requêtes métier sur le module natif `expo-sqlite` : vues sur l'émulateur (016) ; requêtes des jalons 2 et 3 (séries d'absences, statistiques, import, export, rapport) vérifiées sur `node:sqlite` seulement.
- **Écrans des jalons 2 et 3 jamais vus sur un téléphone** : statistiques, alertes, relances ; import (035), export CSV (037) testés avec le routeur simulé de Jest seulement (retours Android, lecteur d'écran, tablette).
- **Relances (028a à 029)** : aucune relance programmée ni délivrée sur un appareil ; iOS : build simulateur de la CI seulement. `expoNotifications.ts` et `staticChecksNotifications.test.ts` à 300 lignes.
- **Jalon 3 (lots J3-3 à J3-11)** : vérifiés par Jest et `node:sqlite` (restauration du 043d jamais faite sur un téléphone ni sur une base de recette d'avant la migration 2 ; `integrity_check` d'expo-sqlite non comparé au pilote Node) ; campagne Maestro sur l'APK de la CI (10/10) et un PDF rendu par expo-print sur l'émulateur, ouvert sur l'ordinateur (réimprimé, orientation d'origine non vue) ; aucun écran du jalon 3 vu sur le téléphone ; `File.move` et le chemin rendu par iOS non vérifiés ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste seulement.
- **À vérifier sur le téléphone (lots J3-4 à J3-10)** : coller 101 caractères, puis une tabulation, dans le nom d'un membre (message annoncé, rien d'enregistré) ; créer un groupe avec un caractère invisible collé (message sous le champ) ; coller U+00AD ou un drapeau d'Écosse dans un nom (refusé), une famille en émoji (acceptée) ; coller U+202E dans le lieu d'un créneau, le nom d'une saison, le libellé d'un contact (message sous le seul champ, annoncé par TalkBack) ; coller U+0301 seul ou U+2800 dans un nom (refusé), saisir « Zoë » (accepté) ; coller U+0301 ou U+200D seul dans le nom d'une saison ou le libellé d'un contact (message sous le champ dès le premier appui, annoncé par TalkBack, avec l'erreur de l'autre champ) ; importer un CSV dont la cellule de groupe est faite de U+0301, U+200D ou U+2800 seul (rien d'affiché, membre compté) (044h).
- Couleurs nommées (`'red'`) non détectées par le contrôle CONV-16.
- Habilitations iOS contrôlées sur le projet généré, pas sur un binaire signé : à revoir avec la signature (jalon 6). Polices IBM Plex absentes du poste : les maquettes s'affichent dans la police du système.
