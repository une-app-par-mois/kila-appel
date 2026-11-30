# 052 — Écran : appel de plusieurs groupes

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; enregistrement et brouillon au 051) · Trivial : non

Dépend de : **051** · Fichiers touchés : `src/app/appel.tsx` (283 lignes : la liste sort dans un composant), `src/ui/RollCallList.tsx` (nouveau : sections par groupe, recherche), `src/hooks/useRollCall.ts` (`useRoster` : membres de tous les groupes), `src/hooks/useRollCallTarget.ts` (groupes de l'appel, l. 55-61), `src/ui/RollCallEntry.tsx` (carte « Maintenant »), `src/app/membres/nouveau.tsx` (choix du groupe à l'ajout), `src/config/libelles/appel.ts`, `src/appTests/rollCallMultiGroup.test.tsx` (nouveau) — 8 fichiers, plus `src/ui/MissingCalls.tsx` si le nom joint du 051 ne suffit pas

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-3.

## Contexte

Maquette « Appel de plusieurs groupes » : une section par groupe, un seul enregistrement. Aujourd'hui l'appel ne charge qu'un groupe (`useRoster(groupId)`, `useRollCallTarget` l. 55-61 : « celui du brouillon de cette séance s'il y est encore actif »).

## À lire

- `design/maquettes/` : « Appel de plusieurs groupes », « Ajout d'un membre pendant l'appel », « Ajout d'un membre dans un appel à plusieurs groupes » (ajoutée le 2026-11-30), « Accueil » ; `design/CHARTE.md`
- Fiches 010b, 010c, 051 ; `docs/PRD.md` EX-09, EX-11, EX-12, EX-17, EX-34, NF-01

## Ce qui change

- `src/app/appel.tsx` et `src/ui/RollCallList.tsx` : une **section par groupe actif** du créneau (titre de section = nom du groupe, ordre alphabétique), membres triés par nom dans chaque section ; un seul groupe : pas de titre de section (écran inchangé) ; compteur global.
- Titre de l'appel : **nom du créneau**, sinon les noms des groupes joints (`joinNames`) ; sous-titre « Sam. 27/12/2026 · 10:00 · 2 groupes ».
- Membre inscrit à deux groupes du créneau : une seule fois, dans le premier groupe par ordre alphabétique (Q13, file du porteur).
- EX-11 : la recherche (au-delà de 20 membres au total) filtre toutes les sections ; une section vide après filtre disparaît.
- `src/hooks/useRollCallTarget.ts` : la cible porte tous les groupes actifs du créneau ; plus de choix « groupe du brouillon ».
- Carte « Maintenant » (`RollCallEntry.tsx`) et appels manquants : tous les groupes nommés.
- EX-12, ajout d'un membre (Q8) : **choix du groupe seulement si l'appel a plusieurs groupes** (pastilles des groupes de l'appel, aucun choisi d'avance, « Ajouter » désactivé tant qu'aucun n'est choisi) ; un seul groupe : écran inchangé.

## Critères d'acceptation

- [ ] EX-34 : appel d'un créneau à deux groupes : deux sections, un enregistrement, une séance (051).
- [ ] EX-11 : la recherche trouve un membre de chaque section.
- [ ] Q8 : à deux groupes, l'ajout demande le groupe ; à un groupe, non ; le membre ajouté apparaît dans sa section.
- [ ] EX-09, EX-17 : carte « Maintenant » et appels manquants nomment tous les groupes.
- [ ] NF-01 : appel d'un seul groupe inchangé (parcours Maestro du jalon 1 vert) ; NF-05, NF-06 ; écran comparé à la maquette, écarts listés dans la PR.
- [ ] `appel.tsx` sous 300 lignes.

## Tests attendus

- `src/appTests/rollCallMultiGroup.test.tsx` : sections, titre (nom du créneau, puis groupes joints), recherche, membre inscrit aux deux groupes affiché une fois, ajout avec choix du groupe.
- `src/appTests/rollCall.test.tsx`, `src/appTests/home.test.tsx` : verts sans changement d'attente pour un seul groupe.

## Hors périmètre

- Préparation (055) ; annulation (056).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q8 reportée (écart de maquette validé, écran d'ajout dessiné) ; Q13 appliquée, en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Groupe d'un membre ajouté pendant un appel commun (Q8) | Choix seulement à plusieurs groupes ; toujours ; premier groupe | Choix seulement quand l'appel a plusieurs groupes | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Membre inscrit à deux groupes (Q13) | Une fois, premier groupe alphabétique ; dans les deux sections | Une fois, dans le premier groupe par ordre alphabétique | Recommandation ; file du porteur | en attente du porteur |
| Titre de l'appel commun | Nom du créneau, sinon groupes joints ; groupes toujours | Nom du créneau, sinon groupes joints | Maquette (« Stage de Noël ») | prévue, à relire |
| Groupe choisi d'avance à l'ajout | Le premier ; aucun | Aucun, « Ajouter » désactivé jusqu'au choix | Éviter une inscription au mauvais groupe | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : un appel commun à plusieurs groupes, une section par groupe, recherche sur tous ; à l'ajout d'un membre, choix de son groupe (F-11, EX-34, EX-12).
- Architecture : `src/ui/RollCallList.tsx`.
