# 094 — Textes légaux, source unique pour l'appli et le site

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (textes légaux, RGPD, déclarations des stores, ABS-08 ; chaque texte validé par le porteur avant la fusion) · Trivial : non

Dépend de : aucun (la maquette du 093 n'est pas nécessaire aux textes) · Lot : J6-1 · Fichiers touchés : `src/config/legal/types.ts`, `src/config/legal/privacy.ts`, `src/config/legal/terms.ts`, `src/config/legal/legalNotice.ts`, `src/config/legal/familyNotice.ts`, `src/config/legal/site.ts` (adresse du site et date de version), `src/config/legal/legal.test.ts`, cette fiche — 8 fichiers (`docs/CONFORMITE.md` par « À reporter »).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur : Q1 (c), Q2 (a), Q4 (a), Q5 (c).

## Contexte

EX-40 et EX-41 demandent le même texte dans l'appli et en ligne ; le CONFORMITE (§ 8) demande une source unique et un modèle de mention d'information que le club remet aux familles. Les jalons 2 à 5b ont laissé des notes « à reprendre dans la politique (jalon 6) » dans le CONFORMITE (notifications locales et leur copie système, nom du groupe sur l'écran verrouillé, alertes traitées, import et exports, créneaux, séances communes, états de séance, `group_count`). Réponse Q4 (a) : l'IA rédige à partir du CONFORMITE, le porteur valide chaque texte ; ce n'est pas un avis juridique.

## À lire

- `docs/CONFORMITE.md` en entier (§ 2 responsable de traitement, § 3, § 5, décisions du porteur)
- `docs/CADRAGE.md` — table « Données manipulées », règles absolues ABS-01 à ABS-08
- `docs/PRD.md` — EX-40, EX-41, EX-43 (093), EX-23, EX-24
- `docs/SECURITE.md` — SEC-09, SEC-11, SEC-12

## Ce qui change

- Type commun : document = titre, date de version, sections (titre, paragraphes, listes). Texte brut seulement : aucune balise, aucun lien, aucun HTML (le site l'échappera, 096).
- **Politique de confidentialité** : aucune donnée collectée ; chaque donnée de la table « Données manipulées », où elle vit, combien de temps (conservation EX-24), comment l'effacer (ABS-05) ; responsable de traitement = le club ou l'encadrant (CONFORMITE § 2.1) ; notifications locales, copie système des relances, nom du groupe sur l'écran verrouillé ; import, export CSV, rapport PDF et sauvegarde par le partage du système, à l'initiative de l'encadrant, **en clair** (ABS-06) ; aucune permission INTERNET ; lien vers la version en ligne ouvert dans le navigateur (Q3) ; contact.
- **Conditions d'utilisation** : données sur l'appareil seulement, la sauvegarde est le seul moyen de les retrouver (EX-41) ; appli gratuite, fournie telle quelle ; public 16 ans et plus ; droit applicable.
- **Mentions légales** (EX-43) : éditeur (entreprise individuelle), adresse, contact, directeur de la publication, numéro d'immatriculation s'il existe ; aucune donnée hébergée par l'éditeur ; la version en ligne nomme son hébergeur.
- **Modèle de mention d'information pour les familles** (CONFORMITE § 2.2) : texte à copier par le club, champs à remplir entre crochets.
- `site.ts` : adresse du site (nom de domaine propre, Q5) et date de version, lues par le 095 et le 096.
- **Valeurs fournies par le porteur à ce ticket**, jamais inventées ni écrites en exemple réaliste : nom de l'éditeur et du directeur de la publication, adresse de l'entreprise individuelle (domicile, choix du porteur Q1), adresse électronique de l'appli, téléphone professionnel, numéro d'immatriculation, nom de domaine. Tant qu'elles manquent, le ticket est **en attente du porteur**.

## Critères d'acceptation

- [ ] Quatre documents au type commun, en français, sans balise ni lien (EX-40, EX-41, EX-43, CONFORMITE § 8).
- [ ] Chaque donnée de la table « Données manipulées » est citée dans la politique ; chaque note « à reprendre dans la politique » du CONFORMITE y figure (liste cochée dans « Résultats »).
- [ ] La politique dit que la sauvegarde et les exports sont en clair (ABS-06), sans l'atténuer.
- [ ] Aucune valeur personnelle du porteur ailleurs que dans `legalNotice.ts`, `privacy.ts` (contact) et `site.ts`, et seulement celles qu'il a fournies.
- [ ] CONFORMITE : « À reporter » liste la ligne ABS-08 (déclarations des stores inchangées : aucune donnée collectée).
- [ ] Chaque texte validé par le porteur (mention dans « Résultats », avec la date).

## Tests attendus

- Jest `legal.test.ts`, vu en échec d'abord : chaque document a un titre, une date valide, au moins une section, aucun « < », « > », `http` ni `www` dans le texte (le lien vit dans `site.ts`) ; `site.ts` donne une adresse en `https://` sans chemin (`EX-40`, `EX-43`).
- Test « ABS-03 » : la politique cite chaque champ de la table du cadrage (liste écrite dans le test).
- `./scripts/test.sh` vert.

## Hors périmètre

- Écrans (095), site (096), fiche Play (101). Relecture par un juriste (Q4 a : non).

## Questions prévues

- Valeurs de l'éditeur et du contact, nom de domaine : **à fournir par le porteur au début du ticket**.
- Numéro d'immatriculation (SIREN) à publier ou non : à poser au porteur si l'entreprise en a un (mention attendue d'un professionnel, à confirmer).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Textes de la politique de confidentialité, des conditions d'utilisation, des mentions légales et du modèle d'information des familles (094). »
- CONFORMITE : décision ABS-08 du ticket ; § 8, actions « Rédiger la politique » et « modèle de mention » faites.
- Architecture : `src/config/legal/`, source unique de l'appli et du site.

## Actions du porteur hors du dépôt

- Fournir les valeurs de l'éditeur, du contact et le nom de domaine ; créer l'adresse électronique ou l'alias de l'appli.
- Relire et valider chaque texte.

## Résultats
