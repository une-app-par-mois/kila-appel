# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-12-02 (intégration du lot J5-3)

## En cours

**Jalon 5 en cours** (Confort : F-14 ; prétest : podium conforme à la maquette) sur `groupe/jalon-5-confort`, partie de `main` à `6e7b72e`. **Lots J5-1 et J5-2 faits** (066a, 067, 069 ; 068, 065, 070, 066b ; PR #187 à #189 et #191 à #194 ; 067 et 069 relus par le porteur). **Lot J5-3 fait** : 072 (champ `sessionName` de l'historique ; PR #197), 066c (l'appel en cours porte le nom de son créneau ; PR #198), 072b (`MissingRollCall.sessionName` ; PR #199), 072c (fonctions pures du nom dans `src/domain/`, frise par `slotSessionName` ; PR #201), 066e (texte « ne peut plus être enregistré » de l'appel bloqué et de la préparation, carte sans groupe ; PR #202), 066d (même texte pour annuler et rétablir, hook en lecture seule, zone sensible, **relu par le porteur le 2026-12-02** ; PR #203). **13 tickets sur 15** (073 créé à l'intégration). La prochaine fiche commence au **074**.

**Noms de séance unifiés partout** : l'écart transitoire est fermé (066c). Nom du créneau d'abord, sinon les groupes joints par `sortGroups` ; seuls le résumé de restauration et la relance gardent les groupes joints (choix du porteur), le résumé encore en ordre binaire (073).

**Jalon 4 fait** : PR #182 fusionnée dans `main` en squash le 2026-12-02 (`6e7b72e`), 31 tickets, accord du porteur. CI 9/9 verte sur `4b70de4`, après les correctifs #183 (Semgrep `ifs-tampering`, `scripts/e2e.sh`) et #184 (`cross-spawn` 7.1.2). Campagne Maestro sur l'APK de la CI : **13/13 en 24 min 4 s**, émulateur seul, SHA-256 identique au journal de la CI, audit SEC-02 conforme. Questions de la file toutes répondues (`docs/QUESTIONS.md` vide) ; bilan des décisions dans `docs/DECISIONS.md` (617 lignes, 0 annulée, 1 remplacée par le porteur : Q17).

## Prochaines étapes (dans l'ordre)

1. **073** (ordre des groupes du résumé de restauration par `sortGroups`, test de la garde du libellé vide de `loadStrip`, type exact `Equals` au test du hook du 057b ; environ 5 fichiers, hors zone sensible), puis **071** (campagne Maestro ; son attendu « Léa M. · Zoé B. » devient deux lignes depuis le 070), puis la **PR du jalon 5 vers `main`** (CI complète, dont le seuil NF-08 de 6 s jamais joué en CI) et la **séance de clôture** (file de questions, décisions à relire, décompte des annulées).
2. **Prétest sur l'A55**, par le porteur, non bloquant (désinstaller Ki&La avant d'installer un APK) : jalons 2, 3 et 4 ; chaque défaut devient un ticket du jalon 5, classé selon `docs/PLAN.md` §5.
   - jalon 2 : base abîmée et restauration (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume ;
   - jalon 3 : CSV ouvert sur l'ordinateur ; orientation des pages du PDF (`orientation()` de `src/hooks/useReport.ts`) ; « Rapport trop long » et cache vidé (041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) depuis Drive et Gmail ; CSV réenregistré par Excel ; plafond du PDF (NF-08) ; partage Gmail, Drive, WhatsApp ; migrations 2 et 3 (`DB_READY` version 3) ; SEC-07 sous Hermes ; U+202E dans l'aperçu ; export après minuit (046) ; Hermes et `foldText` (044d) ; caractères invisibles collés ; export CSV de 120 000 lignes (`volumeSeed`) ; **effacer les bases de test avant**.
   - jalon 4 : liste ci-dessous, plus (fiche 061) relance d'un créneau ponctuel reçue à l'heure sans nom ; aucune relance pour une séance annulée ; préparation la veille puis appel le jour venu ; action « Annuler la séance » de TalkBack sur la frise ; frise sur la tablette (NF-05).
   APK de prétest installé sur l'A55 le 2026-12-01 (APK local de 2c5b2ae). Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
3. Ensuite : jalon 6 (publication Android) ; vérifications iPhone avant le jalon 7 ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur.

## À vérifier sur le téléphone (jalon 4)

- **Reprise d'une séance préparée à 20:00** (055b) : préparer (Excusés), ouvrir à 19:59 puis à 20:00 (Excusés gardés, Attendus à Présent), fermeture forcée, brouillon, « Enregistrer l'appel ».
- **Écran de préparation** (055) : pastille « Attendu », bascule, sections, recherche, TalkBack et VoiceOver, tablette.
- **« Que s'est-il passé ? »** (056) : retour Android bloqué pendant l'écriture, TalkBack sur les boutons « choix », aide lue une fois.
- **Historique, séances annulées, « Rétablir »** (057, 057b) : lignes grises, écran « Rétablir la séance », retour système bloqué, bouton masqué hors saison active ; « Annuler » compact, absent sur l'appel en cours, **focus TalkBack et VoiceOver** stable ; lignes sans chevron.
- **Annuler une séance à venir** (062, 062b) : bouton secondaire de la préparation ; **retour à l'accueil sans second accueil** ; **appui long de 800 ms** sans gêner le défilement de la frise ; action « Annuler la séance » au lecteur d'écran ; pastille « Annulée » au retour.
- **Frise** (060) : **centrage sur Android et iPhone, au changement de jour** ; défilement ; **grande taille de texte**, téléphone et tablette (NF-05) ; libellé unique au lecteur d'écran ; temps de lecture (NF-08).
- **Noms joints des séances communes** (057, 060) : « Aînés et Poussins » dans l'historique, le détail et la frise (à revoir après le 066 : nom du créneau d'abord).
- **Limite de paramètres SQL** (054b2) : 2 051 paramètres pour 2 000 statuts sur le binaire ; `json_each` et `hasClosed` sur expo-sqlite.
- Lots J4-1 à J4-7 : écran du créneau (050), séance commune et brouillon à plusieurs groupes, appel ouvert avant l'heure (054c), sections à 50 groupes, choix du groupe à l'ajout d'un membre (052d), refus d'ouverture d'une séance annulée ou hors saison, restauration d'une sauvegarde du jalon 4, migration 3 et `sessionStatesRepo` sous Hermes.

