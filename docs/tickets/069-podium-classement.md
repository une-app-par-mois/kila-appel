# 069 — Domaine : classement du podium d'un groupe

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (calcul affiché : le rang vient du taux de présence, `docs/CADRAGE.md` « Zones sensibles ») · Trivial : non

Dépend de : aucun (statistiques du jalon 2 faites) · Fichiers touchés : `src/domain/podium.ts` (nouveau : rangs, marches, noms courts), `src/domain/podium.test.ts` (nouveau), cette fiche — 3 fichiers ; aucun SQL, aucun dépôt, aucun écran

Découpé le 2026-12-02 (séance de découpage du jalon 5) ; **plan de zone sensible validé par le porteur le 2026-12-02** (calcul pur dans `src/domain/podium.ts`). F-14 est coupé en deux : le calcul (069, zone sensible, relu seul par le porteur) et l'écran (070). Lot prévu : J5-1.

## Contexte

EX-37 : « Classement des membres d'un groupe par taux de présence sur la période, ex æquo au même rang. » L'écran « Statistiques d'un groupe » (ticket 025) lit déjà, en une requête, les membres du groupe sur la période avec leurs comptes par statut (`statsRepo.group`, `MemberStatsRow`). Le podium se calcule sur cette liste, sans nouvelle lecture en base : ce ticket écrit la règle, en domaine pur.

## À lire

- `docs/PRD.md` EX-37, EX-27, RM-01, RM-03 ; `docs/CADRAGE.md` F-14, « Zones sensibles »
- `design/maquettes/` : « Statistiques d'un groupe (podium) » (`scripts/maquettes.mjs`, écran `stats-groupe`, l. 440-447) ; `design/CHARTE.md`
- `src/domain/attendanceRate.ts` (`attendanceRate`, `ratePercent`, `formatRate`) ; `src/data/statsRepo.ts` (`MemberStatsRow`, requête `GROUP` : qui est listé) ; fiches 023 et 025

## Ce qui change

- `src/domain/podium.ts` : à partir des lignes `MemberStatsRow` d'un groupe, rend **au plus 3 marches**, chacune avec son rang (1, 2, 3), son taux affiché et ses membres.
  - Taux : `attendanceRate` (RM-01 : Présent + Retard sur Présent + Retard + Absent ; Excusé hors calcul). Un membre sans taux (« — » : aucune séance comptée, ou que des excusés) n'est pas classé.
  - Ex æquo : même **pourcentage affiché** (`ratePercent`), donc même marche (Q3).
  - Rangs **qui se suivent** (1, 1, 2, 3), comme la maquette : Léa M. et Zoé B. à 100 % au rang 1, Emma D. à 96 % au rang 2 (Q2).
  - Membres d'une marche rangés par nom affiché.
  - Nom court de la maquette : prénom, puis initiale du nom suivie d'un point (« Emma D. »). Initiale : premier caractère visible du nom, accent gardé (« Évrard » → « É. »). Deux membres du podium qui auraient le même nom court s'affichent en nom complet (Q5).
  - Membres classés : ceux de la liste « Par membre » (inscrits au groupe pendant la période, RM-03), **sauf les archivés** (Q1 : exclus du podium, gardés dans « Par membre » avec « Archivé »). Un membre passé dans un autre groupe en cours de saison (Léa Michel dans `statsSeed`) est classé sur ses séances dans ce groupe, comme dans la liste (décision automatique).
  - Période : celle de l'écran (saison, mois, dates libres), sans calcul de plus.
- Aucun nom dans un journal ni une erreur (ABS-04) : le domaine ne journalise rien.

## Critères d'acceptation

- [ ] EX-37, RM-01 : rang par taux de présence sur la période ; Retard compte comme Présent, Excusé n'entre pas ; un membre sans taux n'est pas classé.
- [ ] EX-37 : deux membres au même pourcentage affiché sont au même rang ; les rangs suivants se suivent (Q2).
- [ ] 3 marches au plus ; moins de 3 taux différents → moins de marches ; aucun membre classé → aucune marche.
- [ ] Nom court « Prénom N. », nom complet en cas de doublon sur le podium (Q5).
- [ ] Calcul en nombres entiers (comme `attendanceRate.ts`) ; 500 membres classés sans lecture en base (NF-08).

## Tests attendus

