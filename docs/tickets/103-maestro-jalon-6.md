# 103 — Campagne Maestro du jalon 6 et audit SEC-02 du binaire de version

Statut : à faire · Jalon : 6 · Zone sensible : non · Trivial : non

Dépend de : 095, 097, 098, 106 à 116 (et tous les tickets qui touchent l'appli) · Lot : J6-9 · Fichiers touchés : cette fiche (résultats) — 1 fichier ; un parcours en échec devient un ticket.

Créé à la séance de découpage du jalon 6 (2026-12-03). Repris le 2026-12-04 (ticket 105, ADR-010) : paquet `com.jitavision.presence`, version 2.0.0.

## Contexte

Comme aux jalons 5 et 5b (071, 077) : campagne complète sur l'APK `com.jitavision.presence` de la CI de la branche du jalon (parcours renommés par les 107a à 107c, parcours de mise à jour du 113 compris), émulateur seul à 411x914, pages légales comprises (095). En plus : audit SEC-02 du binaire de version (AAB du 098, construit en local avec la clé jetable) pour vérifier qu'il a les mêmes permissions que l'APK de la CI.

## À lire

- `docs/tickets/077-maestro-jalon-5b.md`, `ETAT.md` (verrou de l'émulateur, taille de référence, tags `calendrier`)
- `scripts/e2e.sh`, `.maestro/`

## Ce qui change

- Rien dans le code : campagne, mesures, résultats.

## Critères d'acceptation

- [ ] Tous les parcours verts, `pages-legales` compris ; NF-01 relevé.
- [ ] SHA-256 de l'APK testé identique au journal de la CI.
- [ ] Audit SEC-02 sur l'APK et sur l'AAB : mêmes permissions, INTERNET absente.
- [ ] Émulateur laissé à 411x914.

## Tests attendus

- `scripts/e2e.sh` sur l'APK de la CI ; `node scripts/audit-apk.js` sur les deux binaires.

## Hors périmètre

- Prétest sur l'A55 (porteur), par la piste interne de Play seulement : aucun APK de test de `com.jitavision.presence` sur l'A55 (l'ancienne version y tient de vraies données, décision du porteur du 2026-12-04).

## Questions prévues

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien.
- Architecture : rien.

## Actions du porteur hors du dépôt

- Aucune pour la campagne ; le prétest sur l'A55 reste à faire avant la production (`docs/PLAN.md` § 5).

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Ajouter `pages-legales` à `flowsOrder` de `.maestro/config.yaml` et vérifier que la campagne le lance (095).
- Corriger le commentaire de `src/config/legal/familyNotice.ts` (« affiché au 095 » : le modèle n'est pas affiché dans l'appli) et faire refuser un identifiant inconnu par `pageUrl` de `site.ts` (revue du 095, F4), s'il reste de la place ; sinon un ticket.
