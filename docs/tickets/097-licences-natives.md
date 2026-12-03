# 097 — Licences des bibliothèques natives dans l'écran Licences (EX-42 complet)

Statut : à faire · Jalon : 6 · Zone sensible : **oui, légère** (licences, conformité ; modification de `builds.yml`, accord du porteur du 2026-12-03) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `scripts/licences-natives.js`, `scripts/licences-natives.test.js` (ou test Jest), `src/config/licences-natives.json` (généré), `src/app/licences/index.tsx`, `src/app/licences/[index].tsx`, `src/config/libelles/commun.ts`, `.github/workflows/builds.yml`, cette fiche — 8 fichiers (`docs/CONFORMITE.md` § 8 par « À reporter »).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q9 (a).

## Contexte

L'écran Licences (006e) affiche le registre du bundle JavaScript, des modules natifs liés et des polices. Le CONFORMITE (§ 7, § 8) demande d'y ajouter les bibliothèques natives Gradle (AndroidX, Kotlin, Firebase inactif, Play services…) « avant la première soumission ». EX-42 demande aussi la mention obligatoire : les fichiers NOTICE des paquets Apache-2.0 qui en ont un.

## À lire

- `docs/CONFORMITE.md` — § 7, § 8 (inventaires des tickets 026, 038, 087)
- `scripts/licences.js`, `src/config/licences.json`, `src/app/licences/`
- `.github/workflows/builds.yml` (étape « Registre des licences à jour », Gradle déjà lancé)

## Ce qui change

- `licences-natives.js` (sans dépendance, commandes sans shell) : lit `gradlew :app:dependencies --configuration releaseRuntimeClasspath`, la licence de chaque POM du cache Gradle, et les fichiers NOTICE présents ; écrit `licences-natives.json` ; `--check` échoue si le fichier n'est plus à jour ; échoue sur une licence hors liste du § 7, sauf les 8 bibliothèques nommées sous Android SDK License.
- Écran Licences : deux sections, « Appli » (registre existant) et « Bibliothèques Android » ; le détail affiche le texte de la licence et la NOTICE s'il y en a une.
- `builds.yml` : étape `node scripts/licences-natives.js --check` après la construction Android.

## Critères d'acceptation

- [ ] Chaque bibliothèque de `releaseRuntimeClasspath` figure dans l'écran avec sa version et sa licence (EX-42).
- [ ] Une bibliothèque sous Android SDK License non nommée au § 7 fait échouer le script (CONFORMITE § 7).
- [ ] Les NOTICE trouvées sont affichées ; la liste des paquets Apache-2.0 sans NOTICE est notée dans « Résultats ».
- [ ] `--check` lancé par `builds.yml`, sans secret, sans réseau autre que celui de Gradle sur la CI.

## Tests attendus

- Test du script sur un arbre Gradle et des POM fictifs, vu en échec d'abord : licence refusée, licence inconnue, bibliothèque Android SDK License non nommée, NOTICE lue.
- Jest de l'écran : deux sections ; le détail d'une bibliothèque native montre sa licence.
- Sur le poste : script lancé sur le projet natif réel (prebuild), résultat comparé à l'inventaire du CONFORMITE.

## Hors périmètre

- iOS (CocoaPods) : jalon 7. Toute nouvelle dépendance.

## Questions prévues

- Une licence hors liste trouvée : ticket en attente, décision du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Licences : bibliothèques Android du binaire, avec leurs mentions obligatoires (097). »
- CONFORMITE : § 8, action « Inventorier les licences des bibliothèques natives » faite (Android) ; inventaire complet.
- Architecture : `scripts/licences-natives.js`, `src/config/licences-natives.json`.

## Actions du porteur hors du dépôt

- Aucune, sauf décision sur une licence hors liste.

## Résultats
