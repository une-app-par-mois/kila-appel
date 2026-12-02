# 052c — Écran : appel de plusieurs groupes (sections, titre, recherche, carte « Maintenant »)

Statut : fait (PR #182 vers `main` ; PR #158 dans le groupe) · Jalon : 4 · Zone sensible : non (écran ; enregistrement au 052a, brouillon et cible au 052b) · Trivial : non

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
| Membre inscrit à deux groupes (Q13) | Une fois, premier groupe alphabétique ; dans les deux sections | Une fois, dans la première de ses sections dans l'ordre affiché, présence comptée pour ses deux groupes | Recommandation ; file du porteur | en attente du porteur |
| Titre de l'appel | Nom du créneau, sinon groupes joints ; groupes toujours | Nom du créneau dès qu'il en a un, quel que soit le nombre de groupes, sinon les groupes joints (`joinFr`) | Décision du porteur du 2026-11-30 | décidée par le porteur le 2026-11-30 |
| Ordre des sections | Ordre de la maquette ; alphabétique | Alphabétique (maquette corrigée à l'intégration) | Décision du porteur du 2026-11-30 | décidée par le porteur le 2026-11-30 |
| Sous-titre | Sans lieu ; avec le lieu | « Sam. 27/12/2026 · 10:00 · Gymnase Jean-Moulin · 2 groupes » | Décision du porteur du 2026-11-30 | décidée par le porteur le 2026-11-30 |
| Éléments de l'appel d'un groupe absents de la maquette | Retirés ; gardés | Tous gardés : compteur global, « Brouillon enregistré », recherche, commentaire, bandeau d'erreur | Décision du porteur du 2026-11-30 | décidée par le porteur le 2026-11-30 |
| Titre quand un groupe est archivé ou supprimé pendant l'appel | Groupes actuels ; groupes figés à l'ouverture | Sans nom de créneau, le titre suit la liste des sections (`kept?.groups ?? target.groups`, et `frozen ?? called` seulement avant que l'appel soit prêt) : un groupe supprimé, ou archivé sans brouillon, n'est plus nommé ; archivé avec un brouillon, il reste (section gardée) | Contradicteur : le titre nommait un groupe supprimé dont la section avait disparu ; testé (archivé sans brouillon, supprimé avec brouillon) | changée après contradiction |
| « N groupes » du sous-titre | Toujours ; à partir de deux | À partir de deux, compté sur les groupes affichés (un groupe archivé sans brouillon le fait baisser) | Prévue au lancement ; testé | à relire |
| Comparateur des sections | Ordre SQL (`ORDER BY g.name`) ; comparateur de l'appli | `sortGroups` dans `src/domain/attendance.ts` (collator `fr`, `sensitivity: 'base'`, comme `byGroup` de `statsSql.ts`, puis identifiant), importé par `useRollCallTarget`, `RollCallList`, `RollCallEntry` (cartes « Maintenant » et « Appel en cours ») et `loadMissingRollCalls` (appels manquants) : l'accueil et l'appel nomment les groupes dans le même ordre ; membres par `byName` (inchangé) | Contradicteur : comparateur dans un hook importé par l'interface, et ordre SQL binaire sur l'accueil (« Poussins et élite ») ; testé avec « élite » et « Poussins » | changée après contradiction |
| Section d'un groupe sans inscrit | Masquée ; gardée | Gardée, « Ce groupe n'a aucun membre à appeler. » et « Ajouter des membres » vers ce groupe | Prévue au lancement ; testé | à relire |
| Section vide seulement à cause de Q13 | Gardée vide ; masquée | Masquée | Prévue au lancement ; testé | à relire |
| Recherche | Section vide gardée ; masquée | À partir de 20 membres au total ; une section sans résultat est masquée, y compris celle d'un groupe sans inscrit ; un seul « Aucun membre ne correspond » ; compteur sur tous les membres | Prévue au lancement ; testé | à relire |
| Groupe archivé pendant l'appel (brouillon écrit) | Mention « Archivé » ; sans mention | Section gardée sans mention | Prévue au lancement ; testé | à relire |
| Statuts d'un membre sorti de la liste | Envoyés ; filtrés | Filtrés : `record` reçoit les seuls membres affichés (déjà le cas, test de non-régression ajouté, F1) | Prévue au lancement | à relire |
| Liste et sections après « Enregistrer » | Relues ; figées | Figées avec leurs groupes (`kept`), comme la liste du 052b1 | Un groupe archivé ferait sinon disparaître sa section sous « Appel enregistré » | à relire |
| Carte « Maintenant » | Nom du créneau sinon groupes joints ; groupes joints | Groupes actifs joints (`joinFr`, ordre `sortGroups`), calculé dans `RollCallEntry.tsx` (pas de champ ajouté à `ProposedSession`) ; un créneau nommé s'appelle donc autrement sur l'accueil et dans l'appel (voir « Questions pour le porteur ») | Fiche 052, EX-09 | en attente du porteur |
| Pluriel de « Ce groupe n'est plus actif » | Dès plusieurs groupes ; seulement quand les groupes sont la cause | `draft.unresumableMany` seulement si le brouillon a plusieurs groupes et que la cause est bien ses groupes (aucun actif et lié) : un de ses groupes est encore dans la saison active, archivé ou non (`useGroups` des groupes actifs et archivés de la saison active, lus seulement pour un brouillon qui ne peut plus être repris) ; saison changée : texte existant. Aucun nouveau libellé ; pendant la lecture, texte existant | Contradicteur : un changement de saison affichait « Ces groupes ne sont plus actifs » ; testé | à relire |
| Groupe de « Ajouter un membre » d'un appel à plusieurs groupes | Premier groupe de l'ordre SQL ; premier des sections | Premier groupe des sections (`sortGroups(called)`) actif et lié, sinon actif (`RollCallTarget.group`) ; choix du groupe au 052d | Correction de l'IA principale ; testé (« élite ») | à relire |
| Lecture de la liste en une requête `IN (…)` | Faite ici ; ticket à part | Reportée à un ticket à part (052c2), découpage noté à l'intégration : le ticket passerait au-delà de 10 fichiers (`enrollmentsRepo.ts`, son test, `useRollCall.test.tsx`). Mesure NF-01 sur `node:sqlite` (poste de développement, 20 inscrits par groupe, moyenne de 50 lectures) : 1 groupe 0,06 ms (boucle) contre 0,04 ms (`IN`) ; 2 groupes 0,10 contre 0,06 ms ; 50 groupes (1 000 inscrits) 2,14 contre 1,36 ms ; sur expo-sqlite, chaque requête traverse le pont natif (écart probablement plus grand, non mesuré) | Décision de l'IA principale (découpage) | à relire |

## Questions pour le porteur

- **Nom de la carte « Maintenant » d'un créneau nommé (EX-09).** Aujourd'hui, la carte nomme les groupes joints (« Aînés et Poussins ») alors que l'écran d'appel s'appelle « Stage de Noël » : le même appel porte deux noms. Options : (a) groupes joints, comme aujourd'hui (fiche 052, la carte dit qui est appelé) ; (b) nom du créneau, sinon groupes joints (même nom que l'appel). Pas de recommandation nette ; (a) appliquée, en attente du porteur. Facile à défaire : un texte, aucune donnée.

## À reporter

- CHANGELOG : Appel : un appel commun à plusieurs groupes, une section par groupe, recherche sur tous (F-11, EX-34).
- Architecture : 2026-11-30 (ticket 052c) : `src/ui/RollCallList.tsx` (liste de l'appel : une carte sans titre pour un groupe ; une section par groupe appelé, par `sortGroups`, membre commun dans la première de ses sections (Q13), section d'un groupe sans inscrit avec « Ajouter des membres » vers ce groupe, recherche sur toutes les sections) ; `useRollCallTarget` rend `title` (nom du créneau, sinon groupes figés à l'ouverture joints) à la place de `groupName` (avant que l'appel soit prêt ; l'écran le recalcule ensuite sur les groupes des sections) et `slotName` ; `sortGroups` dans `src/domain/attendance.ts` (collator `fr` puis identifiant), ordre des sections, du titre, des cartes de l'accueil et des appels manquants ; sous-titre de l'appel avec « N groupes » à partir de deux ; carte « Maintenant » aux groupes joints.
- Maquette (intégration) : « Appel de plusieurs groupes » : sections en ordre alphabétique, sous-titre avec le lieu, éléments de l'appel d'un groupe gardés (décisions du porteur du 2026-11-30).
- À reporter au 052d : choix du groupe de « Ajouter un membre » dans un appel à plusieurs groupes (aujourd'hui le premier des sections).
- Lecture en une requête `IN (…)` : ticket à part 052c2 (découpage à noter dans `docs/DECISIONS.md` à l'intégration).
- Non vérifié : écran jamais vu sur un appareil (sections, titres de section lus par TalkBack comme en-têtes, défilement d'un appel à 50 groupes, tablette) ; parcours Maestro du jalon 1 non rejoué (`rollCall.test.tsx` et `home.test.tsx` verts sans changement) ; mesure NF-01 sur `node:sqlite` seulement ; écran non comparé à la maquette en image ; fichiers de 300 lignes : `src/app/appel.tsx` passe à 260.
