# État du projet

Mis à jour à la fin de chaque ticket. **100 lignes au plus** : on remplace, on n'empile pas ; l'historique vit dans les PR et `PROMPTS.md`.

Dernière mise à jour : 2026-12-01 (intégration du lot J4-11, fin du développement du jalon 4)

## En cours

**Jalon 4 (Calendrier complet : F-10 à F-13) : 31 tickets sur 31 fusionnés dans `groupe/jalon-4-calendrier-complet`** (lots J4-1 à J4-11, PR #140 à #180 et intégrations). Dernier lot, J4-11 : **061** (PR #180), campagne Maestro du jalon 4 : 3 parcours nouveaux (tag `calendrier` : `stage-plusieurs-groupes`, `seance-preparee`, `seance-annulee`), **13/13 verts sur l'émulateur en 24 min 7 s** (APK local de 2c5b2ae) ; appel de 20 membres 26,5 s ; NF-08 indicatif : accueil 1,54 s, Stats 2,49 s ; les 10 parcours des jalons 1 à 3 passent sans retouche.

**Décision du porteur du 2026-12-01** : la campagne Maestro verte sur l'APK de la CI de la PR du jalon suffit à la fusion du jalon 4 ; le prétest sur l'A55 est **non bloquant**, ses défauts deviennent des tickets du jalon 5.

**Bilan des décisions du jalon 4** (tickets 048 à 062b, lots J4-1 à J4-11 ; `docs/DECISIONS.md`) : 612 lignes (98 décidées ou posées au porteur, 514 de l'IA) ; **0 annulée** (2 depuis le début du projet, au 015b) ; **27 changées après contradiction** (dont 061, fenêtre du jeu ramenée au 29/08–01/09) ; 46 changées après revue ; 2 contestées maintenues (054a, 058b, par le porteur) ; 20 lignes à l'état « en attente du porteur » (file, à poser ou confirmer à la clôture).

**A55 du porteur** : APK local de 2c5b2ae installé le 2026-12-01 pour le prétest du porteur (non bloquant). La campagne n'a visé que l'émulateur (`ANDROID_SERIAL=emulator-5554`) ; preuve « A55 non touché » **non relevée** (dates d'installation relues avant, pas après : téléphone débranché vers 12:11), **à relire quand il sera rebranché**.

## Prochaines étapes (dans l'ordre)

1. **PR du jalon** `groupe/jalon-4-calendrier-complet` → `main` : CI verte sur le dernier commit, branche à jour de `main` ; **campagne Maestro sur l'APK de la CI** (13 parcours) ; accord du porteur ; `gh pr merge <n> --squash --match-head-commit <sha>`.
2. **Séance de clôture du jalon 4** : questions de `docs/QUESTIONS.md` (ci-dessous), décisions « à relire » du jalon et 20 « en attente du porteur », bilan ci-dessus, reports (`GROUPS_MAX`, heures du jalon 4, calendrier, versions 1.0 des jalons 4 et 5 à revoir).
3. **Jalon 5** (Confort : F-14) : découpage, puis tickets ; défauts du prétest A55 en tickets du jalon 5.
4. **Prétest sur l'A55**, par le porteur, non bloquant (désinstaller Ki&La avant d'installer un APK) : jalons 2, 3 et 4.
   - jalon 2 : base abîmée et restauration (014f) ; bandeau des 30 jours (014d) ; `scripts/e2e.sh --appareil-reel` ; alertes, période, conservation, statistiques (tablette, TalkBack) ; relances (permission Android 13+, refus puis réglages, relance sans nom sur l'écran verrouillé, appli fermée et ouverte, Tout effacer, Doze, redémarrage) ; NF-08 sur la sauvegarde de volume ;
   - jalon 3 : CSV ouvert sur l'ordinateur ; orientation des pages du PDF (`orientation()` de `src/hooks/useReport.ts`) ; « Rapport trop long » et cache vidé (041) ; import d'un CSV d'Excel (UTF-8, Windows-1252, MacRoman refusé) depuis Drive et Gmail ; CSV réenregistré par Excel ; plafond du PDF (NF-08) ; partage Gmail, Drive, WhatsApp ; migrations 2 et 3 (`DB_READY` version 3) ; SEC-07 sous Hermes ; U+202E dans l'aperçu ; export après minuit (046) ; Hermes et `foldText` (044d) ; caractères invisibles collés ; export CSV de 120 000 lignes (`volumeSeed`) ; **effacer les bases de test avant**.
   - jalon 4 : liste ci-dessous, plus (fiche 061) relance d'un créneau ponctuel reçue à l'heure sans nom ; aucune relance pour une séance annulée ; préparation la veille puis appel le jour venu ; action « Annuler la séance » de TalkBack sur la frise ; frise sur la tablette (NF-05).
   Déjà validé sur l'A55 le 2026-11-27 (APK `1a23be4`) : Bienvenue, appel, Stats, brouillon, export et restauration par Drive, Tout effacer puis restauration ; audit SEC-02 conforme.
5. Ensuite : vérifications iPhone avant le jalon 7 ; PR méthode n° 1 sur `une-app-par-mois/methode-vibe-coding` à relire par le porteur.

## À vérifier sur le téléphone (jalon 4)

- **Reprise d'une séance préparée à 20:00** (055b) : préparer (Excusés), ouvrir à 19:59 puis à 20:00 (Excusés gardés, Attendus à Présent), fermeture forcée, brouillon, « Enregistrer l'appel ».
- **Écran de préparation** (055) : pastille « Attendu », bascule, sections, recherche, TalkBack et VoiceOver, tablette.
- **« Que s'est-il passé ? »** (056) : retour Android bloqué pendant l'écriture, TalkBack sur les boutons « choix », aide lue une fois.
- **Historique, séances annulées, « Rétablir »** (057, 057b) : lignes grises, écran « Rétablir la séance », retour système bloqué, bouton masqué hors saison active ; « Annuler » compact, absent sur l'appel en cours, **focus TalkBack et VoiceOver** stable ; lignes sans chevron.
- **Annuler une séance à venir** (062, 062b) : bouton secondaire de la préparation ; **retour à l'accueil sans second accueil** ; **appui long de 800 ms** sans gêner le défilement de la frise ; action « Annuler la séance » au lecteur d'écran ; pastille « Annulée » au retour.
- **Frise** (060) : **centrage sur Android et iPhone, au changement de jour** ; défilement ; **grande taille de texte**, téléphone et tablette (NF-05) ; libellé unique au lecteur d'écran ; temps de lecture (NF-08).
- **Noms joints des séances communes** (057, 060) : « Aînés et Poussins » dans l'historique, le détail et la frise.
- **Limite de paramètres SQL** (054b2) : 2 051 paramètres pour 2 000 statuts sur le binaire ; `json_each` et `hasClosed` sur expo-sqlite.
- Lots J4-1 à J4-7 : écran du créneau (050), séance commune et brouillon à plusieurs groupes, appel ouvert avant l'heure (054c), sections à 50 groupes, choix du groupe à l'ajout d'un membre (052d), refus d'ouverture d'une séance annulée ou hors saison, restauration d'une sauvegarde du jalon 4, migration 3 et `sessionStatesRepo` sous Hermes.

## Questions ouvertes (`docs/QUESTIONS.md`, toutes appliquées, aucune ne bloque la fusion)

Q11 (carte « Maintenant » après une annulation) ; Q12 (préparation écrite à l'appui, annulation depuis la préparation comprise) ; Q13 (membre de deux groupes affiché une fois) ; Q14 (60 dates au plus) ; Q15 (ponctuel modifié : dates passées sans appel) ; Q16 (texte de `DRAFT_IN_PROGRESS`) ; Q17 (nom d'une séance commune) ; Q18 (dates de saison réduites sous l'appel en cours) ; question du 059 (séances sans créneau à la restauration) ; question du 055 (brouillon d'un autre appel face à une préparation). Le 061 n'en ajoute aucune.

## Points d'attention

- **Fichiers à 300 lignes** : `src/hooks/useRollCall.ts` (299), `src/data/sessionsRepo.ts` (299, le prochain ajout le scinde, `docs/IDEES.md`), `src/staticChecks.test.ts` (300, l'ajout suivant le scinde sans retirer de contrôle), `src/app/creneaux/[id].tsx`, `src/data/sessionRecordCommon.test.ts`, `src/data/expoNotifications.ts` (300) ; `slotsRepo.ts` (298) ; `src/__fixtures__/e2eBackup.ts` (281, 061).
- **Campagne Maestro** : tag `calendrier` non joué du 29/08 au 01/09 ni après 22:30 (heure de l'appareil) ; `export-csv` et `rapport-pdf` seulement du 2026-11-25 au 2027-07-31 ; durée environ 25 min ; l'émulateur s'est fermé deux fois (« device offline »), relancé avec `-gpu swiftshader_indirect`.
- **Contrôle EX-14** (`src/staticChecks.test.ts`) : toute nouvelle entrée de la liste est une décision du porteur.
- Annuler une séance à venir : appui long sans indice visuel (choix du porteur) ; au-delà de J+7, aucune entrée (`docs/IDEES.md`).
- Frise : sans créneau, « Aucun créneau déclaré » au lieu des séances faites (`docs/IDEES.md`) ; sans saison active, aucune frise.
- **Renommage `GROUPS_MAX`** et contrôle du jour de `backupRows.ts` par `toWeekday` : au prochain ticket de zone sensible qui touche `backupRows.ts`.
- Tests d'écran : jamais de `findAll…` dans un `waitFor`.
- F-13 : seul `sessionRecord.ts` écrit `group_count` ; la restauration (`backup.ts`) lui échappe. Limites du 058a et 058b, TOCTOU de `membersRepo.remove` et `seasonsRepo.remove` (`docs/IDEES.md`).
- Limites acceptées du jalon 3 : caractères invisibles déjà en base (044 à 044d) ; plafond du PDF provisoire (1 000 000 caractères) ; iOS tout en paysage (jalon 7) ; test NF-08 instable sous charge.
- Hook pre-push : `scripts/test.sh` sur la copie de travail ; la CI fait foi. Semgrep ne tourne qu'à la PR du jalon (leçon du jalon 3).
- `npm audit` : 0 vulnérabilité ; `@expo/devtools` dans le bundle (seulement si `__DEV__`), INTERNET absente du binaire.
- **Lancer Claude Code depuis `kila-appel/`** (interdictions de `.claude/settings.json`). Aucun numéro de série d'appareil dans le dépôt.
- Calendrier : publication Android fin janvier 2027, environ 5 semaines d'avance ; à revoir à la clôture du jalon 4.
- iOS : aucun appareil Apple ni Mac (jalon 7). DSA : déclarer Jita Vision commerçant avant le 1er février 2027. Firebase Messaging inactif dans le binaire (CONFORMITE §3). Questions ouvertes : migration 1 sur le téléphone (ADR-008), signature iOS sans EAS, tranche 16-17 et politique Familles.
- `main` protégée ; hooks Git activés ; Dependabot vise `main`. Branche locale `essai/lot-2-apk` gardée.

## Non vérifié

- **Campagne sur l'APK de la CI** de la PR du jalon 4 (à faire avant la fusion vers `main`).
- Parcours du calendrier à une autre date (format « même mois » des dates du stage) ou une autre largeur d'écran.
- Preuve « A55 non touché par la campagne » (dates d'installation après la campagne).
- Jalon 4 : aucun écran vu sur un téléphone réel ; centrage de la frise non vérifié (ni Jest ni Maestro ne le mesurent). Maquette régénérée au 062 non regardée dans un navigateur.
- Écrans des jalons 2 et 3 jamais vus sur un téléphone (statistiques, alertes, relances, import, export) ; relances jamais délivrées sur un appareil ; migration 2 jamais jouée sur expo-sqlite ; NF-08 mesuré sur le poste et l'émulateur seulement.
- Couleurs nommées (`'red'`) non détectées par CONV-16. Habilitations iOS contrôlées sur le projet généré. Polices IBM Plex absentes du poste.
