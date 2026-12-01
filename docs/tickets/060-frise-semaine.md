# 060 — Frise des séances sur l'accueil

Statut : à faire · Jalon : 4 · Zone sensible : non (lecture seule ; les états viennent des règles du 048 et des données du 054) · Trivial : non

Dépend de : **054b** (états en base et séance préparée reprise ; 054 découpé le 2026-11-30), **055** (appel en préparation), **056** (accueil, carte « Maintenant »), **057** (écran « Rétablir la séance ») · Fichiers touchés : `src/domain/strip.ts` (nouveau : séances de la frise et leur état), `src/domain/strip.test.ts` (nouveau), `src/hooks/useStrip.ts` (nouveau), `src/ui/SessionStrip.tsx` (nouveau), `src/app/(tabs)/index.tsx` (frise en haut de l'accueil), `src/config/libelles/accueil.ts`, `src/config/theme.ts` (jetons des états de la frise, si absents), `src/appTests/homeStrip.test.tsx` (nouveau) — 8 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). F-12 était au jalon 5 ; le porteur l'a avancé au jalon 4 le 2026-11-30 (Q1) : c'est l'entrée vers la préparation et vers les séances annulées à venir. Un seul ticket suffit (8 fichiers, aucune écriture) : pas de 060b. Lot prévu : J4-6.

## Contexte

EX-35 : « Sur l'accueil, les séances passées et à venir, chacune marquée faite, manquante ou à venir ; un appui ouvre l'appel ou la séance. » Maquette « Accueil complet (frise et alertes) ».

## À lire

- `design/maquettes/` : « Accueil complet (frise et alertes) », « États vides du lot 2 » (« Frise ») ; `design/CHARTE.md` (états de séance) ; `design/jetons.json`
- `docs/PRD.md` EX-35, EX-09, EX-17, EX-36, EX-38 ; `docs/CADRAGE.md` F-12 ; fiches 048, 054 à 057

## Ce qui change

- `src/domain/strip.ts` : séances de la frise, **28 jours en arrière et 7 en avant** (note de la maquette), d'après les créneaux (hebdomadaires et ponctuels, règles du 048) et les séances en base ; un état par séance : **Fait** (enregistrée), **Appel manquant**, **Maintenant** (séance proposée, EX-09), **Préparée**, **À venir**, **Annulée**, **Non planifiée** ; triées par date et heure ; une séance enregistrée sans créneau (EX-39) apparaît « Fait ».
- `src/ui/SessionStrip.tsx` : défilement horizontal, **centrée sur aujourd'hui** ; chaque pastille : date courte (« Mer 26 »), groupe (ou nom du créneau), état écrit (jamais la couleur seule, NF-06) ; zones d'appui de 44 points.
- Appui (EX-35) : Appel manquant et Maintenant → appel ; À venir et Préparée → appel en préparation (055) ; Fait → détail de la séance ; Annulée et Non planifiée → « Rétablir la séance » (057).
- Accueil : frise sous la recherche du contact d'urgence, au-dessus de « Maintenant » ; sans créneau, l'état vide de la maquette : « Aucun créneau déclaré : la frise se remplira dès votre premier créneau. » avec « Nouveau créneau ».
- La frise suit l'heure (`useLocalNow`) et les écritures (`notifyDataChanged`).
- Report du lot J4-8 (057, fusionné, PR #172) : l'historique s'arrête à aujourd'hui ; **une séance à venir annulée ou non planifiée par erreur ne se rétablit qu'au 060** (appui sur la pastille → « Rétablir la séance », `src/ui/ClosedSession.tsx` dans `seances/[id].tsx`, bouton masqué quand la séance n'est plus due). Une séance commune y est nommée par ses groupes joints (Q17).
- Fichiers pleins (intégration du lot J4-8) : `src/data/sessionsRepo.ts` est à 299 lignes (si la frise y ajoute une lecture, le scinder d'abord, par exemple `sessionsHistoryRepo.ts`) ; `src/staticChecks.test.ts` à 300.

## Critères d'acceptation

- [ ] EX-35 : séances passées et à venir avec leur état ; chaque appui ouvre le bon écran.
- [ ] EX-36, EX-38 : une séance préparée est « Préparée », une annulée « Annulée », une non planifiée « Non planifiée ».
- [ ] La frise s'arrête à 7 jours en avant et 28 en arrière, dans la saison active.
- [ ] NF-06 (état écrit, lecteur d'écran), NF-05 (tablette), NF-08 (500 membres, 3 saisons : la frise ne lit que 35 jours).
- [ ] Écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/domain/strip.test.ts` (heure en paramètre) : chaque état, bornes des 35 jours, ponctuel, séance sans créneau, changement d'heure.
- `src/appTests/homeStrip.test.tsx` : rendu, navigation de chaque état, état vide.

## Hors périmètre

- Podium (F-14, jalon 5).

## Questions prévues

- Séance de découpage du jalon 4 (2026-11-30) : Q1 (frise avancée au jalon 4) reportée.
- À la pré-analyse : comparer l'état « Non planifiée » (absent de la frise de la maquette) avec la maquette ; recommandation : même rendu que « Annulée », libellé « Non planifiée ».

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Frise F-12 (Q1) | Jalon 5 ; jalon 4 | Avancée au jalon 4 ; le jalon 5 ne garde que F-14 | Choix du porteur : la frise est l'entrée vers la préparation et les séances annulées | décidée par le porteur le 2026-11-30 |
| Séance « Non planifiée » sur la frise | Cachée ; montrée | Montrée, rendu d'« Annulée », libellé « Non planifiée » | EX-38 : distinguée ; état absent de la maquette, à comparer | prévue, à relire |
| Séance sans créneau (EX-39) sur la frise | Cachée ; « Fait » | « Fait » | Elle compte comme les autres (EX-39) | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Accueil : frise des séances (28 jours passés, 7 à venir), chacune marquée faite, manquante, préparée, à venir ou annulée (F-12, EX-35).
- Architecture : `src/domain/strip.ts`, `src/hooks/useStrip.ts`, `src/ui/SessionStrip.tsx`.
