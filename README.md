# Ki&La (appel)

> Le relevé de présence en moins de 30 secondes, pour tout encadrant d'un groupe (club de sport d'abord), 100 % hors ligne.

**App n°1 de la série [« Une app par mois »](https://github.com/une-app-par-mois)** · 100 % locale · Auditée · Licence MIT

![Accueil de Ki&La sur un téléphone (données fictives)](store/android/captures/telephone-1-accueil.png)

## À quoi ça sert

L'encadrant arrive en salle, ouvre l'appli et fait l'appel debout, d'une main, dans le bruit. Fini la feuille papier ou le tableur qu'on ne remplit pas : Ki&La garde l'historique des séances, signale les membres qui décrochent et donne le taux de présence de chacun.

## 100 % locale

- Aucun serveur, aucun compte, aucune publicité, aucune télémétrie.
- Vos données restent sur votre appareil, dans une base rangée dans l'espace privé de l'appli.
- L'appli n'émet aucune requête réseau : permission INTERNET absente du binaire, vérifiée à chaque build par `scripts/audit-apk.js`.

## Installer

Ki&La s'installe depuis Google Play : [fiche de l'appli](https://play.google.com/store/apps/details?id=com.jitavision.presence).

- **Vous avez déjà `presence`** (version 1.1.3) : Ki&La arrive comme une mise à jour de cette appli. Au premier lancement, elle reprend les données qui sont sur le téléphone. Une fois la reprise faite, faites une sauvegarde dans Ki&La (Paramètres, « Sauvegarde et restauration »).
- **iPhone et iPad** : Ki&La n'est publiée que sur Android pour l'instant. La version 1.1.3 de `presence` reste en place sur l'App Store jusqu'à la version iPhone de Ki&La ; ses sauvegardes se restaurent dans Ki&La sur Android.

### Vérifier le binaire de la release

Chaque release GitHub contient l'AAB signé envoyé à Google Play, `SHA256SUMS.txt` et une attestation de provenance. Un AAB ne s'installe pas sur un téléphone : il sert à vérifier que le binaire publié est bien celui construit par la CI à partir de ce dépôt.

1. Téléchargez `kila-<version>.aab` et `SHA256SUMS.txt` depuis la page [Releases](../../releases/latest), dans le même dossier.
2. Dans ce dossier, vérifiez l'empreinte, puis l'attestation :

```bash
sha256sum -c SHA256SUMS.txt --ignore-missing
gh attestation verify kila-*.aab --owner une-app-par-mois
```

L'empreinte calculée doit être identique à celle de `SHA256SUMS.txt`, et l'attestation doit être reconnue.

## Utiliser

1. Suivez les étapes de « Bienvenue » sur l'accueil (« Créer la saison », « Créer un groupe », « Ajouter les membres », « Déclarer les créneaux »), ou passez par Paramètres (Saisons, Groupes, Membres, Créneaux). Une liste de membres peut aussi être importée depuis un fichier CSV.
2. À l'heure de la séance, touchez « Faire l'appel » sur l'accueil : tout le monde est à Présent au départ.
3. Touchez les absents, les retards et les excusés, puis « Enregistrer l'appel ». Un appel interrompu est gardé en brouillon, même si l'appli est fermée.
4. Suivez l'assiduité : alertes sur l'accueil, appels passés dans l'onglet Historique, onglet Stats (taux de présence, export CSV, rapport PDF).
5. Faites régulièrement une sauvegarde (Paramètres, « Sauvegarde et restauration ») et rangez-la en lieu sûr.

## Vos données

Tout est enregistré sur l'appareil, dans l'espace privé de l'appli ; l'éditeur ne reçoit rien. Le détail est dans la [politique de confidentialité](https://kila.jitavision.com/privacy-policy/).

| Donnée | Où | Combien de temps | Comment l'effacer |
| --- | --- | --- | --- |
| Membres : nom et prénom, date de naissance (facultative) ; contacts d'urgence : nom et numéro | Base de l'appli | Jusqu'à leur suppression, ou la purge des saisons où ils ne figurent plus | « Supprimer définitivement » le membre ; purge ; Tout effacer |
| Présences : un statut par membre et par séance | Base de l'appli | Durée de conservation réglable, 1 à 3 saisons (3 par défaut) ; la saison active n'est jamais purgée | Supprimer le membre ; purge ; Tout effacer |
| Commentaire de séance (jamais sur un membre) | Base de l'appli | Comme les présences | Purge ; Tout effacer |
| Alertes traitées : le membre, la longueur de sa série d'absences, la date du traitement | Base de l'appli | Jusqu'à la suppression du membre, purge comprise | Supprimer le membre ; purge ; Tout effacer |
| Organisation : saisons, groupes, créneaux, séances, lieu et nom du créneau ; réglages | Base de l'appli | Jusqu'à leur suppression, ou avec la saison purgée | Les supprimer ; purge ; Tout effacer |
| Brouillon de l'appel en cours : statuts et commentaire de séance | Base de l'appli | Jusqu'à l'enregistrement de l'appel | Abandonner l'appel ; Tout effacer |
| Copies temporaires, en clair : sauvegarde, export CSV, rapport PDF, fichier choisi pour une restauration ou un import, copie de l'ancienne base pour « Reprendre les anciennes données » | Cache privé de l'appli | Jusqu'au prochain démarrage de l'appli | Effacées au démarrage et par Tout effacer |
| Relances programmées : noms des groupes, heure de début, identifiant du créneau et date, jamais un nom de membre | Espace privé de l'appli (copie gardée par le système) | Tant que la relance est programmée | Tout effacer ; restauration |
| Ancienne base de `presence` 1.1.x (`presence.db`) | Dossier de l'appli | Jusqu'à la reprise vérifiée, ou, si la reprise a été laissée de côté (Ki&La avait déjà des données), jusqu'à « Reprendre les anciennes données » (après une reprise réussie, elle devient la copie de secours et suit sa règle ; si ce changement échoue, elle reste en place jusqu'à un nouvel essai ou Tout effacer) ou Tout effacer | Effacée automatiquement ; Tout effacer |
| Copie de secours (`presence-secours.db`) : copie exacte de l'ancienne base (y compris le lieu et le nom des séances) | Dossier de l'appli | Jusqu'au premier de ces événements : première sauvegarde réussie dans Ki&La ; une suppression (membre, groupe, créneau, contact d'urgence, saison, séance, présence, retrait d'un membre d'un groupe, purge) ; une modification d'un membre ou d'un contact d'urgence (nom, prénom, date de naissance, téléphone) ou d'une présence ; une restauration, sauf dans les cas où elle est mise de côté (ligne de l'ancienne base mise de côté) ; Tout effacer. Dans un cas rare où la copie et l'ancienne base ne concordent pas après une interruption, la copie est gardée jusqu'à Tout effacer | Effacée automatiquement ; Tout effacer |
| Réglages de l'ancienne version (`jvp.preferences`) | Dossier de l'appli | Comme la copie de secours, ou tant qu'une ancienne base non reprise existe | Effacés automatiquement ; Tout effacer |
| Ancienne base mise de côté (`presence-illisible.db`) : après « Commencer sans les anciennes données » ou une restauration à la place de la reprise ; c'est la copie de secours qui est mise de côté quand la base de Ki&La est abîmée et que vous choisissez « Repartir de zéro » ou restaurez une sauvegarde, et après une restauration depuis « Reprise impossible » si l'ancienne base a déjà disparu (si une ancienne base est déjà mise de côté, la copie, doublon, est effacée) | Dossier de l'appli | Jusqu'à Tout effacer ; après une reprise réussie depuis « Reprendre les anciennes données », elle devient la copie de secours et suit sa règle ; si ce changement échoue, elle reste en place jusqu'à un nouvel essai ou Tout effacer | Tout effacer ; effacée automatiquement après sa reprise |
| Fichiers exportés, en clair : sauvegarde, export CSV, rapport PDF | Là où vous les avez enregistrés ou partagés | Sous votre garde | Vous les effacez vous-même ; Tout effacer ne les touche pas |

Désinstaller l'appli ou effacer ses données dans les réglages du téléphone supprime définitivement tout ce qui est dans l'appli. La sauvegarde d'Android vers le compte Google est désactivée. En revanche, si vous passez à un nouveau téléphone avec l’outil de transfert d’Android (câble ou Wi-Fi), il peut copier les données de l’application, en clair, vers ce téléphone.

Pages légales en ligne : [politique de confidentialité](https://kila.jitavision.com/privacy-policy/), [conditions d'utilisation](https://kila.jitavision.com/terms-of-use/), [mentions légales](https://kila.jitavision.com/legal-notice/), [modèle d'information des familles](https://kila.jitavision.com/family-notice/). Les mêmes textes se lisent hors ligne dans l'appli (Paramètres, « À propos »).

## Permissions demandées

| Permission | Pourquoi |
| --- | --- |
| `com.jitavision.presence.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | Ajoutée par AndroidX, de niveau signature : seule l'appli l'utilise, pour ses récepteurs internes. Aucune boîte de dialogue, aucun accès à vos données. |
| `android.permission.POST_NOTIFICATIONS` | Afficher la relance avant une séance (F-06), une notification **locale** programmée sur le téléphone. Demandée seulement quand vous activez la relance (boîte de dialogue à partir d'Android 13). Refusée, l'appli marche comme avant, sans relance. |
| `android.permission.RECEIVE_BOOT_COMPLETED` | Reprogrammer les relances après un redémarrage du téléphone, qui les efface. Aucune boîte de dialogue, aucun accès à vos données. |

Ce sont les seules permissions du binaire Android, relevées par `aapt2 dump permissions` et vérifiées à chaque build par `scripts/audit-apk.js` contre `config/permissions-attendues.txt`. **INTERNET est absente** (ABS-01), comme le stockage externe, la superposition aux autres applis et la vibration, ajoutés par défaut par Expo et bloqués. Les notifications sont locales : la bibliothèque `expo-notifications` embarque Firebase Cloud Messaging, mais ses composants sont retirés du binaire (`plugins/withoutFirebase.js`, vérifié par l'audit) et ses permissions bloquées (état du réseau, maintien en éveil, réception de messages Google, référent d'installation, pastilles des lanceurs). Pas d'alarme exacte : Android peut retarder une relance, de quelques minutes à davantage quand le téléphone est en veille prolongée ou que l'appli est restreinte (économie de batterie). Sur iOS : aucune permission, aucun lien entrant.

## Sécurité

- Rapport d'audit : [`AUDIT.md`](AUDIT.md) — ce qui a été trouvé et corrigé.
- Signaler une faille : voir [`SECURITY.md`](SECURITY.md).

## Comment elle a été construite

Codée avec Claude et Claude Code, ticket par ticket. Cadrage dans [`docs/CADRAGE.md`](docs/CADRAGE.md), tickets dans [`docs/tickets/`](docs/tickets/), prompts clés dans [`PROMPTS.md`](PROMPTS.md), charte et maquettes dans [`design/`](design/).

## Développer

```bash
npm ci                     # Node 22
./scripts/setup-hooks.sh   # une fois par poste : hooks Git (gitleaks requis)
npx expo start
./scripts/test.sh
```

Les règles du projet pour l'IA sont dans [`CLAUDE.md`](CLAUDE.md), ses garde-fous dans [`.claude/settings.json`](.claude/settings.json), les conventions et la Definition of Done dans [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md), les mots de la méthode dans [`docs/GLOSSAIRE-METHODE.md`](docs/GLOSSAIRE-METHODE.md).

### Tests de bout en bout

> **Attention : la campagne efface toutes les données de l'appli sur l'appareil** (désinstallation, puis réinstallation de l'APK). Elle ne tourne que sur un émulateur : un téléphone branché est refusé, sauf option explicite `--appareil-reel`, à réserver à un téléphone de test sans vraies données.

Parcours [Maestro](https://maestro.dev) (`.maestro/`), lancés en fin de jalon : appel de 20 membres chronométré, brouillon retrouvé après une fermeture forcée, sauvegarde puis tout effacer puis restauration (jalon 1) ; alerte traitée puis revenue, statistiques du jeu vérifié à la main, réglage de la relance avec le dialogue de permission du système, durées indicatives de NF-08 sur une sauvegarde de volume (jalon 2) ; import d'un même CSV fictif enregistré par Excel en UTF-8 avec BOM puis en Windows-1252 (mêmes membres, accents justes), export CSV des présences et rapport PDF jusqu'à la feuille de partage du système, avertissement « en clair » vérifié en entier (jalon 3) ; stage sur trois dates à deux groupes saisi à l'écran puis appel commun à deux sections, séance préparée puis annulée puis rétablie et reprise le jour venu, séance annulée depuis la carte « Maintenant », par un appui long sur la frise et depuis l'Historique, puis rétablie (jalon 4, tag `calendrier`). Le contenu des fichiers exportés n'est pas lu par Maestro (cache d'un APK de version illisible par `adb`) : il est vérifié par les tests Jest et à la main sur l'ordinateur.

Prérequis : Node 22.15 ou plus récent (le générateur des sauvegardes fictives utilise `module.registerHooks`) et `npm ci` ; Maestro 2.12.0 (`~/.maestro/bin/maestro` ou dans le `PATH`) ; `adb` ; un émulateur Android API 33 ou plus démarré (Android 13 : la permission de notification se demande ; vérifié par le script), et un seul appareil branché (sinon `ANDROID_SERIAL=<numéro>`). Sélecteur de fichiers du système en anglais ou en français. Hors du 25/11/2026 au 31/07/2027 (jeu des statistiques), les parcours `statistiques`, `export-csv` et `rapport-pdf` (tag `statistiques`) ne sont pas joués, avec un avertissement. De même pour les parcours du tag `calendrier` (`stage-plusieurs-groupes`, `seance-preparee`, `seance-annulee`) du 29/08 au 01/09 (le stage, de J-1 à J+3, ne tiendrait pas dans la saison du jour) et après 22:30, heure de l'appareil (la campagne doit finir avant minuit). Les autres tournent à n'importe quelle date.

```bash
# APK de version, construit en local (ou l'artefact de la CI de la PR du jalon)
npx expo prebuild --platform android --no-install --clean
(cd android && ./gradlew assembleRelease --no-daemon)
./scripts/e2e.sh android/app/build/outputs/apk/release/app-release.apk
```

Le script désactive les statistiques de Maestro (`MAESTRO_CLI_NO_ANALYTICS=1`), installe l'APK, génère les sauvegardes fictives (une par parcours) avec le code de `src/data/` et les deux CSV de l'import (`scripts/e2e/csv-fictifs.mjs`, octets de `src/__fixtures__/csvFiles.ts`), sans aucun fichier versionné, et les dépose dans `Téléchargements` de l'appareil, puis lance `maestro test .maestro`, en passant les dates comptées depuis le jour de l'appareil (`-e DATE_J_1=…`, J-1 à J+3) aux parcours du calendrier.

## Licence

[MIT](LICENSE) © 2026 Dimitri Lefebvre
