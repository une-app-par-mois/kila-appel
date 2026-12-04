# 108b — Lecteur MMKV maison : 4 réglages de `presence`

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (fichier extérieur lu ; ABS-07 : aucune dépendance) · Trivial : non

Dépend de : 105 · Lot : J6-3 · Fichiers touchés : `src/data/legacy/mmkvRead.ts`, `src/data/legacy/mmkvRead.test.ts`, `src/data/legacy/presenceSettings.ts`, `src/data/legacy/presenceSettings.test.ts`, cette fiche — 5 fichiers.

Exigences : EX-44 (réglages repris, réponse du porteur Q2 (a) du 2026-12-04) ; EX-25, EX-24, EX-28 (valeurs admises) ; ABS-07 (aucune dépendance ajoutée).

Créé le 2026-12-04 (découpage de la migration de `presence`). Q2 (a) : les 4 réglages sont repris par un **lecteur MMKV maison**, sans dépendance.

## But et contexte

`presence` garde ses réglages dans MMKV (`react-native-mmkv` 4.3.2, instance `jvp.preferences`, fichier `<filesDir>/mmkv/jvp.preferences` et son `.crc`, sans chiffrement). Kila les garde dans la table `settings`. Sans reprise, la relance (activée par défaut dans `presence`, désactivée par défaut dans kila, EX-28) disparaît sans que l'utilisateur le sache.

Réglages repris (clé MMKV → clé kila) :

| MMKV | Type | `settings` | Défaut de `presence` |
| --- | --- | --- | --- |
| `fonctionnement.seuilAssiduite` | nombre | `alert_threshold` | 3 |
| `donnees.conservationSaisons` | nombre | `retention_seasons` | 3 |
| `fonctionnement.relanceActive` | booléen | `reminder_enabled` | **vrai** |
| `fonctionnement.delaiRelanceMinutes` | nombre | `reminder_delay_min` | 30 |

Les autres clés (`sauvegarde.derniere`, `sauvegarde.inviteVue`, `fichiers.dossier`) ne sont **pas** reprises : l'utilisateur doit refaire une sauvegarde au format de kila.

## À lire

- `src/data/settingsRepo.ts` (`SETTING_KEYS`, valeurs admises) ; `docs/PRD.md` EX-24, EX-25, EX-28
- En lecture seule : `src/data/preferences.ts` et `src/config/constants.ts` du dépôt `jitavision-presence-app` (défauts)
- Format du fichier MMKV (documentation publique du projet MMKV de Tencent) : taille utile sur 4 octets en tête, puis paires clé et valeur encodées en varint et longueurs ; le fichier s'écrit en ajout, **la dernière valeur d'une clé l'emporte**

## Ce qui change

- `mmkvRead.ts` : fonction pure `readMmkv(bytes: Uint8Array): Map<string, Uint8Array> | null` : lit la taille utile, puis les paires ; dernière valeur gagnante ; `null` à la moindre incohérence (taille au-delà du fichier, varint trop long, longueur qui dépasse) ; plafond de taille (le fichier de `presence` fait quelques kilo-octets). Décodage d'un nombre (double sur 8 octets) et d'un booléen.
- `presenceSettings.ts` : `presenceSettings(map | null)` → les 4 valeurs kila. Clé absente : défaut de `presence` (ce que l'utilisateur voyait). Fichier illisible (`null`) : défauts de `presence` aussi. Valeur hors des bornes de kila : défaut de kila pour ce réglage, comptée comme correction (Q3 a). Aucune valeur dans un journal.

## Critères d'acceptation

- [ ] Fichier MMKV fictif à 4 réglages → les 4 valeurs ; même clé écrite deux fois → la dernière.
- [ ] Clé absente → défaut de `presence` (relance **activée**).
- [ ] Fichier tronqué, taille incohérente, octets aléatoires → `null`, puis défauts de `presence`, jamais d'exception.
- [ ] Seuil, conservation ou délai hors des bornes de kila → défaut de kila, une correction comptée.
- [ ] Aucune dépendance ajoutée (`package.json` inchangé).

## Tests attendus (test d'abord)

- `mmkvRead.test.ts`, `presenceSettings.test.ts` vus en échec d'abord. Fichiers MMKV **fictifs** écrits par un petit encodeur dans le test, au format documenté.
- **Fidélité au vrai format** : au 113, un fichier `jvp.preferences` produit par l'APK `presence` 1.1.3 sur l'émulateur, avec des réglages fictifs, est relu par ce module (le résultat est noté dans la fiche du 113 ; un écart rouvre ce ticket).

## Hors périmètre

- Lecture du fichier sur l'appareil et écriture dans `settings` (110). Effacement du fichier MMKV (111b).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-3.
- Si le format réel diffère du format documenté au point de ne pas être relu de façon sûre : défauts de `presence` pour les 4 réglages et mention dans les notes de version (Q2 (a), « ou à défaut »), posé au porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Reprise des réglages de l'ancienne version : seuil d'alerte, conservation, relance et son délai (108b). »
- Architecture : `src/data/legacy/mmkvRead.ts`, `presenceSettings.ts`.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats
