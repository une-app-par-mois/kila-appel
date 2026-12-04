# 115 — Exigence de sécurité de la reprise, checklist de mise à jour, périmètre de l'audit

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (exigence SEC nouvelle ; `/security-review`) · Trivial : non

Dépend de : 102 (`CHECKLIST-RELEASE.md` adaptée), 110 · Lot : J6-8 · Fichiers touchés : `docs/SECURITE.md`, `CHECKLIST-RELEASE.md`, `docs/tickets/104-audit-adverse.md`, cette fiche — 4 fichiers.

Exigences : nouvelle **SEC-15** (reprise des données de `presence`) ; SEC-14 (clé d'envoi) ; réponses du porteur du 2026-12-04 **Q1 (a)** (clé téléchargée depuis EAS) et **Q6 (a)** (piste interne, puis déploiement progressif).

Créé le 2026-12-04 (découpage de la migration de `presence`, analyse § 4, § 5, § 7).

## But et contexte

La 2.0.0 est la seule publication où une erreur peut effacer des données réelles. Ce ticket écrit l'exigence de sécurité qui la couvre, les étapes de la checklist de version propres à cette mise à jour, et étend l'audit adverse.

## À lire

- `docs/SECURITE.md` (format des SEC, SEC-10, SEC-11, SEC-14) ; `CHECKLIST-RELEASE.md` (102)
- ADR-010 ; 110, 111, 111b, 112, 113 ; `docs/tickets/104-audit-adverse.md`

## Ce qui change

- **SEC-15** : l'ancienne base n'est jamais modifiée avant la vérification ; lecture sur une copie ; refus étiquetés sans message technique ; aucune valeur dans les journaux ; ordre du démarrage ; fichiers hérités effacés par Tout effacer ; chemins limités au dossier de l'appli. Vérification : tests des 108 à 112, parcours du 113.
- **Checklist** :
  - `versionCode` de la 2.0.0 (20000) supérieur au dernier de `com.jitavision.presence` sur Play (vu par le porteur dans la Console) ;
  - empreinte SHA-256 de la clé d'envoi téléchargée depuis EAS (Q1 a) égale au « Certificat de la clé d'importation » de la Play Console (Intégrité de l'appli) ; copie EAS gardée jusqu'à l'acceptation de la 2.0.0 ;
  - tests 108 à 113 verts sur le commit de la version ;
  - **piste interne** : mise à jour réelle sur l'A55 depuis la 1.1.3 avec des données fictives (Q6 a) ;
  - **production en déploiement progressif** : 10 %, puis 100 % après quelques jours sans incident ; arrêt du déploiement en cas de doute (Q6 a) ;
  - URL de la politique à jour et `site/` téléversé le jour de la production (096, 114).
- **104** : périmètre étendu à la reprise (lecture d'un fichier extérieur, ordre au démarrage, effacements, garde de `e2e.sh`).

## Critères d'acceptation

- [ ] SEC-15 au format des autres exigences, avec sa vérification.
- [ ] Chaque étape de la checklist est vérifiable par une personne seule (où regarder, quoi comparer).
- [ ] `/security-review` lancé sur la branche du jalon ; ses remarques traitées ou notées.

## Tests attendus

- Aucun test de code (documents). `./scripts/test.sh` vert.

## Hors périmètre

- L'audit lui-même (104). Le workflow de version (099).

## Questions prévues

- Plan de zone sensible à valider à la séance de lancement du lot J6-8.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « SEC-15 : reprise des données de l'ancienne version ; checklist de la mise à jour 2.0.0 (115). »

## Actions du porteur hors du dépôt

- Télécharger la clé d'envoi de `presence` (`eas credentials -p android`, profil production), comparer son empreinte dans la Play Console, la poser dans l'environnement GitHub `release` (avant le 099 en production).

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- L. 28 : « 7 jours à 10 % sans signalement d'utilisateur » au lieu de « quelques jours » (`docs/PLAN.md` § 5, décision du porteur du 2026-12-04).
