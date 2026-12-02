# 070 — Écran : podium d'un groupe

Statut : à faire · Jalon : 5 · Zone sensible : non (affiche les marches du 069 sans rien recalculer ; aucune écriture) · Trivial : non

Dépend de : **069** (marches et noms courts) · Fichiers touchés : `src/ui/Podium.tsx` (nouveau), `src/app/stats/groupes/[id].tsx` (section « Podium » au-dessus de « Par membre »), `src/config/libelles/stats.ts` (titre, mention des ex æquo, libellé du lecteur d'écran), `src/appTests/statsPodium.test.tsx` (nouveau), `src/appTests/statsGroup.test.tsx` (l. 91-92 : « Podium masqué jusqu'au jalon 5 » retiré), cette fiche ; si le porteur valide des écarts : `scripts/maquettes.mjs` et `design/maquettes/index.html` (régénérée) — 6 à 8 fichiers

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
- Cas absents de la maquette (Q7 à Q12) :
  - beaucoup d'ex æquo sur une marche (Q7) ;
  - moins de 3 rangs, un seul membre classé (Q8) ;
  - aucun membre classé : groupe sans séance sur la période, que des excusés, aucun membre (Q9) ;
  - mention « Ex æquo au même rang. » (Q10) ;
  - grande taille de texte, tablette, lecteur d'écran (Q11) ;
  - appui sur une marche (Q12).
- Groupe archivé : podium affiché comme le reste de l'écran (historique de la période).
- Aucun nom dans un journal ni une erreur (ABS-04) : seuls l'écran et le lecteur d'écran portent les noms.

## Critères d'acceptation

- [ ] EX-37 : podium du groupe sur la période choisie, ex æquo sur la même marche ; marches et taux identiques à ceux du 069.
- [ ] Ordre visuel 2, 1, 3 ; ordre de lecture 1, 2, 3 au lecteur d'écran, une annonce par marche avec les noms complets (NF-06).
- [ ] Cas des Q7 à Q10 rendus selon les réponses du porteur.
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

Posées à la séance de lancement du lot J5-2 ; recommandation en premier. Q7 à Q10 sont des **écarts de maquette** (cas absents) : toujours posés au porteur.

- **Q7 — Beaucoup d'ex æquo sur une marche** (écart de maquette).
  - (a) **3 noms au plus, puis « + 7 »** sur la marche ; le lecteur d'écran lit tous les noms ; la liste complète reste dans « Par membre ». Recommandée : la marche garde sa forme avec 20 membres à 100 %.
  - (b) Tous les noms, la marche s'allonge.
  - (c) Un compte seul quand il y a plus de 3 noms (« 12 membres »).
- **Q8 — Moins de 3 rangs, ou un seul membre classé** (écart de maquette).
  - (a) **Les 3 marches restent ; une marche sans membre est vide**, sans texte, ignorée du lecteur d'écran. Recommandée : la forme du podium ne change pas d'un groupe à l'autre.
  - (b) Seules les marches occupées, centrées.
- **Q9 — Aucun membre classé** (écart de maquette).
  - (a) **Section « Podium » absente** ; « Par membre » dit déjà « — » ou « Aucun membre sur la période. ». Recommandée : aucun texte nouveau.
  - (b) Section avec « Aucun classement sur la période. ».
- **Q10 — Mention « Ex æquo au même rang. »** (écart de maquette).
  - (a) **Seulement quand une marche a plusieurs membres.** Recommandée : sans ex æquo, la phrase n'explique rien.
  - (b) Toujours, comme la maquette.
- **Q11 — Grande taille de texte, tablette, lecteur d'écran** (décision automatique, à relire) : hauteurs de la maquette (120, 96, 80) en hauteur minimale, la marche grandit avec son texte ; noms sur 2 lignes au plus par membre ; largeur du podium bornée sur la tablette, centrée ; une annonce par marche, par exemple « Rang 1, ex æquo : Léa Michel et Zoé Blanc, 100 % ».
- **Q12 — Appui sur une marche** (décision automatique) : aucun ; la maquette n'en montre pas et « Par membre » ouvre déjà l'écran d'un membre.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : Statistiques d'un groupe : podium des membres par taux de présence sur la période, ex æquo sur la même marche (F-14, EX-37).
- Architecture : `src/ui/Podium.tsx` (marches du podium, rendu seul).
