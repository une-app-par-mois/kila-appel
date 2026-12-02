# 056 — Écran : « Que s'est-il passé ? »

Statut : fait (PR #182 vers `main` ; PR #168 dans le groupe) · Jalon : 4 · Zone sensible : non (écran ; écritures au 054) · Trivial : non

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
| Variante de bouton des issues | Secondaire existante ; nouvelle variante « choix » | Variante `choice` dans `Button.tsx` : contour, texte à gauche en Texte, pour les deux issues | Fidèle à la maquette (`.btn-s.choix`) | décidée par le porteur le 2026-12-01 |
| Jour du sous-titre | « mer. » (maquette) ; « Mer. » (autres écrans) | « Mer. » (`weekdaysAbbr`) ; maquette corrigée par `scripts/maquettes.mjs` et `design/maquettes/index.html` régénéré | Cohérence avec Détail d'une séance et l'appel | décidée par le porteur le 2026-12-01 |
| « Annuler » sur la ligne de l'appel en cours | Affiché (refus à l'appui) ; caché | Caché quand la ligne est la séance de l'appel en cours ; le refus du dépôt reste pour une course | Évite un refus prévisible | décidée par le porteur le 2026-12-01 |
| Paramètres de l'écran | Lus tels quels ; validés | `creneau` identifiant numérique, `date` ISO ; invalide : « Cet élément n'existe plus. », aucune issue, aucune lecture | Toute entrée est validée | à relire |
| Séance déjà enregistrée, annulée ou non planifiée à l'ouverture | Issues affichées puis refus ; refus sans issue | État lu à l'ouverture (`useSessionState`) : texte du refus (enregistrée : « L'appel de cette séance est déjà enregistré : elle ne peut plus être annulée. »), aucune des trois issues ; le retour « ‹ » reste | Rien ne peut réussir | à relire |
| Créneau hors de la saison active | Issues affichées ; masquées | « Cet élément n'existe plus. », sans issue (aussi pour un créneau inconnu ou sans groupe actif, et pour une date qui n'est pas une séance du créneau dans la saison active : `slotDates`, comme le dépôt) ; à l'appui, NOT_A_SLOT_SESSION, DATE_OUTSIDE_SEASON et NOT_FOUND retirent aussi les issues (course) | `get` lit une saison inactive, toute écriture y répond NOT_FOUND (report du 054a) | à relire |
| Refus à l'appui | Message et on reste ; retour | Message (`errorMessage`, ALREADY_RECORDED avec le texte propre), on reste, rien d'écrit ; après un refus d'état (enregistrée, annulée, non planifiée), les issues disparaissent comme à l'ouverture | Même rendu qu'à l'ouverture pour un état définitif | à relire |
| Texte de DRAFT_IN_PROGRESS au refus | Texte actuel ; texte propre | Texte actuel « Un autre appel est en cours. » | Q16 en attente ; « Annuler » est déjà caché sur la ligne de l'appel en cours | en attente du porteur (Q16) |
| Groupes du sous-titre | Tous les groupes liés ; groupes actifs | Groupes actifs du créneau, joints dans l'ordre de l'appel (`sortGroups`, comme la carte) | Même nom que la carte « Maintenant » (Q17) | à relire |
| Après une réussite | Message ; retour sans message | Retour à l'écran précédent (accueil si ouvert directement), sans message | La carte ou la liste montre déjà l'effet | à relire |
| Pendant l'écriture | Boutons actifs ; désactivés | Les trois boutons désactivés, un seul appui pris en compte ; « ‹ » masqué et retour système bloqué (`usePreventRemove`), un seul retour une fois l'écriture finie (comme `permission-notifications.tsx`) | Pas de double écriture | à relire |
| Bouton principal | Une issue ; « Garder la séance » | « Garder la séance » principal, les deux issues en « choix » | Maquette ; une erreur se défait mal avant le 057 | à relire |
| Aide « Vacances, salle fermée… » | Texte seul ; texte et lecteur d'écran | Sous le bouton et en `accessibilityHint` de « Aucune séance prévue ce jour-là » ; le texte visible est retiré de l'arbre d'accessibilité (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`) | NF-06 ; lue une seule fois | changée après contradiction |
| « Annuler » sur la carte | Séance à venir seulement ; tant que non enregistrée | Pour toute séance proposée non enregistrée : à venir dans la journée, en cours, préparée ; absent si enregistrée | Q5 ; le dépôt garde la préparation | à relire |
| Libellé lecteur d'écran du « Annuler » de ligne | « Annuler » ; nommant la séance | « Annuler, Benjamins lundi, lundi 24 nov. · 18:00 » (mêmes morceaux que la ligne, heure comprise) ; l'appui sur le reste de la ligne ouvre l'appel | Cinq boutons « Annuler » seraient indiscernables (NF-06) ; deux séances du même groupe le même jour se distinguent par l'heure | changée après contradiction |
| Accueil et brouillon | Passer l'appel en cours entier à `MissingCalls` ; son créneau et sa date | `MissingCalls` reçoit `{ slotId, date }` (type local) : le contrôle statique EX-14 réserve le dépôt du brouillon à l'appel et à l'accueil | Contrôle gardé tel quel | à relire |
| Taille du ticket | Découper ; garder | 11 fichiers avec la fiche (seuil 10 dépassé d'un) à cause des décisions du porteur du 2026-12-01 (variante choix, maquette corrigée) ; pas de découpage | Les deux fichiers de plus sont imposés par ces décisions | à relire |
| Politique de confidentialité | Mise à jour ; inchangée | Inchangée | Aucune donnée nouvelle (ABS-08 sans objet) | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Accueil : annuler une séance ou la marquer non planifiée (« Que s'est-il passé ? »), depuis la séance du moment ou un appel manquant (F-13, EX-38).
- Architecture : `src/app/seances/annuler.tsx` (« Que s'est-il passé ? », route fixe à côté de `seances/[id].tsx`) ; `Button.tsx` gagne la variante `choice` (issue d'un choix, texte à gauche).
- Décisions (`docs/DECISIONS.md`) : les lignes « à relire » et « en attente du porteur » du tableau ci-dessus, datées du 2026-12-01.
- Risque : jusqu'au 057 (rétablir), une annulation ou une non-planification faite par erreur ne se défait pas à l'écran.
- Fichiers : 10 hors fiche (11 avec elle) : les 7 prévus, `src/ui/Button.tsx` (variante « choix ») et la correction de la maquette (`scripts/maquettes.mjs`, `design/maquettes/index.html`).
