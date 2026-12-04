# ADR-010 — Ki&La 2.0.0 met à jour l'appli `com.jitavision.presence` et reprend ses données

Statut : accepté le 2026-12-04 (validé par le porteur, ticket 105)

## Contexte

Décisions du porteur du 2026-12-04 (`docs/DECISIONS.md`, « jalon 6 » et « migration presence (Q1) » à « (Q6) ») : Ki&La sort en **version 2.0.0, en mise à jour de l'ancienne version** `com.jitavision.presence` 1.1.3 de Jita Vision, publiée sur Google Play depuis le 2026-09-24, et **reprend ses données** au premier lancement. Rien ne doit être perdu. Cela remplace la décision du 2026-11-26 (nouvelle appli, nouveau paquet, données non reprises).

Ce qui fait foi, relu le 2026-12-04 dans le dépôt de l'ancienne version (lecture seule, commit `33e19ac`, version 1.1.3 ; aucun code n'en est recopié ici ni ailleurs dans ce dépôt, le dépôt de l'ancienne version est « tous droits réservés ») :

- **Base** : fichier `presence.db`, dans le dossier `SQLite/` par défaut d'expo-sqlite (le même que `kila.db`), non chiffré depuis la 1.1.0, `user_version` 8 pour toute base lisible, journal `delete` par défaut (un fichier `-journal`, `-wal` ou `-shm` peut rester après un arrêt brutal).
- **Schéma** (après ses migrations 001 à 008) : saisons, membres (nom, prénom, date de naissance, horodatages de création et d'archivage), groupes (avec une couleur jamais écrite), inscriptions, créneaux (jour, heure, durée, lieu, nom, actif toujours vrai, horodatage de création), dates et groupes des créneaux, séances (date, heure, lieu, nom, commentaire, quatre statuts, horodatages), groupes des séances, présences (quatre statuts, horodatage de saisie), alertes traitées, contacts d'urgence. Aucun champ interdit par ABS-03 : le courriel et le téléphone du membre ont été retirés par ses migrations 003 et 005.
- **Réglages** : fichier MMKV `jvp.preferences` (dossier `mmkv/` de l'appli), non chiffré : seuil d'alerte, conservation, relance active (vraie par défaut), délai de relance, date de la dernière sauvegarde, invitation vue, URI du dernier dossier choisi.
- **Sauvegardes** `.jvpresence` : copie en clair de la base, `user_version` 8.
- **Clé d'envoi Android** : gérée par EAS (`eas.json` sans `credentialsSource: local`), compteur de `versionCode` tenu par EAS (`appVersionSource: remote`).

## Décision

1. **Paquet repris** : `com.jitavision.presence`, Android et iOS (ticket 106). Version 2.0.0, `versionCode` 20000 (formule du ticket 098), supérieur au dernier `versionCode` de Play vérifié par le porteur dans la Console. On ne construit plus jamais l'appli avec EAS.
2. **Module** `src/data/legacy/` (« ancienne version » au glossaire) : seul endroit du code qui connaît l'ancienne version. Le schéma de l'ancienne base y est **réécrit** d'après la description ci-dessus et comparé par `PRAGMA` ; rien n'est recopié (décision du porteur du 2026-12-04, ticket 108). Sa fidélité est vérifiée sur une vraie 1.1.3 au ticket 113.
3. **Ordre du démarrage** : la présence de `presence.db` est testée **avant toute ouverture de `kila.db`**. Sinon `kila.db` serait créée vide, et les données seraient ignorées en silence.
4. **Reprise des anciennes données** (`legacyImport`, EX-44), étapes décidées par les fichiers présents, ce qui permet un nouvel essai après interruption :
   1. **copie de secours** (`legacySafetyCopy`) : `presence.db` et ses fichiers annexes copiés octet pour octet en `presence-secours.db`, par un fichier temporaire puis un renommage ; jamais écrasée si elle existe ; `presence.db` n'est jamais ouvert par SQLite (un journal resté là serait rejoué dans l'original) ;
   2. **copie de travail** `presence-lecture.db`, tirée de la copie de secours, seule lue par SQLite ; fichier MMKV lu par un **lecteur maison**, sans dépendance (ticket 108b) ;
   3. **conversion** dans une base neuve `kila-import.db`, en une transaction, puis **vérification** (comptes par table, clés étrangères, intégrité, mêmes contrôles que la sauvegarde) ;
   4. **témoin** `reprise-a-terminer` (dossier des bases) écrit après la vérification, puis **renommage** de `kila-import.db` en `kila.db`, par un déplacement sans écrasement (le renommage n'est pas garanti atomique : sur Android 7, la bibliothèque se replie sur une copie puis un effacement) ;
   5. **fin** : `presence.db`, ses annexes et la copie de travail sont effacés (Q4 a), puis le témoin en dernier ; la copie de secours reste.
   Un `kila-import.db` resté d'un essai interrompu avant le témoin est effacé et refait. **Sans témoin, `presence.db` n'est jamais effacée**, et une `kila.db` sans témoin n'est jamais touchée (installation par-dessus, restauration depuis « reprise impossible ») : l'état est rendu à l'écran (111b). Témoin et `kila-import.db` présents : une `kila.db` éventuelle est une copie partielle, effacée, et le déplacement est rejoué. Témoin seul avec `kila.db` : l'étape 5 est rejouée (décision du porteur du 2026-12-04, ticket 110a).
5. **Échec** (base illisible, base SQLCipher d'un test interne de la 1.0.0, version autre que 8, schéma différent, texte trop long, vérification en échec, disque plein) : rien n'est modifié ni effacé, et l'écran de récupération (EX-22) propose « Réessayer », « Restaurer une sauvegarde » ou « Commencer sans les anciennes données ». Ce dernier choix renomme l'ancienne base, intacte, en `presence-illisible.db`, effacée seulement par Tout effacer : exception voulue par le porteur le 2026-12-04, car c'est le choix explicite de l'utilisateur et la base ne peut pas être lue pour être triée. Tant que ce fichier existe, une ligne « Reprendre les anciennes données » apparaît dans Paramètres et permet de réessayer la reprise des anciennes données depuis lui (EX-22, décision du porteur du 2026-12-04).
6. **Correspondance des tables** : identifiants gardés partout ; noms, dates, inscriptions, contacts d'urgence (« À préciser » gardé), créneaux, dates et groupes des créneaux, commentaires de séance repris tels quels ; statuts traduits un à un (`validee`, `preparee`, `annulee`, `non_planifiee` ; `retard`, `excuse`) ; horodatages d'archivage et des alertes traitées ramenés à leur date locale ; date d'effet de l'horaire d'un créneau tirée de la date locale de sa création (même sens qu'EX-08) ; nombre de groupes d'une séance compté sur ses groupes. **Corrections minimales** (Q3 a) : caractères invisibles retirés, date facultative invalide mise à vide, fin d'inscription antérieure ramenée au début ; un texte trop long refuse la reprise (rien n'est tronqué) ; corrections comptées, sans nom. **Quatre réglages repris** (Q2 a) : seuil, conservation, relance et son délai.
7. **Ce qui n'entre pas dans `kila.db`** (Q2 a) : lieu et nom de chaque séance, couleur des groupes (toujours vide), « actif » des créneaux (toujours vrai), horodatages techniques, date de la dernière sauvegarde, invitation vue, URI du dernier dossier. Ils ne vivent que dans la copie de secours et le fichier MMKV, jusqu'à leur effacement (point 8).
8. **Effacement de la copie de secours** (ABS-05, décision du porteur du 2026-12-04, remplace Q4 a sur ce point), avec le fichier MMKV `jvp.preferences` (décision du porteur du 2026-12-04) : au **premier** de ces événements : première sauvegarde réussie faite dans Ki&La ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Une suppression doit effacer vraiment, et une correction remplacer vraiment : la copie de secours garderait sinon ce qui vient d'être supprimé ou corrigé. Tout effacer efface aussi tous les fichiers de l'ancienne version (ticket 111b).
9. **Sauvegardes `.jvpresence`** acceptées à la restauration par le même convertisseur, avec les garanties d'EX-20 (Q5 a, EX-45, ticket 116).
10. **Clé d'envoi Android** (Q1 a) : le porteur télécharge depuis EAS le keystore de `com.jitavision.presence` (profil production), compare son empreinte SHA-256 au « certificat de la clé d'importation » de la Play Console, puis le pose dans l'environnement GitHub `release` (ticket 099). **ADR-009 reste inchangé** : les binaires sont construits sur GitHub Actions ; seule la clé vient d'EAS.
11. **Mise en production** (Q6 a) : piste interne (mise à jour réelle de l'appli installée depuis Play sur l'A55 du porteur), puis déploiement progressif à 10 %, puis 100 % (palier : `docs/PLAN.md` § 5). **Retour en arrière** : arrêt du déploiement dans la Console, puis une version **2.0.x** corrective ; une version publiée ne se retire pas des appareils.

## Options écartées

- Nouvelle appli `com.jitavision.kila` sans reprise (décision du 2026-11-26) : les utilisateurs de l'ancienne version perdraient leurs données ou devraient tout ressaisir.
- **Réinitialisation de la clé d'importation par Google** (Q1 b) : délai de Google, gardée seulement si le keystore EAS est introuvable.
- **Build EAS** (Q1 c) : contredit ADR-009 (compte et quotas d'un service extérieur).
- Ajouter le lieu et le nom de séance au schéma (Q2 b) : la maquette n'a pas cette place.
- Tout refuser à la moindre valeur hors règle (Q3 b) : un seul lieu collé depuis un tableur bloquerait la reprise.
- Garder la copie de secours 90 jours, ou jusqu'à Tout effacer (Q4 b, c) : la copie a été lue et reprise, elle garderait des données de mineurs supprimées ou corrigées entre-temps. L'exception de `presence-illisible.db` (point 5) est d'une autre nature : choix explicite de l'utilisateur, base qui ne peut pas être lue pour être triée.
- Recopier le SQL des migrations de l'ancienne version dans les tests : son dépôt n'est pas sous licence MIT.
- `VACUUM INTO` pour la copie de secours : il ouvre `presence.db` par SQLite, qui rejouerait un journal resté là dans l'original.

## Conséquences

- Les tickets 105b à 116 réalisent cette décision ; 108 à 113 et 116 sont en zone sensible (lecture d'un fichier extérieur, migration, effacement).
- ABS-08 est tenue **au niveau du jalon** pour la reprise : rien n'est publié avant la fusion du ticket 114 (politique et déclarations), et la PR du jalon vers `main` le vérifie (décision du porteur du 2026-12-04).
- **Aucun APK de test du paquet `com.jitavision.presence` sur l'A55 du porteur** : l'ancienne version y est installée depuis Play avec de vraies données (décision du porteur du 2026-12-04) ; seule la piste interne de Play la met à jour. Les essais de mise à jour se font sur l'émulateur (113).
- Les utilisateurs iPhone restent en 1.1.3 jusqu'au jalon 7 ; leurs sauvegardes `.jvpresence` se restaurent sur Android (EX-45).
- **Non vérifié** : atomicité du renommage par `File.move` d'expo-file-system 58 (110) ; dernier `versionCode` de Play (vérifié par le porteur dans la Console, pas par l'IA) ; présence du keystore dans EAS ; conservation du conteneur iOS (jalon 7).
