# Checklist de release

Version Android publiée sur Google Play, en mise à jour de la fiche existante de `com.jitavision.presence` (ADR-010). Rien ne part en production tant qu'une case des sections 1 à 8 reste vide ; les cases marquées « jalon 7 » ou « après la production » ne bloquent pas.

- Sections 1 à 6 : cochées dans la PR de version vers `main`, avant sa fusion.
- Sections 7 à 9 : cochées après la fusion, dans la description de la même PR (elle reste modifiable).
- Aucune donnée personnelle n'est écrite dans le dépôt : coordonnées, déclarations et chiffres de la Console restent dans la Console.

## 1. Code

- [ ] Tous les tests passent en CI sur le dernier commit de la PR.
- [ ] Les critères de réussite de `docs/CADRAGE.md` sont atteints, sauf « un encadrant non technique installe l'appli… » (après la production, Q11 b, section 9) et iOS (jalon 7, section 10).
- [ ] J'ai relu chaque diff depuis la dernière version.
- [ ] Aucune donnée réelle dans le code, les tests, les captures ou les textes de la fiche.
- [ ] Aucun défaut bloquant ou majeur ouvert (`docs/PLAN.md` § 5).

## 2. Sécurité

- [ ] Workflow `security.yml` au vert (Semgrep, gitleaks, dépendances).
- [ ] CodeQL sans alerte ouverte de gravité élevée ou critique.
- [ ] Audit IA en posture d'attaquant fait dans une session séparée (ou un sous-agent qui n'a pas écrit le code), avec le prompt de `AUDIT.md`.
- [ ] Les zones sensibles du cadrage ont été relues par le porteur.
- [ ] `AUDIT.md` à jour : problèmes, corrections, limites.
- [ ] Chaque permission demandée est justifiée dans le README.
- [ ] Registres des licences à jour dans la CI (`node scripts/licences.js --check` et `node scripts/licences-natives.js --check`, workflow `builds.yml`, CONFORMITE § 7 et § 8).

## 3. 100 % local

- [ ] Recherche dans le code de toute URL, `fetch`, `http`, CDN, police distante : aucune n'est nécessaire au fonctionnement.
- [ ] Permission INTERNET absente du binaire : vérifiée par l'audit SEC-02 (section 7) ; le parcours sur l'A55 en mode avion se fait sur la piste interne (section 8).

## 4. Documentation

- [ ] README : installation par Google Play, vérification SHA-256 et attestation, utilisation, données et vie privée.
- [ ] `PROMPTS.md` complété, bilan chiffré compris ; `ETAT.md` à jour.
- [ ] Idées écartées notées dans `docs/IDEES.md`.
- [ ] `design/` : charte et maquettes à jour.
- [ ] Version mise à jour dans `app.json` (seule source de la version).
- [ ] `CHANGELOG.md` : toutes les entrées de « Non publié » déplacées telles quelles dans la section de la version (2.0.0 pour la première), « Non publié » laissé vide en tête, puis la date posée.

## 5. Prérequis de la version

À vérifier une fois avant le premier tag, puis à chaque version si quelque chose a changé.

- [ ] Ticket 114 fusionné (textes légaux de la version, ABS-08 tenue au niveau du jalon).
- [ ] Tickets 111b, 111e et 111i fusionnés (reprise sans blocage, Tout effacer complet) : aucune construction ne part sur la piste interne avant.
- [ ] `config/upload-cert-sha256.txt` rempli : plus de marqueur `A_REMPLIR` (099b).
- [ ] Clé d'envoi en place dans EAS (`eas credentials`).
- [ ] Environnement GitHub `release` : relecteur obligatoire, limité aux tags `v*`, ses 4 secrets d'environnement présents.
- [ ] Ruleset des tags `v*` actif ; `main` protégée contre le force-push.

## 6. Fiche Google Play, préparée avant le tag

Dans la Play Console, sur la fiche existante de `com.jitavision.presence` : aucune nouvelle appli créée. Intitulés à vérifier dans la Console. Les textes validés de la fiche sont publiés dès leur envoi en revue, quelle que soit la piste : ici, tout est préparé et enregistré **sans envoi** ; l'envoi se fait en section 8.

- [ ] « Publication gérée » activée avant d'enregistrer la moindre modification : rien ne part en revue sans un envoi volontaire, pas même avec la piste interne (comportement à vérifier dans la Console).
- [ ] Textes de `store/android/fr-FR/` (titre, descriptions courte et complète, notes de version) validés par le porteur, recopiés dans la fiche et enregistrés sans envoi.
- [ ] Icône 512, visuel 1024x500 et captures téléphone et tablette de `store/android/` enregistrés sans envoi (données fictives seulement).
- [ ] URL de la politique de confidentialité : `https://kila.jitavision.com/privacy-policy/` (https, chez OVH).
- [ ] Sécurité des données : « aucune donnée collectée », « aucune donnée partagée ».
- [ ] Public cible : 16 ans et plus (tranches 16-17 et 18+, `docs/CONFORMITE.md` § 3) ; vérifié dans la Console que la tranche 16-17 ne déclenche pas la politique Familles ; sinon, arrêt et question au porteur.
- [ ] Classification du contenu : questionnaire rempli à nouveau si la Console le demande, réponses à jour.
- [ ] Contenu de l'application : aucune déclaration en attente (santé, finance, gouvernement, actualités…).
- [ ] Accès à l'application : « toutes les fonctionnalités sont disponibles sans accès spécial » ; aucune note nécessaire, l'appli s'utilise sans compte.
- [ ] Jeu de données fictif pour la revue des stores (`docs/CONFORMITE.md` § 8) : sans compte, le relecteur de Play crée ses propres données ; les captures n'ont que des données fictives (Q10 a). Les notes de revue servent au relecteur d'Apple (section 10).
- [ ] Publicité : « Non, l'appli ne contient pas de publicité ».
- [ ] Index des SDK de Play : aucun avertissement de la Console sur les SDK, ou la réponse prévue est envoyée : aucune donnée collectée, aucun composant actif (Firebase Messaging inactif, SEC-02, `docs/CONFORMITE.md` § 3).
- [ ] DSA : Jita Vision déclarée commerçant dans la Console, avec ses coordonnées, avant le 1er février 2027 et avant l'envoi en production ; rien n'est écrit dans le dépôt.

