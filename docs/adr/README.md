# Décisions d'architecture (ADR)

Un fichier par décision structurante : contexte, décision, options écartées, conséquences. Une décision acceptée n'est jamais modifiée : une nouvelle la remplace et le dit.

- [ADR-001](ADR-001-expo-sdk-58.md) — Expo SDK 58, development build, dépendances minimales
- [ADR-002](ADR-002-sqlite-seul.md) — SQLite pour les données et les réglages, sans ORM
- [ADR-003](ADR-003-schema-complet.md) — Schéma complet de la v1 dès la migration 1
- [ADR-004](ADR-004-seances-calculees.md) — Séances calculées à la volée
- [ADR-005](ADR-005-pas-de-chiffrement.md) — Pas de chiffrement applicatif
- [ADR-006](ADR-006-etat-react.md) — État de l'interface avec React seul
- [ADR-007](ADR-007-notifications-locales.md) — Relance par notifications locales, sans jeton push
- [ADR-008](ADR-008-tests-donnees-node-sqlite.md) — Tests de la couche données avec node:sqlite
- [ADR-009](ADR-009-builds-github-actions.md) — Binaires construits sur GitHub Actions uniquement
- [ADR-010](ADR-010-reprise-presence.md) — Ki&La 2.0.0 met à jour `com.jitavision.presence` et reprend ses données (accepté le 2026-12-04, ticket 105)
