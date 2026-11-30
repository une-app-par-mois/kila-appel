# 052b — Brouillon et cible : groupes appelés fixés à l'ouverture

Statut : à faire · Jalon : 4 · Zone sensible : **oui** (brouillon, EX-14 ; groupes crédités = groupes appelés ; classement à confirmer à la séance de lancement) · Trivial : non

Dépend de : **052a** (enregistrement des groupes appelés, fusionné) · Deuxième morceau du 052 (`docs/tickets/052-ecran-appel-plusieurs-groupes.md`), découpé par le porteur le 2026-11-30 en 052a, 052b, 052c, 052d, dans cet ordre.

Fichiers touchés (estimation de l'intégration du lot J4-3, à préciser à la séance de lancement) : `src/data/draftsRepo.ts` (`DraftTarget.groupIds`, `RollCallDraft.groupIds`, commentaire d'en-tête), `src/data/draftsRepo.test.ts`, `src/hooks/useRollCallTarget.ts` (`target.groups` : groupes appelés fixés à l'ouverture), `src/hooks/useRollCall.ts` (`useRoster` à plusieurs groupes), `src/hooks/useRollCall.test.tsx`, `src/app/appel.tsx` (envoie `target.groups`), `src/ui/RollCallEntry.tsx` (appel de `useRoster`), `src/domain/slotRules.ts` et `src/domain/slotRules.test.ts` (borne de 50 à la création du créneau), `src/domain/validation.ts` (aide de validation de liste partagée), `src/config/libelles/commun.ts` (« 50 groupes au plus. », texte de `DRAFT_IN_PROGRESS` selon Q16), `src/app/creneaux/[id].tsx` (nouveau code dans `FIELD_OF`, si besoin), `src/staticChecks.test.ts` (commentaire EX-14) — **environ 12 fichiers** : si le compte se confirme, sortir la borne de 50 du créneau (`slotRules.ts`, son test, l'aide partagée, `commun.ts`, `creneaux/[id].tsx`) dans un morceau à part, à décider à la séance de lancement (zone sensible : décision du porteur).

## Contexte

Le 052a fait créditer à l'enregistrement les groupes reçus (« groupes crédités = groupes appelés », décision du porteur du 2026-11-30). L'écran n'envoie encore que le groupe affiché (`groupIds: [target.group.id]`) : un créneau à plusieurs groupes, créé depuis l'écran depuis le 050, n'est crédité qu'au groupe affiché. Ce morceau fixe les groupes appelés à l'ouverture de l'appel, les garde dans le brouillon et la cible, charge la liste de tous ces groupes et les envoie à l'enregistrement. L'écran à sections suit au 052c.

## À lire

- Fiches 051, 052, 052a (« À reporter ») ; `docs/PRD.md` EX-09, EX-14, EX-34, RM-03
- `src/data/draftsRepo.ts`, `src/hooks/useRollCallTarget.ts`, `src/hooks/useRollCall.ts`, `src/data/sessionRecord.ts` (règle du brouillon du 052a)

## Ce qui change