## 7. Tag et binaire

- [ ] Tag `vX.Y.Z` poussé sur un commit de `main` : le workflow `release.yml` contrôle, construit l'AAB, calcule les SHA-256, atteste la provenance et prépare la release en brouillon.
- [ ] Approbation de l'environnement `release` : le SHA affiché est celui de `main` à cet instant (`docs/SECURITE.md` § 5).
- [ ] Un échec se corrige par un nouveau tag (`v2.0.1`, `v2.0.2`…), jamais en déplaçant un tag.
- [ ] Une seule release en brouillon pour le tag : un brouillon en double (relance de la tâche `publish`) est supprimé à la main.
- [ ] Le brouillon contient exactement `kila-<version>.aab` et `SHA256SUMS.txt`, aucun APK.
- [ ] AAB téléchargé : `sha256sum -c SHA256SUMS.txt --ignore-missing` OK, et l'empreinte est identique à celle du journal du workflow.
- [ ] Attestation : `gh attestation verify kila-*.aab --owner une-app-par-mois` reconnue.
- [ ] Audit SEC-02 de l'AAB conforme dans le journal du workflow (permission INTERNET absente).
- [ ] `versionCode` (X×10000 + Y×100 + Z : 20000 pour la 2.0.0) supérieur au dernier envoyé sur Play (Console, Explorateur d'app bundles).
- [ ] Niveau d'API cible de l'AAB (`targetSdkVersion`) au moins égal à celui que Play exige pour une mise à jour à la date de l'envoi (intitulés à vérifier dans la Console).
- [ ] Signataire de l'AAB : son empreinte SHA-256 est égale à celle de la clé d'envoi téléchargée depuis EAS et au « Certificat de la clé d'importation » de la Console (Intégrité de l'appli).

## 8. Lancement

- [ ] AAB déposé à la main sur la piste de test interne.
- [ ] L'A55 du porteur reçoit la mise à jour **par Play**, jamais par un APK de test.
- [ ] Parcours sur l'A55 en mode avion, avec la version reçue de la piste interne : appel, historique, export, sauvegarde ; **aucun Tout effacer ni aucune restauration sur l'A55** (il porte les vraies données du club). Résultat noté dans `AUDIT.md`, sans aucun nom (ABS-04).
- [ ] Au moins une semaine de vrais appels sur la piste interne ; chaque défaut devient un ticket ; aucun défaut bloquant ou majeur ouvert à la fin (`docs/PLAN.md` § 5).
- [ ] Juste avant l'envoi en production : `site/privacy-policy/` et `site/terms-of-use/` téléversés chez OVH, et les quatre pages vérifiées en ligne (`privacy-policy`, `terms-of-use`, `legal-notice`, `family-notice`).
- [ ] Publication gérée : textes, captures et version de production envoyés ensemble en revue, puis publiés ensemble après l'acceptation.
- [ ] Production en déploiement progressif à **10 %**.
- [ ] Passage à **100 %** après **7 jours à 10 %** sans signalement d'utilisateur (`docs/PLAN.md` § 5). Android Vitals est regardé, mais n'est pas une condition : avec peu d'utilisateurs, il n'affiche rien.
- [ ] En cas de doute : arrêt du déploiement dans la Console, puis une version `2.0.x` corrective par un nouveau tag (une version publiée ne se retire pas des appareils, ADR-010).
- [ ] Release GitHub publiée après le passage à 100 %.

## 9. Après la production

- [ ] Ligne de l'app ajoutée au tableau du README de l'organisation.
- [ ] Après la production (Q11 b) : un encadrant non technique installe l'appli depuis Google Play et fait son premier appel seul.

## 10. Jalon 7 (iOS)

Ces cases ne bloquent pas la version Android.

- [ ] Jalon 7 : App Store, « App Privacy » remplie (aucune donnée collectée) et questionnaire d'âge.
- [ ] Jalon 7 : Jita Vision déclarée commerçant (DSA) sur l'App Store, dans App Store Connect.
- [ ] Jalon 7 : audit des habilitations et de l'absence de chiffrement sur le binaire iOS.
- [ ] Jalon 7 : cycle sauvegarde, effacement, restauration vérifié sur le simulateur iOS.
- [ ] Jalon 7 : notes de `store/android/fr-FR/review-notes.txt` reprises pour le relecteur d'Apple (informations pour la revue, App Store Connect).
- [ ] Jalon 7 : démo vidéo prête (données fictives, mention « Montage et voix générés par IA »).
