# 114 — Textes légaux et notes de version de la 2.0.0 (reprise de `presence`)

Statut : en attente du porteur (relecture mot à mot des textes dans la PR ; une question ci-dessous) · Jalon : 6 · Zone sensible : **oui** (textes légaux, RGPD, déclarations des stores, ABS-08 ; chaque texte validé par le porteur avant la fusion) · Trivial : non

Dépend de : 094, 096, 105, 110 · Lot : J6-6 · Fichiers touchés : `src/config/legal/privacy.ts`, `src/config/legal/terms.ts`, `src/config/legal/legal.test.ts`, `site/privacy-policy/index.html`, `site/terms-of-use/index.html` (régénérés par `scripts/site.mjs`), `docs/CONFORMITE.md`, `store/android/fr-FR/release-notes.txt` (« Quoi de neuf », 500 caractères au plus), cette fiche — 8 fichiers.

Exigences : EX-40, EX-41, EX-44, EX-45 ; ABS-06 (aucun chiffrement promis), **ABS-08** (une évolution qui touche aux données met à jour la politique et les déclarations dans le même lot) ; réponses du porteur du 2026-12-04 Q2 (a), Q4 (a), Q5 (a).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 3 « ABS-03 », § 5).

## But et contexte

La 2.0.0 lit l'ancienne base de `presence`, en garde une copie de secours un temps, et accepte les sauvegardes `.jvpresence`. La politique de confidentialité doit le dire (ABS-08) : quelles données, où, combien de temps, comment les effacer. Les utilisateurs de `presence` doivent aussi savoir, à la mise à jour, ce qui change pour eux.

## À lire

- `src/config/legal/` et `legal.test.ts` (094) ; `docs/CONFORMITE.md` § 3, § 8
- `docs/CADRAGE.md` (ligne « Ancienne base de `presence` et sa copie de secours », 105) ; ADR-010
- 110, 111 (faits à décrire)

## Ce qui change

- **Politique** : section sur la reprise de l'ancienne version — l'ancienne base est lue sur l'appareil seulement, effacée dès la reprise vérifiée ; la copie de secours reste sur l'appareil jusqu'à la première sauvegarde faite dans Ki&La, puis est effacée ; Tout effacer efface tout ; les réglages repris ; ce qui n'est pas repris (lieu et nom de séance, gardés seulement dans la copie de secours jusqu'à son effacement, Q2 a + Q4 a) ; les sauvegardes `.jvpresence` acceptées à la restauration ; sur iOS (jalon 7), le dossier de l'appli entre dans la sauvegarde iCloud de l'appareil. Aucune promesse de chiffrement (ABS-06). « Aucune donnée collectée » inchangé.
- **Conditions** : version de l'appli et reprise des données, si elles y figurent.
- **Notes de version** (Play Console, « Quoi de neuf ») : nouveau nom, données reprises automatiquement, faire une sauvegarde dans Ki&La après la mise à jour.
- **CONFORMITE** : déclaration « Sécurité des données » de la fiche existante relue (toujours « aucune donnée collectée ») ; ligne datée.
- `site/` régénéré (`scripts/site.mjs`, 096).

## Critères d'acceptation

- [ ] `legal.test.ts` exige les phrases de la reprise (ancienne base, copie de secours, durée, effacement) et refuse toute mention de chiffrement de la sauvegarde.
- [ ] `node scripts/site.mjs --check` vert après régénération.
- [ ] Notes de version de 500 caractères au plus (test).
- [ ] Textes validés par le porteur (noté dans la PR).

## Tests attendus (test d'abord)

- `legal.test.ts` complété d'abord, vu en échec. `./scripts/test.sh` vert.

## Hors périmètre

- Fiche Play complète (101). Téléversement chez OVH (porteur, 096).

## Questions prévues

- **Page en ligne commune aux deux versions** (conformité, réservée au porteur) : `/privacy-policy/` décrit aujourd'hui `presence` 1.1.3, encore utilisée sur iPhone jusqu'au jalon 7. Options : (a) **la politique de la 2.0.0 contient une courte section pour la version 1.1.x encore installée sur iPhone**, téléversée le jour de la mise en production Android (recommandé : une seule adresse, vraie pour tous) ; (b) deux pages (`/privacy-policy/` pour Ki&La, une autre adresse pour la 1.1.x) et changement d'adresse dans App Store Connect ; (c) garder la page de `presence` jusqu'au jalon 7 (la politique en ligne ne décrirait pas la version Android publiée).
- Plan de zone sensible à valider à la séance de lancement du lot J6-6.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 114 | Écriture du nom de l'ancienne application dans les textes légaux | « presence » entre guillemets ; presence sans guillemets ; `presence` (impossible : texte brut sans balise) | « presence » entre guillemets | texte brut affiché dans l'appli et sur le site ; sans guillemets, le nom se lit comme une faute pour « présence » | à relire |
| 2026-12-04 | 114 | Titre et place de la section sur l'iPhone | « L'ancienne version sur iPhone », juste après la section de la reprise ; section en fin de politique | juste après la reprise | « En bref » l'annonce ; elle complète la reprise, qu'elle suit logiquement | à relire |
| 2026-12-04 | 114 | Rédaction de l'ajout à « Tout effacer » (liste « Effacer ») | phrase ajoutée à l'élément existant ; nouvel élément de liste | « …après une double confirmation, y compris l'ancienne base de l'ancienne version, sa copie de secours, ses réglages et l'ancienne base mise de côté. » | garde l'élément unique de Tout effacer et le test « toutes les données de l'application » | à relire |
| 2026-12-04 | 114 | Place de la phrase sur la 2.0.0 dans « Évolutions et arrêt » | après « Une mise à jour garde les données déjà enregistrées sur l'appareil. » ; nouveau paragraphe | après cette phrase, même paragraphe | elle précise la mise à jour de la 2.0.0 | à relire |
| 2026-12-04 | 114 | Libellé « Sauvegarde et restauration » des notes de version | libellé de la consigne ; autre libellé | celui de la consigne, identique à `commun.settings.backup` | vérifié dans le code ; un test lie les notes de version au libellé de Paramètres | à relire |
| 2026-12-04 | 114 | Liste des formules interdites par Play (« nouveau »…) appliquée aux notes de version | non ; oui | non | la règle de Play vise le titre, l'icône et le nom du développeur ; le texte décidé dit « nouveau nom » ; le test des notes refuse seulement tout mot en « chiffr » et les émojis | à relire |
| 2026-12-04 | 114 | Accord et précision des lignes du README | « Effacée » partout ; accord par ligne et mention de la restauration pour la base mise de côté | accord par ligne (« Effacés » pour les réglages) ; base mise de côté « après Commencer sans les anciennes données, ou une restauration à la place de la reprise » | même fait que la politique, mots du tableau existant | à relire |

## Questions pour le porteur

- **Phrase M1 de « Effacer » et restauration à la place de la reprise** (texte légal, réservé). Le texte décidé dit : « L'application ne garde aucune copie de ce qui est supprimé, hors l'ancienne base mise de côté par « Commencer sans les anciennes données », effacée par « Tout effacer ». » Or la section de la reprise dit que l'ancienne base est aussi mise de côté quand on restaure une sauvegarde à la place. Options : (a) **« …hors l'ancienne base mise de côté (« Commencer sans les anciennes données » ou restauration à la place de la reprise), effacée par « Tout effacer ». »** (recommandé : exact dans les deux cas) ; (b) « …hors l'ancienne base mise de côté, effacée par « Tout effacer ». » (plus court) ; (c) garder le texte décidé (appliqué dans la branche, test M1 à l'identique).

