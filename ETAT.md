# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-12-04 (lot J6-6d intégré)

## En cours

**Jalon 5b fait** (Corrections avant publication) : PR #242 fusionnée dans `main` en squash le 2026-12-03 (`48bdcc5`), **18 tickets** (077 à 092, avec 081b, 081c, 091a, 091b), accord du porteur. CI **9/9 verte** sur `136f12e`. APK de la CI : SHA-256 `922f5ba30eb08122697ed4081c2e895366a6ac6113f366715a83ed824805cb8b`, identique au journal ; audit SEC-02 conforme ; campagne Maestro **13/13 en 22 min 53 s**, NF-01 22,7 s ; **installé sur l'A55 par mise à jour** le 2026-12-03 (`adb install -r`, données gardées). Clôture faite : 154 décisions, 1 annulée (« Urgence », corrigée au 092).

**Jalon 6** (Publication Android, EX-40 à EX-45) : branche `groupe/jalon-6-publication-android`. **Lots J6-1 à J6-6d fusionnés** : 093, 094, 097, 098 ; 095 (#255), 096 (#253), 099 (#256), 105 (#254) ; 105b (#258), 108b (#259), 106 (#260), 108 (#261) ; 107a (#263), 107b (#264), 107c (#265), 109 (#266) ; 107d (#268), 106b (#269), 116 (#270), 101 (#271), 110a (#272) ; 100 (#274), 110b (#275) ; 111 (#278), 111b (#279), 111h (#280), 114 (#281) ; 111e (#283), 111i (#284), 111c (#285) ; 111j (#288), 111f (#289), 111k (#290) ; 111g (#293), 111d (#294), 111l (#295). Ki&La sort en **2.0.0 en mise à jour de `com.jitavision.presence`** (paquet en place depuis le 106), avec reprise des anciennes données (ADR-010) : lecture de l'ancienne base et des réglages et conversion vérifiée et reprise au démarrage faites (110a, 110b) ; écrans « en cours » et « impossible », « Commencer sans » (111b, 111h), relances héritées (111), textes légaux de la 2.0.0 (114) ; restent 111c à 111g. 39 tickets (099b, 106b, 107d, 110a, 110b, 111b à 111h ; 110 découpé).

## Prochaines étapes (dans l'ordre)

1. **Lot J6-6e** (en cours) : 111m (séquence de « Reprendre les anciennes données », défense de la promotion interrompue), 111o (copie effacée après une suppression ou une correction de séances et de présences) et 111p (politique de confidentialité, fusionné juste après le 111m) ; zones sensibles. Puis J6-6f (111n, écran « Reprendre ? »), J6-7 (112, 102) à J6-9 (`docs/tickets/README.md`). Page de confidentialité à téléverser chez l'hébergeur après la fusion du jalon.
   **Piste interne débloquée** (décision du porteur du 2026-12-04 : après les 111e et 111i, fusionnés) : une construction sur la piste interne reste une action extérieure, à proposer au porteur.
   **A55 : `presence` y est installée depuis Play avec de vraies données.** Depuis le 106, tout APK construit porte `com.jitavision.presence` : aucun APK de test dessus, jamais désinstaller `presence` ; seule la piste interne de Play le met à jour.
   **Actions du porteur** : téléverser chez OVH `site/legal-notice/` et `site/family-notice/` (pas encore `privacy-policy` ni `terms-of-use`, qui attendent la production de la 2.0.0 après le 114) ; donner l'empreinte de la clé d'importation (099b) ; avant le premier tag : `eas credentials`, environnement GitHub `release` (relecteur obligatoire, tags `v*`, 4 secrets d'environnement), ruleset des tags `v*`, `main` protégée contre le force-push.
2. **Actions du porteur**, non bloquantes : prétest sur l'A55 (listes ci-dessous ; chaque défaut devient un ticket, classé selon `docs/PLAN.md` §5) ; coup d'œil à la maquette du podium.
3. Ensuite : vérifications iPhone avant le jalon 7 ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur.

## À vérifier sur l'A55 (jalon 5b)

- **Icône** (082) : écran d'accueil, tiroir, icônes à thème activées (variante monochrome) ; écran de démarrage sur fond Papier.
- **Clavier** (087) : clavier Samsung, grande taille de texte ; champ au-dessus du clavier, défilement au doigt clavier ouvert, fermeture par un appui sur une zone vide ou la touche retour ; boîte « Date de départ ».
- **Nouvel appel** (085) : créer un créneau ponctuel, faire l'appel, retour au formulaire ; TalkBack sur l'accueil sans séance (deux « Nouvel appel »).
- **Commande vocale** (092) : « Appuyer sur Urgence » avec TalkBack ou Voice Access.
- **Accueil** (080, 081, 081b, 081c) : bouton « Urgence », carte en premier, titres selon le moment, « Préparer » ; grande taille de texte (un mot de la date peut se couper au-delà d'environ 1,7, choix du porteur) ; TalkBack.
- **Barres système** (083) : thème clair et sombre, navigation à trois boutons ; sous les boîtes (`ConfirmDialog`, `Select`, `WithdrawDialog`).
- **Grand texte** (089, 091) : boîtes de confirmation (« Supprimer définitivement »), Tout effacer, détail d'une séance, statistiques : deux moitiés puis empilées, aucun mot coupé.
- **Saisie** (088, 089, 090) : heure « 1830 » → « 18:30 », durée en minutes, dates des statistiques et du départ ; boîte « Date de départ » en grande taille de texte (deux moitiés) ; clavier Samsung, effacer au milieu d'une date complète, curseur, collage d'une date entourée de texte.
- **Conservation** (084) : page à part, purge, « Garder » actif pendant un export ; Sauvegarde sans « Tout effacer… ».

## À vérifier sur l'A55 (jalon 5)

- **Podium** (070, 071) : TalkBack (bloc unique, rangs 1, 2, 3, noms complets, marche vide omise) ; hauteurs en grande taille de texte (marche 1 la plus haute, aucun nom coupé) ; conforme à la maquette.
- **Noms longs sur les cartes** « Maintenant » (066b) et « Appel en cours » (066c), en grande taille de texte.
- **Textes « ne peut plus être enregistré »** (065, 066d, 066e) : annuler, rétablir, appel bloqué, préparation.
- **Boutons empilés** (074) : « Annuler » puis « Faire l'appel » en grande taille de texte ; **« Reprendre / l'appel » sur deux lignes** entre ses mots à 411 dp.
- **Onglets et frise** (076) en **grande taille de texte** et en **taille d'affichage maximale** : aucun mot coupé, libellés jamais sous 12 pt.
- **Notification de la relance** (075) : « Appel non fait : Écureuils et Poussins », sans nom de membre sur l'écran verrouillé.
- **Carte d'un appel sans groupe** (066e) : « Cet appel ne peut plus être repris, seulement abandonné. », puis abandon.
- `normalize('NFC')` et `toLocaleUpperCase('fr-FR')` sur Hermes (069, noms courts du podium) ; refus des nouvelles dates d'une saison sous l'appel en cours (067).
- Aussi : tablette (podium, cartes, onglets, frise) ; résumé de restauration (073) dans l'ordre de la carte.

## À vérifier sur l'A55 (jalons 2 à 4)

- **Jalon 2** : base abîmée et restauration (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume.
- **Jalon 3** : CSV ouvert sur l'ordinateur ; orientation des pages du PDF (`orientation()` de `src/hooks/useReport.ts`) ; « Rapport trop long » et cache vidé (041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) depuis Drive et Gmail ; CSV réenregistré par Excel ; plafond du PDF (NF-08) ; partage Gmail, Drive, WhatsApp ; migrations 2 et 3 (`DB_READY` version 3) ; SEC-07 sous Hermes ; U+202E dans l'aperçu ; export après minuit (046) ; Hermes et `foldText` (044d) ; caractères invisibles collés ; export CSV de 120 000 lignes (`volumeSeed`) ; **effacer les bases de test avant**.
- **Jalon 4** :
  - reprise d'une séance préparée à 20:00 (055b) : préparer (Excusés), ouvrir à 19:59 puis à 20:00, fermeture forcée, brouillon, « Enregistrer l'appel » ; préparation la veille puis appel le jour venu ;
  - écran de préparation (055) : pastille « Attendu », bascule, sections, recherche, TalkBack, tablette ;
  - « Que s'est-il passé ? » (056) : retour Android bloqué pendant l'écriture, TalkBack sur les boutons, aide lue une fois ;
  - historique, séances annulées, « Rétablir » (057, 057b) : lignes grises, retour système bloqué, bouton masqué hors saison active, « Annuler » absent sur l'appel en cours, focus TalkBack stable ;
  - annuler une séance à venir (062, 062b) : bouton de la préparation, retour sans second accueil, appui long de 800 ms sans gêner le défilement, action « Annuler la séance » de TalkBack, pastille « Annulée » ;
  - frise (060) : centrage au changement de jour, défilement, grande taille de texte, téléphone et tablette (NF-05), temps de lecture (NF-08) ;
  - relance d'un créneau ponctuel reçue à l'heure sans nom ; aucune relance pour une séance annulée ;
  - limite de paramètres SQL (054b2) : 2 051 paramètres pour 2 000 statuts ; `json_each` et `hasClosed` sur expo-sqlite ;
  - écran du créneau (050), séance commune, sections à 50 groupes, choix du groupe à l'ajout d'un membre (052d), restauration d'une sauvegarde du jalon 4, migration 3 sous Hermes.
- APK sur l'A55 : le 2026-12-03 au soir, l'APK de la CI du jalon 5b (SHA-256 `922f5ba3…05cb8b`) installé par mise à jour. Avant, le 2026-12-03, l'APK de la CI du jalon 5 (SHA-256 `f413c285…8480`) installé **par mise à jour**, même certificat que l'APK précédent (APK local de 2c5b2ae du 2026-12-01). Déjà validé le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration.

## Questions ouvertes

`docs/QUESTIONS.md` : 4 questions de la file du porteur (106b placé au lot J6-5 ; invisibles d'un commentaire de séance gardés au 109 ; `too_long` classé `too_large` au 110a ; corrections des réglages non annoncées par le message de reprise au 111d) ; à dire à la clôture (111c) : un `.jvpresence` restauré depuis « Reprise impossible » par-dessus une `kila.db` existante prend ses 4 réglages dans `jvp.preferences` ; textes et visuels de la fiche Play (101) à valider, à poser à la clôture du jalon.

## Points d'attention

- **Disque du poste** : plein le 2026-12-03, puis le 2026-12-04 (2,7 Go libres) ; 17 worktrees fusionnés retirés le 2026-12-04 (29 Go libres), 4 autres verrouillés par d'anciens agents ; chaque agent supprime son `android/` à la fin. `.claude/worktrees/build-recette` (5,8 Go, APK du 2026-11-27) gardé, à trier par le porteur.
- **Verrou de l'émulateur** entre agents : `flock -o …/scratchpad/emulateur2.lock` ; ne jamais lancer l'émulateur dans un bloc `flock` (il hérite du verrou et le garde) ; le relancer hors de tout verrou.
- **Émulateur : taille de référence 411x914** (densité 160, `font_scale` 1.0), décision du porteur du 2026-12-02 ; **ne jamais le régler en 411x822** (le sous-parcours `restaurer` y touche « Nouvel appel » au lieu de « Sauvegarde et restauration »). Un ticket qui le change pour une mesure le remet à 411x914 après.
- **Campagne Maestro** : tag `calendrier` non joué du 29/08 au 01/09 ni après 22:30 (heure de l'appareil) ; `export-csv` et `rapport-pdf` seulement du 2026-11-25 au 2027-07-31 ; environ 23 min ; si l'émulateur se ferme (« device offline »), le relancer avec `-gpu swiftshader_indirect`.
- **Tests NF-08** instables sur le poste sous la charge de plusieurs agents : garder les seuils et relancer ; la CI fait foi (décision du porteur du 2026-12-02).
- **Limites du 076** : un nom de pastille de plus de 80 dp en 16 pt se coupe encore (« Benjamines », « Compétition ») ; sous 320 dp, « Paramètres » se terminerait par des points de suspension.
- **`useStackedRow`** (074) : les autres rangées en parts 1 et 2 (`ConfirmDialog`, `WithdrawDialog`, `RestoreSummary`, écran d'un groupe, Stats, inscription, détail d'une séance) n'ont pas été regardées à 320 dp.
- **Fichiers à 300 lignes** : `src/appTests/rollCallSameSession.test.tsx`, `rollCallPreparation.test.tsx`, `src/app/creneaux/[id].tsx`, `src/data/sessionRecordCommon.test.ts`, `src/data/expoNotifications.ts` ; `slotsRepo.ts` (298) ; `src/__fixtures__/e2eBackup.ts` (281).
- **Contrôle EX-14** du brouillon : `src/staticChecksDraft.test.ts` (066d) ; toute nouvelle entrée de la liste est une décision du porteur.
- **CONV-10** : aucun contrôle automatique des imports (écart antérieur, noté au 072c) ; le domaine importe `joinFr` de `config` (exception limitée à `config/libelles/outils.ts`).
- **Renommage `GROUPS_MAX`** et contrôle du jour de `backupRows.ts` par `toWeekday` : au prochain ticket de zone sensible qui touche `backupRows.ts`.
- Annuler une séance à venir : appui long sans indice visuel (choix du porteur) ; au-delà de J+7, aucune entrée ; frise sans créneau ou sans saison active (`docs/IDEES.md`).
- F-13 : seul `sessionRecord.ts` écrit `group_count` ; la restauration (`backup.ts`) lui échappe. Limites du 058a et 058b, TOCTOU de `membersRepo.remove` et `seasonsRepo.remove` (`docs/IDEES.md`).
- Limites acceptées du jalon 3 : caractères invisibles déjà en base (044 à 044d) ; plafond du PDF provisoire (1 000 000 caractères) ; iOS tout en paysage (jalon 7).
- Tests d'écran : jamais de `findAll…` dans un `waitFor`.
- Hook pre-push : `scripts/test.sh` sur la copie de travail ; la CI fait foi. Semgrep et `npm audit` ne tournent qu'à la PR du jalon (prévoir une branche de correctif courte).
- `npm audit` : 0 vulnérabilité depuis `cross-spawn` 7.1.2 (#184) ; `@expo/devtools` dans le bundle (seulement si `__DEV__`), INTERNET absente du binaire.
- **Lancer Claude Code depuis `kila-appel/`** (interdictions de `.claude/settings.json`). Aucun numéro de série d'appareil dans le dépôt.
- Calendrier : publication Android fin janvier 2027, environ 7 semaines d'avance à la fin du jalon 5 ; heures du porteur jamais mesurées (jalons 2 à 5).
- **Jalon 6** : CGU, mentions légales et confidentialité (EX-40, EX-41, nouvelle EX-43 : éditeur Jita Vision, contact, aucun hébergeur de données ; note du 2026-12-03 dans `docs/PLAN.md`). **Si Jita Vision est une entreprise individuelle, l'adresse publiée de l'éditeur pourrait être celle du domicile du porteur** : à trancher au découpage du jalon 6.
- iOS : aucun appareil Apple ni Mac (jalon 7) ; à vérifier : `defaultDatabaseDirectory` d'expo-sqlite à `nil` rendrait Tout effacer impossible (111e). DSA : déclarer Jita Vision commerçant avant le 1er février 2027. Firebase Messaging inactif dans le binaire (CONFORMITE §3). Questions ouvertes : migration 1 sur le téléphone (ADR-008), signature iOS sans EAS, tranche 16-17 et politique Familles.
- `main` protégée ; hooks Git activés ; Dependabot vise `main`. Branche locale `essai/lot-2-apk` gardée.

## Non vérifié

- Aucun écran des jalons 2 à 5 vu sur un téléphone réel ; relances jamais délivrées sur un appareil ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste, l'émulateur et la CI seulement.
- 074 et 076 : grande taille de texte, tablette, lecteur d'écran et iOS non vus ; 075 : notification jamais affichée sur un appareil ; centrage de la frise non vérifié (ni Jest ni Maestro ne le mesurent).
- Maquette du podium régénérée au 070 jamais ouverte dans un navigateur (coup d'œil du porteur attendu) ; maquette régénérée au 062 non plus.
- Couleurs nommées (`'red'`) non détectées par CONV-16. Habilitations iOS contrôlées sur le projet généré. Polices IBM Plex absentes du poste.
