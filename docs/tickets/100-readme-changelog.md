# 100 — README et CHANGELOG de la version 1.0.0

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : non

Dépend de : 099 (§ Installer et vérification) · Lot : J6-5b (avec le 110b ; décidé à l’intégration du lot J6-4) · Fichiers touchés : `README.md`, `CHANGELOG.md`, cette fiche — 3 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q8 (a).

## Contexte

Le README garde des parties du modèle (titre « [Nom de l'app] », tableau « Vos données » vide). `CHECKLIST-RELEASE.md` demande un README avec installation, vérification SHA-256, utilisation, données et vie privée, et la version dans le CHANGELOG. Q8 (a) : pas d'APK dans la release, installation par Google Play.

## À lire

- `README.md`, `CHANGELOG.md`, `CHECKLIST-RELEASE.md`
- `docs/CADRAGE.md` — « Données manipulées » ; `docs/CONFORMITE.md` ; textes du 094

## Ce qui change

- README : nom Ki&La (appel), à quoi elle sert, installation depuis Google Play, vérification de l'AAB de la release (SHA-256, attestation `gh attestation verify`), utilisation, tableau « Vos données » rempli (cohérent avec la politique du 094), permissions (déjà justifiées), lien vers la version en ligne des pages légales (adresse lue dans `site.ts`, pas recopiée à la main si possible ; sinon recopiée et vérifiée par un test).
- CHANGELOG : section `1.0.0` datée au moment du tag, reprenant les entrées « Non publié ».

## Critères d'acceptation

- [ ] Plus aucun texte du modèle (« [ ] », « [Nom de l'app] ») dans le README.
- [ ] Le tableau « Vos données » cite les mêmes données que la politique (094).
- [ ] La section 1.0.0 du CHANGELOG existe ; la date est posée à l'intégration du tag.

## Tests attendus

- `grep` des marques du modèle : aucune.
- `./scripts/test.sh` vert.

## Hors périmètre

- Fiche Play (101), README de l'organisation (porteur).

## Questions prévues

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 100 | CHANGELOG : forme de la version | Section 2.0.0 nouvelle ; réécriture des entrées | `## [2.0.0] — date posée au tag`, ouverte par une phrase (mise à jour de `presence` 1.1.3, données reprises, Android seulement) ; toutes les entrées de « Non publié » y passent telles quelles ; « Non publié » reste en tête, vide ; section `[0.1.0]` du modèle supprimée ; rien d'autre réécrit ni trié | Décision prévue ; Keep a Changelog ; la date est posée au tag (critère d'acceptation) | changée après contradiction (ligne « reprise » plus bas) |
| 2026-12-04 | 100 | README : installer | Lien Play ; consignes de téléchargement | Lien vers la fiche Play de `com.jitavision.presence` ; mise à jour depuis `presence` : données reprises au premier lancement, puis sauvegarde conseillée dans Ki&La, sans durée ; iPhone : la 1.1.3 reste en place jusqu'au jalon 7 | Décision prévue ; Q8 (a), ADR-010 ; décision du porteur du 2026-12-04 (pas de durée) | changée après contradiction (ligne « reprise » plus bas) |
| 2026-12-04 | 100 | README : vérification | Garder les consignes Windows et macOS ; section AAB seule | « Vérifier le binaire de la release » : AAB, `SHA256SUMS.txt`, `gh attestation verify dist/kila-*.aab --owner une-app-par-mois`, et un AAB ne s'installe pas ; consignes Windows, macOS, SmartScreen et Gatekeeper supprimées | Décision prévue ; la release ne contient que l'AAB (099) | changée après contradiction (ligne « reprise » plus bas) |
| 2026-12-04 | 100 | README : en-tête | Garder les marques ; les remplir | « App n°1 » (CADRAGE) ; « en [X] heures » et « Idée proposée par » supprimés ; badge « Auditée » gardé | Décision prévue ; l'audit 104 passe avant le tag | à relire |
| 2026-12-04 | 100 | README : capture | Nouvelle capture ; capture de la fiche Play | `store/android/captures/telephone-1-accueil.png`, déjà dans le dépôt | Décision prévue ; données fictives, aucun fichier ajouté | à relire |
| 2026-12-04 | 100 | README : « 100 % locale » | Phrase du modèle (« testée sur une machine déconnectée ») ; fait vérifié | « permission INTERNET absente du binaire, vérifiée à chaque build par `scripts/audit-apk.js` » | Décision prévue ; ne dire que ce qui est vérifié | à relire |
| 2026-12-04 | 100 | README : développer | Marques du modèle ; commandes du projet | `npm ci` (Node 22), puis `npx expo start` | Décision prévue ; commandes de CLAUDE.md | à relire |
| 2026-12-04 | 100 | README : pages légales | Adresses lues dans `site.ts` ; recopiées | Adresses en ligne recopiées depuis `site.ts`, les quatre pages ; `scripts/readme.test.js` vérifie le `pageUrl` de chaque page de `LEGAL_PAGE_IDS` et l'absence des marques du modèle | Décision prévue ; Markdown ne lit pas `site.ts`, le test casse si une adresse change | à relire |
| 2026-12-04 | 100 | README : « Vos données » | Politique actuelle (094) ; avec l'ancienne base | Neuf lignes tirées de la politique actuelle seule (membres et contacts, présences, commentaire, alertes traitées, organisation et réglages, brouillon, copies temporaires, relances programmées, fichiers exportés) ; rien sur `presence.db`, la copie de secours, `jvp.preferences`, `presence-illisible.db` | Ces lignes viennent au 114 avec la politique (ABS-08) | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 100 | README : « Utiliser » | Parcours en 3 à 5 étapes ; renvoi aux maquettes | Cinq étapes : créer saison, groupes, membres, créneaux (ou import CSV) ; « Faire l'appel » ; « Enregistrer l'appel » ; suivre l'assiduité ; sauvegarde | Libellés de l'appli (`src/config/libelles/`), parcours de F-01 à F-05 | changée après contradiction (ligne « reprise » plus bas) |
| 2026-12-04 | 100 | CHANGELOG : forme de la version (reprise) | Section 2.0.0 tout de suite ; forme actuelle gardée jusqu'au tag | Forme actuelle gardée (« Non publié » et ses entrées, section `[0.1.0]` du modèle) ; au tag, le 102 (`CHECKLIST-RELEASE.md`) déplace les entrées dans 2.0.0 et pose la date | Les tickets fusionnés d'ici au tag écrivent encore dans « Non publié » ; une section 2.0.0 ouverte maintenant serait à refaire | changée après contradiction |
| 2026-12-04 | 100 | README : vérification (reprise) | Commande sur `dist/kila-*.aab` ; étape de téléchargement puis `kila-*.aab` | Étape « Téléchargez `kila-<version>.aab` et `SHA256SUMS.txt` depuis la page Releases, dans le même dossier », puis `sha256sum -c …` et `gh attestation verify kila-*.aab --owner une-app-par-mois`, sans `dist/` ; testé par `scripts/readme.test.js` | `release.yml` publie `kila-$version.aab` sans dossier (`gh release create`) ; `dist/` n'existe que sur la machine du build | changée après contradiction |
| 2026-12-04 | 100 | README : « Vos données », transfert d'Android | Omettre ; reprendre la phrase de la politique | Phrase de `privacy.ts` reprise mot pour mot après celle sur la sauvegarde vers le compte Google ; testé par `scripts/readme.test.js` | Une copie en clair hors de l'appli que le tableau ne disait pas ; texte déjà validé (094) | changée après contradiction |
| 2026-12-04 | 100 | README : « Utiliser » (reprise) | Paramètres seuls ; étapes de Bienvenue ou Paramètres | Étape 1 : étapes de « Bienvenue » sur l'accueil (« Créer la saison », « Créer un groupe », « Ajouter les membres », « Déclarer les créneaux ») ou Paramètres (Saisons, Groupes, Membres, Créneaux) ; « l'onglet Historique » au lieu de « Historique des appels » | Libellés réels (`src/config/libelles/accueil.ts`, `commun.ts`) ; c'est le parcours d'un premier lancement | changée après contradiction |
| 2026-12-04 | 100 | README : iPhone (reprise) | « jusqu'au jalon 7 » ; « jusqu'à la version iPhone de Ki&La » | « jusqu'à la version iPhone de Ki&La » | « Jalon » est un mot de la méthode, pas du lecteur | changée après contradiction |

## Questions pour le porteur

## À reporter

- CHANGELOG : forme gardée jusqu'au tag (changée après contradiction). Si l'intégration veut une ligne : « Documentation : README de Ki&La (installation par Google Play, vérification de l'AAB, vos données, pages légales en ligne) et section 2.0.0 du CHANGELOG — ticket 100 ».
- Architecture : rien (un test de plus dans `scripts/` : `scripts/readme.test.js`).
- 114 : ajouter au tableau « Vos données » du README l'ancienne base `presence.db`, la copie de secours, `jvp.preferences` et `presence-illisible.db`, dans le même lot que la politique (ABS-08).
- 102 (`CHECKLIST-RELEASE.md`) : au tag, déplacer dans 2.0.0 toutes les entrées de Non publié, puis poser la date (et retirer la section `[0.1.0] — [AAAA-MM-JJ]` du modèle).

## Actions du porteur hors du dépôt

- Relire le README.

## Résultats

- `scripts/readme.test.js` écrit d'abord : 11 tests en échec sur l'ancien README, verts après.
- Corrections après contradiction : 2 tests ajoutés d'abord (commande sans `dist/`, phrase du transfert d'Android), vus en échec, verts après.
- `./scripts/test.sh` vert.
- Limite : `/privacy-policy/` et `/terms-of-use/` ne seront téléversées chez OVH qu'à la mise en production ; d'ici là, ces deux liens du README mènent à une page absente.
- Non vérifié : liens en ligne (aucune requête faite), fiche Play affichée sous le nom Ki&La, rendu du README sur GitHub.

## Reports du lot J6-2 (intégration du 2026-12-04)

- Lot J6-6 (au lieu de J6-3) ; « version 1.0.0 » devient **2.0.0** ; installation par la mise à jour de la fiche Play existante de `com.jitavision.presence` (105).
