# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-11-28

## En cours

**Jalon 3 en cours** (Entrer et sortir les données : F-07 import CSV, F-08 export CSV, F-09 rapport PDF), branche `groupe/jalon-3-entrer-sortir-donnees`, partie de `main` ; 26 tickets (031 à 046), **22 fusionnés dans le groupe**.

**Lot J3-7 intégré** : fusionnés dans le groupe le 2026-11-28, après la relecture du porteur : 045 (saisie de la période commune à l'export et au rapport, zone sensible légère, PR #124), 044c (saison, créneau, contact refusés avec un caractère invisible, message sous le champ, PR #125). Lancé sans PR de lancement séparée (décision automatique, à relire). Intégration : branche `ticket/lot-j3-7-integration` (16 lignes ajoutées à `docs/DECISIONS.md` ; SEC-06 et SEC-10 complétés ; fiche 046 créée ; dépendance `visibleName` ajoutée au 044d). File du porteur : deux questions (035 ; contact d'urgence CADRAGE / EX-05, pour la clôture du jalon), dans `docs/QUESTIONS.md`.

**Lots J3-1 à J3-6 fusionnés dans le groupe** (031 à 041, 032b, 039b, 043 à 043c, 044, 044b, 044e : PR #93 à #122).

Jalon 2 fait (PR #88, `main` à `40d70bb`, sans le prétest sur l'A55, décision du porteur du 2026-11-28 : tout défaut trouvé au prétest devient un ticket du jalon 3) ; jalon 1 fait (PR #63) ; jalon 0 fait (PR #7).

## Prochaines étapes

1. **Restent au jalon 3 : 043d, 044d, 046, puis 042.** Ordre proposé :
   - **lot J3-8 : 043d + 046** (tous deux en zone sensible ; aucun fichier commun vu : 043d touche `backupRows.ts`, `backupRows.test.ts`, `statsSql.ts`, `statsRepo.test.ts` et des tests de séances écrites à la main, aucun test de l'export ni du rapport ; 046 touche `statsPeriod.ts`, `export.tsx`, `rapport.tsx` et leurs tests ; à reconfirmer à la pré-analyse) ;
     - **043d** : règle stricte de `group_count` à la restauration ; **question à poser au porteur au lancement** : la règle ne vise-t-elle que les séances `recorded` ? (une séance préparée ou annulée à groupes peut arriver avec NULL) ; tests à réécrire (`backupRows.test.ts` l. 207, `statsRepo.test.ts` l. 258 et l. 264) ;
     - **046** : `asSeason` compare à `seasonPeriod(saison active, today)` au lieu de la saison gardée en mémoire ; test d'écran du rapport avec une date en double dans l'adresse ;
   - **puis 044d** (zone sensible) : règle « au moins un caractère visible » dans `visibleName` et `validateMemberName` (`optionalVisible` à trancher), doublons invisibles, invisibles par défaut ; garder `SKIPPED` (SEC-07) aligné, `csvWriteInvisible.test.ts` vert ;
   - **042** (Maestro du jalon 3), en dernier.
2. **Le porteur peut vérifier le rapport sur l'émulateur, avant la PR du jalon** (procédure de la fiche 041, « Vérification sur l'émulateur ») : APK de `./scripts/build.sh`, date entre le 2026-11-25 et le 2027-07-31, sauvegarde fictive restaurée ; pages mélangées (synthèse en portrait, grille en paysage), accents, sauts de page, nom du fichier ; `adb logcat` sans connexion ; refus « Rapport trop long » sur la sauvegarde de volume. Si le mélange ne tient pas, `orientation()` de `src/hooks/useReport.ts` rend `'landscape'`.
3. **Prétest des jalons 2 et 3 sur l'A55**, à faire par le porteur (désinstaller Ki&La avant d'installer l'APK de la CI) :
   - jalon 2 : base abîmée et restauration depuis l'écran de récupération (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; écrans des alertes, de la période, de la conservation, statistiques d'un groupe et d'un membre (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appui appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume du 030 ;
   - jalon 3 : import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) venu de Drive et de Gmail, aperçu, lecteur d'écran, retours Android ; export CSV ouvert dans Excel ou LibreOffice ; `text/csv` accepté par Drive et Gmail ; **plafond du PDF** (saison complète, environ 650 000 caractères, et trois saisons, environ 3,9 millions ; NF-08 requête et rendu) ; **partage du PDF avec Gmail, Drive et WhatsApp** (fichier effacé dès la fin de `shareAsync`) ; **migration 2 sur la base de recette** (une base de la version 1 s'ouvre, `group_count` rempli) ; **SEC-07 sous Hermes** : exporter un commentaire de séance fait de U+202E puis `=1`, ouvrir la cellule dans le tableur (neutralisée par `'`) ; **rendu de U+202E** dans l'aperçu de l'import (nom caché, texte de remplacement).
   Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, onglet Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
4. **Sauvegarde fictive de 120 000 lignes à préparer pour le porteur** (`volumeSeed`) : mémoire et durée de l'export CSV sur l'A55 (plafond de 50 000 lignes en place).
5. **Vérifications iPhone avant le jalon 7** : restauration réelle puis `tmp/` vide ; `Caches/expo-sharing-tmp/` ; Inbox vidée ; build iOS avec expo-notifications et expo-print sans habilitation ; UTI `public.comma-separated-values-text` et `com.adobe.pdf` ; CSP du rapport en rendu réel ; rapport tout en paysage.
6. PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur, app-template à suivre.

## Points d'attention

