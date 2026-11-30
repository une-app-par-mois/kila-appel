# 052d — Appel de plusieurs groupes : ajout d'un membre avec choix du groupe (Q8)

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; l'inscription passe par le dépôt existant) · Trivial : non

Dépend de : **052c** (sections de l'appel) · Quatrième morceau du 052 (`docs/tickets/052-ecran-appel-plusieurs-groupes.md`), découpé par le porteur le 2026-11-30.

Fichiers touchés (estimation, à préciser à la séance de lancement) : `src/app/membres/nouveau.tsx` (choix du groupe quand l'appel en a plusieurs ; aujourd'hui un seul groupe passé par `groupe`), `src/app/appel.tsx` ou `src/ui/RollCallList.tsx` (paramètres passés à l'ajout : groupes de l'appel), `src/config/libelles/membres.ts`, `src/appTests/rollCallAddMember.test.tsx` (nouveau) — environ 4 fichiers.

## Contexte

EX-12 : ajouter un membre pendant l'appel. Maquette « Ajout d'un membre dans un appel à plusieurs groupes » (ajoutée le 2026-11-30). Q8, décision du porteur : le choix du groupe n'apparaît que si l'appel a plusieurs groupes.

## À lire

- `design/maquettes/` : « Ajout d'un membre pendant l'appel », « Ajout d'un membre dans un appel à plusieurs groupes »
- Fiches 010c, 052, 052c ; `docs/PRD.md` EX-12, RM-03

## Ce qui change

- À plusieurs groupes : pastilles des groupes de l'appel, aucune choisie d'avance, « Ajouter » désactivé tant qu'aucun groupe n'est choisi ; le membre ajouté apparaît dans sa section.
- Un seul groupe : écran inchangé.
- Report du lot J4-4 (052b1, fusionné) : aujourd'hui « Ajouter un membre » inscrit au premier groupe appelé actif et lié (`target.group`) ; avec ce ticket, il vise le groupe choisi.
- Report du lot J4-5 (052c, fusionné) : « Ajouter un membre » d'un appel à plusieurs groupes vise aujourd'hui le premier groupe des sections (`sortGroups(called)`) actif et lié, sinon actif (`RollCallTarget.group`) ; une section d'un groupe sans inscrit a son propre « Ajouter des membres » vers ce groupe (`src/ui/RollCallList.tsx`).

## Critères d'acceptation

- [ ] Q8 : à deux groupes, l'ajout demande le groupe ; à un groupe, non ; le membre ajouté apparaît dans sa section et est crédité à son groupe.
- [ ] NF-05, NF-06 ; écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/appTests/rollCallAddMember.test.tsx` : choix du groupe, bouton désactivé, membre dans sa section ; un seul groupe inchangé (`members.test.tsx` vert).

## Hors périmètre

- Préparation (055).

## Questions prévues

Aucune connue (Q8 décidée par le porteur).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Groupe d'un membre ajouté pendant un appel commun (Q8) | Choix seulement à plusieurs groupes ; toujours ; premier groupe | Choix seulement quand l'appel a plusieurs groupes | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Groupe choisi d'avance à l'ajout | Le premier ; aucun | Aucun, « Ajouter » désactivé jusqu'au choix | Éviter une inscription au mauvais groupe | prévue, à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : à l'ajout d'un membre dans un appel commun, choix de son groupe (F-11, EX-12).
