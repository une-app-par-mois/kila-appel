# 050 — Écran : créneau ponctuel et plusieurs groupes

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; règles et données aux 049 et 049b) · Trivial : non

Dépend de : **049b** (ponctuels dans le dépôt), **051** (fusionné ; noms de groupes joints par `joinFr`, `src/config/libelles/outils.ts`) · Fichiers touchés : `src/app/creneaux/[id].tsx` (298 lignes : le formulaire sort dans un composant), `src/ui/SlotForm.tsx` (nouveau : bascule, jour ou dates, groupes), `src/ui/DateChips.tsx` (nouveau : saisie JJ/MM/AAAA puis pastilles), `src/app/creneaux/index.tsx` (ligne d'un ponctuel, groupes joints), `src/config/libelles/creneaux.ts`, `src/appTests/slots.test.tsx` (173 lignes), `src/appTests/slotsOneOff.test.tsx` (nouveau) — 7 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-3.

## Contexte

Maquette « Créneau ponctuel (plusieurs groupes) » et « Créneaux » : un seul formulaire pour les deux types, plusieurs groupes possibles dans les deux cas. Le porteur a fixé la forme le 2026-11-30 (Q6).

## À lire

- `design/maquettes/` : « Créneaux », « Créneau récurrent », « Modification d'un créneau », « Créneau ponctuel (plusieurs groupes) » (mises à jour le 2026-11-30) ; `design/CHARTE.md` (pastilles, zones d'appui)
- Fiches 009b (écran du créneau), 049, 049b ; `docs/PRD.md` EX-07, EX-33, EX-34, NF-05, NF-06

## Ce qui change

- **Un seul bouton « Nouveau créneau »** sur la liste (Q6) ; le formulaire s'ouvre sur la bascule « Chaque semaine / À des dates précises », **« Chaque semaine » par défaut**.
- Hebdomadaire : jour, début, durée, groupes, lieu, nom. Ponctuel : dates, début, durée, groupes, **lieu** (Q6 : gardé dans les deux cas), nom.
- **Type fixé à la création** (Q6) : la modification n'affiche pas la bascule, seulement le type du créneau.
- Dates : champ texte JJ/MM/AAAA (RM-04), bouton « + date », chaque date ajoutée devient une pastille triée, retirée par un appui (libellé lu « Retirer le 27/12/2026 ») ; aucune dépendance, aucun sélecteur du système (ABS-07). Erreurs sous le champ (format, hors saison, en double, 60 dates au plus).
- Groupes : pastilles des groupes non archivés de la saison, plusieurs choix ; au moins un exigé (erreur sous les pastilles). Report du lot J4-1 (contradicteur du 049) : en modification, les **groupes archivés déjà liés** au créneau s'affichent aussi (cochés) ; sinon enregistrer les retirerait sans le dire, et un groupe archivé retiré ne peut plus être rajouté (règle de `expectGroup`, 049). Le 050 remplace aussi l'état intermédiaire du 049 (`keptGroupIds` : choisir un autre groupe sur un créneau à plusieurs groupes ne garde que celui-là). Libellé de la pastille archivée à comparer à la maquette (écart éventuel posé au porteur).
- Liste : un ponctuel s'affiche « Stage de Noël » puis « 27, 28 et 29/12 · Poussins et Benjamins » (dates courtes, groupes joints par `joinFr` de `src/config/libelles/outils.ts`, comme le 051 ; pas de `joinNames`) ; un hebdomadaire à deux groupes, « Poussins mercredi et Benjamins lundi · Gymnase Jean-Moulin ». Ponctuels après les hebdomadaires, par première date.
- Reports du lot J4-2 (049b, fusionné) :
  - l'écran d'édition (`src/app/creneaux/[id].tsx`) ouvre un ponctuel mais ne peut pas l'enregistrer : l'enregistrement envoie `weekday ?? 0` sans dates, refusé (`WEEKDAY_INVALID`, ou `SLOT_KIND_CHANGED`) ; le formulaire doit envoyer `{ weekday: null, dates }` pour un ponctuel ;
  - la liste (`src/app/creneaux/index.tsx`) et le titre de l'écran affichent un **jour vide** pour un ponctuel : afficher ses dates ;
  - `DATE_OUTSIDE_SEASON` : montrer **la date fautive** sous le champ des dates (le dépôt ne rend que le code) ;
  - avertissement éventuel dans le formulaire selon la réponse du porteur à Q15 (`docs/QUESTIONS.md` : nouveaux groupes ou nouvelle heure d'un ponctuel appliqués à ses dates passées sans appel enregistré) ; rien à faire si le porteur garde l'option (a).

## Critères d'acceptation

- [ ] Q6 : un seul bouton « Nouveau créneau » ; bascule dans le formulaire, « Chaque semaine » par défaut ; Lieu dans les deux types ; pas de bascule en modification.
- [ ] EX-33 : créer un ponctuel de trois dates à deux groupes depuis l'écran ; il apparaît dans la liste avec ses dates et ses groupes joints.
- [ ] EX-34 : un hebdomadaire à deux groupes se crée et se modifie.
- [ ] EX-34 : modifier le lieu d'un créneau lié à un groupe archivé garde ce groupe (report du lot J4-1).
- [ ] Erreurs de date et de groupe affichées sous le bon champ, annoncées au lecteur d'écran (NF-06).
- [ ] NF-05, NF-06 (zones d'appui de 44 points, pastilles avec libellé) ; écran comparé à la maquette, écarts listés dans la PR.
- [ ] Report du lot J4-2 : un ponctuel s'ouvre, se modifie et s'enregistre depuis l'écran d'édition ; liste et titre montrent ses dates, jamais un jour vide ; une date hors saison est nommée dans l'erreur.
- [ ] `creneaux/[id].tsx` sous 300 lignes.

## Tests attendus

- `src/appTests/slotsOneOff.test.tsx` : bascule, ajout et retrait de dates, erreurs (format, doublon, hors saison), groupes multiples, liste.
- `src/appTests/slots.test.tsx` : création d'un hebdomadaire inchangée (type par défaut), modification sans bascule.

## Hors périmètre

- Confirmation de l'effacement des séances non enregistrées d'un créneau modifié ou supprimé (058).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30), réponse du porteur Q6 reportée ci-dessus (écart de maquette validé, maquette mise à jour).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Boutons de la liste et bascule (Q6) | Deux boutons ; un bouton et une bascule dans le formulaire | Un seul bouton « Nouveau créneau », bascule dans le formulaire, Lieu dans les deux cas, type fixé à la création | Choix du porteur ; maquette mise à jour | décidée par le porteur le 2026-11-30 |
| Saisie des dates | Sélecteur du système ; texte JJ/MM/AAAA | Texte JJ/MM/AAAA puis pastilles | Aucune dépendance (ABS-07) ; même saisie que les autres dates de l'appli | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Créneaux : créer un créneau ponctuel (stage, rattrapage) à une ou plusieurs dates, et un créneau à plusieurs groupes (F-10, F-11, EX-33, EX-34).
- Architecture : `src/ui/SlotForm.tsx`, `src/ui/DateChips.tsx`.