- `src/domain/podium.test.ts`, chaque nom de test avec `F-14` ou `EX-37` :
  - jeu de la maquette (100, 100, 96, 92, 64) → marches 1 (deux membres), 2, 3 ;
  - Retard et Excusé (RM-01) ; membre avec que des excusés ; membre sans séance ;
  - 1, 2 puis 3 taux différents ; aucun membre ; un seul membre ;
  - beaucoup d'ex æquo (20 membres à 100 %) : une marche, 20 membres ;
  - deux taux exacts différents au même pourcentage affiché (199/200 et 299/300 : « 99 % » tous les deux, même rang) ;
  - membre archivé avec un taux : absent des marches (Q1) ;
  - noms courts : accent, nom composé (« Le Gall » → « L. »), prénom composé, doublon de nom court ;
  - jeu de `statsSeed` (Poussins, saison) : classement recalculé à la main dans la PR.
- `/security-review` et relecture du porteur avant la fusion (zone sensible).

## Hors périmètre

- L'écran et le rendu des marches (070).
- Le podium dans le rapport PDF (F-09) ou l'export CSV : absent de la maquette et du PRD.
- Un seuil de séances minimum pour être classé (Q4 : aucun seuil, décision du porteur du 2026-12-02).

## Questions prévues

Séance de découpage du jalon 5 (2026-12-02) : Q1 à Q6 répondues par le porteur, recommandation retenue partout ; plan de zone sensible validé. Détail dans « Décisions ».

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage de F-14 | Un ticket (environ 8 fichiers, tout en zone sensible) ; calcul (069) et écran (070) | Deux tickets : 069 (calcul pur, zone sensible), 070 (écran) | Le porteur ne relit que le calcul ; chaque ticket sous 10 fichiers | à relire |
| Q1 — Membres archivés sur le podium | Exclus du podium ; classés comme les autres | Exclus du podium, gardés dans « Par membre » avec « Archivé » | Le podium montre le groupe actuel | décidée par le porteur le 2026-12-02 |
| Q2 — Rangs après des ex æquo | Rangs qui se suivent (1, 1, 2, 3) ; rangs sportifs (1, 1, 3) | Rangs qui se suivent, comme la maquette | Maquette (Emma D. au rang 2) | décidée par le porteur le 2026-12-02 |
| Q3 — Ex æquo | Pourcentage affiché ; taux exact | Pourcentage affiché (`ratePercent`) | Deux membres affichés « 99 % » sur la même marche | à relire |
| Q4 — Seuil de séances pour être classé | Aucun seuil ; seuil (moitié des séances) | Aucun seuil (EX-37 à la lettre) | Règle simple pour la v1, aucune RM nouvelle | décidée par le porteur le 2026-12-02 |
| Q5 — Nom court | « Prénom N. » ; nom complet | « Prénom N. » (initiale visible, accent gardé) ; nom complet pour deux membres du podium au même nom court ; membres d'une marche rangés par nom affiché | Maquette (« Emma D. », « Léa M. · Zoé B. ») | à relire |
| Q6 — ABS-08 | Rien à changer ; mention dans la politique | Rien à changer à la politique ni aux déclarations des stores ; une ligne dans `docs/CONFORMITE.md` à l'intégration | Calcul à l'affichage, rien d'enregistré, aucun champ nouveau | décidée par le porteur le 2026-12-02 |
| Membre passé dans un autre groupe | Classé sur ses séances du groupe ; exclu | Classé, comme dans « Par membre » (RM-03) | Même liste que l'écran | à relire |
| Période | Celle de l'écran ; saison seule | Celle de l'écran (saison, mois, dates libres) | EX-37 « sur la période » | à relire |
| Membre sans taux (« — ») | Classé en dernier ; non classé | Non classé | RM-01 : pas de taux, pas de rang | à relire |
| Plan de zone sensible | — | Calcul pur dans `src/domain/podium.ts`, sans SQL ni dépôt | — | décidée par le porteur le 2026-12-02 (plan validé) |

## Questions pour le porteur

## À reporter

- CHANGELOG : Statistiques : classement du podium d'un groupe par taux de présence, ex æquo au même rang (F-14, EX-37).
- Conformité (ABS-08, Q6) : une ligne dans `docs/CONFORMITE.md` à l'intégration (podium calculé à l'affichage, rien d'enregistré).
- Architecture : `src/domain/podium.ts` (marches du podium et noms courts, domaine pur, sur les lignes de `statsRepo.group`).
