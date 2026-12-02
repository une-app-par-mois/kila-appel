# 069 — Domaine : classement du podium d'un groupe

Statut : fusionné dans le groupe (PR #189) · Jalon : 5 · Zone sensible : **oui** (calcul affiché : le rang vient du taux de présence, `docs/CADRAGE.md` « Zones sensibles ») · Trivial : non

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

Séance de découpage du jalon 5 (2026-12-02) : Q1, Q2, Q4 et Q6 répondues par le porteur ; Q3 et Q5 en décision automatique, à relire ; plan de zone sensible validé. Détail dans « Décisions ».

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Découpage de F-14 | Un ticket (environ 8 fichiers, tout en zone sensible) ; calcul (069) et écran (070) | Deux tickets : 069 (calcul pur, zone sensible), 070 (écran) | Le porteur ne relit que le calcul ; chaque ticket sous 10 fichiers | à relire |
| Q1 — Membres archivés sur le podium | Exclus du podium ; classés comme les autres | Exclus du podium, gardés dans « Par membre » avec « Archivé » | Le podium montre le groupe actuel | décidée par le porteur le 2026-12-02 |
| Q2 — Rangs après des ex æquo | Rangs qui se suivent (1, 1, 2, 3) ; rangs sportifs (1, 1, 3) | Rangs qui se suivent, comme la maquette | Maquette (Emma D. au rang 2) | décidée par le porteur le 2026-12-02 |
| Q3 — Ex æquo | Pourcentage affiché ; taux exact | Pourcentage affiché (`ratePercent`) | Deux membres affichés « 99 % » sur la même marche | décision automatique, à relire |
| Q4 — Seuil de séances pour être classé | Aucun seuil ; seuil (moitié des séances) | Aucun seuil (EX-37 à la lettre) | Règle simple pour la v1, aucune RM nouvelle | décidée par le porteur le 2026-12-02 |
| Q5 — Nom court | « Prénom N. » ; nom complet | « Prénom N. » (initiale visible et en majuscule, accent gardé) ; nom complet pour un membre du podium qui a un homonyme de nom court parmi **tous les membres classables du groupe** (hors archivés et sans taux), même hors du podium ; membres d'une marche rangés par nom affiché. Limite : deux membres au même nom complet s'affichent tous deux en nom complet, sans autre distinction | Maquette (« Emma D. », « Léa M. · Zoé B. ») ; « Emma D. » seul sur le podium serait ambigu si une autre Emma D. est dans le groupe | décision automatique, à relire ; changée après contradiction (homonymes cherchés dans le groupe, plus seulement sur le podium) |
| Q6 — ABS-08 | Rien à changer ; mention dans la politique | Rien à changer à la politique ni aux déclarations des stores ; une ligne dans `docs/CONFORMITE.md` à l'intégration | Calcul à l'affichage, rien d'enregistré, aucun champ nouveau | décidée par le porteur le 2026-12-02 |
| Membre passé dans un autre groupe | Classé sur ses séances du groupe ; exclu | Classé, comme dans « Par membre » (RM-03) | Même liste que l'écran | à relire |
| Période | Celle de l'écran ; saison seule | Celle de l'écran (saison, mois, dates libres) | EX-37 « sur la période » | à relire |
| Membre sans taux (« — ») | Classé en dernier ; non classé | Non classé | RM-01 : pas de taux, pas de rang | à relire |
| Plan de zone sensible | — | Calcul pur dans `src/domain/podium.ts`, sans SQL ni dépôt | — | décidée par le porteur le 2026-12-02 (plan validé) |
| Forme du résultat (069, codage) | Marche avec rang, pourcentage, texte du taux et membres ; pourcentage seul | `PodiumStep` : `rank`, `percent`, `label` (« 96 % » par `formatRate`, espace insécable) ; chaque membre a `memberId`, `name` (nom affiché) et `fullName` (lecteur d'écran, Q11) | Le 070 n'a rien à recalculer ni à reformater | à relire |
| Type d'entrée (069, codage) | Importer `MemberStatsRow` de `data` ; type propre au domaine | `PodiumRow` dans `podium.ts`, même forme que `MemberStatsRow` (compatible sans conversion) | CONV-10 : `domain` n'importe pas `data` | à relire |
| Doublon de nom court (069, codage) | Égalité exacte ; même forme Unicode (NFC) ; égalité sans accents ni casse | Même forme Unicode (NFC), sans U+200C, U+200D ni U+FE0F, retirés de la clé seulement et gardés à l'affichage : « Zoé » composé et décomposé, ou « Emma » suivi de U+200C et « Emma », sont des homonymes ; « Lea M. » et « Léa M. » n'en sont pas | Q5 vise deux noms qui s'affichent pareil ; sans accents, deux noms visiblement différents passeraient en nom complet | à relire ; changée après revue (caractères sans chasse retirés de la clé) |
| Initiale (069, codage) | Premier point de code visible ; premier caractère visible avec ce qui s'y attache | Premier caractère visible (règle `hasVisible` de SEC-06), mis en majuscule (`toLocaleUpperCase('fr-FR')` : « Emma de Villiers » → « Emma D. »), avec les marques combinantes, U+200C, U+200D, U+FE0F et la teinte de peau qui le suivent ; après U+200D, l'émoji suivant seulement si le départ est un émoji (jamais un espace ni un invisible) ; deux indicateurs régionaux forment un drapeau. Hors de portée, sans `Intl.Segmenter` (disponibilité sur Hermes non vérifiée) : hangul décomposé (jamos) et conjoints devanagari, coupés au premier point de code | « É » décomposé, un émoji composé ou un drapeau ne sont pas coupés en deux | à relire ; changée après contradiction (majuscule) et après revue (U+200D, drapeaux) |
| Nom complet (069, codage) | Prénom et nom joints ; comme `shortName` | Comme `shortName` : prénom seul si le nom n'a aucun caractère visible, sans espace parasite | Même règle pour les deux noms | à relire ; changée après revue |
| Nom sans caractère visible (069, codage) | « Prénom . » ; prénom seul | Prénom seul | Cas refusé à la saisie (SEC-06) ; jamais un point isolé | à relire |
| Ordre dans une marche à nom affiché égal (069, codage) | Par identifiant ; ordre d'arrivée | Par nom affiché (`Intl.Collator('fr')`, base, comme `byName`), puis par identifiant | Ordre stable d'un affichage à l'autre | à relire |
| Test sur `statsSeed` (069, codage) | Test sur la base (`statsRepo.group`) ; comptes recopiés des tableaux du jeu | Comptes recopiés à la main dans `podium.test.ts` (les mêmes que `statsRepo.test.ts`) ; attendu : rang 1 « Léa M. · Zoé B. » 100 %, rang 2 « Hugo M. » 64 % | Plan validé : 3 fichiers, aucun test de dépôt ; CONV-10 ; le parcours réel est vérifié au 071 | à relire |

## Questions pour le porteur

| Question | Options (recommandation en premier) | Appliqué | État |
| --- | --- | --- | --- |
| Membre passé dans un autre groupe en cours de saison (Léa Michel dans `statsSeed`, classée à 100 % au podium de Poussins sur 7 séances) | (a) **recommandé** : garder le comportement actuel, classé sur ses séances du groupe comme dans « Par membre » (RM-03) ; (b) ne classer que les membres encore inscrits au groupe à la fin de la période | (a), comportement actuel inchangé | décidée par le porteur le 2026-12-02 (relecture) : (a) garder |
| Membre à 0 % sur une marche (moins de 3 taux différents au-dessus) | (a) **recommandé** : garder, un taux de 0 % est un taux (EX-37, Q4 : aucun seuil) ; (b) ne pas classer un taux de 0 % | (a), comportement actuel inchangé | décidée par le porteur le 2026-12-02 (relecture) : (a) garder |

## À reporter

- CHANGELOG : Statistiques : classement du podium d'un groupe par taux de présence, ex æquo au même rang (F-14, EX-37).
- Conformité (ABS-08, Q6) : une ligne dans `docs/CONFORMITE.md` à l'intégration (podium calculé à l'affichage, rien d'enregistré).
- Architecture : `src/domain/podium.ts` (marches du podium et noms courts, domaine pur, sur les lignes de `statsRepo.group`).

## Résultats

- `src/domain/podium.ts` (nouveau) : `podium(rows)` rend au plus 3 marches (`PodiumStep`), `shortName(prénom, nom)` le nom court ; aucun SQL, aucun journal.
- `src/domain/podium.test.ts` (nouveau) : 24 tests, chacun cité `EX-37` ou `F-14` ; couverture de `podium.ts` : 100 % des lignes, 93 % des branches (replis `?? 0` défensifs). Corrections de revue et de contradiction : homonymes dans le groupe, clé sans U+200C, U+200D ni U+FE0F, initiale en majuscule, U+200D et drapeaux, nom complet sans espace parasite, départage par identifiant vérifié (identifiant le plus grand en entrée d'abord), erreur ABS-04 vérifiée par un motif exact.
- Jeu `statsSeed`, Poussins sur la saison, recalculé à la main : Zoé 13/13 = 100 % ; Léa 7/7 = 100 % (séances de Poussins seulement, RM-03) ; Hugo 7/11 = 64 % (6 P + 1 R sur 11, 1 E hors calcul) ; Jules 11/12 = 92 % mais archivé (Q1, exclu) ; Emma que des excusés (non classée). Podium : rang 1 « Léa M. · Zoé B. » 100 %, rang 2 « Hugo M. » 64 %.
- `./scripts/test.sh` vert. Un premier passage a vu échouer la mesure NF-08 de `reportGridRepo.test.ts` (2 372 ms pour 2 000), sans rapport avec ce ticket (trois agents en parallèle sur le poste) ; vert au passage suivant.
- Non vérifié : le rendu (070), le téléphone, la vitesse sur Hermes ; `normalize('NFC')` est déjà employé par l'import (`memberImport.ts`), non revérifié sur Hermes ici.

