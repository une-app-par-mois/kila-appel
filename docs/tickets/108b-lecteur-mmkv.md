# 108b — Lecteur MMKV maison : 4 réglages de `presence`

Statut : fusionné dans le groupe (PR #259) · Jalon : 6 · Zone sensible : **oui** (fichier extérieur lu ; ABS-07 : aucune dépendance) · Trivial : non

Dépend de : 105 · Lot : J6-3 · Fichiers touchés : `src/data/legacy/mmkvRead.ts`, `src/data/legacy/mmkvRead.test.ts`, `src/data/legacy/presenceSettings.ts`, `src/data/legacy/presenceSettings.test.ts`, cette fiche — 5 fichiers.

Exigences : EX-44 (réglages repris, réponse du porteur Q2 (a) du 2026-12-04) ; EX-25, EX-24, EX-28 (valeurs admises) ; ABS-07 (aucune dépendance ajoutée).

Créé le 2026-12-04 (découpage de la migration de `presence`). Q2 (a) : les 4 réglages sont repris par un **lecteur MMKV maison**, sans dépendance.

## But et contexte

`presence` garde ses réglages dans MMKV (`react-native-mmkv` 4.3.2 (cœur MMKV 2.4.1 sur Android, 2.4.0 sur iOS), instance `jvp.preferences`, fichier `<filesDir>/mmkv/jvp.preferences` et son `.crc`, sans chiffrement). Kila les garde dans la table `settings`. Sans reprise, la relance (activée par défaut dans `presence`, désactivée par défaut dans kila, EX-28) disparaît sans que l'utilisateur le sache.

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
| CRC du fichier MMKV (`.crc`) vérifié ? | (a) non, seule la taille utile de l'en-tête compte ; (b) vérifier le CRC32 | (a) | Plan validé par le porteur le 2026-12-04 ; toute incohérence de taille ou de longueur donne déjà `null` ; le format réel est vérifié au 113 | à relire |
| Clé « ASCII » : quels octets ? | (a) ASCII imprimable 0x20 à 0x7E ; (b) tout octet < 0x80 | (a) | Les clés de l'ancienne version sont imprimables ; un caractère de contrôle dans une clé ne peut venir que d'un fichier abîmé, la paire est ignorée comme une clé non ASCII | à relire |
| Varint de tête quand la taille utile vaut 0 | (a) table vide sans lire de varint ; (b) exiger le varint | (a) | Un fichier MMKV neuf ou vidé a une taille utile 0 sans aucun octet utile | à relire |
| Booléen autre que 0 ou 1 (MMKV lit « octet ≠ 0 ») | (a) `decodeBool` strict : mal formé ; (b) suivre MMKV | (a) | Un autre octet ne vient que d'un fichier abîmé. Effet : relance **vraie** (défaut de l'ancienne version), avec une correction comptée ; le résultat visible est le même que MMKV, mais signalé | à relire |
| Clés lues par le lecteur (revue de sécurité) | (a) `readMmkv(bytes, keys)` ne garde que les clés demandées ; (b) tout rendre | (a) | `fichiers.dossier` peut porter un nom : il ne sort jamais du lecteur ; toutes les paires restent contrôlées | à relire |
| Seuil ou délai non entier (2,5) ou NaN | (a) hors bornes : défaut de Ki&La, une correction ; (b) arrondi | (a) | `isValidSetting(clé, String(n))` est la seule source des bornes ; aucune valeur inventée | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Reprise des réglages de l'ancienne version : seuil d'alerte, conservation, relance et son délai (108b). »
- Pour le 110 : seul le résultat de `presenceSettings` transite ; le lecteur est appelé avec `PRESENCE_SETTING_KEYS`, et la `Map` du lecteur n'est ni gardée, ni journalisée, ni écrite.
- Architecture : `src/data/legacy/mmkvRead.ts` (lecteur MMKV maison, fonction pure, limitée aux clés demandées, `null` à la moindre incohérence, plafond 1 Mio), `src/data/legacy/presenceSettings.ts` (4 réglages repris, bornes de `isValidSetting`) ; encodeur fictif `src/__fixtures__/mmkvFiles.ts`, réutilisé au 113.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

- 2026-12-04, branche `ticket/108b-lecteur-mmkv` : 6 fichiers (les 4 prévus, l'encodeur fictif `src/__fixtures__/mmkvFiles.ts` et cette fiche). `package.json` inchangé (ABS-07).
- Tests vus en échec (modules absents), puis 36 tests verts : `mmkvRead.test.ts` (paires, deux variantes du varint de tête, table vide, clé en double, valeur vide, clé non ASCII, clé vide, fichiers tronqués, taille au-delà du fichier, longueur qui dépasse, varint de plus de 5 octets, plafond de 1 Mio, 2000 tirages d'octets aléatoires à graine fixe sans exception) et `presenceSettings.test.ts` (4 réglages, défauts de l'ancienne version, fichier illisible, conservation 5 et 10 ramenée à 3, bornes, valeurs mal formées, cumul des corrections). Chaque test vérifie qu'aucun `console.*` n'est appelé.
- Non vérifié : fidélité au vrai fichier `jvp.preferences` de la 1.1.3 (ticket 113) ; en particulier l'encodage réel du varint de tête et des booléens par `react-native-mmkv` 4.3.2 (cœur MMKV 2.4.1 sur Android, 2.4.0 sur iOS).
- Corrections de la revue de sécurité : varint de longueur sur plusieurs octets (128, 200, 16 384), varint de tête qui dépasse la taille utile, clés avec un caractère de contrôle, filtre des clés demandées. Chaque nouveau test a été vu en échec, par mutation (`byte < 0x80` → `<= 0x80`, `pos >= end` → `> end`, `ASCII_FIRST = 0x00`) ou faute du filtre.
