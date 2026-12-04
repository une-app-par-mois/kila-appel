# 113 — Mise à jour réelle sur l'émulateur : `presence` 1.1.3 puis Ki&La 2.0.0

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (chaîne de test qui installe et efface des applis ; données de test de la reprise) · Trivial : non

Dépend de : 106, 107a, 107b, 107c, 112 · Lot : J6-8 · Fichiers touchés : `scripts/e2e-upgrade.sh`, `scripts/e2e/presence-fictive.mjs` (écrit une base `presence` fictive et un fichier MMKV fictif dans un dossier temporaire), `scripts/e2e/presence-fictive.test.ts`, `.maestro/mise-a-jour.yaml`, `.maestro/mise-a-jour-interrompue.yaml`, cette fiche — 6 fichiers.

Exigences : EX-44 ; critère de sortie du jalon 6 (reprise vérifiée) ; réponse du porteur du 2026-12-04 **Q6 (a)** (piste interne avec une mise à jour réelle sur l'A55, avant le déploiement progressif).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 5, § 7).

## But et contexte

Les tests Jest prouvent la logique ; seule une vraie mise à jour Android prouve que le dossier de données est gardé, que `presence.db` est là au premier lancement et que la reprise passe sous expo-sqlite et expo-file-system réels.

## À lire

- `scripts/e2e.sh` (gardes, 107a), `.maestro/config.yaml`, `ETAT.md` (verrou de l'émulateur, taille 411x914)
- 110, 111, 111b, 112 ; en lecture seule, le dépôt `jitavision-presence-app` (build Android local)

## Ce qui change

- `e2e-upgrade.sh` (émulateur seulement ; refuse un appareil réel, sans option pour passer outre) :
  1. installe un APK `presence` 1.1.3 construit depuis son dépôt en **variante de débogage** (HEAD `33e19ac`, sans tag 1.1.3) ;
  2. dépose une base `presence` fictive et un `jvp.preferences` fictif par `run-as` dans le dossier de l'appli ;
  3. installe l'APK Ki&La 2.0.0 de test **par mise à jour** (`adb install -r`, jamais de désinstallation) ;
  4. lance `mise-a-jour.yaml` : message de reprise, membres, séances, statistiques, contacts, réglage de relance repris.
- `mise-a-jour-interrompue.yaml` : arrêt forcé pendant la reprise, relance, même résultat.
- Les deux APK doivent être signés par la **même** clé de débogage, sinon Android refuse la mise à jour : empreintes comparées par le script avant l'installation.

## Critères d'acceptation

- [ ] Les deux parcours passent sur l'émulateur ; résultat noté dans « Résultats » (empreintes des APK, durée de la reprise).
- [ ] Le fichier MMKV produit par la vraie 1.1.3 (réglages fictifs changés à l'écran de `presence`) est relu par le 108b : les 4 réglages repris.
- [ ] Relances de la 1.1.3 : présentes ou non après la mise à jour (noté), annulées après la reprise (111).
- [ ] Aucune donnée réelle sur l'émulateur.

## Tests attendus (test d'abord)

- `presence-fictive.test.ts` vu en échec d'abord (le jeu écrit est reconnu par le 108).
- Les deux parcours, sur l'émulateur.

## Hors périmètre

- La piste interne de Play sur l'A55 (porteur, après le 099 et la clé d'envoi). La campagne complète du jalon (103).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-8.
- Clé de débogage de l'APK `presence` construit localement (`android/app/debug.keystore` de son dépôt) et de l'APK de la CI de Ki&La : identiques ? À vérifier au plan ; sinon, les deux APK sont construits sur le poste avec la même clé de débogage.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Test de la mise à jour réelle depuis l'ancienne version, sur l'émulateur (113). »

## Actions du porteur hors du dépôt

- Après la fusion et le 099 : **piste de test interne** de Play sur l'A55 (Q6 a). Sur un téléphone de test, installer `presence` 1.1.3 depuis Play, saisir des **données fictives**, puis recevoir la 2.0.0 par la piste interne ; vérifier le message de reprise, les membres, les séances, les statistiques, la relance. Si l'A55 porte de vraies données de `presence`, faire d'abord une sauvegarde `.jvpresence` et la garder hors du téléphone.

## Résultats

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Vraie base 1.1.3** (108) : confirmer la conformité du schéma et la présence éventuelle de `sqlite_stat1` ; vérifier `foreign_keys` et les lignes orphelines (`foreign_key_check`), pour le refus `reference` du 109.
- **Vrai `jvp.preferences`** (108b) : varint de tête, booléens, doubles, sur Android ; le format iOS n'est pas vérifié.
- **Relances** (revue de sécurité du 106) : vérifier sur l'émulateur si les alarmes de la 1.1.3 survivent à la mise à jour du paquet.
- Rappel : aucun APK de test `com.jitavision.presence` sur l'A55 ; seule la piste interne de Play le met à jour.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **109** : format réel des horodatages (`cree_le`, `archive_le`, `traite_le`) d'une vraie 1.1.3 (ISO et format SQLite acceptés, lus en UTC) ; lignes orphelines (`reference`) ; une séance validée puis annulée garde-t-elle ses Absent ou Retard (refus `rule`, décision du porteur) ?
- **110b** : chemins réels (`defaultDatabaseDirectory`, `Paths.document/mmkv/jvp.preferences`).
- **107a** : la garde ne couvre que `e2e.sh` ; un `maestro test .maestro` lancé directement sur un téléphone ferait `clearState` sur `presence`. Ne jamais le lancer ainsi.

## Reports du lot J6-5 (intégration du 2026-12-04)

- **110a** : vérifier sur une vraie 1.1.3 si `jvp.preferences` existe quand les réglages n'ont jamais été changés (absent : défauts sans `unreadable`) ; rejeu d'un `-journal` ou `-wal` par expo-sqlite ; vrai `File.move` et `File.digest`.
- **116** : une vraie `.jvpresence` faite par la 1.1.3 ; tables des versions 4 à 7 de l'ancienne version (4 tables exigées : `membre`, `groupe`, `seance`, `presence`).
- **101** : la garde de `store-android.sh` n'a jamais tourné sur un appareil réel, et ne doit pas.

## Reports du lot J6-5b (intégration du 2026-12-04)

- Sur une vraie 1.1.3 et sur l'appareil : chemin MMKV (`files/mmkv/jvp.preferences` ; un code `LEGACY_SETTINGS_ABSENT` au journal signale un chemin faux), `File.digest` réel, `File.move` sans écrasement, texte réel d'un disque plein (Android et iOS).
