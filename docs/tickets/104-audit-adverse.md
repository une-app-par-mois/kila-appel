# 104 — Audit adverse avant la version 2.0.0

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (sécurité : lecture du porteur, acceptation de tout problème non corrigé) · Trivial : non

Dépend de : 093 à 102 et 105 à 116 fusionnés dans le groupe (commit figé) · Lot : J6-9 · Fichiers touchés : `AUDIT.md`, cette fiche — 2 fichiers ; chaque problème devient un ticket, numéroté le jour de l'audit après le dernier existant.

Créé à la séance de découpage du jalon 6 (2026-12-03). Repris le 2026-12-04 (ticket 105, ADR-010) : version 2.0.0, mise à jour de `com.jitavision.presence` avec reprise de ses données ; périmètre étendu par le 115.

## Contexte

Critère de sortie du jalon 6 : audit adverse sans problème critique ou élevé ouvert. `CHECKLIST-RELEASE.md` : audit en posture d'attaquant par une session ou un sous-agent qui n'a pas écrit le code, avec le prompt de `AUDIT.md`. `AUDIT.md` est encore le modèle.

## À lire

- `AUDIT.md` (méthode et prompt de référence), `CHECKLIST-RELEASE.md`
- `docs/SECURITE.md`, `docs/CADRAGE.md` (règles absolues, zones sensibles)

## Ce qui change

- Un agent relecteur **neuf** (aucun contexte des tickets) reçoit le prompt de `AUDIT.md` et le commit figé ; il ne corrige rien.
- `AUDIT.md` rempli : en-tête (Ki&La (appel) v2.0.0, date, commit), problèmes (ID, gravité, OWASP, fichier, scénario, statut), résultats des outils (Semgrep, CodeQL, gitleaks, `npm audit` de la PR du jalon), ce que seul l'humain a vu, test hors ligne.
- Points demandés en plus du prompt : lien vers le navigateur (095, décision du porteur au titre d'ABS-01), `release.yml` et secrets (099), site généré pour OVH (096, échappement), et la reprise des anciennes données (`src/data/legacy/`, lecture d'un fichier extérieur, effacement, sauvegardes `.jvpresence` ; périmètre précisé par le 115).

## Critères d'acceptation

- [ ] Audit fait par un agent qui n'a écrit aucun ticket du jalon ; son rapport brut gardé dans la PR du jalon.
- [ ] Chaque problème critique ou élevé a un ticket et est corrigé avant la PR vers `main` ; un problème moyen ou faible non corrigé est accepté par le porteur, avec sa raison.
- [ ] Test hors ligne fait et noté (A55 en mode avion : appel, sauvegarde, pages légales).

## Tests attendus

- Aucun test automatisé propre ; les tickets de correction apportent les leurs.

## Hors périmètre

- Les corrections (un ticket par problème).

## Questions prévues

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (les corrections ont leurs lignes).
- Architecture : rien.

## Actions du porteur hors du dépôt

- Lire l'audit ; accepter ou non chaque problème non corrigé ; faire le test hors ligne sur l'A55.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Relire l'échappement et la CSP du site généré (`siteHtml.ts`, 096) ; plus de `pages.yml` dans le périmètre.
- Relire les contrôles `staticChecksLinks.test.ts` et `staticChecksExternalUrls.test.ts` (095), et `release.yml` (099, SEC-15).
