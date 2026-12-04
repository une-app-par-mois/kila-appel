# 107a — Tests de bout en bout (1/3) : `e2e.sh` au nouveau paquet, jamais sur une appli installée depuis un store ; 7 parcours

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (le script désinstalle l'appli : risque d'effacer de vraies données de `presence`) · Trivial : non

Dépend de : 106 · Lot : J6-4 · Fichiers touchés : `scripts/e2e.sh`, `.maestro/alerte-traitee.yaml`, `.maestro/appel-20-membres.yaml`, `.maestro/brouillon-fermeture-forcee.yaml`, `.maestro/export-csv.yaml`, `.maestro/import-csv.yaml`, `.maestro/rapport-pdf.yaml`, `.maestro/relance-reglage.yaml`, cette fiche — 9 fichiers.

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

- [ ] Sur l'émulateur, avec une installation de test (adb) : le script installe et joue les parcours comme avant.
- [ ] Sur l'émulateur, avec le paquet installé en simulant un installateur store (`adb install -i com.android.vending`) : arrêt avant toute désinstallation, appli et données intactes.
- [ ] `git grep -n "com.jitavision.kila" -- scripts/e2e.sh .maestro/` ne trouve plus que les fichiers des 107b et 107c.

## Tests attendus (test d'abord)

- Essai de la garde vu en échec d'abord (script actuel : désinstalle), puis vert, sur l'émulateur, avec un APK de test et des données fictives.
- Les 7 parcours joués sur l'émulateur à 411x914 avec l'APK construit après le 106 (verrou de l'émulateur de `ETAT.md`).

## Hors périmètre

- Les 6 autres parcours (107b) et les sous-parcours (107c). Parcours de mise à jour (113).

## Questions prévues

- Plan de zone sensible (la garde) à valider à la séance de lancement du lot J6-4.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Tests de bout en bout : nouveau paquet, refus de désinstaller une appli installée depuis un store (107a). »

## Actions du porteur hors du dépôt

- Aucune. Rappel : ne jamais lancer `e2e.sh --appareil-reel` sur un téléphone qui porte de vraies données de `presence`.

## Résultats

## Reports du lot J6-3 (intégration du 2026-12-04)

- **Ordre** (porteur, 2026-12-04) : le 107a passe en premier au lot J6-4, avant les 107b et 107c. Aucune campagne `e2e.sh` ni Maestro avant la fusion du 107c ; pas de garde ajoutée entre-temps.
- **État actuel** (revue du 106) : `scripts/e2e.sh` l. 12 et les 20 fichiers `.maestro/*.yaml` visent encore `com.jitavision.kila`, alors que l'APK construit porte `com.jitavision.presence` (signé avec la clé de débogage).
- **Artefact de la CI** : son renommage est fait au 106b, pas ici.
