# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-12-01 (intégration du lot J4-8)

## En cours

**Lot J4-8 fini et intégré** : 054b5 (PR #170, conversion du jour partagée, réduit par le porteur : renommage `GROUPS_MAX` reporté, `docs/IDEES.md`), 055b (PR #171, reprise de la préparation à l'heure de début) et 057 (PR #172, séances annulées et non planifiées dans l'historique, « Rétablir la séance ») dans `groupe/jalon-4-calendrier-complet`, dans cet ordre. **Le 055b lève le risque des Excusés préparés effacés** (EX-36). Découpage (décision automatique, à relire) : 057 en 057 et **057b**. **Jalon 4 : 26 tickets sur 29.** 48 lignes ajoutées à `docs/DECISIONS.md`, aucune annulée, aucune contestée maintenue. Aucune migration ; ABS-08 vérifié : aucune donnée nouvelle.

**Restent avant la PR du jalon vers `main`** : **057b** (« Annuler » sur l'appel manquant de l'historique, caché sur la ligne de l'appel en cours ; `historique.tsx` dans la liste du contrôle EX-14), **060** (frise ; seul moyen de rétablir une séance à venir annulée par erreur), **061** (campagne Maestro).

**Questions ouvertes** (`docs/QUESTIONS.md`) : Q11 (carte « Maintenant » après une annulation) ; Q12 (préparation écrite à l'appui, quitter sans enregistrer perd les statuts) ; Q13 (membre de deux groupes affiché une fois) ; Q14 (60 dates au plus) ; Q15 (ponctuel modifié : dates passées sans appel) ; Q16 (texte de `DRAFT_IN_PROGRESS`, gardé aussi par le 055b et le 057) ; **Q17 élargie** (nom d'une séance commune : carte, historique, détail, « Rétablir ») ; Q18 (dates de saison réduites sous l'appel en cours) ; question du 059 (séances sans créneau à la restauration) ; question du 055 (brouillon d'un autre appel face à une préparation). Toutes appliquées, aucune ne bloque la fusion.

Lots J4-1 à J4-8 intégrés (PR #140 à #172 et intégrations). **Jalon 4** (Calendrier complet : F-10 à F-13).

**Jalon 3 fait** : PR #136 fusionnée dans `main` en squash le 2026-11-29 (`4b1bddc`), 27 tickets, CI 9/9 verte, campagne Maestro 10/10 sur l'APK de la CI. Jalons 4 et 5 gardés en version 1.0 (décision du porteur du 2026-11-29, à revoir à la fin du jalon 4). Bilan des décisions du jalon 3 : 0 annulée (2 depuis le début du projet, au 015b). Jalon 2 fait (PR #88, sans le prétest sur l'A55) ; jalon 1 (PR #63) ; jalon 0 (PR #7).

## Prochaines étapes (dans l'ordre)

1. **Séance de clôture du lot J4-8 et de lancement du lot J4-9**, proposé : **057b et 060 ensemble** (dépendance 057 fusionnée ; aucun fichier commun prévu : 057b touche `historique.tsx`, `staticChecks.test.ts`, peut-être `useHistory.ts` et un test d'écran ; 060 touche `index.tsx`, `accueil.ts`, `theme.ts` et de nouveaux fichiers), puis **061 seul** (Maestro, dépend de tous les tickets du jalon). Au lancement : décisions « à relire » du lot J4-8, Q16, Q17, état « Non planifiée » de la frise (fiche 060).
2. **Prétest des jalons 2 et 3 sur l'A55**, par le porteur, **non bloquant** (désinstaller Ki&La avant d'installer l'APK de la CI) :
   - jalon 2 : base abîmée et restauration depuis l'écran de récupération (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques d'un groupe et d'un membre (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appui appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume du 030 ;
   - jalon 3 : **CSV ouvert sur l'ordinateur** (Excel ou LibreOffice) ; **orientation des pages du PDF** sur le fichier d'origine (synthèse en portrait, grille en paysage ; sinon `orientation()` de `src/hooks/useReport.ts` rend `'landscape'`) ; refus « Rapport trop long » et cache vidé après le partage (fiche 041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) venu de Drive et de Gmail ; CSV et PDF envoyés à soi-même ; CSV réenregistré par Excel (« CSV UTF-8 » puis « CSV (séparateur : point-virgule) ») importé ; pages de grille du PDF lisibles (paysage, blocs d'environ 25 séances, noms répétés) ; **plafond du PDF** (saison complète, environ 650 000 caractères, et trois saisons, environ 3,9 millions ; NF-08) ; **partage du PDF** avec Gmail, Drive et WhatsApp ; **migrations 2 et 3** sur la base de recette (`DB_READY` version 3 dans `adb logcat`, `group_count` rempli, sauvegarde v2 restaurée) ; **SEC-07 sous Hermes** (commentaire U+202E puis `=1`, cellule neutralisée par `'`) ; rendu de U+202E dans l'aperçu de l'import ; export et rapport après minuit et après une modification de la saison active (046) ; **avant le prétest, effacer ou vérifier les bases de test** (une valeur enregistrée avant le 044d bloque l'export et la restauration) ; **Hermes** : `\s` et `\p{M}` dans `foldText`, famille en émoji et nom persan fictif avec U+200C acceptés (044d) ; **Excel** : cellule qui commence par une marque combinante seule suivie de « = » (044d) ; collages de caractères invisibles dans les noms, saisons, créneaux et contacts (lots J3-4 à J3-10, messages sous le champ, TalkBack) ; **mémoire et durée de l'export CSV** sur une sauvegarde fictive de 120 000 lignes (`volumeSeed`, à préparer pour le porteur ; `attendanceExportRepo.groups(period)` passe par la requête `OVERVIEW`).
   Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, onglet Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
3. **Ensuite** : prétest du jalon 4 sur l'A55 (liste ci-dessous), PR du jalon 4 vers `main` après 057b, 060, 061 ; vérifications iPhone avant le jalon 7 ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur.

## À vérifier sur le téléphone (jalon 4)

- **Reprise d'une séance préparée à l'heure** (055b) : préparer une séance de 20:00 (Excusés), ouvrir à 19:59 (préparation), puis à 20:00 (appel : Excusés gardés, Attendus à Présent), fermeture forcée puis brouillon par-dessus, « Enregistrer l'appel ».
- **Écran de préparation** (055) : pastille « Attendu » (contour, icône ○), bascule, sections, recherche, TalkBack et VoiceOver, tablette.
- **« Que s'est-il passé ? »** (056) : retour Android bloqué pendant l'écriture, TalkBack sur les boutons « choix » et l'aide lue une fois, « Annuler » des lignes.
- **Historique avec séances annulées et « Rétablir »** (057) : lignes grises « Annulée · … » et « Non planifiée · … », écran « Rétablir la séance », retour à l'écran précédent, retour système bloqué, bouton masqué hors de la saison active ; une préparation annulée puis rétablie revient intacte.
- **Noms joints des séances communes** (057) : séances enregistrées existantes d'un créneau commun nommées « Aînés et Poussins » dans l'historique et le détail.
- **Limite de paramètres SQL sur Android** (054b2) : jusqu'à 2 051 paramètres pour 2 000 statuts (32 766 vérifié sur SQLite 3.53.3 d'expo-sqlite 58, pas sur le binaire) ; `json_each` et `hasClosed` (057) sur expo-sqlite.
- Lots J4-1 à J4-7 : écran du créneau (050), séance commune et brouillon à plusieurs groupes, appel ouvert avant l'heure (054c), sections à 50 groupes, choix du groupe à l'ajout d'un membre (052d), refus à l'ouverture d'une séance annulée ou hors saison, restauration d'une sauvegarde du jalon 4, migration 3 et `sessionStatesRepo` sur expo-sqlite et sous Hermes ; parcours Maestro non lancés (061).

## Points d'attention

- **Fichiers pleins** : `src/data/sessionsRepo.ts` à 299 lignes (le prochain ajout doit le scinder, `docs/IDEES.md`) ; `src/staticChecks.test.ts` à 300 (le 057b compense sans retirer de contrôle) ; `src/app/creneaux/[id].tsx`, `src/data/sessionRecordCommon.test.ts`, `src/data/expoNotifications.ts` à 300 ; `slotsRepo.ts` à 298, `src/hooks/useRollCall.ts` à 295, `rollCallPreparation.test.tsx` à 292.
- **Renommage `GROUPS_MAX`** et contrôle du jour de `backupRows.ts` par `toWeekday` : au prochain ticket de zone sensible qui touche `backupRows.ts` (décision du porteur du 2026-12-01).
- **Contrôle EX-14** (importeurs du brouillon, `src/staticChecks.test.ts`) : `useRollCallStatuses.ts` ajouté (055b) ; `historique.tsx` au 057b ; toute autre entrée est une décision du porteur.
- **Jusqu'au 060** : une séance à venir annulée ou non planifiée par erreur ne se rétablit pas à l'écran (l'historique s'arrête à aujourd'hui). **Jusqu'au 057b** : pas d'« Annuler » sur les appels manquants de l'historique (l'accueil l'a).
- Tests d'écran : ne jamais appeler `findAll…` dans un `waitFor` (décision d'outillage du 057).
- Appel (055b) : « Reprendre l'appel » par `draftRoute` sans test propre (défaut reproduit par `router.setParams`) ; une séance annulée pendant que l'écran d'appel est ouvert n'est pas relue (`docs/IDEES.md`).
- Jalon 4 (F-13) : seul `sessionRecord.ts` écrit `group_count` (garde-fou du 054a) ; la restauration (`backup.ts`) lui échappe.
- Limites du 058a et 058b : créneau qui porte une séance non enregistrée avec `group_count` (copie modifiée) ; modifier un créneau d'une saison inactive efface ses séances non enregistrées (nombre annoncé) ; Q18 ; TOCTOU de `membersRepo.remove` et `seasonsRepo.remove` (`docs/IDEES.md`).
- Limites connues acceptées (jalon 3) : caractères invisibles déjà en base qui bloquent l'export et la restauration (044 à 044d) ; M de « Inscrire M membres » (035) ; nom de plus de 100 caractères (032b) ; tests du 044d liés à l'Unicode de Node 22.
- Rapport (040b) : plafond provisoire de 1 000 000 caractères, à mesurer sur l'A55 ; iOS tout en paysage, à revoir au jalon 7. Test NF-08 (039, 052c2) : instable sous charge.
- Envoi différé vers Drive (037, 040b) : sous-dossier peut-être déjà effacé ; à essayer sur l'A55.
- Hook pre-push : `scripts/test.sh` sur la copie de travail, pas sur les commits envoyés ; la CI fait foi. `noFloatingPromises` expérimental (Biome 2.6.9).
- `npm audit` : 0 vulnérabilité (`overrides` glob et minimatch) ; CI à `--audit-level=high`. `@expo/devtools` dans le bundle (appelé seulement si `__DEV__`), INTERNET absente du binaire.
- Outil d'écriture des agents : un U+FEFF littéral a été écrit au lot J3-1 ; à surveiller.
- **Lancer Claude Code depuis `kila-appel/`** (interdictions de `.claude/settings.json`).
- Calendrier : publication Android fin janvier 2027, environ 5 semaines d'avance ; à revoir à la fin du jalon 4.
- Campagne Maestro du jalon 3 : `export-csv` et `rapport-pdf` ne tournent que du 2026-11-25 au 2027-07-31.
- iOS : aucun appareil Apple ni Mac ; publication iOS après un test sur un vrai iPhone (jalon 7). DSA : déclarer Jita Vision commerçant avant le 1er février 2027. Registre des licences (EX-42) : polices IBM Plex (OFL 1.1).
- Index des SDK de Play : Firebase Messaging présent dans le binaire (inactif) peut être signalé (CONFORMITE §3). Questions ouvertes : migration 1 sur le téléphone (ADR-008), signature iOS sans EAS, tranche 16-17 et politique Familles.
- `main` protégée ; hooks Git activés ; Dependabot ouvre ses PR vers `main`. Branche locale `essai/lot-2-apk` gardée (pas de suppression de branche).

## Non vérifié

- **Bases de test à effacer** (A55, émulateur) : **désinstaller Ki&La avant d'installer** un nouvel APK.
- **Jalon 4 (lots J4-1 à J4-8)** : vérifié par Jest et `node:sqlite` seulement ; aucun écran du jalon 4 vu sur un appareil ; sauvegardes Maestro (061) non régénérées.
- Écrans des jalons 2 et 3 jamais vus sur un téléphone (statistiques, alertes, relances, import, export) ; relances jamais délivrées sur un appareil ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste seulement.
- Couleurs nommées (`'red'`) non détectées par le contrôle CONV-16. Habilitations iOS contrôlées sur le projet généré, pas sur un binaire signé. Polices IBM Plex absentes du poste.
