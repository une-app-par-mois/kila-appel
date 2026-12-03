# 102 — `CHECKLIST-RELEASE.md` adaptée à Android et Google Play

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : oui

Dépend de : aucun (contenu tiré des réponses du 2026-12-03) · Lot : J6-3 · Fichiers touchés : `CHECKLIST-RELEASE.md`, cette fiche — 2 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponses du porteur Q6 (a), Q7 (a), Q8 (a), Q11 (b).

## Contexte

La checklist est générique (template) : rien sur Play, un tag qui « publie », une démo vidéo. Le critère de sortie du jalon 6 exige qu'elle soit cochée. Q11 (b) : le porteur seul en test interne ; le critère du cadrage « un encadrant non technique installe l'appli et fait son premier appel seul » est vérifié **après** la production.

## À lire

- `CHECKLIST-RELEASE.md`, `docs/PLAN.md` § 5, `docs/CONFORMITE.md` § 8, `docs/CADRAGE.md` « Critères de réussite »

## Ce qui change

- Sections ajoutées : **Google Play** (URL de la politique en https sur le domaine propre, Sécurité des données « aucune donnée collectée », public 16+ et politique Familles non déclenchée, classification du contenu, accès à l'appli, publicité : aucune, déclaration de commerçant DSA avant le 1er février 2027) ; **Binaire** (AAB de la release, `versionCode`, audit SEC-02 sur l'AAB, SHA-256 identique au journal, attestation) ; **Lancement** (test interne par le porteur au moins une semaine, aucun défaut bloquant ou majeur ouvert, production par paliers).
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
