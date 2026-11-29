# 041 — Rapport PDF : écran

Statut : fait (PR #136 vers `main` ; PR #121 dans le groupe, après la relecture du porteur du 2026-11-28 ; vérification sur l'émulateur avant la PR du jalon) · Jalon : 3 · Zone sensible : non (écran ; production et nettoyage au 040) · Trivial : non

Dépend de : 037 (`stats.tsx`, libellés `exports.ts`), 040a, 040b · Fichiers touchés : `src/app/stats/rapport.tsx` (nouveau), `src/app/(tabs)/stats.tsx` (bouton « Rapport PDF »), `src/config/libelles/exports.ts`, `src/config/libelles/index.ts` (exporte `rapport.ts`), `src/appTests/report.test.tsx` (nouveau), `src/appTests/stats.test.tsx` — 6 fichiers, plus `src/ui/ReportPreview.tsx` (nouveau) si `rapport.tsx` dépasse 300 lignes (recompté à la séance de lancement du lot J3-6, 2026-11-28)

Découpé le 2026-11-28 (séance de découpage du jalon 3).

## Contexte

L'écran « Rapport PDF » de la maquette : période, groupes, aperçu de la feuille, « Créer et partager le PDF » ; et le bouton « Rapport PDF » de l'onglet Stats.

## À lire

- `design/maquettes/` : « Statistiques » (rangée « Exporter (CSV) » / « Rapport PDF »), « Rapport PDF » ; `design/CHARTE.md`
- Tickets 037 (écran d'export, période reçue), 039, 040 ; `docs/SECURITE.md` SEC-09 ; `docs/PRD.md` EX-32, NF-05, NF-06

## Ce qui change

- `src/app/(tabs)/stats.tsx` : bouton « Rapport PDF » (deux tiers de la rangée), qui passe la période affichée.
- `src/app/stats/rapport.tsx` : `Select` « Période » (Saison, Ce mois, Dates…, comme l'onglet ; période reçue par défaut) ; choisir « Dates… » fait apparaître sous le champ les champs « Du » et « Au » (JJ/MM/AAAA), pré-remplis, avec les erreurs dessous comme dans `src/app/stats/export.tsx` (décision du porteur du 2026-11-28, séance de lancement du lot J3-6) ; « Groupes » (« Tous les groupes » ou un groupe) ; aperçu de la feuille : **une seule carte avec les vraies données** (titre, période réelle, barre réelle de la synthèse, phrase « Synthèse, puis une page par groupe et sa grille… ») ; la ligne « Benjamins · Archivé », la légende et la carte de grille de la maquette illustrent le PDF et ne sont pas affichées (décision du porteur du 2026-11-28, séance de lancement du lot J3-6, note ajoutée à la maquette) ; **bandeau d'avertissement** « Le fichier contient les noms des membres et leurs présences, **en clair**. Partagez-le seulement avec qui doit le recevoir. » avant le bouton, identique à celui de l'export CSV (SEC-09, écart de maquette validé le 2026-11-28 ; texte fixé par le porteur le 2026-11-28, séance de lancement du lot J3-5), « Créer et partager le PDF » (indicateur pendant le rendu ; désactivé à 0 séance avec le texte « Aucune séance enregistrée sur cette période : rien à mettre dans le rapport. », écart de maquette validé le 2026-11-28).
- Textes ajoutés à `src/config/libelles/exports.ts`.
- Refus du 040b (`'tooLarge'`, `REPORT_REJECTED_TOO_LARGE`) : « Rapport trop long : réduisez la période ou choisissez un groupe » (décision du porteur du 2026-11-28), dans `src/config/libelles/exports.ts`.

## Critères d'acceptation

- [ ] EX-32 : depuis Stats, l'écran s'ouvre sur la période affichée ; le bouton lance la production du 040.
- [ ] SEC-09 : avertissement présent et entier avant le bouton, test d'écran.
- [ ] Bouton désactivé pendant le rendu et pendant une autre opération sur les fichiers (verrou).
- [ ] Période sans séance : bouton désactivé, texte d'état vide.
- [ ] Rapport trop long (040b) : texte du refus affiché, test d'écran.
- [ ] NF-05, NF-06 ; écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/appTests/report.test.tsx` (faux `useReport` ou faux modules) : période (dont « Dates… » : champs Du et Au pré-remplis, erreurs sous les champs), groupe, aperçu avec les vraies données, bandeau, état vide, verrou, textes de `'failed'` et `'tooLarge'`.
- `src/appTests/stats.test.tsx` : bouton « Rapport PDF » (deux tiers de la rangée, `secondary`), période passée à l'écran.

## Vérification sur l'émulateur (avant la PR du jalon)

Procédure fixée à la séance de lancement du lot J3-6 (2026-11-28), reprise de la fiche 040b :

1. Construire l'APK avec `./scripts/build.sh` et l'installer sur l'émulateur.
2. Régler la date de l'émulateur entre le 2026-11-25 et le 2027-07-31 (dates du jeu fictif).
3. Créer la sauvegarde fictive avec `scripts/e2e/sauvegarde-fictive.mjs`, la copier sur l'émulateur et la restaurer.
4. Depuis Stats, produire le rapport et ouvrir le PDF sur l'ordinateur : pages en portrait (synthèse, taux) et en paysage (grille), sauts de page avant chaque groupe et chaque bloc de grille, accents justes, nom du fichier `kila-rapport-<début>-au-<fin>.pdf`.
5. `adb logcat` pendant le rendu et le partage : aucune tentative de connexion.
6. Restaurer la sauvegarde de volume (3 saisons) et vérifier le refus « Rapport trop long : réduisez la période ou choisissez un groupe » sur la plus longue période.
7. En cas d'échec des pages mélangées : `orientation()` de `src/hooks/useReport.ts` rend `'landscape'` (décision du porteur du 2026-11-28), noté dans `docs/DECISIONS.md`.

## Hors périmètre

- Contenu du PDF (039) ; production et partage (040).

## Questions prévues

- **Réservée (écart de maquette et SEC-09)** : la maquette « Rapport PDF » n'a pas le bandeau « en clair » qu'exige SEC-09 (« avant toute sortie de données […] PDF »). Proposé : le même bandeau que l'export CSV, « Le fichier contient les noms des membres et leurs taux de présence, **en clair**. Partagez-le seulement avec qui doit le recevoir. », placé avant le bouton (texte remplacé le 2026-11-28 par « … leurs présences, **en clair**… », voir plus bas).
- **Réservée (écart de maquette)** : état vide de l'écran Rapport (absent de la maquette) : « Aucune séance enregistrée sur cette période : rien à mettre dans le rapport. », sur le modèle de l'état vide de l'export.
- Décision automatique proposée : « Période » propose les mêmes choix que l'onglet Stats (Saison, Ce mois, Dates…), la maquette n'en montrant qu'un (« Saison 2026-2027 ▾ »).

Séance de découpage du jalon 3 (2026-11-28), réponses du porteur :

- Bandeau SEC-09 : **comme l'export CSV, avant le bouton**, texte proposé tel quel (écart de maquette validé le 2026-11-28). Texte corrigé par le porteur le 2026-11-28 (séance de lancement du lot J3-5) : « Le fichier contient les noms des membres et leurs présences, **en clair**. Partagez-le seulement avec qui doit le recevoir. », identique à celui du CSV ; maquette corrigée et régénérée à cette séance.
- État vide : **bouton désactivé et texte d'état vide** proposé (écart de maquette validé le 2026-11-28).
- Maquette « Rapport PDF » et `scripts/maquettes.mjs` à mettre à jour (bandeau ; état vide dans « États vides » ; aperçu de la feuille : « Synthèse, puis une page par groupe et sa grille… »), à l'intégration, comme au jalon 2, avant la comparaison de la PR.
- Décision d'office ci-dessus appliquée, notée dans `docs/DECISIONS.md` (état « à relire »).

Reporté du lot J3-3 (2026-11-28, fiches 037 et 039) :

- Ajouter `rapport.ts` à `src/config/libelles/index.ts` (le 039 l'importe directement, aucun écran ne le lisait encore).
- Rangée de Stats : « Exporter (CSV) » occupe le premier tiers (037) ; le bouton « Rapport PDF » prend les deux tiers restants, aux mêmes conditions (séances et période valide).

Reporté du lot J3-5 (2026-11-28, fiche 040b, PR #117) :

- **Brancher `useReport`** (`src/hooks/useReport.ts`) : appeler `useReport()` sans dépendance à brancher (`generate(period, groupId)`, `busy`, `failure`, `clearFailure`) ; un texte dans `src/config/libelles/exports.ts` pour chaque échec : `'failed'` (rendu ou partage impossible), `'tooLarge'` (« Rapport trop long : réduisez la période ou choisissez un groupe », décision du porteur du 2026-11-28) et `'empty'` (aucune séance) ; bouton « Créer et partager le PDF » désactivé par `useFileLock()` pendant une autre opération sur les fichiers, comme l'export CSV.
- **Après le 041, vérification sur l'émulateur, avant la PR du jalon** (procédure de la fiche 040b, « Critères d'acceptation » et « Mesures et vérifications reportées », et de la PR #117) : produire le rapport depuis l'écran ; pages mélangées sur Android (synthèse et taux en portrait, grille en paysage), PDF A4, accents justes, sauts de page avant chaque groupe et chaque bloc de grille ; `adb logcat` sans tentative de connexion pendant le rendu ; PDF ouvert sur l'ordinateur. Si les pages mélangées ne tiennent pas, `orientation()` de `src/hooks/useReport.ts` rend `'landscape'` (décision du porteur du 2026-11-28), noté dans `docs/DECISIONS.md`.
- **Partage sur Android** : le fichier est effacé dès la fin de `shareAsync` ; à tester sur l'A55 avec Gmail, Drive et WhatsApp (prétest du jalon 3), comme pour le CSV.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Texte du bandeau SEC-09 | « … leurs taux de présence, en clair… » ; identique au CSV | « Le fichier contient les noms des membres et leurs présences, en clair. Partagez-le seulement avec qui doit le recevoir. » | Le PDF contient aussi la grille des présences ; un seul texte pour les deux exports | décidée par le porteur le 2026-11-28 |
| Texte du refus « trop long » (040b) | — | « Rapport trop long : réduisez la période ou choisissez un groupe » | Dit quoi faire | décidée par le porteur le 2026-11-28 |
| Aperçu de la feuille | Maquette telle quelle ; une carte avec les vraies données | Une seule carte avec les vraies données : titre, période réelle, barre réelle de la synthèse, « Synthèse, puis une page par groupe et sa grille… » ; note ajoutée à la maquette (ligne « Benjamins · Archivé », légende et carte de grille non affichées) | L'aperçu ne montre que ce que l'écran sait vraiment | décidée par le porteur le 2026-11-28 |
| Choix « Dates… » | — | `Select` « Période » (Saison, Ce mois, Dates…) ; « Dates… » fait apparaître sous le champ « Du » et « Au » (JJ/MM/AAAA), pré-remplis, erreurs dessous comme dans `export.tsx` | Même saisie que l'export CSV | décidée par le porteur le 2026-11-28 |
| Lecture de l'aperçu | Nouvelle lecture ; `useStats` | Par `useReportStats` (`src/hooks/useStats.ts`) : la synthèse de l'onglet (`overview`), plus la lecture du groupe choisi quand il n'est pas dans la période | Mêmes chiffres que l'onglet ; le groupe choisi est vérifié en base | changée après revue (était : `useStats` seul), à relire |
| Bouton pendant la lecture d'une autre période | Actif ; désactivé | Désactivé tant que la période lue ne correspond pas au choix | Le rapport ne part jamais sur un aperçu périmé | prévue, à relire |
| Texte du bandeau SEC-09 | Copié ; constante partagée | Une seule constante partagée par les deux écrans ; `export.tsx` n'est pas modifié | Un seul texte, sans toucher l'écran du CSV | prévue, à relire |
| Bouton après `'tooLarge'` | Réactivé ; désactivé jusqu'à un changement | Désactivé jusqu'à un changement de période ou de groupe, ou une relecture qui change le nombre de séances du périmètre | Relancer le même rapport donnerait le même refus | changée après revue (relecture ajoutée), à relire |
| Texte de `'failed'` | — | « Le rapport n'a pas pu être créé. Réessayez. » | Dit quoi faire, sans détail technique | prévue, à relire |
| Bouton pendant le rendu | Indicateur seul ; texte | « Création du PDF… » | Indicateur lisible au lecteur d'écran (NF-06) | prévue, à relire |
| Style du bouton « Rapport PDF » de l'onglet | `primary` ; `secondary` | `secondary` | Comme « Exporter (CSV) » et la maquette (`btn-s`) | prévue, à relire |
| Bouton après `'empty'` (040b) | Réactivé ; désactivé jusqu'à un changement | Désactivé, texte d'état vide de l'écran, jusqu'à un changement de période ou de groupe, ou une relecture qui change le nombre de séances | Comme `'tooLarge'` : relancer donnerait le même refus | changée après revue (relecture ajoutée), à relire |
| Aperçu pendant des dates à corriger, une relecture ou après un échec de lecture | Ancienne carte gardée ; carte masquée | Carte affichée seulement quand la lecture de la période et du groupe choisis a réussi (bandeau « chargement impossible » sinon), bouton désactivé | L'aperçu ne montre jamais une autre période que celle choisie | changée après revue (était : masquée seulement pendant des dates à corriger), à relire |
| Dates « Dates… » égales à la saison | Dates libres ; saison gardée | Saison gardée (séances de la saison active seulement), comme l'export CSV | Choisir « Dates… » sans rien changer ne change pas le rapport | à relire |
| « Saison » sans saison active | Proposée ; absente | Absente de « Période », comme les puces de l'onglet | « Saison » se lirait « Ce mois » | à relire |
| Saisie des dates (`checkFields`, `received`, `asSeason`) | Module commun avec `export.tsx` ; copie dans `rapport.tsx` | Copie dans `rapport.tsx` ; à mettre en commun sur un ticket qui peut toucher `export.tsx` (voir « À reporter ») | Consigne du lot : `export.tsx` n'est pas modifié | à relire |
| Groupe choisi absent de la période (archivé, autre saison) | Retour à « Tous les groupes » ; gardé | Gardé tant qu'il existe en base, ajouté en fin de liste, 0 séance et état vide ; retour à « Tous les groupes » seulement s'il est supprimé | Jamais de rapport élargi en silence ; même règle que `keepGroup` de l'export CSV | changée après revue (était : retour à « Tous les groupes »), à relire |
| Libellé du choix « Saison » de « Période » | « Saison » ; nom de la saison active | Nom de la saison active (« Saison 2026-2027 », maquette l. 545) ; « … » avant la première lecture | Maquette ; aucun libellé « Saison » avant de connaître la saison | changée après revue (était : « Saison »), à relire |
| Retour à « Dates… » | Repartir de la période affichée ; garder les dates | Dates reçues ou déjà saisies gardées ; pré-remplies avec la période affichée la première fois seulement | Ne pas perdre une saisie | changée après revue (était : repartir de la période affichée), à relire |
| Barre de l'aperçu sans présence comptée | Barre vide ; rien | Rien (`AttendanceBar` ne dessine rien sans présence), le reste de la carte reste | Même règle que l'onglet | à relire |
| Textes « Du », « Au », « Tous les groupes », « · Archivé » | Copiés ; ceux de l'export CSV | Ceux de `labels.attendanceExport`, nouveaux textes dans `labels.reportScreen` | Un mot par notion, aucun texte recopié | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Statistiques : rapport PDF A4 (synthèse de la période, puis une page par groupe avec le taux de chaque membre), partagé par le système (F-09, EX-32).
- Architecture : `src/app/stats/rapport.tsx` (écran « Rapport PDF » : période, groupes, aperçu lu par `useStats`, bandeau SEC-09, production par `useReport`) ; `src/ui/ReportPreview.tsx` (aperçu de la feuille, une carte avec les vraies données) ; textes dans `labels.reportScreen` (`src/config/libelles/exports.ts`, bandeau SEC-09 partagé avec l'export CSV) ; `rapport.ts` exporté par `src/config/libelles/index.ts` (`labels.report`).
- À faire sur un ticket qui pourra toucher `src/app/stats/export.tsx` : mettre en commun `checkFields`, `received` et `asSeason`, recopiés dans `src/app/stats/rapport.tsx` (revue du 041, 2026-11-28).
- Architecture, en plus : `useReportStats` dans `src/hooks/useStats.ts` (synthèse de la période et groupe choisi gardé tant qu'il existe, pour l'écran « Rapport PDF »).
- Reporté de la pré-analyse du 039 (lot J3-3) : vérifier qu'il y a des séances du groupe choisi avant de produire le rapport.
