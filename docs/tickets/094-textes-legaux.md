# 094 — Textes légaux, source unique pour l'appli et le site

Statut : en attente du porteur (validation de chaque texte, zone sensible) · Jalon : 6 · Zone sensible : **oui** (textes légaux, RGPD, déclarations des stores, ABS-08 ; chaque texte validé par le porteur avant la fusion) · Trivial : non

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
| Où vit la date de version | (a) dans chaque document (`version`, AAAA-MM-JJ) ; (b) une seule date dans `site.ts` | (a), les quatre au 2026-12-04 | Chaque texte se valide et change à son rythme ; le 095 et le 096 lisent la date du document | à relire |
| Où écrire les valeurs de l'éditeur | (a) dans `legalNotice.ts` seulement, `privacy.ts` les importe (`publisher`) ; (b) recopiées dans `privacy.ts` | (a) | Une seule source, aucune copie ; les conditions renvoient aux mentions légales pour le contact | à relire |
| Orthographe de la marque | (a) « Jita Vision », comme le CONFORMITE ; (b) « JitaVision », comme la page publique de mentions légales de l'éditeur | (b), `publisher.brand`, seule écriture en dur (test) | Réponse du porteur du 2026-12-04 | décidée par le porteur le 2026-12-04 |
| iPhone dans les textes | (a) Android seul, dit dans chaque texte ; (b) garder les passages iCloud | (a) ; les conditions le disent aussi dans « En bref » | Consigne du porteur : seul ce qui est vérifié pour Android ; iOS au jalon 7 ; phrase absente des conditions (contradicteur) | changée après contradiction |
| Propriété du code | (a) « code publié sous licence MIT » ; (b) reprendre « le code appartient à l'éditeur, n'en extrayez pas le code source » du texte en ligne | (a) | `LICENSE` MIT et dépôt public (cadrage) : le texte en ligne était faux | à relire |
| Base légale dans le modèle pour les familles | (a) champ à remplir par le club ; (b) en imposer une ; (c) champ avec un exemple | (c) « [base légale, par exemple l'exécution de l'adhésion au club] » | Le club choisit, mais l'exemple l'aide à remplir le champ (contradicteur) | changée après contradiction |
| Contact dans la politique | (a) courriel et téléphone en texte ; (b) bouton « Nous contacter » | (a) | Aucun `mailto` dans le code ; seul lien sortant prévu : la version en ligne (Q3) | à relire |
| Liste des permissions dans la politique | (a) les deux permissions demandées ; (b) les trois du binaire, avec la permission interne d'AndroidX | (b), libellé du README (niveau signature, aucune boîte de dialogue, aucun accès aux données) | La politique doit refléter le binaire audité (`config/permissions-attendues.txt`) (contradicteur) | changée après contradiction |
| Lien vers la version en ligne décrit dès maintenant | (a) oui ; (b) au 095 | (a) | Décision datée du porteur (Q3 b) ; le 095 le fait dans le même jalon, avant toute publication | à relire |
| Marque écrite en dur dans les conditions | (a) `publisher.brand` partout ; (b) en dur | (a), test : la marque n'est écrite qu'au `legalNotice.ts` | Une seule source (contradicteur) | changée après contradiction |
| Contact publié | (a) alias propre à l'appli (Q2 a) ; (b) adresse de contact de l'éditeur | (b), adresse donnée par le porteur | Réponse du porteur du 2026-12-04, remplace Q2 (a) | décidée par le porteur le 2026-12-04 |
| Hébergeur de la version en ligne | (a) GitHub Pages avec nom de domaine (Q5 c) ; (b) OVH | (b) OVH SAS, nommé dans les mentions légales | Réponse du porteur du 2026-12-04, remplace Q5 (c) | décidée par le porteur le 2026-12-04 |
| Revue du code (2026-12-04) | — | Modèle des familles : purge proposée et non automatique, alertes traitées ajoutées ; politique : Tout effacer et restauration sur les données de l'application, fichiers exportés non effacés, copies temporaires du cache, conservation des données d'organisation, contenu exact de la copie des relances, liste complétée (lieu et nom du créneau, appel en cours, date de la dernière sauvegarde) ; tests sur des expressions entières | Faits vérifiés dans le code (`cacheCopies.ts`, `expoNotifications.ts`, `migrations.ts`) | à relire |
| Transfert vers un nouveau téléphone (revue de sécurité, E1) | (a) le décrire ; (b) le bloquer | (a) : sur Android 12 et plus, `allowBackup: false` coupe la sauvegarde vers le compte Google, pas l'outil de transfert (câble ou Wi-Fi), qui peut copier les données en clair ; conditions et politique le disent ; EX-41 formulé « seul moyen que l'application fournit » | Réponse du porteur | décidée par le porteur le 2026-12-04 |
| Coordonnées de l'éditeur dans le dépôt public et l'APK (revue de sécurité, M2) | (a) accepter ; (b) les sortir du dépôt | (a) : nom, adresse, téléphone et SIREN restent dans `legalNotice.ts` seulement (test sur tout `src/`) | Réponse du porteur | décidée par le porteur le 2026-12-04 |
| Phrase « Sans sauvegarde, rien ne peut être retrouvé » (revue de sécurité, M1) | (a) la remplacer ; (b) la garder | (a) « L'application ne garde aucune copie de ce qui est supprimé ; une sauvegarde exportée, elle, garde ce qu'elle contenait. » | Une sauvegarde déjà exportée ou un transfert gardent les données | à relire |

