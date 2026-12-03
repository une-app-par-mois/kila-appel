# 070 — Écran : podium d'un groupe

Statut : fusionné dans le groupe (PR #193) · Jalon : 5 · Zone sensible : non (affiche les marches du 069 sans rien recalculer ; aucune écriture) · Trivial : non

Dépend de : **069** (marches et noms courts) · Fichiers touchés : `src/ui/Podium.tsx` (nouveau), `src/app/stats/groupes/[id].tsx` (section « Podium » au-dessus de « Par membre »), `src/config/libelles/stats.ts` (titre, mention des ex æquo, libellé du lecteur d'écran), `src/appTests/statsPodium.test.tsx` (nouveau), `src/appTests/statsGroup.test.tsx` (l. 91-92 : « Podium masqué jusqu'au jalon 5 » retiré), cette fiche ; `scripts/maquettes.mjs` et `design/maquettes/index.html` (régénérée) si les cas Q7 à Q10 y sont dessinés — 6 à 8 fichiers

Découpé le 2026-12-02 (séance de découpage du jalon 5). Lot prévu : J5-2.

## Contexte

EX-37, maquette « Statistiques d'un groupe (podium) » : sous le titre et la période, une section « Podium » avec trois marches dans l'ordre 2, 1, 3 (la plus haute au milieu), chacune avec son rang, le ou les noms courts (ex æquo joints par « · ») et le taux ; dessous, « Ex æquo au même rang. ». Puis « Par membre », déjà fait au ticket 025. La maquette ne montre qu'un cas plein : tout le reste est listé ci-dessous.

## À lire

- `design/maquettes/` : « Statistiques d'un groupe (podium) » ; `scripts/maquettes.mjs` l. 440-447 (écran) et l. 693 (`.podium`, `.marche`, hauteurs 120, 96 et 80, fond `--quad`, rayon 8 en haut) ; `design/CHARTE.md` ; `design/jetons.json`
- `docs/PRD.md` EX-37, EX-27, RM-01, NF-05, NF-06, NF-08
- Fiches 025 (écran du groupe) et 069 (marches) ; `src/app/stats/groupes/[id].tsx`

## Ce qui change

- `src/ui/Podium.tsx` : trois colonnes dans l'ordre 2, 1, 3, alignées en bas ; rang en chiffres (Plex Mono 20, Encre), noms courts, taux (`formatRate`, Plex Mono) ; fond `quadrillage`, coins hauts arrondis (jetons existants, `theme.ts` non touché).
- Écran du groupe : section « Podium » entre le sous-titre et « Par membre », pour la période de l'écran ; la liste « Par membre » ne change pas.
- Cas absents de la maquette (réponses du porteur du 2026-12-02 et décisions automatiques) :
  - beaucoup d'ex æquo : 3 noms au plus sur une marche, puis « + N » ; le lecteur d'écran lit tous les noms (Q7) ;
  - moins de 3 rangs, un seul membre classé : les 3 marches restent, une marche vide n'a pas de texte et le lecteur d'écran l'ignore (Q8) ;
  - aucun membre classé (groupe sans séance sur la période, que des excusés, aucun membre, que des archivés) : section « Podium » absente (Q9) ;
  - « Ex æquo au même rang. » seulement si une marche a plusieurs membres (Q10) ;
  - grande taille de texte, tablette, lecteur d'écran (Q11) ;
  - aucun appui sur une marche (Q12).
- Groupe archivé : podium affiché comme le reste de l'écran (historique de la période).
- Aucun nom dans un journal ni une erreur (ABS-04) : seuls l'écran et le lecteur d'écran portent les noms.

## Critères d'acceptation

- [ ] EX-37 : podium du groupe sur la période choisie, ex æquo sur la même marche ; marches et taux identiques à ceux du 069.
- [ ] Ordre visuel 2, 1, 3 ; ordre de lecture 1, 2, 3 au lecteur d'écran, une annonce par marche avec les noms complets (NF-06).
- [ ] Q7 : 3 noms puis « + N », tous lus ; Q8 : 3 marches toujours, vide ignorée du lecteur d'écran ; Q9 : section absente sans membre classé ; Q10 : mention seulement avec des ex æquo.
- [ ] Grande taille de texte : rien de coupé, marches qui grandissent ; tablette en portrait (NF-05).
- [ ] Écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/appTests/statsPodium.test.tsx` (`statsSeed`, `F-14` dans le nom des tests) : podium de Poussins sur la saison (noms courts, rangs, taux) ; période « Ce mois » et dates libres ; beaucoup d'ex æquo ; moins de 3 rangs ; aucun membre classé ; annonces du lecteur d'écran ; aucun `console.*` avec un nom (ABS-04).
- `src/appTests/statsGroup.test.tsx` : l'assertion « Podium masqué » est retirée, le reste inchangé.
- À la main (prétest du jalon 5, sur l'A55) : podium conforme à la maquette, grande taille de texte, TalkBack, tablette.

## Hors périmètre

- La règle du classement (069).
- Le podium dans l'onglet Stats, le rapport PDF ou l'export CSV.
- Toute animation ou couleur de médaille : absentes de la charte.

## Questions prévues

Séance de découpage du jalon 5 (2026-12-02) : Q7 à Q10 (écarts de maquette) répondues par le porteur, recommandation retenue ; Q11 et Q12 gardées en décisions automatiques. Détail dans « Décisions ».

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Q7 — Beaucoup d'ex æquo sur une marche | 3 noms puis « + N » ; tous les noms ; un compte seul | 3 noms au plus, puis « + N » ; le lecteur d'écran lit tous les noms | La marche garde sa forme ; la liste complète est dans « Par membre » | décidée par le porteur le 2026-12-02 |
| Q8 — Moins de 3 rangs | 3 marches toujours ; marches occupées seules | 3 marches toujours ; une marche vide sans texte, ignorée du lecteur d'écran | Forme du podium stable d'un groupe à l'autre | décidée par le porteur le 2026-12-02 |
| Q9 — Aucun membre classé | Section absente ; texte « Aucun classement » | Section « Podium » absente | Aucun texte nouveau | décidée par le porteur le 2026-12-02 |
| Q10 — « Ex æquo au même rang. » | Seulement avec des ex æquo ; toujours | Seulement si une marche a plusieurs membres | Sans ex æquo, la phrase n'explique rien | décidée par le porteur le 2026-12-02 |
| Q11 — Grande taille de texte, tablette, lecteur d'écran | — | Hauteurs 120, 96, 80 en hauteur minimale ; noms sur 2 lignes au plus ; largeur bornée et centrée sur la tablette ; ordre visuel 2, 1, 3 ; une annonce par marche, lue 1, 2, 3, noms complets | NF-05, NF-06 | à relire |
| Q12 — Appui sur une marche | Aucun ; ouvre le membre | Aucun | Absent de la maquette ; « Par membre » ouvre déjà le membre | à relire |
| D1 (codage) — Ordre 2, 1, 3 à l'écran, 1, 2, 3 au lecteur d'écran | Marches 1 et 2 dans une rangée inversée, puis la 3 ; ordre d'accessibilité forcé par marche ; une seule annonce pour tout le podium | Rangée inversée | Ordre de l'arbre = ordre de lecture, sans API propre à une plateforme ; une annonce par marche (Q11) | à relire |
| D2 (codage) — Annonce d'une marche | « Rang 1, Léa Michel, Zoé Blanc, 100 % » ; « Premier : … » | « Rang N, noms complets, taux » | Court, sans ordinal à accorder ; même forme que les lignes lues d'un bloc | à relire |
| D3 (codage) — Place du « + N » (Q7) | Sur sa propre ligne sous les noms ; à la suite des noms | Sur sa propre ligne | Avec les noms limités à 2 lignes, « + N » à la suite serait coupé par les points de suspension | à relire |
| D4 (codage) — Rayon 8 et hauteurs 120, 96, 80 | Constantes de la maquette dans `Podium.tsx` ; nouveaux jetons | Constantes, commentées par la classe de la maquette | La fiche exclut de toucher `theme.ts` ; aucun jeton existant ne vaut 8 | à relire |
| D5 (codage) — Erreur du calcul du podium | Section absente, journal `PODIUM_FAILED` avec l'identifiant du groupe ; message d'erreur à l'écran | Section absente, journal sans nom ni texte d'erreur (ABS-04) | « Par membre » reste utilisable ; aucun texte nouveau | à relire |
| D6 — Cas Q7 à Q10 dans la maquette | Ne pas les dessiner (décrits ici) ; les dessiner et régénérer la page | Non dessinés ; `scripts/maquettes.mjs` et `design/maquettes/index.html` inchangés | La fiche ne les prévoit que « si » ; réponses du porteur écrites ci-dessus | décidée par le porteur le 2026-12-02 : dessins gardés, après un coup d'œil du porteur à la page |

## Questions pour le porteur

Aucune.

## Résultats

- `src/ui/Podium.tsx` (nouveau) : 3 marches, ordre visuel 2, 1, 3, lecture 1, 2, 3 ; marche vide ignorée ; 3 noms puis « + N » ; mention des ex æquo seulement s'il y en a.
- Écran du groupe : section « Podium » dans une carte, entre le sous-titre et « Par membre », absente si personne n'est classé ou si le calcul échoue.
- Tests : `src/appTests/statsPodium.test.tsx` (9 tests F-14) ; `statsGroup.test.tsx` : assertion « Podium masqué » retirée.
- Non vérifié : rendu sur téléphone et tablette, grande taille de texte, ordre réel de TalkBack et VoiceOver (VoiceOver peut suivre la position à l'écran plutôt que l'arbre) : au prétest du jalon 5.

## À reporter

- CHANGELOG : Statistiques d'un groupe : podium des membres par taux de présence sur la période, ex æquo sur la même marche (F-14, EX-37).
- Architecture : `src/ui/Podium.tsx` (marches du podium, rendu seul, lu d'un bloc par le lecteur d'écran).
