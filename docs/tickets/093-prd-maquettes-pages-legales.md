# 093 — PRD EX-43 et maquettes des pages légales

Statut : en attente du porteur (PRD et maquette validés le 2026-12-04 ; trois retouches après contradiction à lui montrer avant la fusion) · Jalon : 6 · Zone sensible : non (document validé : PRD et maquette relus et validés par le porteur avant le 095) · Trivial : non

Dépend de : aucun · Lot : J6-1 · Fichiers touchés : `docs/PRD.md` (EX-43, EX-40 précisée), `scripts/maquettes.mjs`, `design/maquettes/index.html` (régénéré), cette fiche — 4 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03), sur les réponses du porteur Q1 à Q3.

## Contexte

Le porteur a décidé le 2026-12-03 une ligne « Mentions légales » de plus dans Paramètres et une exigence EX-43 à écrire au PRD (note du `docs/PLAN.md`). La maquette n'a que trois lignes dans « À propos » (Confidentialité, Conditions d'utilisation, Licences), et les deux premières ouvrent le même écran. Réponse du porteur à Q3 (b) : chaque page légale porte sa date de version et un **lien cliquable** vers sa version en ligne, qui ouvre le navigateur du téléphone (décision datée du porteur du 2026-12-03 au titre d'ABS-01 : l'appli n'émet aucune requête, INTERNET reste absente).

## À lire

- `docs/PRD.md` — EX-40 à EX-42, § 8 « Écarts relevés »
- `docs/CONFORMITE.md` — § 1, § 2, § 5 (DSA), § 8
- `design/maquettes/index.html` — écrans `parametres`, `confidentialite`, `licences` ; `design/CHARTE.md`
- `docs/tickets/079-maquettes-jalon-5b.md` (même démarche)

## Ce qui change

- PRD : **EX-43 « Consulter les mentions légales »** : accessible depuis Paramètres, hors ligne ; éditeur (entreprise individuelle, nom, adresse), contact (adresse électronique propre à l'appli, téléphone professionnel), directeur de la publication ; « l'appli n'héberge aucune donnée : tout reste sur l'appareil » ; la version en ligne nomme son hébergeur (~~GitHub Pages~~ : remplacé le 2026-12-04, le site reste chez OVH, et le PRD ne nomme aucun hébergeur). Aucune valeur réelle dans le PRD : les valeurs sont fournies par le porteur au ticket 094.
- PRD : EX-40, EX-41, EX-43 précisées : date de version affichée, lien vers la version en ligne qui ouvre le navigateur du système (décision du porteur du 2026-12-03, ABS-01) ; ligne au § 8 et aux décisions du porteur.
- Maquette : « À propos » à quatre lignes (Confidentialité, Conditions d'utilisation, Mentions légales, Licences), chacune vers son écran ; gabarit de page légale (titre, « Version du JJ/MM/AAAA », texte long à titres de section, lien « Lire la version en ligne » en bas) ; écran Mentions légales avec des valeurs fictives évidentes (« [Nom de l'éditeur] », « [adresse fournie au 094] »).

## Critères d'acceptation

- [ ] EX-43 écrite au PRD, révision notée, sans aucune donnée réelle du porteur.
- [ ] Maquette régénérée par `scripts/maquettes.mjs` : quatre lignes dans « À propos », trois écrans légaux distincts, lien vers la version en ligne visible et nommé (NF-06 : cible de 48 dp, libellé lu explicite « s'ouvre dans le navigateur »).
- [ ] Le porteur valide le PRD et la maquette **avant** le début du 095.

## Tests attendus

- `node scripts/maquettes.mjs` puis comparaison : le HTML commis est celui généré.
- `./scripts/test.sh` vert (aucun code de l'appli touché).
- Coup d'œil du porteur à la maquette dans un navigateur.

## Hors périmètre

- Les textes eux-mêmes (094), les écrans (095), le site (096).

## Questions prévues

Réponses du porteur du 2026-12-03 : Q1 (c) entreprise individuelle, adresse du domicile publiée, en connaissance de cause ; Q2 (a) adresse électronique ou alias propre à l'appli et téléphone professionnel ; Q3 (b) quatre lignes, lien cliquable vers la version en ligne.

## Décisions

Décisions du porteur reçues au lancement du lot J6-1 (2026-12-04) : site de la version en ligne chez OVH, plus de GitHub Pages (EX-43 écrite sans nommer d'hébergeur : « la version en ligne nomme son hébergeur ») ; trois adresses publiques sur le même site (confidentialité, conditions, mentions légales propres à Ki&La) ; aucune valeur réelle dans le PRD ni la maquette.

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Écrans de Confidentialité et Conditions d'utilisation (pré-analyse) | (a) un écran chacun ; (b) écran partagé | (a) : `confidentialite` et `conditions` | Deux textes distincts, deux versions en ligne | à relire |
| Écran Licences (pré-analyse, pour le 097) | (a) deux sections « Appli » et « Bibliothèques Android » ; (b) une liste | (a) | Fiche du 097 | à relire |
| Adresse de la version en ligne affichée dans la page | (a) lien nommé « Lire la version en ligne » sans l'adresse ; (b) adresse en clair sous le lien | (b) (d'abord (a)) : adresse en petit sous « S'ouvre dans le navigateur ↗ », fictive dans la maquette (`exemple.invalid/confidentialite`, `/conditions`, `/mentions`), lue dans `site.ts` dans l'appli | Hors ligne, l'encadrant peut noter l'adresse et la taper plus tard (contradicteur) | changée après contradiction |
| Licences : date de version et lien en ligne | (a) ni date ni lien ; (b) les deux, comme les trois autres pages | (a) | Aucune adresse en ligne n'est prévue pour les licences ; la liste suit le binaire, elle n'a pas de version datée | en attente du porteur |
| Gabarit du lien vers la version en ligne | (a) lien souligné pleine largeur, 48 dp de haut, lu « Lire la version en ligne, s'ouvre dans le navigateur » ; (b) bouton secondaire | (a) | C'est une navigation hors de l'appli, pas une action ; cible et libellé lu demandés par la fiche (NF-06) | à relire |
| Valeurs fictives des mentions légales | — | « Éditeur Exemple », « 1 rue de l'Exemple, 00000 Exempleville », « contact@exemple.invalid », « 00 00 00 00 00 », « Personne Exemple » ; date « Version du 04/12/2026 » | Évidemment fictives ; domaine `.invalid` réservé | à relire |
| Échec de l'ouverture du navigateur (absent de la maquette, contradicteur) | (a) message sous le lien ; (b) boîte de dialogue | (a) : « Impossible d'ouvrir le navigateur. Notez l'adresse ci-dessus pour l'ouvrir ailleurs. », en rouge sous le lien, effacé en quittant la page ; dessiné sous la Confidentialité, valable pour les trois pages | Le 095 en a besoin ; le message renvoie à l'adresse affichée ; à montrer au porteur avant la fusion | à relire |
| Version des bibliothèques dans Licences (contradicteur, fiche 097) | — | Chaque ligne : « version · licence » ; licence seule sans version connue (polices) ; versions de l'appli tirées de `licences.json`, celles d'Android indicatives | EX-42 et fiche 097 (« avec sa version et sa licence ») | à relire |
| Ordre des lignes d'« À propos » | — | Confidentialité, Conditions d'utilisation, Mentions légales, Licences | Ordre de la décision du porteur | à relire |
| Lignes ajoutées à `scripts/maquettes.mjs` (déjà au-delà de 300 lignes) | (a) dans le fichier, gabarit `pageLegale` commun ; (b) nouveau module | (a), +15 lignes nettes | Même démarche que le 079 ; un module de plus sortirait de la liste des fichiers du ticket | à relire |

## Questions pour le porteur

- **Écart de maquette à valider** (cas réservé : document validé) : PRD révision 2 et maquette, écrans marqués « (jalon 6) » dans le menu (Paramètres, Confidentialité, Conditions d'utilisation, Mentions légales, Licences). Options : (a) valider tel quel (recommandé) ; (b) demander des retouches. Le 095 attend cette validation. **Réponse du porteur le 2026-12-04 : (a), « c'est ok ».** Retouches ensuite, à lui montrer : adresse sous le lien, message d'échec de l'ouverture, versions dans Licences.

## À reporter

- CHANGELOG : rien (documents).
- Architecture : rien.

## Actions du porteur hors du dépôt

- Valider le PRD et la maquette (relecture dans un navigateur).

## Résultats

- `node scripts/maquettes.mjs` : 67 écrans (43 au lot 1) ; le HTML commis est celui généré.
- Script de la page généré relu par `node --check`.
- PRD et maquette validés par le porteur le 2026-12-04 (« c'est ok ») ; trois retouches ensuite, après contradiction (adresse sous le lien, message d'échec, versions dans Licences), à montrer au porteur avant la fusion.
