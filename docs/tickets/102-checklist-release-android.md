# 102 — `CHECKLIST-RELEASE.md` adaptée à Android et Google Play

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : oui

Dépend de : aucun (contenu tiré des réponses du 2026-12-03) · Lot : J6-7 · Fichiers touchés : `CHECKLIST-RELEASE.md`, cette fiche — 2 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur Q6 (a), Q7 (a), Q8 (a), Q11 (b). Repris le 2026-12-04 (ticket 105, ADR-010) : version **2.0.0**, mise à jour de `com.jitavision.presence` (Q1 a, Q6 a) ; les étapes propres à la mise à jour (reprise des données) sont ajoutées par le 115.

## Contexte

La checklist est générique (template) : rien sur Play, un tag qui « publie », une démo vidéo. Le critère de sortie du jalon 6 exige qu'elle soit cochée. Q11 (b) : le porteur seul en test interne ; le critère du cadrage « un encadrant non technique installe l'appli et fait son premier appel seul » est vérifié **après** la production.

## À lire

- `CHECKLIST-RELEASE.md`, `docs/PLAN.md` § 5, `docs/CONFORMITE.md` § 8, `docs/CADRAGE.md` « Critères de réussite »

## Ce qui change

- Sections ajoutées : **Google Play** (fiche existante de `com.jitavision.presence` mise à jour, aucune création ; URL de la politique en https sur `kila.jitavision.com`, chez OVH, Sécurité des données « aucune donnée collectée », public 16+ et politique Familles non déclenchée, classification du contenu, accès à l'appli, publicité : aucune, déclaration de commerçant DSA avant le 1er février 2027) ; **Binaire** (AAB de la release du tag `v2.0.0`, `versionCode` 20000 supérieur au dernier de Play, signataire de l'AAB égal à l'empreinte SHA-256 de la clé d'envoi téléchargée depuis EAS et au certificat de la clé d'importation de la Console, audit SEC-02 sur l'AAB, SHA-256 identique au journal, attestation) ; **Lancement** (piste interne : mise à jour réelle sur l'A55 du porteur par Play, jamais par un APK de test, au moins une semaine ; aucun défaut bloquant ou majeur ouvert ; production à 10 %, puis 100 % après 7 jours sans signalement ni alerte Android Vitals, `docs/PLAN.md` § 5 ; retour en arrière : arrêt du déploiement puis version 2.0.x).
- Lignes iOS et démo vidéo marquées « jalon 7 » ou « après la production » ; critère « encadrant non technique » marqué « après la production (Q11 b) ».

## Critères d'acceptation

- [ ] Chaque action du CONFORMITE § 8 pour Android a sa case.
- [ ] Aucune case ne demande une donnée personnelle à écrire dans le dépôt.

## Tests attendus

- Relecture ; `./scripts/test.sh` vert.

## Hors périmètre

- Cocher la checklist (PR de version, à l'intégration).

## Questions prévues

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien.
- Architecture : rien.

## Actions du porteur hors du dépôt

- Valider la checklist.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Une relance de la tâche `publish` de `release.yml` crée un second brouillon de release, à supprimer à la main (revue du 099, F4).
- Un échec de la release se corrige par un nouveau tag (`v2.0.1`), jamais en déplaçant le tag (099).
- Geste d'approbation de l'environnement `release` : vérifier que le SHA affiché est celui de `main` (099, SECURITE §5).

## Reports du lot J6-5b (intégration du 2026-12-04)

- `CHECKLIST-RELEASE.md` (100) : au tag, déplacer dans la section 2.0.0 du CHANGELOG toutes les entrées de « Non publié », puis poser la date.
- Aucune construction du jalon sur la piste interne avant la fusion du 111b (`upgradeFailed` bloquant jusque-là).