## À vérifier sur le téléphone (jalon 5)

- **Podium** (070) : **lecture par TalkBack** (et VoiceOver) du bloc unique (rangs 1, 2, 3, noms complets, marche vide omise) ; **hauteurs en grande taille de texte** (la marche 1 reste la plus haute, aucun nom coupé), téléphone et tablette ; conforme à la maquette.
- **Noms longs** en grande taille de texte (NF-05) sur les cartes **« Maintenant »** (066b) et **« Appel en cours »** (066c) ; frise (066a), téléphone et tablette.
- **Textes « ne peut plus être enregistré »** (065, 066d, 066e) : annuler, rétablir, écran d'appel bloqué, préparation ; « Abandonnez-le depuis l’accueil » pour un autre appel non repris ; grande taille de texte.
- **Carte d'un appel sans groupe** (066e) : « Cet appel ne peut plus être repris, seulement abandonné. », puis abandon.
- `normalize('NFC')` et `toLocaleUpperCase('fr-FR')` sur Hermes (069, noms courts du podium) ; refus des nouvelles dates d'une saison sous l'appel en cours (067).

## Questions ouvertes

File du porteur (`docs/QUESTIONS.md`), appliquées, non bloquantes : apostrophes typographiques des textes choisis (067 et 065, regroupées) ; texte reçu par le brouillon d'une saison inactive (067). Aucune question nouvelle au lot J5-3.

## Points d'attention

