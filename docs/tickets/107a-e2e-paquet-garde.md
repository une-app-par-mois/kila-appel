# 107a — Tests de bout en bout (1/3) : `e2e.sh` au nouveau paquet, jamais sur une appli installée depuis un store ; 7 parcours

Statut : fusionné dans le groupe (PR #263) · Jalon : 6 · Zone sensible : **oui** (le script désinstalle l'appli : risque d'effacer de vraies données de `presence`) · Trivial : non

Dépend de : 106 · Lot : J6-4 · Fichiers touchés : `scripts/e2e.sh`, `.maestro/alerte-traitee.yaml`, `.maestro/appel-20-membres.yaml`, `.maestro/brouillon-fermeture-forcee.yaml`, `.maestro/export-csv.yaml`, `.maestro/import-csv.yaml`, `.maestro/rapport-pdf.yaml`, `.maestro/relance-reglage.yaml`, `scripts/e2e-garde.test.js`, cette fiche — 10 fichiers.

Exigences : ABS-05 et données personnelles (aucune donnée réelle effacée par un outil de test) ; NF-01 (parcours `appel-20-membres`).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 4 et § 5 ; renommage de 20 fichiers découpé en trois tickets de 10 fichiers au plus).

## But et contexte

Après le 106, l'APK de test porte le paquet de l'appli publiée. `scripts/e2e.sh` fait `adb uninstall "$PACKAGE"` avant d'installer, et les parcours repartent d'une appli vierge (`clearState`) : sur un téléphone où `presence` est installée depuis Play, **cela effacerait de vraies données**. Ce ticket renomme le paquet dans le script et dans 7 parcours, et ajoute une garde.

## À lire

- `scripts/e2e.sh` (gardes existantes : émulateur, `--appareil-reel`) ; `.maestro/config.yaml`
- `docs/tickets/106-paquet-presence.md`

## Ce qui change

