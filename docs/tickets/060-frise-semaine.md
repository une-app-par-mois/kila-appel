# 060 — Frise des séances sur l'accueil

Statut : fait (PR #182 vers `main` ; PR #175 dans le groupe) · Jalon : 4 · Zone sensible : non (lecture seule ; les états viennent des règles du 048 et des données du 054) · Trivial : non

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
| Date des pastilles | « Mer 26 » (maquette) ; « Mer. 26 » | « Mer. 26 », jour sur deux chiffres (« Lun. 01 », comme la maquette) ; `weekdaysAbbr` | Format unique ; la maquette est corrigée à l'intégration | décidée par le porteur le 2026-12-01 (deux chiffres : à relire) |
| Ordre des pastilles | Par date ; par date et heure | Par date puis heure | — | décidée par le porteur le 2026-12-01 |
| Annuler une séance à venir depuis la frise | Dans le 060 ; ticket suivant | Hors du 060 : la frise affiche et rétablit seulement | — | décidée par le porteur le 2026-12-01 |
| Bornes de la frise | Fixes ; liées à la préparation | Aujourd'hui − 28 j à + 7 j inclus, coupées à la saison active ; + 7 = dernier jour préparable (`STRIP_AHEAD_DAYS`, test qui le lie à `canPrepare` : `PREPARE_HORIZON_DAYS` n'est pas exporté, `sessionStates.ts` non touché) | Note de la maquette, EX-36 | à relire |
| Sources | Occurrences seules ; occurrences et séances en base | Occurrences des créneaux avec un groupe actif (mêmes filtres que la carte et les appels manquants) et séances de la saison active dans la période ; la séance en base l'emporte | Une seule vérité avec la carte et la liste | à relire |
| Priorité des états | Maintenant avant Préparée ; Préparée avant Maintenant | Fait, puis Annulée / Non planifiée, puis Préparée (séance préparée qui n'a pas commencé, même proposée), puis Maintenant (`proposedSession` sans préparation, ou séance en cours), puis Appel manquant (`missingRollCalls`, mêmes entrées), puis À venir ; l'appui reste `/appel` | Sinon une préparation du soir s'affiche « Maintenant » dès le matin, contre EX-36 (critère de la fiche) ; test « seule séance du jour, préparée, vue à 12:00 » | changée après contradiction |
| Séance en base sans occurrence utilisable | Montrée ; cachée | Enregistrée → Fait (EX-39, créneau supprimé compris), fermée → son état (« Rétablir » masqué par `isDue` si besoin), préparée → cachée | Une préparée orpheline ne réclame rien que l'accueil montre ailleurs | à relire |
| Noms | — | Occurrence et préparée : groupes actifs du créneau ; enregistrée : tous ses groupes ; fermée : `closedName` ; aucun : « Groupe supprimé » ; 2 lignes au plus, nom complet au lecteur d'écran (Q17 en attente) | Mêmes règles que l'historique (057) | à relire |
| Appuis | — | Fait, Annulée, Non planifiée → `/seances/[id]` ; Maintenant, Appel manquant, À venir, Préparée → `/appel?creneau&date` (préparation avant l'heure, reprise d'un appel en cours) | EX-35 | à relire |
| Accessibilité (NF-06) | — | Bouton ≥ 44 pt, libellé unique « Mercredi 26 novembre, 14:00, Poussins, Appel manquant » ; textes visibles retirés de l'arbre d'accessibilité | Sinon doublons « Maintenant » avec la carte | à relire |
| Mise en page | — | `ScrollView` horizontal ; largeur 92 pt × taille de texte (au moins 92) ; couleurs de la maquette ; jetons existants, `theme.ts` non touché | Jetons de la charte | à relire |
| Rayon des pastilles de la frise | `pastille` (10) ; `champ` (12) | `theme.radii.champ` (12), comme `.pastel` de la maquette | `pastille` est réservé aux pastilles de statut | changée après contradiction |
| Centrage | Toujours ; une fois | Sur la première séance d'aujourd'hui, sinon la suivante, sinon la dernière ; à la première lecture et au changement de jour seulement, sur une liste calculée pour ce jour (`loadStrip` rend sa date) ; décalage borné entre 0 et la fin du contenu (`stripOffset`) | Ne pas ramener l'utilisateur en arrière pendant qu'il fait défiler | à relire |
| États vides | — | Aucun créneau dans la saison active (même avec des appels sans créneau) → carte de la maquette et « Nouveau créneau » (`/creneaux/nouveau`) ; créneaux sans séance dans la période → pas de frise | Maquette « États vides du lot 2 » | à relire |
| Aucune saison active | Carte « Aucun créneau déclaré… » ; rien | Rien | La carte serait fausse ; aucun texte absent de la maquette n'est ajouté ; les écrans de saisons traitent ce cas | à relire |
| Lecture en échec | — | Frise masquée, `labels.common.loadFailed`, journal `STRIP_LOAD_FAILED` sans donnée (ABS-04) | Comme les autres sections de l'accueil | à relire |
| Place et rechargement | — | Sous la recherche, au-dessus de « Maintenant » / « Appel en cours » ; `useLoaded` (heure, `notifyDataChanged`), pastilles gardées pendant la relecture | Ticket | à relire |
| Taille du ticket | Découper ; garder | 11 fichiers avec la fiche, seuil dépassé d'un : aucune coupe propre (`sessionsRepo.ts` : seulement `export` devant `withGroups` et `closedName`, 299 lignes) | Le crochet, le dépôt et leurs tests sont chacun à leur place | à relire |

## Questions pour le porteur

Aucune nouvelle. Q17 (nom d'une séance commune) reste en attente : la frise suit les règles de l'historique.

## À reporter

- CHANGELOG : Accueil : frise des séances (28 jours passés, 7 à venir), chacune marquée faite, manquante, maintenant, préparée, à venir, annulée ou non planifiée ; un appui ouvre l’appel ou la séance (F-12, EX-35).
- Architecture : `src/domain/strip.ts` (séances de la frise et leur état, sans base), `src/data/stripRepo.ts` (lecture des 35 jours), `src/hooks/useStrip.ts`, `src/ui/SessionStrip.tsx` ; `withGroups` et `closedName` exportés par `src/data/sessionsRepo.ts`.
- Ticket à créer : « Annuler une séance à venir » depuis la frise (décision du porteur du 2026-12-01).
- Report du 057 (rétablir une séance à venir) : couvert par la frise ; une séance à venir fermée n'existe presque qu'après une restauration tant que l'annulation d'une séance à venir n'existe pas.
- Maquette : « Mer 26 » → « Mer. 26 » (à l'intégration).
- Écarts de maquette pour la PR : largeur des pastilles qui grandit avec la taille de texte (92 pt × taille de texte, NF-06) ; « Non planifiée » rendue comme « Annulée » (état absent de la frise de la maquette).
- Cas absent de la maquette : un encadrant qui ne fait que des appels sans créneau voit la carte « Aucun créneau déclaré » au lieu de ses séances faites.
- Non vérifié en test : le centrage (aucune mise en page sous Jest) ; à regarder sur le téléphone, avec une grande taille de texte.