- **Fichiers à 300 lignes** : `src/appTests/rollCallSameSession.test.tsx` et `rollCallPreparation.test.tsx` (300, 066c et 066e), `src/app/creneaux/[id].tsx`, `src/data/sessionRecordCommon.test.ts`, `src/data/expoNotifications.ts` (300) ; `slotsRepo.ts` (298) ; `src/__fixtures__/e2eBackup.ts` (281, 061).
- **Campagne Maestro** : tag `calendrier` non joué du 29/08 au 01/09 ni après 22:30 (heure de l'appareil) ; `export-csv` et `rapport-pdf` seulement du 2026-11-25 au 2027-07-31 ; durée environ 25 min ; l'émulateur s'est fermé deux fois (« device offline »), relancé avec `-gpu swiftshader_indirect`.
- **Tests NF-08 instables** sur le poste sous la charge de trois agents en parallèle (`reportGridRepo`, `attendanceExportVolume`, `memberImportDuplicates`, verts au passage suivant). Le 068 ne règle que l'import en CI (6 s, chemin CI joué seulement à la PR du jalon 5) ; un autre test de volume instable devient une question au porteur.
- **Fiche 070** : sa table « Décisions » garde l'état d'avant la revue (rangée inversée, noms sur 2 lignes, maquette non dessinée) ; l'état final est dans `docs/DECISIONS.md` (lignes 070 du lot J5-2).
- **Contrôle EX-14** du brouillon : dans `src/staticChecksDraft.test.ts` depuis le 066d (annuler et rétablir ajoutés, contre-épreuve durable) ; toute nouvelle entrée de la liste est une décision du porteur.
- **CONV-10** : aucun contrôle automatique des imports, malgré la convention (écart antérieur, noté au 072c) ; le domaine importe `joinFr` de `config` (exception limitée à `config/libelles/outils.ts`).
- Annuler une séance à venir : appui long sans indice visuel (choix du porteur) ; au-delà de J+7, aucune entrée (`docs/IDEES.md`).
- Frise : sans créneau, « Aucun créneau déclaré » au lieu des séances faites (`docs/IDEES.md`) ; sans saison active, aucune frise.
- **Renommage `GROUPS_MAX`** et contrôle du jour de `backupRows.ts` par `toWeekday` : au prochain ticket de zone sensible qui touche `backupRows.ts`.
- Tests d'écran : jamais de `findAll…` dans un `waitFor`.
- F-13 : seul `sessionRecord.ts` écrit `group_count` ; la restauration (`backup.ts`) lui échappe. Limites du 058a et 058b, TOCTOU de `membersRepo.remove` et `seasonsRepo.remove` (`docs/IDEES.md`).
- Limites acceptées du jalon 3 : caractères invisibles déjà en base (044 à 044d) ; plafond du PDF provisoire (1 000 000 caractères) ; iOS tout en paysage (jalon 7).
- Hook pre-push : `scripts/test.sh` sur la copie de travail ; la CI fait foi. Semgrep ne tourne qu'à la PR du jalon (leçons des jalons 3 et 4 : alerte vue à la fin, correctif sur une branche sans fiche).
- `npm audit` : 0 vulnérabilité depuis `cross-spawn` 7.1.2 (#184) ; `@expo/devtools` dans le bundle (seulement si `__DEV__`), INTERNET absente du binaire.
- **Lancer Claude Code depuis `kila-appel/`** (interdictions de `.claude/settings.json`). Aucun numéro de série d'appareil dans le dépôt.
- Calendrier : publication Android fin janvier 2027, environ 6 semaines d'avance à la fin du jalon 4 ; heures du porteur jamais mesurées (jalons 2 à 4).
- iOS : aucun appareil Apple ni Mac (jalon 7). DSA : déclarer Jita Vision commerçant avant le 1er février 2027. Firebase Messaging inactif dans le binaire (CONFORMITE §3). Questions ouvertes : migration 1 sur le téléphone (ADR-008), signature iOS sans EAS, tranche 16-17 et politique Familles.
- `main` protégée ; hooks Git activés ; Dependabot vise `main`. Branche locale `essai/lot-2-apk` gardée.

## Non vérifié

- Parcours du calendrier à une autre date (format « même mois » des dates du stage) ou une autre largeur d'écran.
- Jalon 4 : aucun écran vu sur un téléphone réel ; centrage de la frise non vérifié (ni Jest ni Maestro ne le mesurent). Maquette régénérée au 062 non regardée dans un navigateur.
- Écrans des jalons 2 et 3 jamais vus sur un téléphone (statistiques, alertes, relances, import, export) ; relances jamais délivrées sur un appareil ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste et l'émulateur seulement.
- Couleurs nommées (`'red'`) non détectées par CONV-16. Habilitations iOS contrôlées sur le projet généré. Polices IBM Plex absentes du poste.
