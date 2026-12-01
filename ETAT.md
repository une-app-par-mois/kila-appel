# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-12-01 (intégration du lot J4-10)

## En cours

**Lot J4-10 fini et intégré** : 062 (PR #177, bouton « Annuler la séance » sur l'écran de préparation, retour à l'accueil de la pile par `dismissTo('/')`, aussi après « Enregistrer la préparation » ; maquette de la frise remise dans l'ordre des dates) et 062b (PR #178, appui long de 800 ms et action « Annuler la séance » au lecteur d'écran sur les pastilles « À venir » et « Préparée » de la frise) dans `groupe/jalon-4-calendrier-complet`. **Jalon 4 : 30 tickets sur 31.** Décisions du porteur du 2026-12-01 : 062 au jalon 4 avant le 061 ; deux entrées ; appui long sans indice visuel ; **EX-38 précisée** au PRD. 33 lignes ajoutées à `docs/DECISIONS.md`, aucune annulée, aucune contestée maintenue ; changée après contradiction : 062 D2 (retour à l'accueil de la pile) ; changée après revue de code : 062b, délai de 800 ms. Aucune migration ; ABS-08 vérifié : aucune donnée nouvelle.

**Reste avant la PR du jalon vers `main`** : **061** seul (tests de bout en bout Maestro), qui couvre aussi l'annulation d'une séance à venir (préparation et appui long).

**Questions ouvertes** (`docs/QUESTIONS.md`) : Q11 (carte « Maintenant » après une annulation) ; **Q12** (préparation écrite à l'appui ; **l'annulation depuis la préparation suit la même règle**, 062 D4) ; Q13 (membre de deux groupes affiché une fois) ; Q14 (60 dates au plus) ; Q15 (ponctuel modifié : dates passées sans appel) ; Q16 (texte de `DRAFT_IN_PROGRESS`) ; Q17 (nom d'une séance commune : carte, historique, détail, « Rétablir », frise) ; Q18 (dates de saison réduites sous l'appel en cours) ; question du 059 (séances sans créneau à la restauration) ; question du 055 (brouillon d'un autre appel face à une préparation). Toutes appliquées, aucune ne bloque la fusion.

Lots J4-1 à J4-10 intégrés (PR #140 à #178 et intégrations). **Jalon 4** (Calendrier complet : F-10 à F-13).

**Jalon 3 fait** : PR #136 fusionnée dans `main` en squash le 2026-11-29 (`4b1bddc`), 27 tickets, CI 9/9 verte, campagne Maestro 10/10 sur l'APK de la CI. Jalons 4 et 5 gardés en version 1.0 (décision du porteur du 2026-11-29, à revoir à la fin du jalon 4). Bilan des décisions du jalon 3 : 0 annulée (2 depuis le début du projet, au 015b). Jalon 2 fait (PR #88, sans le prétest sur l'A55) ; jalon 1 (PR #63) ; jalon 0 (PR #7).

## Prochaines étapes (dans l'ordre)

1. **Séance de clôture du lot J4-10 et de lancement du lot J4-11** : décisions « à relire » du lot J4-10 ; Q12 (annulation depuis la préparation).
2. **Lot J4-11 proposé : 061 seul** (Maestro, dépend de tous les tickets du jalon, tous fusionnés). Prérequis : émulateur Android disponible ; parcours des jalons 1 à 3 à relancer, l'accueil ayant changé (frise au-dessus de « Maintenant », chevron retiré des appels manquants) ; parcours `seance-preparee.yaml` par la frise (« Mer. 26 », 060) ; annulation depuis la préparation et par appui long sur la frise (062, 062b, fiche 061 complétée).
3. **Prétest des jalons 2 et 3 sur l'A55**, par le porteur, **non bloquant** (désinstaller Ki&La avant d'installer l'APK de la CI) :
   - jalon 2 : base abîmée et restauration depuis l'écran de récupération (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques d'un groupe et d'un membre (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appui appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume du 030 ;
   - jalon 3 : **CSV ouvert sur l'ordinateur** (Excel ou LibreOffice) ; **orientation des pages du PDF** sur le fichier d'origine (synthèse en portrait, grille en paysage ; sinon `orientation()` de `src/hooks/useReport.ts` rend `'landscape'`) ; refus « Rapport trop long » et cache vidé après le partage (fiche 041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) venu de Drive et de Gmail ; CSV et PDF envoyés à soi-même ; CSV réenregistré par Excel (« CSV UTF-8 » puis « CSV (séparateur : point-virgule) ») importé ; pages de grille du PDF lisibles (paysage, blocs d'environ 25 séances, noms répétés) ; **plafond du PDF** (saison complète, environ 650 000 caractères, et trois saisons, environ 3,9 millions ; NF-08) ; **partage du PDF** avec Gmail, Drive et WhatsApp ; **migrations 2 et 3** sur la base de recette (`DB_READY` version 3 dans `adb logcat`, `group_count` rempli, sauvegarde v2 restaurée) ; **SEC-07 sous Hermes** (commentaire U+202E puis `=1`, cellule neutralisée par `'`) ; rendu de U+202E dans l'aperçu de l'import ; export et rapport après minuit et après une modification de la saison active (046) ; **avant le prétest, effacer ou vérifier les bases de test** (une valeur enregistrée avant le 044d bloque l'export et la restauration) ; **Hermes** : `\s` et `\p{M}` dans `foldText`, famille en émoji et nom persan fictif avec U+200C acceptés (044d) ; **Excel** : cellule qui commence par une marque combinante seule suivie de « = » (044d) ; collages de caractères invisibles dans les noms, saisons, créneaux et contacts (lots J3-4 à J3-10, messages sous le champ, TalkBack) ; **mémoire et durée de l'export CSV** sur une sauvegarde fictive de 120 000 lignes (`volumeSeed`, à préparer pour le porteur ; `attendanceExportRepo.groups(period)` passe par la requête `OVERVIEW`).
   Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, onglet Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
4. **Ensuite** : prétest du jalon 4 sur l'A55 (liste ci-dessous), PR du jalon 4 vers `main` après le 061 ; vérifications iPhone avant le jalon 7 ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur.

## À vérifier sur le téléphone (jalon 4)

- **Reprise d'une séance préparée à 20:00** (055b) : préparer une séance de 20:00 (Excusés), ouvrir à 19:59 (préparation), puis à 20:00 (appel : Excusés gardés, Attendus à Présent), fermeture forcée puis brouillon par-dessus, « Enregistrer l'appel ».
- **Écran de préparation** (055) : pastille « Attendu » (contour, icône ○), bascule, sections, recherche, TalkBack et VoiceOver, tablette.
- **« Que s'est-il passé ? »** (056) : retour Android bloqué pendant l'écriture, TalkBack sur les boutons « choix » et l'aide lue une fois.
- **Historique avec séances annulées et « Rétablir »** (057) : lignes grises « Annulée · … » et « Non planifiée · … », écran « Rétablir la séance », retour à l'écran précédent, retour système bloqué, bouton masqué hors de la saison active ; une préparation annulée puis rétablie revient intacte.
- **« Annuler » dans l'historique** (057b) : bouton compact sur une ligne étroite, absent sur la ligne de l'appel en cours, **focus TalkBack et VoiceOver** (la zone d'appui ne doit pas sauter quand le bouton apparaît), lignes sans chevron (historique et accueil).
- **Annuler une séance à venir** (062, 062b) : bouton « Annuler la séance » de la préparation, plus petit qu'« Enregistrer la préparation » (secondaire, 44 pt contre 54) ; **retour à l'accueil sans clignotement ni second accueil** (retour Android ensuite), aussi après « Enregistrer la préparation » ; **appui long de 800 ms** sur « À venir » et « Préparée » (ni trop court pour un appui lent, ni trop long) sans gêner le **défilement de la frise** ; action « Annuler la séance » dans **TalkBack et VoiceOver** ; pastille « Annulée » au retour.
- **Frise** (060) : **centrage sur iPhone et Android, y compris au changement de jour** (application laissée ouverte après minuit) ; défilement sans retour en arrière ; **grande taille de texte** (pastilles plus larges, 2 lignes de nom), téléphone et tablette (NF-05) ; libellé unique au lecteur d'écran ; appuis de chaque état ; temps de lecture (NF-08).
- **Noms joints des séances communes** (057, 060) : « Aînés et Poussins » dans l'historique, le détail et la frise.
- **Limite de paramètres SQL sur Android** (054b2) : jusqu'à 2 051 paramètres pour 2 000 statuts (vérifié sur SQLite 3.53.3 d'expo-sqlite 58, pas sur le binaire) ; `json_each` et `hasClosed` (057) sur expo-sqlite.
- Lots J4-1 à J4-7 : écran du créneau (050), séance commune et brouillon à plusieurs groupes, appel ouvert avant l'heure (054c), sections à 50 groupes, choix du groupe à l'ajout d'un membre (052d), refus à l'ouverture d'une séance annulée ou hors saison, restauration d'une sauvegarde du jalon 4, migration 3 et `sessionStatesRepo` sur expo-sqlite et sous Hermes.

## Points d'attention

- **Fichiers à 300 lignes** : `src/hooks/useRollCall.ts` à **299** (057b), `src/data/sessionsRepo.ts` à **299** (le prochain ajout le scinde, `docs/IDEES.md`), `src/staticChecks.test.ts` à **300** (l'ajout suivant le scinde, sans retirer de contrôle) ; aussi à 300 : `src/app/creneaux/[id].tsx`, `src/data/sessionRecordCommon.test.ts`, `src/data/expoNotifications.ts` ; `slotsRepo.ts` à 298. Fichiers du lot J4-10 loin du seuil (`RollCallPreparation.tsx` 212, `SessionStrip.tsx` 178).
- **Contrôle EX-14** (`src/staticChecks.test.ts`) : `useRollCallStatuses.ts` (055b) et `historique.tsx` (057b) ajoutés ; motif élargi à `useRollCallStart` ; toute autre entrée est une décision du porteur.
- **Annuler une séance à venir** (062b) : l'appui long n'a aucun indice visuel (choix du porteur), le bouton de la préparation reste le chemin visible ; créneaux qui se chevauchent : une séance en cours autre que celle de la carte « Maintenant » n'a aucune entrée « Annuler » (rare). Au-delà de J+7 : aucune entrée (`docs/IDEES.md`).
- Frise : un encadrant qui ne fait que des appels sans créneau voit « Aucun créneau déclaré » au lieu de ses séances faites (`docs/IDEES.md`) ; sans saison active, aucune frise.
- **Renommage `GROUPS_MAX`** et contrôle du jour de `backupRows.ts` par `toWeekday` : au prochain ticket de zone sensible qui touche `backupRows.ts` (décision du porteur du 2026-12-01).
- Tests d'écran : ne jamais appeler `findAll…` dans un `waitFor` (décision d'outillage du 057).
- Appel (055b) : « Reprendre l'appel » par `draftRoute` sans test propre ; une séance annulée pendant que l'écran d'appel est ouvert n'est pas relue (`docs/IDEES.md`). La barre d'onglets fait toujours sa propre lecture du brouillon (057b).
- Jalon 4 (F-13) : seul `sessionRecord.ts` écrit `group_count` (garde-fou du 054a) ; la restauration (`backup.ts`) lui échappe.
- Limites du 058a et 058b : créneau qui porte une séance non enregistrée avec `group_count` (copie modifiée) ; modifier un créneau d'une saison inactive efface ses séances non enregistrées (nombre annoncé) ; Q18 ; TOCTOU de `membersRepo.remove` et `seasonsRepo.remove` (`docs/IDEES.md`).
- Limites connues acceptées (jalon 3) : caractères invisibles déjà en base qui bloquent l'export et la restauration (044 à 044d) ; M de « Inscrire M membres » (035) ; nom de plus de 100 caractères (032b) ; tests du 044d liés à l'Unicode de Node 22.
- Rapport (040b) : plafond provisoire de 1 000 000 caractères, à mesurer sur l'A55 ; iOS tout en paysage, à revoir au jalon 7. Test NF-08 (039, 052c2) : instable sous charge.
- Envoi différé vers Drive (037, 040b) : sous-dossier peut-être déjà effacé ; à essayer sur l'A55.
- Outil d'écriture des agents : un U+FEFF littéral a été écrit au lot J3-1 ; à surveiller.
- Hook pre-push : `scripts/test.sh` sur la copie de travail, pas sur les commits envoyés ; la CI fait foi. `noFloatingPromises` expérimental (Biome 2.6.9).
- `npm audit` : 0 vulnérabilité (`overrides` glob et minimatch) ; CI à `--audit-level=high`. `@expo/devtools` dans le bundle (appelé seulement si `__DEV__`), INTERNET absente du binaire.
- **Lancer Claude Code depuis `kila-appel/`** (interdictions de `.claude/settings.json`).
- Calendrier : publication Android fin janvier 2027, environ 5 semaines d'avance ; à revoir à la fin du jalon 4.
- Campagne Maestro du jalon 3 : `export-csv` et `rapport-pdf` ne tournent que du 2026-11-25 au 2027-07-31.
- iOS : aucun appareil Apple ni Mac ; publication iOS après un test sur un vrai iPhone (jalon 7). DSA : déclarer Jita Vision commerçant avant le 1er février 2027. Registre des licences (EX-42) : polices IBM Plex (OFL 1.1).
- Index des SDK de Play : Firebase Messaging présent dans le binaire (inactif) peut être signalé (CONFORMITE §3). Questions ouvertes : migration 1 sur le téléphone (ADR-008), signature iOS sans EAS, tranche 16-17 et politique Familles.
- `main` protégée ; hooks Git activés ; Dependabot ouvre ses PR vers `main`. Branche locale `essai/lot-2-apk` gardée (pas de suppression de branche).

## Non vérifié

- **Bases de test à effacer** (A55, émulateur) : **désinstaller Ki&La avant d'installer** un nouvel APK.
- **Jalon 4 (lots J4-1 à J4-10)** : vérifié par Jest et `node:sqlite` seulement ; aucun écran du jalon 4 vu sur un appareil ; centrage de la frise non testé (aucune mise en page sous Jest) ; sauvegardes Maestro (061) non régénérées.
- Maquette régénérée au 062 (frise par date, bouton de la préparation, notes de l'appui long) non regardée dans un navigateur. Le blocage des boutons de la préparation à l'instant du retour n'est pas observé par un test (062).
- Écrans des jalons 2 et 3 jamais vus sur un téléphone (statistiques, alertes, relances, import, export) ; relances jamais délivrées sur un appareil ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste seulement.
- Couleurs nommées (`'red'`) non détectées par le contrôle CONV-16. Habilitations iOS contrôlées sur le projet généré, pas sur un binaire signé. Polices IBM Plex absentes du poste.