## À reporter

- CHANGELOG (Modifié) : « Politique de confidentialité et conditions : reprise des données de l'ancienne version ; notes de version 2.0.0 (114). »
- ARCHITECTURE : aucune ligne (textes seulement, aucune couche ni aucun fichier de code nouveau).
- DECISIONS : les 7 lignes de « Décisions » ci-dessus.

## Actions du porteur hors du dépôt

- Valider chaque texte. Téléverser `site/` chez OVH le jour de la mise en production (096). Coller les notes de version dans la Play Console.

## Résultats

- Tests d'abord, vus en échec (6) : `legal.test.ts` (section de la reprise après « Combien de temps », phrases de la reprise, section iPhone, rien sur iCloud, Tout effacer, conditions, refus de « chiffrée », « sauvegarde chiffrée », « chiffrement de la sauvegarde », phrase M1 ajustée) ; `store-android.test.js` (notes de version : 500 caractères au plus comptés par `[...s].length`, « Ki&La », « sauvegarde », libellé de Paramètres).
- Notes de version : 408 caractères.
- `node scripts/site.mjs` puis `--check` verts ; `./scripts/test.sh` vert.
- Non vérifié : les faits de la 1.1.3 et de la reprise sont ceux des textes du porteur et des tickets 110 et 111 (les libellés « Reprendre les anciennes données » et « Commencer sans les anciennes données » viennent de la maquette 105b, pas encore du code de cette branche) ; « modification d'un créneau qui efface des séances » n'est pas nommée à part : le texte la couvre par « une suppression (… séance …) ».

## Reports du lot J6-2 (intégration du 2026-12-04)

- Règle d'effacement de la copie de secours et de `jvp.preferences` (décision du porteur du 2026-12-04, ABS-05 entière, ADR-010 point 8) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Remplace « à la première sauvegarde » partout dans cette fiche. Le texte de la politique le dit (ABS-08).
- Section sur la 1.1.x dans la politique de la 2.0.0 (décision du porteur du 2026-12-04) ; puis régénérer `site/` (`node scripts/site.mjs`) dans ce ticket (096).
- ABS-08 tenue au niveau du jalon : politique et déclarations mises à jour avant toute publication ; la PR du jalon vers `main` vérifie que ce ticket est fusionné.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Dépend du 110b** (découpage du 110).

## Reports du lot J6-5b (intégration du 2026-12-04)

- README, tableau « Vos données » (100) : ajouter l'ancienne base `presence.db`, la copie de secours `presence-secours.db`, `jvp.preferences` et `presence-illisible.db`, dans le même lot que la politique (ABS-08, décision du porteur du 2026-12-04).

## Décisions du porteur (2026-12-04, séance du lot J6-6)

- Un seul ticket de 10 fichiers ; fusionné en dernier dans le lot J6-6 ; la PR du jalon vers `main` vérifie que les 111b à 111g sont fusionnés.
- Politique : texte complet proposé par la pré-analyse (section « La mise à jour depuis l'ancienne version » après « Combien de temps », avec la règle d'effacement étendue ci-dessous) ; « En bref » et « Effacer » complétés ; phrase « aucune copie de ce qui est supprimé » avec l'exception de l'ancienne base mise de côté, effacée par Tout effacer. Relue mot à mot par le porteur dans la PR.
- Section sur la 1.1.x pour iPhone **minimale**, sans fait technique ; rien sur iCloud avant le jalon 7.
- Conditions : deux phrases (« Évolutions et arrêt », « En bref »). Notes de version proposées (environ 410 caractères, nom affiché « presence » confirmé). Play reste « aucune donnée collectée ni partagée » ; ligne au § 3 et ligne datée dans CONFORMITE. README : 4 lignes dans « Vos données ».

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.
