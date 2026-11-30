# 052c — Écran : appel de plusieurs groupes (sections, titre, recherche, carte « Maintenant »)

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; enregistrement au 052a, brouillon et cible au 052b) · Trivial : non

Dépend de : **052b** (groupes appelés dans la cible et la liste) · Troisième morceau du 052 (`docs/tickets/052-ecran-appel-plusieurs-groupes.md`), découpé par le porteur le 2026-11-30.

Fichiers touchés (repris de la fiche 052, à préciser à la séance de lancement) : `src/app/appel.tsx` (283 lignes : la liste sort dans un composant), `src/ui/RollCallList.tsx` (nouveau : sections par groupe, recherche), `src/ui/RollCallEntry.tsx` (carte « Maintenant »), `src/hooks/useRollCall.ts` (`useProposedSession` : groupes joints), `src/hooks/useRollCall.test.tsx`, `src/config/libelles/appel.ts` (titre, sous-titre, pluriels), `src/appTests/rollCallMultiGroup.test.tsx` (nouveau) — 7 fichiers, plus `src/ui/MissingCalls.tsx` si le nom joint du 051 ne suffit pas.

## Contexte

Maquette « Appel de plusieurs groupes » : une section par groupe, un seul enregistrement. Après le 052b, la liste porte tous les groupes appelés, mais l'écran les affiche encore en une seule liste et la carte « Maintenant » ne nomme qu'un groupe.

## À lire

- `design/maquettes/` : « Appel de plusieurs groupes », « Accueil » ; `design/CHARTE.md`
- Fiches 010b, 010c, 051, 052, 052b ; `docs/PRD.md` EX-09, EX-11, EX-17, EX-34, NF-01

## Ce qui change

- `appel.tsx` et `RollCallList.tsx` : une **section par groupe appelé** (titre = nom du groupe, ordre alphabétique), membres triés par nom ; un seul groupe : pas de titre de section (écran inchangé) ; compteur global.
- Membre inscrit à deux groupes : une seule fois, dans le premier groupe par ordre alphabétique (Q13, en attente du porteur).
- EX-11 : la recherche (au-delà de 20 membres au total) filtre toutes les sections ; une section vide après filtre disparaît.
- Titre : nom du créneau, sinon les noms des groupes joints (`joinFr`) ; sous-titre « Sam. 27/12/2026 · 10:00 · 2 groupes ».
- Carte « Maintenant » (`useProposedSession`, `RollCallEntry.tsx`) et appels manquants : tous les groupes nommés (`joinFr`).
- Pluriel de « Ce groupe n'est plus actif » (`src/config/libelles/appel.ts`) quand l'appel a plusieurs groupes.
- F1 (revue du 051) : filtrer les statuts sur la liste de l'appel avant `record`.
- Reports du lot J4-4 (052b1, fusionné) :
  - titre et sections : aujourd'hui liste plate, titre au premier groupe appelé actif et lié (`target.group`), qui peut changer si ce groupe est archivé pendant l'appel ; liste vide d'un appel à plusieurs groupes : « Ajouter des membres » vise le premier groupe ;
  - carte « Maintenant » de l'accueil : le compte couvre déjà tous les groupes actifs du créneau proposé (`ProposedSession.groups`), le titre ne nomme que le premier : titre aux noms joints (`joinFr`) ;
  - liste de l'appel : une seule requête `IN (…)` au lieu d'une lecture `listByGroup` par groupe (jusqu'à 50), mesure NF-01 ;
  - fichiers pleins : `src/app/appel.tsx` à 300 lignes (la liste doit en sortir), `src/staticChecks.test.ts` à 300 ;
  - fichiers communs avec le 054c (`src/hooks/useRollCall.ts`, `useRollCall.test.tsx`, peut-être `appel.tsx`) : ordre de fusion à fixer au lancement du lot J4-5.

## Critères d'acceptation

- [ ] EX-34 : appel d'un créneau à deux groupes : deux sections, un enregistrement, une séance.
- [ ] EX-11 : la recherche trouve un membre de chaque section.
- [ ] EX-09, EX-17 : carte « Maintenant » et appels manquants nomment tous les groupes.
- [ ] Les statuts envoyés sont filtrés sur la liste de l'appel.
- [ ] NF-01 : appel d'un seul groupe inchangé (parcours Maestro du jalon 1 vert) ; NF-05, NF-06 ; écran comparé à la maquette, écarts listés dans la PR.
- [ ] `appel.tsx` sous 300 lignes.

## Tests attendus

- `src/appTests/rollCallMultiGroup.test.tsx` : sections, titre, recherche, membre inscrit aux deux groupes affiché une fois.
- `src/appTests/rollCall.test.tsx`, `src/appTests/home.test.tsx` : verts sans changement d'attente pour un seul groupe.

## Hors périmètre

- Ajout d'un membre avec choix du groupe (052d) ; préparation (055) ; annulation (056).

## Questions prévues

À poser à la séance de lancement :

- Titre : nom du créneau toujours, ou seulement quand il a plusieurs groupes (un créneau nommé à un seul groupe garde-t-il le titre actuel) ?
- Sous-titre : le lieu y figure-t-il (absent de la maquette multi-groupes : écart de maquette, toujours posé) ?
- Éléments de l'appel d'un groupe absents de la maquette multi-groupes (commentaire, compteur, bandeau « groupe plus actif »…) : gardés ou retirés (écart de maquette) ?

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Membre inscrit à deux groupes (Q13) | Une fois, premier groupe alphabétique ; dans les deux sections | Une fois, premier groupe alphabétique | Recommandation ; file du porteur | en attente du porteur |
| Titre de l'appel commun | Nom du créneau, sinon groupes joints ; groupes toujours | Nom du créneau, sinon groupes joints | Maquette (« Stage de Noël ») ; cas d'un créneau nommé à un groupe à poser | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : un appel commun à plusieurs groupes, une section par groupe, recherche sur tous (F-11, EX-34).
- Architecture : `src/ui/RollCallList.tsx`.
