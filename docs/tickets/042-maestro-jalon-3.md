# 042 — Campagne Maestro du jalon 3

Statut : fait (PR #136 vers `main` ; PR #134 dans le groupe) · Jalon : 3 · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : 035, 037, 041 (et 040 pour le parcours du rapport) · Fichiers touchés : `.maestro/import-csv.yaml`, `.maestro/export-csv.yaml`, `.maestro/rapport-pdf.yaml` (nouveaux), `.maestro/sous-parcours/feuille-partage.yaml` (nouveau), `scripts/e2e/csv-fictifs.mjs` et son test `scripts/e2e/csv-fictifs.test.ts` (nouveaux), `scripts/e2e.sh` — 7 fichiers

Découpé le 2026-11-28 (séance de découpage du jalon 3).

## Contexte

Parcours de bout en bout de fin de jalon (`docs/CONVENTIONS.md` §5.2), sur l'émulateur puis l'APK de la CI, comme le 016 et le 030. Critère de sortie (`docs/PLAN.md` §2) : « import d'un CSV fictif Excel (UTF-8 et Windows-1252) ; CSV et PDF ouverts sur l'ordinateur » : la campagne vérifie l'import des deux encodages et les parcours d'export jusqu'à la feuille de partage ; l'ouverture sur l'ordinateur reste un prétest du porteur.

## À lire

- Tickets 016 et 030 (émulateur seul, fichiers fictifs générés à chaque lancement et jamais versionnés, `--appareil-reel`, sous-parcours `selecteur-telechargements.yaml`) ; `docs/CONVENTIONS.md` §5.2 ; `docs/ARCHITECTURE.md` §8
- Tickets 031, 032 (fichier fictif de la maquette), 035, 037, 041 ; `scripts/e2e.sh`, `.maestro/`

## Ce qui change

- `scripts/e2e/csv-fictifs.mjs` : écrit dans le dossier de travail deux CSV fictifs (`kila-e2e-import-utf8.csv` avec BOM et `kila-e2e-import-1252.csv`, séparateur `;`, noms accentués : « Zoé », « Léo », « Noël », « Françoise »), à partir des lignes de `src/__fixtures__/csvFiles.ts`.
- `scripts/e2e.sh` : pousse aussi ces deux fichiers dans Téléchargements, comme les sauvegardes fictives.
- `import-csv.yaml` : pour chaque encodage : restauration d'une sauvegarde fictive (groupes) → Membres → « Importer (CSV) » → sélecteur → fichier → aperçu (compteurs attendus) → « Importer N membres » → résultat → « Voir les membres » → « Zoé » et « Françoise » visibles, accents justes (EX-30, SEC-06).
- `export-csv.yaml` : Stats → « Exporter (CSV) » → bandeau visible (SEC-09) → nombre de lignes attendu sur le jeu du 023 → « Exporter » → feuille de partage du système visible → retour (EX-31).
- `rapport-pdf.yaml` : Stats → « Rapport PDF » → « Créer et partager le PDF » → feuille de partage visible → retour (EX-32).
- `sous-parcours/feuille-partage.yaml` : reconnaît la feuille de partage d'Android (libellés anglais ou français) et la ferme.

## Critères d'acceptation

- [x] Les trois parcours verts sur l'émulateur, puis sur l'APK de la CI de la PR du jalon. (Émulateur : fait, 10/10 ; APK de la CI de la PR #136 : fait le 2026-11-29, 10/10 en 19 min 22 s sur `emulator-5554`, sha256 `07fa49e6…`.)
- [x] Import : mêmes membres et mêmes accents pour le fichier UTF-8 et le fichier Windows-1252.
- [x] Les parcours des jalons 1 et 2 restent verts.

## Tests attendus

- `scripts/e2e/csv-fictifs.test.ts` : octets des deux fichiers (BOM, octets Windows-1252 de « é » = `E9`, « ç » = `E7`).
- **À la main sur l'A55** (critère de sortie, non automatisable) : CSV et PDF envoyés à soi-même (Gmail ou Drive), ouverts sur l'ordinateur (Excel ou LibreOffice ; lecteur PDF) ; un CSV enregistré par Excel sur l'ordinateur, en « CSV UTF-8 » puis en « CSV (séparateur : point-virgule) », importé sur le téléphone.

## Hors périmètre

- Contenu des fichiers exportés dans Maestro (l'APK de version n'est pas débogable : le cache de l'appli n'est pas lisible par `adb`) : vérifié par les tests Jest (036, 039, 040) et à la main.
- Parcours iOS (jalon 7).

## Questions prévues

- Aucune réservée : mêmes réponses du porteur que le 016 et le 030 (émulateur, fichiers fictifs générés, A55 « non vérifié » s'il n'est pas disponible).
- Décision automatique proposée : exports vérifiés jusqu'à la feuille de partage seulement ; contenu vérifié par Jest et à la main (voir « Hors périmètre »).

Séance de découpage du jalon 3 (2026-11-28), réponses du porteur :

- Aucune question nouvelle ; à la main sur l'A55, en plus : pages de grille du PDF (paysage, blocs d'environ 25 séances, noms répétés) lisibles sur l'ordinateur.
- Décision d'office ci-dessus appliquée, notée dans `docs/DECISIONS.md` (état « à relire »).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Appareil de la campagne | Émulateur ; A55 | Émulateur seul (`emulator-5554`), jamais `--appareil-reel` ; aucune action sur l'A55 | Séance de lancement du lot J3-11, comme le 016 et le 030 | décidée par le porteur |
| Ouverture sur l'ordinateur d'un CSV et d'un PDF produits par l'émulateur ou l'A55 | Bloquant pour la fusion du jalon dans `main` ; non bloquant | Bloquant : avant la fusion du jalon dans `main`, le porteur ouvre sur son ordinateur un CSV et un PDF produits par l'émulateur ou par l'A55. Le reste du prétest sur l'A55 ne bloque pas | Critère de sortie du jalon (`docs/PLAN.md` §2), non automatisable | décidée par le porteur le 2026-11-29 |
| Restauration de la sauvegarde de l'import | `sous-parcours/restaurer.yaml` ; restauration écrite dans `import-csv.yaml` ; une séance fictive dans la sauvegarde pour sortir de Bienvenue ; paramètre ajouté à `restaurer.yaml` | Écrite dans le bloc commun de `import-csv.yaml`, qui attend Bienvenue après « Remplacer mes données » | Sans membre, une étape de Bienvenue reste : l'appli y revient après la restauration, et `restaurer.yaml` exige l'accueil (`assertNotVisible: 'Bienvenue'`). Une séance fictive changerait la sauvegarde demandée (aucun membre) ; un paramètre toucherait les parcours des jalons 1 et 2 | à relire |
| Bloc commun des deux passes dans un seul fichier | Sous-parcours à part ; `repeat` de deux tours et `runFlow` en ligne paramétré | `repeat` (2 tours) : `evalScript` choisit le fichier du tour, puis un `runFlow` en ligne avec `env: FICHIER` porte tout le bloc, écrit une fois | Demande du lancement : un seul fichier, bloc écrit une fois. Vérifié : le CSV Windows-1252 renommé sur l'émulateur, la deuxième passe échoue sur « kila-e2e-import-1252.csv » | à relire |
| Fichier hors de l'écran dans le sélecteur | Garder `extendedWaitUntil` ; `scrollUntilVisible` dans `sous-parcours/selecteur-telechargements.yaml` | Attente de la liste du dossier (`dir_list`, 10 s), puis `scrollUntilVisible` (20 s) | Avec trois fichiers de plus dans Téléchargements, DocumentsUI de l'émulateur (vue en grille) laisse `kila-e2e-statistiques.db` sous le bas de l'écran : `export-csv` et `rapport-pdf` échouaient au sélecteur. Fichier hors de la liste du plan (11e fichier), sans effet sur ce que vérifient les parcours | à relire |
| Feuille de partage | Nom du fichier seul ; nom, ou libellés en secours | Attente du nom ou des libellés (90 s, rendu du PDF compris) ; si le nom n'est pas visible, les libellés « Share », « Partager », « Share with… », « Partager avec… » et un texte qui finit par l'extension (paramètre `EXTENSION`, `csv` ou `pdf`) sont exigés ; puis `back` | Demande du lancement, extension ajoutée à la revue. Limite : Maestro ne voit que les textes de l'écran ; si l'aperçu n'affiche aucun nom, le secours échoue (voulu : aucune feuille reconnue sans fichier). Sur l'émulateur (Android 16), le nom est trouvé pour les deux exports : le secours n'a pas servi | à relire |
| Crochet de l'alias `@/` dans `csv-fictifs.mjs` | Copié de `sauvegarde-fictive.mjs` ; module commun aux deux scripts | Copié | Demande du lancement ; un module commun toucherait un fichier de plus et le script du 030 | à relire |
| Dépassement du plan | Découper ; garder | Dépassement à 12 fichiers (13 avec la fiche) : outillage de test, accepté à l'intégration ; pas de découpage | Ajouts sans code de l'appli, imposés par la campagne (sélecteur, types du test) | à relire |
| N de l'export « Saison » | Recalculé à chaque lancement ; écrit en clair dans le parcours | « Exporter (57 lignes) » en clair | Le test le recalcule par `attendanceExportRepo.count` sur la sauvegarde des statistiques au 2026-11-25, au 2026-11-29 et au 2027-07-31 : 57 sur toute la plage où les parcours tournent | à relire |
| Types de `node:child_process` pour le test du générateur | Lancer le `.mjs` tel quel (déclaration ajoutée à `src/node.d.ts`) ; tester seulement les fonctions TypeScript | Lancé tel quel : `spawnSync` déclaré dans `src/node.d.ts`, à côté des autres modules Node (12e fichier) | Le test vérifie le vrai script de `e2e.sh` (noms, date refusée, aucun autre fichier écrit). Déclaration locale, comme le veut la décision du porteur du 2026-11-26 (pas de `@types/node`) ; aucune dépendance | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : rien (tests seulement).
- Architecture : §8, ligne « Bout en bout » : trois parcours du jalon 3 (`import-csv`, deux passes UTF-8 avec BOM puis Windows-1252 ; `export-csv` et `rapport-pdf`, tag `statistiques`, jusqu'à la feuille de partage) après ceux du jalon 2 ; `scripts/e2e/csv-fictifs.mjs` écrit à chaque lancement les deux CSV fictifs (octets de `src/__fixtures__/csvFiles.ts`) et la sauvegarde de l'import (`writeImportBackup`, groupes U11 et U13, hors de `E2E_FILES`), jamais versionnés ; sous-parcours `feuille-partage.yaml` ; le sélecteur fait défiler la liste jusqu'au fichier.
- PLAN et ETAT (décision du porteur du 2026-11-29) : avant la fusion du jalon 3 dans `main`, le porteur ouvre sur son ordinateur un CSV et un PDF produits par l'émulateur ou par l'A55 ; ce contrôle bloque la fusion. Le reste du prétest sur l'A55 (envoi à soi-même, CSV réenregistré par Excel puis importé, pages de grille du PDF) ne bloque pas.
- README : section « Tests de bout en bout » mise à jour dans ce ticket.
- Critères d'acceptation (à cocher à l'intégration) : trois parcours verts sur l'émulateur ; mêmes membres et mêmes accents pour les deux encodages ; parcours des jalons 1 et 2 verts. Reste : la campagne sur l'APK de la CI de la PR du jalon.
- Résultats (2026-11-29, émulateur `emulator-5554`, Android 16 / API 36, jour de l'appareil 2026-11-29 ; APK de version construit en local depuis `0f0ca4f` plus ce ticket, aucun code de l'appli changé, sha256 `36b186962ab13a85…`) : `./scripts/e2e.sh` complet, **10/10 parcours verts**, `exit 0`, 19 min 26 s (Maestro), 19 min 32 s en tout ; `import-csv` 1 min 56 s (deux passes), `export-csv` 51 s, `rapport-pdf` 50 s. Feuille de partage reconnue par le nom du fichier pour les deux exports (secours des libellés jamais utilisé). Deuxième passe contrôlée : CSV Windows-1252 renommé sur l'émulateur, elle échoue bien sur son nom.
- Après les corrections de revue (bouton du PDF attendu actif, liste du sélecteur attendue, extension exigée en secours, membres cherchés dans l'ordre de l'écran), même APK : `import-csv` (1 min 59 s), `export-csv` (54 s), `rapport-pdf` (56 s) et `sauvegarde-restauration` (1 min 15 s, sélecteur du jalon 1) rejoués seuls : 4/4 verts ; secours de la feuille de partage toujours sauté (nom trouvé).
- Non vérifié : l'A55 (décision du porteur) ; le secours des libellés de la feuille de partage (Android 16 montre toujours le nom) ; la campagne hors du 2026-11-25 au 2027-07-31 (`export-csv` et `rapport-pdf` exclus avec `statistiques`) ; DocumentsUI en français pour les CSV ; l'ouverture d'un CSV sur l'ordinateur et l'orientation des pages du PDF (reportées au prétest sur l'A55, non bloquant ; le PDF de l'émulateur, réimprimé, a été ouvert et jugé correct par le porteur le 2026-11-29).