- `DraftTarget.groupIds` et `RollCallDraft.groupIds` à la place d'un seul groupe ; `target.groups` : groupes appelés fixés à l'ouverture (ceux du brouillon de cet appel s'il peut être repris, sinon les groupes actifs du créneau), jamais recalculés pendant l'appel.
- `useRoster` charge les membres de tous les groupes appelés (un membre inscrit à deux groupes, une seule fois : Q13, en attente du porteur).
- `appel.tsx` envoie `groupIds: target.groups` ; la règle du 052a (groupes du brouillon) coïncide alors avec l'envoi de l'écran.
- Borne de 50 groupes à la création et à la modification d'un créneau (`slotRules.validateGroupIds`), avec un code et le libellé « 50 groupes au plus. » ; aide de validation de liste partagée entre `slotRules.ts` et `validation.ts` (doublon relevé par la revue du 052a) — décision du porteur du 2026-11-30, « même borne partout ».
- Commentaire d'en-tête de `src/data/draftsRepo.ts` (« Seul ce dépôt le lit ») devenu faux : `sessionRecord.ts` lit aussi le brouillon de l'appel (groupes et `resumable`) ; commentaire EX-14 de `src/staticChecks.test.ts` (l. 241-243) à corriger de même (décision de l'intégration du lot J4-3).
- Libellé de `DRAFT_IN_PROGRESS` quand le brouillon bloquant est celui de ce même appel : selon la réponse du porteur à Q16 (`docs/QUESTIONS.md`), sinon inchangé.

## Critères d'acceptation

- [ ] RM-03, EX-34 : un créneau à deux groupes, ouvert puis enregistré, crédite les deux groupes ; un groupe ajouté au créneau pendant l'appel n'entre pas dans la cible.
- [ ] EX-14 : un brouillon à deux groupes est repris avec ses deux groupes et ses statuts.
- [ ] Un créneau de plus de 50 groupes est refusé à la saisie, avec le message sous les groupes.
- [ ] NF-01 : appel d'un seul groupe inchangé.
- [ ] ABS-04, SEC-05.

## Tests attendus

- `src/data/draftsRepo.test.ts` : brouillon à plusieurs groupes, reprise.
- `src/hooks/useRollCall.test.tsx` : liste de deux groupes, cible fixée à l'ouverture.
- `src/domain/slotRules.test.ts` : borne de 50.

## Hors périmètre

- Sections, titre, recherche, carte « Maintenant » (052c) ; ajout d'un membre (052d) ; reprise d'une préparation (054b).

## Questions prévues

- Plan à valider (zone sensible) et classement en zone sensible à confirmer à la séance de lancement.
- Nombre de fichiers (environ 12) : découpage éventuel de la borne du créneau.
- Q16 (texte de `DRAFT_IN_PROGRESS`), Q13 (membre inscrit à deux groupes), en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Borne du nombre de groupes | Borne de l'appel seule ; même borne partout | Même borne partout (50) | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Commentaire EX-14 de `staticChecks.test.ts` | 052b ; 054b | 052b | Même constat que l'en-tête de `draftsRepo.ts` | à relire (intégration du lot J4-3) |

### 052b2

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Code au-delà de 50 groupes | `GROUP_REQUIRED` ; code propre | `TOO_MANY_GROUPS`, « 50 groupes au plus. » (comme `TOO_MANY_DATES`), pour l'appel et le créneau | Consigne du porteur : un code et un libellé qui nomment la borne | à relire |
| Où vit l'aide commune | `validation.ts` ; `src/domain/idList.ts` | `validateGroupIds` exportée de `validation.ts` (300 lignes tout juste) ; `slotRules.ts` l'importe | Un fichier de plus créerait un import circulaire (`InputError`, `isId`) | à relire |
| Ordre des contrôles | Longueur après lecture ; avant | Liste et longueur vérifiées avant `Array.from` : vide → `GROUP_REQUIRED`, plus de 50 → `TOO_MANY_GROUPS`, puis case vide ou non entier → `GROUP_REQUIRED`, puis doublon | Tableau creux énorme jamais parcouru (testé avec `Array.from` espionné) | à relire |
| Appel sans créneau à deux fois le même groupe (`[5, 5]`) | `GROUP_REQUIRED` (avant) ; `GROUP_DUPLICATE` | `GROUP_DUPLICATE` : la liste est validée avant la règle « un seul groupe sans créneau » | Refusé dans les deux cas ; inatteignable depuis l'écran | à relire |
| Créneau existant à plus de 50 groupes, en modification | Accepté tel quel ; refusé | Refusé, appliqué en attendant la réponse (voir « Questions pour le porteur ») | Données existantes touchées : question posée | en attente du porteur |
| Texte de `DRAFT_IN_PROGRESS` (Q16) | — | Non touché | Q16 non tranchée | en attente du porteur |
| Libellé `TOO_MANY_GROUPS` et constante | Libellé construit sur la constante ; test qui les compare | Texte écrit en clair (les libellés n'importent pas le domaine, comme `TOO_MANY_DATES`), comparé à `ROLL_CALL_GROUPS_MAX` par `slotRules.test.ts` | Revue du 052b2 | changée après revue |

## Questions pour le porteur

### 052b2

- **Créneau existant à plus de 50 groupes, en modification** (ticket en attente de la réponse). Pour le débloquer, il faut décocher des groupes, ce qui avance `schedule_from` : des données existantes sont touchées.
  - Options :
    1. Refuser tant qu'on n'en retire pas (recommandé, appliqué) ;
    2. accepter le créneau tel quel en modification, tant que ses groupes ne changent pas.
  - Raison de la recommandation :
    - même borne partout ;
    - l'appel de ce créneau est déjà refusé au-delà de 50 groupes (052a) ;
    - le 059 (branche `ticket/059-sauvegarde-calendrier`, à fusionner après le 052b2) refuse aussi la sauvegarde.

## À reporter

### 052b2

- CHANGELOG : « Créneaux : 50 groupes au plus, comme pour un appel (`TOO_MANY_GROUPS`, « 50 groupes au plus. ») ».
- Architecture : « `validateGroupIds` (`src/domain/validation.ts`) : seule validation d'une liste de groupes (1 à 50, sans doublon), partagée par l'appel (EX-15) et le créneau (EX-34) ».
- `docs/DECISIONS.md` : les lignes 052b2 ci-dessus ; la question vers `docs/QUESTIONS.md`.
- Renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` (il borne aussi les créneaux) sur un ticket qui touche ces fichiers.
- `ETAT.md` : `validation.ts` est à 300 lignes ; le prochain ticket qui le touche commence par le découper.
- Non vérifié :
  - sur téléphone, le message sous les groupes, affiché seulement à l'appui sur « Enregistrer », pas quand on coche une case ;
  - le chemin du dépôt vers `FIELD_OF` (`TOO_MANY_GROUPS`) n'est atteint par aucun test d'écran : le contrôle local de l'écran refuse avant.
