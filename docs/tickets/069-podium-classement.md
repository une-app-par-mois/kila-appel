# 069 — Domaine : classement du podium d'un groupe

Statut : à faire · Jalon : 5 · Zone sensible : **oui** (calcul affiché : le rang vient du taux de présence, `docs/CADRAGE.md` « Zones sensibles ») · Trivial : non

Dépend de : aucun (statistiques du jalon 2 faites) · Fichiers touchés : `src/domain/podium.ts` (nouveau : rangs, marches, noms courts), `src/domain/podium.test.ts` (nouveau), cette fiche — 3 fichiers ; aucun SQL, aucun dépôt, aucun écran

Découpé le 2026-12-02 (séance de découpage du jalon 5). F-14 est coupé en deux : le calcul (069, zone sensible, relu seul par le porteur) et l'écran (070). Lot prévu : J5-1.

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
  - Membres classés : ceux de la liste « Par membre » (inscrits au groupe pendant la période, RM-03), selon la réponse à Q1 pour les archivés. Un membre passé dans un autre groupe en cours de saison (Léa Michel dans `statsSeed`) est classé sur ses séances dans ce groupe, comme dans la liste (décision automatique).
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
  - archivés selon Q1 ;
  - noms courts : accent, nom composé (« Le Gall » → « L. »), prénom composé, doublon de nom court ;
  - jeu de `statsSeed` (Poussins, saison) : classement recalculé à la main dans la PR.
- `/security-review` et relecture du porteur avant la fusion (zone sensible).

## Hors périmètre

- L'écran et le rendu des marches (070).
- Le podium dans le rapport PDF (F-09) ou l'export CSV : absent de la maquette et du PRD.
- Un seuil de séances minimum pour être classé, sauf réponse contraire du porteur à Q4.

## Questions prévues

Posées à la séance de lancement du lot J5-1 (plan de zone sensible) ; recommandation en premier.

- **Q1 — Membres archivés sur le podium** (réservée : interprétation d'EX-37, choix de produit). La liste « Par membre » garde un membre archivé qui a une présence comptée, avec la mention « Archivé ».
  - (a) **Exclus du podium**, gardés dans « Par membre » : le podium montre le groupe actuel ; un membre parti n'y prend pas la place d'un présent. Recommandée.
  - (b) Classés comme les autres : même liste que « Par membre ».
- **Q2 — Rangs après des ex æquo** (suivre la maquette, à confirmer).
  - (a) **Rangs qui se suivent (1, 1, 2, 3)**, comme la maquette (Emma D. au rang 2 après deux ex æquo au rang 1) : 3 taux différents sur le podium. Recommandée.
  - (b) Rangs sportifs (1, 1, 3) : la 2e marche reste vide ; écart avec la maquette.
- **Q3 — Ex æquo sur le pourcentage affiché ou le taux exact** (décision automatique, à relire).
  - (a) **Pourcentage affiché** : deux membres affichés « 99 % » sont sur la même marche. Recommandée.
  - (b) Taux exact : 299/300 devant 199/200, alors que les deux affichent « 99 % ».
- **Q4 — Seuil de séances pour être classé** (réservée : règle métier nouvelle, RM à ajouter au PRD).
  - (a) **Aucun seuil**, EX-37 à la lettre : un membre à 1 séance sur 1 est à 100 %. Recommandée pour la v1.
  - (b) Seuil : par exemple, au moins la moitié des séances du groupe sur la période.
- **Q5 — Nom court** (décision automatique, à relire) : « Prénom N. » comme la maquette ; nom complet pour deux membres du podium au même nom court.
- **Q6 — ABS-08** (réservée : données et conformité) : le podium se calcule à l'affichage et n'enregistre rien.
  - (a) **Rien à changer** à la politique de confidentialité ni aux déclarations des stores ; une ligne dans `docs/CONFORMITE.md` à l'intégration, comme au jalon 4. Recommandée.
  - (b) Mentionner le classement dans la politique de confidentialité (jalon 6).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : Statistiques : classement du podium d'un groupe par taux de présence, ex æquo au même rang (F-14, EX-37).
- Architecture : `src/domain/podium.ts` (marches du podium et noms courts, domaine pur, sur les lignes de `statsRepo.group`).