- `e2e.sh` : `PACKAGE="com.jitavision.presence"`. **Nouvelle garde, avant toute désinstallation** : si le paquet est installé et que son installateur (`pm list packages -i`) est un store (`com.android.vending` ou tout installateur autre que l'installation par adb), le script s'arrête avec un message clair, sans rien désinstaller, **même avec `--appareil-reel`**. Aucune garde existante n'est affaiblie.
- Les 7 parcours : `appId: com.jitavision.presence` (remplacement mécanique, rien d'autre).

## Critères d'acceptation

- [ ] Sur l'émulateur, avec une installation de test (adb) : le script installe et joue les parcours comme avant. Joué par **une seule campagne à l'intégration, après la fusion du 107c** (décision du porteur du 2026-12-04), pas dans ce ticket.
- [ ] Sur l'émulateur, avec le paquet installé en simulant un installateur store (`adb install -i com.android.vending`) : arrêt avant toute désinstallation, appli et données intactes.
- [ ] `git grep -n "com.jitavision.kila" -- scripts/e2e.sh .maestro/` ne trouve plus que les fichiers des 107b et 107c.

## Tests attendus (test d'abord)

- Essai de la garde vu en échec d'abord (script actuel : désinstalle), puis vert, sur l'émulateur, avec un APK de test et des données fictives.
- Les 7 parcours joués sur l'émulateur à 411x914 avec l'APK construit après le 106 (verrou de l'émulateur de `ETAT.md`) : dans la campagne unique de l'intégration, après la fusion du 107c (décision du porteur du 2026-12-04).

## Hors périmètre

- Les 6 autres parcours (107b) et les sous-parcours (107c). Parcours de mise à jour (113).

## Questions prévues

- Plan de zone sensible (la garde) à valider à la séance de lancement du lot J6-4.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Quel installateur vaut « installé par adb » ? | `null` seul ; `null` et `com.android.shell` | `null` seul | Liste blanche la plus étroite ; l’émulateur (API 33 et plus) rend `installer=null` pour `adb install`, pas `com.android.shell` : rien à ajouter. | à relire |
| `e2e.sh` doit-il encore toucher l'ancien paquet `com.jitavision.kila` (le désinstaller aussi) ? | Non ; oui | Non | Le script ne vise qu'un paquet ; l'ancien n'est plus construit depuis le 106. Test « ne touche plus à l'ancien paquet ». | à relire |
| Commentaire d'en-tête de `e2e.sh` | Le compléter ; le laisser | Complété | Il dit ce que fait la garde et cite le 107a et la décision du porteur du 2026-12-04. | à relire |
| Critères Maestro de la fiche (parcours joués sur l'émulateur) | Dans ce ticket ; une seule campagne à l'intégration après la fusion du 107c | Campagne unique à l'intégration | Décision du porteur (séance de lancement J6-4) ; critère et test attendu corrigés en conséquence. | décidé par le porteur |
| Sortie de `pm list users` sans aucun utilisateur lisible | Arrêt ; supposer l'utilisateur 0 | Arrêt | Liste blanche du plan : tout ce qui n'est pas lisible arrête. | à relire |
| Un parcours `.maestro/**/*.yaml` dont l'`appId` n'est pas `$PACKAGE` (revue de sécurité) | Arrêt de `e2e.sh` avant tout appel adb ; ne rien contrôler | Arrêt | Sinon Maestro piloterait (et viderait par `clearState`) une autre appli que celle que la garde a contrôlée. Tant que les 107b et 107c ne sont pas fusionnés, `e2e.sh` s'arrête donc toujours, ce qui va dans le sens de la décision du porteur (aucune campagne avant la fusion du 107c). | à relire |
| Appli désinstallée en gardant ses données (`pm uninstall -k`) ou archivée par le store (Android 15), invisible sans `-u` (revue de sécurité, constat élevé) | `pm list packages -u -i` comparé à la liste sans `-u`, plus `dumpsys package` ; `-u` seul | Les deux listes et `dumpsys` | Paquet vu avec `-u` mais pas sans : arrêt. `dumpsys` doit confirmer : `Package [..]` alors que les listes ne l'ont pas vu, une ligne `User N: … installed=false`, une sortie ni « Package » ni « Unable to find package », ou un échec : arrêt. Dans le doute, l'arrêt. Vérifié sur l'émulateur (API 36). | à relire |
| Code de retour de l'analyse (`awk`) | Seul 1 vaut « absent » ; tout non nul vaut « absent » | Seul 1 | Un échec d'analyse arrête le script (« analyse de la liste de pm impossible »). | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Tests de bout en bout : nouveau paquet, refus de désinstaller une appli installée depuis un store (107a). »
- ARCHITECTURE (journal) : « 2026-12-04 (ticket 107a) : `scripts/e2e.sh` vise `com.jitavision.presence` ; garde avant toute désinstallation, lue pour chaque utilisateur Android (`pm list users`, puis `pm list packages -i --user <id>`) : le script ne continue que si le paquet est absent ou installé par adb (`installer=null`), et s'arrête dans tous les autres cas (store, autre installateur, sortie illisible, échec de `pm`) ; avec `--appareil-reel`, il s'arrête dès que le paquet est installé. Test `scripts/e2e-garde.test.js` (faux `adb` et `maestro`). Une appli désinstallée en gardant ses données ou archivée (`pm list packages -u` comparé à la liste sans `-u`, puis `dumpsys package`) arrête aussi le script ; il s'arrête avant tout appel adb si un parcours `.maestro/` vise un autre `appId`. Sept parcours passés à `appId: com.jitavision.presence`. » ; et dans la ligne « Bout en bout » du tableau des tests : « `e2e.sh` refuse une appli installée autrement que par adb (107a) ».
- `docs/IDEES.md` ou ticket 113 : un `maestro test .maestro` lancé directement sur un téléphone ferait `clearState` (`pm clear`) sur `presence` et effacerait ses données. La garde ne couvre que `e2e.sh`.

## Actions du porteur hors du dépôt

- Aucune. Rappel : ne jamais lancer `e2e.sh --appareil-reel` sur un téléphone qui porte de vraies données de `presence`.

## Résultats

- **Test d'abord** : `scripts/e2e-garde.test.js` (10 cas, faux `adb` et `maestro` en tête du PATH, `ANDROID_SERIAL` sur un appareil inexistant par sécurité). Sur le script d'avant : 8 cas en échec (`uninstall` puis `install` appelés malgré un installateur store, une sortie illisible, `--appareil-reel`…). Avec la garde : 10 sur 10. Le test est ramassé par Jest (`jest --listTests`) et tourne dans `./scripts/test.sh` (263 suites, 5260 tests, vert).
- **Essai sur l'émulateur seul** (2026-12-04, sous le verrou, 411x914 inchangé, propriété qemu vérifiée à 1, sans Maestro) : APK construit en local (`expo prebuild`, `assembleRelease`, paquet `com.jitavision.presence`).
  - `adb install` sans `-i` : `installer=null`.
  - `adb install -i com.android.vending` : accepté, `installer=com.android.vending` (pas besoin de `pm set-installer`).
  - `e2e.sh` : arrêt à « Appli déjà installée » avec le message attendu, code 1, ni désinstallation ni installation ni envoi de fichier ; dates d'installation inchangées, paquet toujours là avec le même installateur.
  - Nettoyage : désinstallé à la main sur l'émulateur, `android/` supprimé. Une installation de test de `presence` par adb était déjà sur l'émulateur avant l'essai : elle a été désinstallée (émulateur seulement).
- **Corrections après la revue de sécurité** (test d'abord) : 19 cas. Sur le script d'avant la correction, 8 cas en échec (`-u`, `-k`, archive, `dumpsys`, `installed=false`, `awk` code 2, `appId`). Les cas de liste blanche (`com.sec.android.easyMover`, `com.android.shell`, ligne sans `installer=`, `installer=` vide) passaient déjà : prouvés par mutation, ils tuent la liste noire et le défaut `null`. Sept mutations du script, toutes tuées : liste noire, défaut `null`, code `awk` non nul pris pour « absent », sans `-u`, `dumpsys` ignoré, `installed=false` ignoré, `appId` non contrôlé.
- **Essai `-k` et archive sur l'émulateur seul** (API 36, sous le verrou, 411x914 inchangé, qemu vérifié, sans Maestro, copie de `e2e.sh` dans un dépôt temporaire dont le parcours vise `presence`) :
  - observé avant la correction : après `pm uninstall -k --user 0`, la liste sans `-u` ne voit plus le paquet, la liste `-u` le voit (`installer=null`), `dumpsys` montre `User 0: … installed=false` ; après `cmd package archive` (installé avec `-i com.android.vending`), même chose avec `installer=com.android.vending` et `archiveTime`. L'ancienne garde l'aurait pris pour absent, et `adb uninstall` aurait effacé ses données ;
  - avec la correction : arrêt dans les deux cas (« désinstallé en gardant ses données, ou archivé »), code 1, dates et inode des données inchangés. Nettoyé ensuite sur l'émulateur.
  - Le vrai `e2e.sh` du dépôt s'arrête aujourd'hui au contrôle des `appId` (13 parcours des 107b et 107c), avant tout appel adb (essai avec un faux `adb`).
- **Non vérifié** : le parcours complet `e2e.sh` avec une installation par adb (campagne unique à l'intégration, après le 107c) ; un vrai téléphone avec Dossier sécurisé Samsung (simulé par le test seulement) ; `shellcheck` (absent du poste).

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Ordre** (porteur, 2026-12-04) : le 107a passe en premier au lot J6-4, avant les 107b et 107c. Aucune campagne `e2e.sh` ni Maestro avant la fusion du 107c ; pas de garde ajoutée entre-temps.
- **État actuel** (revue du 106) : `scripts/e2e.sh` l. 12 et les 20 fichiers `.maestro/*.yaml` visent encore `com.jitavision.kila`, alors que l'APK construit porte `com.jitavision.presence` (signé avec la clé de débogage).
- **Artefact de la CI** : son renommage est fait au 106b, pas ici.