## Questions pour le porteur

- **Validation de chaque texte (zone sensible, avant la fusion)** : politique de confidentialité, conditions d'utilisation, mentions légales, modèle d'information des familles, tous datés du 2026-12-04. Options : (a) valider tel quel, avec la date ; (b) corrections à faire sur ce ticket. Recommandation : (a) après lecture, en priorité des sections « Ce qui entre et ce qui sort », « Limites de responsabilité » et « Pourquoi » (modèle des familles).

## À reporter

- CHANGELOG (Ajouté) : « Textes de la politique de confidentialité, des conditions d'utilisation, des mentions légales et du modèle d'information des familles (094). »
- CONFORMITE : décision ABS-08 du ticket (aucun champ ni aucune collecte ajoutés, déclarations des stores inchangées : « aucune donnée collectée ») ; § 8, actions « Rédiger la politique et les conditions » et « modèle de mention » faites (publication au 096) ; § 1, § 2.2, § 3, § 4 et § 8 : remplacer « GitHub Pages » par le site `kila.jitavision.com`, hébergé chez OVH (réponse du porteur du 2026-12-04 ; à poser aussi pour l'intitulé du ticket 096, « site-github-pages », et la ligne Q5 de `docs/DECISIONS.md`).
- Publication en ligne (096) : seulement après la fusion du 095, puisque la politique décrit déjà le lien vers la version en ligne.
- 095 : contrôle statique, `Linking.openURL` n'est appelé qu'avec `pageUrl(...)` ou un lien `tel:` (revue de sécurité du 094).
- 096 : `escapeHtml` de `src/domain/safeHtml.ts` sur chaque champ, `version` compris, avec un test `<script>` et `&` (« Ki&La » contient `&`).
- CONFORMITE : renouvellement du nom de domaine du site (action récurrente du porteur).
- Architecture : `src/config/legal/`, source unique des textes légaux de l'appli et du site (type `LegalDocument`, texte brut ; `site.ts` : adresse de base et chemins des pages).

## Actions du porteur hors du dépôt

- Fournir les valeurs de l'éditeur, du contact et le nom de domaine ; créer l'adresse électronique ou l'alias de l'appli.
- Relire et valider chaque texte.

## Résultats

Tests : `src/config/legal/legal.test.ts` (48 cas après les revues), vu en échec (modules absents) puis vert ; `./scripts/test.sh` vert.

Textes et dates de version : politique de confidentialité, conditions d'utilisation, mentions légales, modèle d'information des familles, tous au 2026-12-04. **Validation du porteur : à faire** (date à noter ici).

Notes « à reprendre dans la politique (jalon 6) » du CONFORMITE, une à une :

- [x] Date d'effet de l'horaire des créneaux (2026-11-26, ticket 005) : « Données d'organisation ».
- [x] Alertes traitées, effacées avec le membre (ticket 021) : « Ce que l'application enregistre », « Combien de temps », « Effacer ».
- [x] Notifications locales (ticket 026) : section « Les notifications locales ».
- [x] Réglages de la relance (ticket 027) : « réglages (durée de conservation, relance, alertes) ».
- [x] Copie système des relances programmées, retirée par Tout effacer et la restauration, hors sauvegarde Android ; nom du groupe sur l'écran verrouillé (lot J2-4) : « Les notifications locales ».
- [x] Import CSV, export CSV, rapport PDF par le partage du système, à l'initiative de l'encadrant (ticket 038) : « Ce qui entre et ce qui sort ».
- [x] Export décrit explicitement (interprétation Play du 2026-11-26, § 3) : idem.
- [x] Nombre de groupes d'une séance (ticket 043) : « Données d'organisation ».
- [x] Créneaux ponctuels, créneaux à plusieurs groupes, séances communes, états de séance (Q9, lot J4-2) : idem.
- [x] Podium calculé à l'affichage, rien d'enregistré (ticket 069) : « statistiques et podium calculés à l'affichage ».
- [x] Sauvegarde et exports en clair (ABS-06) ; aucune permission INTERNET ; responsable de traitement (§ 2.1) ; conservation (EX-24) ; suppression réelle (ABS-05, `secure_delete`).

Écarts corrigés par rapport aux textes en ligne (version du 24 septembre 2026), faits vérifiés dans le code ou le CONFORMITE :

- Politique : « base chiffrée » retiré (faux, ABS-06) ; « s'en remet au chiffrement du système » retiré (non vérifié) ; la protection repose sur le verrouillage du téléphone.
- Politique et conditions : passages iCloud et sauvegardes d'Apple retirés (iOS au jalon 7).
- Politique et conditions : « sauvegarde automatique désactivée sur Android » gardé, vérifié (`app.json` `allowBackup: false`, contrôlé sur le binaire par `scripts/audit-apk.js`, SEC-02).
- Politique : « Nous contacter ouvre votre messagerie » retiré (aucun `mailto`) ; contact écrit en texte, avec le téléphone (Q2 a).
- Politique et conditions : « feuille de présence PDF » retirée (n'existe pas : export CSV, rapport PDF, sauvegarde).
- Politique : « la fiche d'un membre montre tout son historique » et « chaque appel passé est modifiable » remplacés par ce qui est vérifié (statistiques d'un membre, fiche et contacts modifiables).
- Politique : « L'écran Données permet d'effacer et de purger » remplacé par « Tout effacer, dans les Paramètres » et la durée de conservation.
- Politique : « aucun identifiant de notification n'est créé » retiré (non vérifié en tant que tel ; le texte dit qu'aucun serveur n'envoie les notifications).
- Politique : ajoutés l'import CSV, la restauration, la copie système des relances, le nom du groupe sur l'écran verrouillé, les alertes traitées, le commentaire de séance, les données d'organisation (créneaux ponctuels, séances communes, états, nombre de groupes, date d'effet), la conservation de 1 à 3 saisons, archiver et supprimer, l'effacement dans le fichier de la base, les permissions demandées, « Ouvrir les réglages du téléphone », le lien vers la version en ligne, l'encadrant indépendant responsable de traitement.
- Conditions : « relevé de présence en séance de sport » devient « relevé de présence » (cadrage : tout encadrant d'un groupe).
- Conditions : propriété du code corrigée (licence MIT, dépôt public) ; « ne tentez pas d'en extraire le code source » retiré.
- Conditions : écran « Licences tierces » devient « Licences » (nom réel).
- Conditions : « mode avion » retiré des causes de relance manquée (non vérifié, notifications locales).
- Conditions : ajoutés le public de 16 ans et plus, « seul moyen de les retrouver » (EX-41), la perte du téléphone.
- Conditions : adresse de la politique retirée du texte (elle vit dans `site.ts`, texte brut).
- Mentions légales et modèle d'information des familles : nouveaux (aucune version en ligne).

Non vérifié (revue de sécurité) : le transfert vers un nouveau téléphone (outil de transfert d'Android, Android 12 et plus) n'a pas été essayé sur un appareil ; le texte le décrit d'après le comportement documenté d'`allowBackup`.
