# 056 — Écran : « Que s'est-il passé ? »

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; écritures au 054) · Trivial : non

Dépend de : **052c** (`RollCallEntry.tsx` nomme tous les groupes ; 052 découpé le 2026-11-30), **054b** (`useSessionState` vient du 054a ; aucun écran du 055 au 057 avant le 054b) · Fichiers touchés : `src/app/seances/annuler.tsx` (nouveau), `src/ui/RollCallEntry.tsx` (bouton « Annuler » sur un tiers de la carte « Maintenant »), `src/ui/MissingCalls.tsx` (« Annuler » sur la ligne d'un appel manquant), `src/app/(tabs)/index.tsx` (si les routes passent par l'accueil), `src/config/libelles/accueil.ts`, `src/appTests/cancelSession.test.tsx` (nouveau), `src/appTests/home.test.tsx` (172 lignes) — 7 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-4.

## Contexte

Maquettes « Accueil » (bouton « Annuler » sur la carte « Maintenant ») et « Annuler une séance » : trois issues. Le porteur a précisé le 2026-11-30 (Q5) qu'on peut annuler tant qu'aucun appel n'est enregistré, même pour une séance passée, et depuis un appel manquant (écart de maquette validé, dessiné).

## À lire

- `design/maquettes/` : « Accueil », « Accueil complet », « Annuler une séance » (mises à jour le 2026-11-30) ; `design/CHARTE.md`
- Fiches 012 (accueil : « Annuler » renvoyé au jalon 4), 048, 054 ; `docs/PRD.md` EX-09, EX-17, EX-38

## Ce qui change

- Carte « Maintenant » : rangée « Annuler » (un tiers, secondaire) et « Faire l'appel » (deux tiers), comme la maquette ; absente quand l'appel est enregistré.
- Appel manquant (accueil) : bouton « Annuler » sur la ligne (Q5) ; la ligne garde son appui vers l'appel.
- `src/app/seances/annuler.tsx` : titre « Que s'est-il passé ? », sous-titre « Poussins mercredi · mer. 26/11/2026 · 14:00 » (groupes joints), trois issues :
  - « La séance a été annulée » → séance **annulée** ;
  - « Aucune séance prévue ce jour-là » (aide « Vacances, salle fermée… ») → séance **non planifiée**, sans motif (Q7) ;
  - « Garder la séance » → retour sans rien écrire.
- Après une annulation, retour à l'accueil : la carte « Maintenant » montre la séance suivante proposée (Q11, file du porteur ; règle du 048) ; l'appel manquant annulé disparaît de la liste.
- Séance déjà enregistrée entre-temps : refus du 054, texte « L'appel de cette séance est déjà enregistré : elle ne peut plus être annulée. »
- Reports du lot J4-3 (054a, fusionné) :
  - `get` (`sessionStatesRepo`, 054a) rend l'état d'une séance d'une saison inactive alors que toute écriture y répond `NOT_FOUND` : masquer les actions hors de la saison active.
  - Message de `DRAFT_IN_PROGRESS` au refus d'annuler : « Un autre appel est en cours. » ne convient qu'à moitié (c'est l'appel de cette séance) ; selon la réponse du porteur à Q16 (`docs/QUESTIONS.md`).

## Critères d'acceptation

- [ ] EX-38 : depuis la carte « Maintenant », annuler puis voir la séance suivante proposée ; aucune relance pour la séance annulée.
- [ ] Q5 : depuis un appel manquant d'hier, « Aucune séance prévue ce jour-là » : la ligne disparaît des appels manquants.
- [ ] « Garder la séance » n'écrit rien.
- [ ] Refus d'une séance enregistrée affiché.
- [ ] NF-05, NF-06 ; écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/appTests/cancelSession.test.tsx` : trois issues, depuis la carte et depuis un appel manquant, refus d'une séance enregistrée, carte suivante après l'annulation.
- `src/appTests/home.test.tsx` : rangée « Annuler » / « Faire l'appel », bouton sur la ligne d'un appel manquant.

## Hors périmètre

- Historique et rétablissement (057) ; frise (060).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q5 et Q7 reportées ; Q11 appliquée, en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Quand annuler (Q5) | Avant le début seulement ; tant qu'aucun appel n'est enregistré | Tant qu'aucun appel n'est enregistré, même séance passée, depuis la carte « Maintenant » et depuis un appel manquant | Choix du porteur ; écart de maquette validé | décidée par le porteur le 2026-11-30 |
| Motif d'une séance non planifiée (Q7) | Champ libre ; aucun | Aucun | ABS-03 ; choix du porteur | décidée par le porteur le 2026-11-30 |
| Carte après une annulation (Q11) | Séance suivante ; « Séance annulée » + « Rétablir » | Séance suivante proposée | Recommandation ; file du porteur | en attente du porteur |
| Entrée depuis un appel manquant | Bouton sur la ligne ; dans l'écran d'appel | Bouton « Annuler » sur la ligne (accueil ; historique au 057) | La ligne garde son appui vers l'appel ; une décision en un appui | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Accueil : annuler une séance ou la marquer non planifiée (« Que s'est-il passé ? »), depuis la séance du moment ou un appel manquant (F-13, EX-38).
- Architecture : `src/app/seances/annuler.tsx`.
