# 052d — Appel de plusieurs groupes : ajout d'un membre avec choix du groupe (Q8)

Statut : fait (PR #182 vers `main` ; PR #162 dans le groupe) · Jalon : 4 · Zone sensible : non (écran ; l'inscription passe par le dépôt existant) · Trivial : non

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
| Groupe choisi d'avance à l'ajout | Le premier ; aucun | Aucun, « Ajouter » désactivé jusqu'au choix | Éviter une inscription au mauvais groupe | décidée par le porteur le 2026-11-30 (Q8) |
| Ordre des pastilles | Ordre de la maquette ; ordre des sections | Ordre des sections (`sortGroups`, alphabétique) ; maquette « ajout-multi » à corriger à l'intégration | Choix du porteur | décidée par le porteur le 2026-11-30 (séance de lancement du lot J4-6) |
| Bouton « Ajouter un membre » d'un appel à plusieurs groupes | Un par section ; un seul sous les sections | Un seul, sous les sections (maquette « appel-multi ») | Maquette | prévue, à relire |
| Passage des groupes à l'écran Nouveau membre | `groupe` répété ; `groupes=<id>,<id>` | `groupes=<id>,<id>` dans l'ordre des sections quand l'appel a plusieurs groupes, `groupe=<id>` sinon (`src/app/appel.tsx`) | Un seul paramètre, facile à valider | prévue, à relire |
| Validation de `groupes` | Tolérante ; stricte | Stricte : `^\d+(,\d+)*$`, au plus 50 identifiants (`ROLL_CALL_GROUPS_MAX`), une seule valeur (paramètre répété refusé) ; invalide → aucun groupe proposable et l'erreur existante (`NOT_FOUND`) | Toute entrée est validée | prévue, à relire |
| Groupes proposés | Tous ceux reçus ; reçus, actifs et de la saison active | Reçus, actifs et de la saison active (un groupe archivé pendant l'appel, encore dans ses sections, n'est pas proposé) | On n'inscrit pas à un groupe archivé | prévue, à relire |
| Un seul groupe proposable | Une pastille ; écran à un groupe | Écran à un groupe, sans pastille, groupe pris d'office avec son texte d'aide | Q8 : choix seulement s'il y a à choisir | prévue, à relire |
| Erreur « introuvable » | Tant qu'aucun choix ; seulement sans groupe proposable | Seulement quand aucun groupe n'est proposable | Ne pas afficher d'erreur avant le choix | prévue, à relire |
| Texte d'aide (`rollCallNote`) | Toujours ; après le choix | Après le choix seulement (maquette : « montré ici après le choix ») | Maquette | prévue, à relire |
| Pastilles | Composant nouveau ; `FilterChip` | `FilterChip` (état sélectionné annoncé, 44 pt, NF-06), sous le libellé « Groupe » (`memberForm.group`), espacement de `SlotForm` | Réutilisation | prévue, à relire |
| Groupe choisi archivé pendant la saisie | Choix d'un autre d'office ; pastille retirée | Pastille retirée, bouton désactivé ; s'il ne reste qu'une pastille, elle reste à choisir (le mode « pastilles » est fixé au premier chargement), jamais choisie d'office | Éviter une inscription à un groupe que l'encadrant n'a pas choisi | à relire |
| Groupe délié du créneau pendant l'appel (encore dans le brouillon) | Proposé ; écarté | Écarté : `appel.tsx` n'envoie dans `groupes` que les groupes appelés encore liés au créneau (`useSlot`, relu à chaque changement), Nouveau membre ne garde que les actifs : même règle « actif et lié » que l'ancien `target.group`, sans son repli « actif seulement ». Le cas « délié et l'autre archivé » est déjà refusé par l'appel lui-même (brouillon abandonné, `NOT_FOUND`) ; testé : délié seul, puis l'autre archivé pendant la saisie | Correction de l'IA principale (revue) | à relire |
| Un seul groupe proposable puis changement pendant la saisie | Recalculé ; figé | Figé au premier chargement avec le mode « pastilles ou non » : un groupe désarchivé ensuite n'est pas pris ; le groupe figé archivé désactive le bouton (`NOT_FOUND`), jamais un autre pris d'office | Correction de l'IA principale (revue) | à relire |
| `groupe` et `groupes` reçus ensemble | `groupe` choisi d'avance ; ignoré | Ignoré : rien n'est choisi d'avance quand `groupes` est présent | Q8 | à relire |
| Appui sur une pastille | — | Efface l'erreur du dernier enregistrement ; sans effet pendant l'enregistrement (`busy`, garde dans `onPress`, sans nouvelle prop de `FilterChip` : la pastille n'a pas d'aspect inactif) | Correction de l'IA principale (revue) | à relire |
| Après l'ajout | Fiche du membre ; retour à l'appel | Retour à l'appel, membre dans la section de son groupe | Comportement existant (EX-12) | prévue, à relire |
| Test « un groupe lié pendant l'appel » | Garder dans `rollCallMultiGroup.test.tsx` ; déménager | Déménagé dans `rollCallAddMember.test.tsx`, adapté au choix (le premier fichier passe de 299 à 277 lignes), avec la vérification que la séance n'est pas créditée au groupe lié pendant l'appel | Fichiers ≤ 300 lignes | à relire |
| Attente de `rollCallSections.test.tsx` (« élite ») | — | `groupe=<id>` remplacé par `groupes=<élite>,<Poussins>` : changement voulu | Q8 | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Appel : à l'ajout d'un membre dans un appel commun, choix de son groupe (F-11, EX-12).
- ARCHITECTURE : `src/app/membres/nouveau.tsx` reçoit `groupes=<id>,<id>` depuis un appel à plusieurs groupes (pastilles `FilterChip` des groupes reçus, actifs, de la saison active, ordre `sortGroups`) ; `appel.tsx` l'envoie avec les groupes appelés encore liés au créneau, `groupe=` sinon ; `RollCallTarget.group` ne sert plus qu'à l'appel d'un groupe.
- Maquette « ajout-multi » (`scripts/maquettes.mjs`) : pastilles dans l'ordre des sections, « Benjamins lundi » avant « Poussins mercredi » (décision du porteur du 2026-11-30) ; l'exemple montre « Poussins mercredi » choisi.
- Non vérifié : garde `busy` des pastilles (pas de test : l'enregistrement ne reste pas en attente dans le banc) ; `useSlot` de `appel.tsx` encore en chargement au moment de l'appui (rien d'envoyé, erreur « introuvable » : improbable, la cible attend déjà son propre `useSlot`) ; rendu sur téléphone et tablette (retour à la ligne des pastilles, TalkBack et VoiceOver sur l'état sélectionné) ; parcours Maestro non lancé ; écran comparé à la maquette seulement par le code (pas de capture).