- **Prétest sur l'A55 des jalons 2 et 3 à faire** (liste ci-dessus) : le jalon 2 est dans `main` sans lui (décision du porteur du 2026-11-28) ; chaque défaut trouvé devient un ticket du jalon 3, classé selon PLAN §5.
- **Mémoire et durée de l'export CSV à mesurer sur l'A55** (sauvegarde fictive de 120 000 lignes, à préparer) ; `attendanceExportRepo.groups(period)` passe par la requête `OVERVIEW` des statistiques : durée à mesurer aussi.
- **Envoi différé vers Drive** : une appli qui lit le fichier après la fermeture de la feuille de partage pourrait trouver le sous-dossier déjà effacé (037, 040b ; sur Android, le PDF est effacé dès la fin de `shareAsync`) ; à essayer sur l'A55 avant la clôture du jalon.
- Limite connue (035) : M de « Inscrire M membres à leur groupe » compte aussi un membre déjà inscrit au groupe trouvé (l'aperçu du 034 ne connaît pas les inscriptions) ; le bouton peut être actif sans rien écrire. Correction possible dans le domaine ou le dépôt du 034, sur un ticket.
- Limite connue (032b) : un membre dont le nom stocké dépasse 100 caractères ne peut plus être modifié sur un autre champ (le dépôt revalide tout le membre), et le message s'affiche sous le champ modifié ; données de recette seulement.
- Limite connue (044, acceptée par le porteur le 2026-11-28) : un groupe déjà en base avec un caractère invisible bloque l'export et la restauration de la sauvegarde tant qu'il n'est pas renommé (SEC-10).
- Limite connue (044b, acceptée par le porteur le 2026-11-28) : la limite de l'export bloqué s'étend aux membres (nom déjà en base avec un caractère de la liste élargie) ; les drapeaux faits de tags (Écosse, Angleterre, Pays de Galles) sont refusés dans un nom.
- Limite connue (044c, acceptée par le porteur le 2026-11-28) : une saison, un créneau ou un contact déjà en base avec un caractère invisible ou de contrôle (tabulation, saut de ligne d'un lieu collé depuis un tableur) bloque l'export et la restauration (`INVALID_DATA`), sans indiquer la ligne.
- Limite provisoire (043, jusqu'au 043d) : à la restauration, `group_count` NULL est accepté même quand la séance a des groupes, et suit alors l'ancienne règle RM-03 ; les jeux fictifs écrivent la colonne depuis le 043c.
- Limite définitive (043) : une séance dont un groupe a été supprimé avant la migration 2 garde le nombre de groupes relevé après la suppression.
- Limites du rapport (040b) : plafond provisoire de 1 000 000 caractères de HTML, à mesurer sur l'A55 (précontrôle en nombre de cases si le téléphone sature avant le refus) ; légende d'un grand bloc seulement sous sa dernière page physique ; iOS tout en paysage, à revoir au jalon 7.
- Test NF-08 du rapport (039) : limite de 2 s, marge d'environ 4 fois ; un runner de CI chargé pourrait le rendre instable. Un test a aussi échoué une fois sous charge pendant le 044e, non identifié.
- SEC-07 (044e) : expressions `\p{Cf}`, `\p{Cs}`, `Default_Ignorable_Code_Point` compilées par `hermesc`, jamais exécutées sous Hermes.
- Outil d'écriture des agents : un U+FEFF littéral a été écrit dans une fiche au lot J3-1 ; à surveiller (écrire `\uFEFF` ou des octets).
- Hook pre-push : il lance `scripts/test.sh` sur la **copie de travail**, pas sur les commits envoyés ; la CI reste la vérification qui fait foi.
- `noFloatingPromises` est une règle expérimentale (nursery) de Biome 2.6.9 : à surveiller à chaque mise à jour de Biome.
- `npm audit` : 0 vulnérabilité depuis le 018 (glob) et le 017 (minimatch), par `overrides` limités à la plage vulnérable ; CI à `--audit-level=high`.
- `@expo/devtools` est dans le bundle de production : client WebSocket d'expo-sqlite, appelé seulement si `__DEV__` ; INTERNET absente du binaire. Pas une violation d'ABS-01.
- **Lancer Claude Code depuis `kila-appel/`** : depuis le dossier parent, les interdictions de `.claude/settings.json` ne s'appliquent pas.
- Calendrier sans marge (publication Android fin janvier 2027) : jalons 4 et 5 premiers candidats au report, décision du porteur à la fin du jalon 3.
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
- **Lots J3-3 à J3-7** : vérifiés par Jest et `node:sqlite` ; aucun APK de la CI construit avec ces écrans (écran « Rapport PDF » compris) ; aucun PDF rendu par expo-print (faux module), `File.move` et le chemin rendu par iOS non vérifiés ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste seulement.
- **À vérifier sur le téléphone (lots J3-4 à J3-7)** : coller 101 caractères, puis une tabulation, dans le nom d'un membre (message annoncé, rien d'enregistré) ; créer un groupe avec un caractère invisible collé (message sous le champ) ; coller U+00AD ou un drapeau d'Écosse dans un nom (refusé), une famille en émoji (acceptée) ; coller U+202E dans le lieu d'un créneau, le nom d'une saison, le libellé d'un contact (message sous le seul champ, annoncé par TalkBack).
- Couleurs nommées (`'red'`) non détectées par le contrôle CONV-16.
- Habilitations iOS contrôlées sur le projet généré, pas sur un binaire signé : à revoir avec la signature (jalon 6). Polices IBM Plex absentes du poste : les maquettes s'affichent dans la police du système.
