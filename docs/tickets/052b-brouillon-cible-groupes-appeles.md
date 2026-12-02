# 052b — Brouillon et cible : groupes appelés fixés à l'ouverture

Statut : **découpé en 052b1 et 052b2** (décision du porteur du 2026-11-30, lancement du lot J4-4), **faits** (PR #182 vers `main`) : 052b2 (PR #151 dans le groupe, 2026-11-30), 052b1 (PR #152 dans le groupe, 2026-11-30, relu par le porteur) · Jalon : 4 · Zone sensible : **oui** pour le 052b1 (brouillon, EX-14 ; groupes crédités = groupes appelés), non pour le 052b2 (borne de 50 du créneau) · Trivial : non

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
| 052b1 : découpage et plan | 052b entier ; 052b1 (brouillon, cible, liste) et 052b2 (borne de 50 du créneau, aide partagée, `TOO_MANY_GROUPS`, lot J4-5) | 052b1 et 052b2 ; plan validé tel quel ; liste plate, titre au nom du premier groupe jusqu'au 052c | Choix du porteur | décidée par le porteur le 2026-11-30 |
| 052b1 : forme du brouillon lu | `groupId` gardé ; `groups` | `RollCallDraft.groups` (`{ id, name }[]`, par nom puis identifiant, archivés et retirés compris) à la place de `groupId` ; `groupName` joint gardé | Un mot par notion ; la cible reprend ces groupes | à relire |
| 052b1 : brouillon antérieur d'un créneau devenu commun | Repris avec ses seuls groupes ; étendu aux groupes du créneau | Repris avec ses seuls groupes | Groupes crédités = groupes appelés | à relire |
| 052b1 : groupe de la cible archivé avant le premier appui | `NOT_FOUND` à l'écriture ; il sort de l'appel | Sans brouillon, `target.groups` = groupes figés à l'ouverture encore actifs et liés : il sort (liste, brouillon, crédit) ; s'il n'en reste aucun, `NOT_FOUND` à l'ouverture ; avec un brouillon, ses groupes (inchangé) | Revue de sécurité : « rien n'est perdu » était faux, chaque appui échouait ; un groupe lié ensuite n'entre toujours pas (plan du porteur) | changée après revue |
| 052b1 : groupes appelés une fois le brouillon né | Suivre le brouillon relu ; verrouiller | Verrouillés sur les groupes du brouillon dès qu'il existe (repris, ou créé par l'écran : `lockToDraft` à l'envoi de la première écriture d'un statut ou d'un commentaire non vide, voir « moment du verrou »), jusqu'à la sortie de l'écran, enregistrement compris ; le filtrage « encore actifs et liés » ne vaut que sans brouillon ; `useRoster` garde la liste précédente pendant une relecture | 2e passe de `/code-review` : après « Enregistrer » d'un appel repris avec un groupe archivé, la liste et « Appel enregistré » étaient démontés ; un groupe archivé après le premier appui faisait échouer les appuis suivants | changée après revue (2e passe) ; remplacée (4e passe) : voir « conception » |
| 052b1 : moment du verrou | À la réponse de la première écriture ; à son envoi | À l'envoi (synchrone, avant l'attente) de l'écriture qui crée le brouillon | 3e passe de `/code-review` : un groupe archivé entre l'envoi et la réponse faisait refuser l'appui suivant | changée après revue (3e passe) ; remplacée (4e passe) : plus de verrou, écritures en file |
| 052b1 : verrou posé, brouillon disparu (abandonné depuis l'accueil, ou effacé avec un de ses groupes) | Lever le verrou et refiger ; `NOT_FOUND` à l'écran | Le plus simple : un refus `NOT_FOUND` d'une écriture sans brouillon lu lève le verrou (`releaseLock`) ; les groupes redeviennent ceux encore actifs et liés, comme un nouvel appel ; un seul message « brouillon non écrit », puis l'appui suivant recrée le brouillon ; les statuts restent à l'écran et partent à l'enregistrement | 3e passe de `/code-review` : l'écran restait bloqué, chaque appui refusé | à relire ; remplacée (4e passe) : plus de verrou ; sans brouillon en base, groupes figés encore actifs et liés |
| 052b1 : liste gardée pendant une relecture | Toujours (`keepPrevious`) ; seulement pour le même appel | Seulement pour le même appel (`useRoster(groupIds, date, callKey)`), réduite aux membres inscrits à un groupe encore appelé ; un autre appel, ou aucun groupe, vide la liste | 3e passe de `/code-review` : compte d'une séance sous une autre à l'accueil ; membre d'un groupe sorti envoyé à l'enregistrement | changée après revue (3e passe) ; remplacée (4e passe) : liste gardée seulement si elle couvre tous les groupes demandés et sans échec de lecture |
| 052b1 : `sameCall` et `target.groupIds` | Ne pas revérifier ; exiger les groupes du brouillon | `sameCall` inchangé ; `ensure` refuse (`NOT_FOUND`, rien d'écrit) si l'ensemble des groupes reçus diffère de celui du brouillon (ordre libre) ; forme contrôlée à chaque écriture | Revue de sécurité ; `checkDraft` du 052a non élargi (054b) | changée après revue ; remplacée (4e passe) : `ensure` n'exige pas l'égalité : groupes reçus ignorés sur un brouillon existant ; contrôle à l'enregistrement au 054b |
| 052b1 : conception des groupes appelés | Verrou local de l'écran ; brouillon en base comme seule source | Brouillon en base comme seule source : brouillon de cet appel → ses groupes (rendus par chaque écriture réussie jusqu'à sa relecture, puis lus ; un groupe supprimé en sort, un archivé reste) ; sans brouillon → groupes figés à l'ouverture encore actifs et liés ; écritures du brouillon sérialisées (file, aucune après « Enregistrer ») ; une écriture échouée ne change rien ; `ensure` ignore les groupes reçus sur un brouillon existant et rend ses groupes ; liste en chargement (`null`) si un groupe demandé manque au résultat lu ou si la lecture échoue ; liste enregistrée gardée à l'écran après « Enregistrer » | Revue de vérification : chaque passe sur le verrou local ouvrait un nouveau cas (groupe supprimé gardé, écriture créatrice échouée) | changée après revue (4e passe) |
| 052b1 : refus de forme dans `ensure` | `GROUP_REQUIRED` de `validation.ts` ; `NOT_FOUND` local | `NOT_FOUND` local (`calledIds`), `validation.ts` non touché (052b2) | Plan validé ; cas inatteignables depuis l'écran | à relire |
| 052b1 : appel sans créneau sur un groupe archivé | Accepté (avant : existence seule) ; `NOT_FOUND` | `NOT_FOUND` | Plan : « chaque groupe actif » ; inatteignable depuis l'écran (groupes actifs seulement) | à relire |
| 052b1 : journal d'une liste en échec | `{ groupId }` ; `{ groupId, groupCount }` | `ROSTER_LOAD_FAILED { groupId: premier, groupCount: n }` | ABS-04 : identifiants et compteurs seulement (liste blanche de `log.ts`) | à relire |
| 052b1 : membre inscrit à plusieurs groupes appelés | Une fois ; une fois par groupe | Une fois, rattaché au premier groupe de la cible ; tri par nom puis prénom (`byName` de `statsSql.ts`), égalité dans l'ordre des groupes | Q13 en attente ; écran à sections au 052c | à relire |
| 052b1 : groupe affiché (`target.group`) | Premier groupe actif du créneau ; premier groupe appelé actif | Premier groupe appelé actif et lié au créneau, à défaut actif seulement (2e passe de `/code-review`) (titre, liste vide, ajout d'un membre), jamais un groupe non appelé ; aucun appelé actif : `NOT_FOUND` ; il peut changer si ce groupe est archivé pendant l'appel | `/code-review` et contradicteur : un groupe lié pendant l'appel devenait le titre et recevait le nouveau membre ; écart provisoire jusqu'au 052c et au 052d | changée après contradiction |
| 052b1 : compte de « Maintenant » à l'accueil | Premier groupe ; tous les groupes actifs du créneau | Tous les groupes actifs du créneau proposé (`ProposedSession.groups`), un membre une fois : même règle que la cible sans brouillon | `/code-review` | changée après revue |
| 052b1 : plus de 50 groupes actifs à l'ouverture | Appel ouvert, écriture refusée ; refus à l'ouverture | Refus à l'ouverture, texte de `NOT_FOUND` (code propre au 052b2) | Revue de sécurité : aucun appel impossible à écrire | changée après revue |
| 052b1 : saison du brouillon créé | Saison du groupe ou du créneau ; saison active exigée | Saison active exigée dans les deux cas (`calledGroups`), sinon `NOT_FOUND` | Revue de sécurité ; l'enregistrement l'exige aussi | changée après revue |
| 052b1 : figeage des groupes | `useRef` écrit pendant le rendu ; état dérivé | État dérivé pendant le rendu (`useState`, clé de l'appel) | `/code-review` : pas d'écriture de ref pendant le rendu | changée après revue |
| 052b1 : clé de reprise du brouillon dans `appel.tsx` | Groupes appelés ; créneau et date (groupe choisi sans créneau) | Créneau et date, ou groupe choisi | Un groupe qui sort avant le premier appui ne fait pas reprendre le brouillon une seconde fois | à relire |
| 052b1 : groupes rendus par une écriture, valables jusqu'à quand | Jusqu'à un nouvel objet brouillon lu (`seen === draft`) ; jusqu'à la relecture suivante | Jusqu'à la relecture suivante : `useDraft` rend un numéro de lecture (`readId`), qui change même quand la relecture rend encore « aucun brouillon » | Revues de la 4e passe : un brouillon créé par l'écran puis effacé (groupe supprimé, ou archivé puis abandonné) gardait ses anciens groupes, et l'appui suivant était refusé | changée après revue (5e passe) |
| 052b1 : « Enregistrer » et la file des écritures | Sauter les écritures en attente ; les attendre | « Enregistrer » attend la file, puis enregistre ; les écritures ne sont bloquées qu'après un enregistrement réussi : un refus garde le brouillon à jour | Revue de sécurité (M1) : un enregistrement refusé perdait l'appui en attente | changée après revue (5e passe) |
| 052b1 : « déjà enregistrée » et la borne de 50 | Borne d'abord ; « déjà enregistrée » d'abord | « Déjà enregistrée » d'abord (RM-05), la borne de 50 ensuite | Revue : le message le plus utile à l'encadrant | changée après revue (5e passe) |
| 052b1 : compte de « Maintenant » avec un brouillon du même appel | Compter les groupes du brouillon ; ne rien changer | Rien changé : avec un brouillon, la carte « Appel en cours » remplace « Maintenant » (maquette « Accueil avec un appel interrompu ») ; le cas ne s'affiche jamais, son code serait mort | Revue (nit) ; CLAUDE.md : pas de code mort | à relire |
| 052b1 : tests du 051 dans `draftsRepo.test.ts` (299 lignes) | Garder ; déplacer | Déplacés dans `draftsRepoCalled.test.ts`, attentes `groupId` remplacées par `groups` ; deux attentes changent de sens : le brouillon n'écrit plus tous les groupes actifs du créneau, et un brouillon à deux groupes dont un archivé garde les deux | Plan validé (fichier plein) | à relire |

### 052b2

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Code au-delà de 50 groupes | `GROUP_REQUIRED` ; code propre | `TOO_MANY_GROUPS`, « 50 groupes au plus. » (comme `TOO_MANY_DATES`), pour l'appel et le créneau | Consigne du porteur : un code et un libellé qui nomment la borne | à relire |
| Où vit l'aide commune | `validation.ts` ; `src/domain/idList.ts` | `validateGroupIds` exportée de `validation.ts` (300 lignes tout juste) ; `slotRules.ts` l'importe | Un fichier de plus créerait un import circulaire (`InputError`, `isId`) | à relire |
| Ordre des contrôles | Longueur après lecture ; avant | Liste et longueur vérifiées avant `Array.from` : vide → `GROUP_REQUIRED`, plus de 50 → `TOO_MANY_GROUPS`, puis case vide ou non entier → `GROUP_REQUIRED`, puis doublon | Tableau creux énorme jamais parcouru (testé avec `Array.from` espionné) | à relire |
| Appel sans créneau à deux fois le même groupe (`[5, 5]`) | `GROUP_REQUIRED` (avant) ; `GROUP_DUPLICATE` | `GROUP_DUPLICATE` : la liste est validée avant la règle « un seul groupe sans créneau » | Refusé dans les deux cas ; inatteignable depuis l'écran | à relire |
| Créneau existant à plus de 50 groupes, en modification | Accepté tel quel ; refusé | Refusé (voir « Questions pour le porteur ») | Données existantes touchées : question posée | décidée par le porteur le 2026-11-30 (refuser) |
| Texte de `DRAFT_IN_PROGRESS` (Q16) | — | Non touché | Q16 non tranchée | en attente du porteur |
| Libellé `TOO_MANY_GROUPS` et constante | Libellé construit sur la constante ; test qui les compare | Texte écrit en clair (les libellés n'importent pas le domaine, comme `TOO_MANY_DATES`), comparé à `ROLL_CALL_GROUPS_MAX` par `slotRules.test.ts` | Revue du 052b2 | changée après revue |

## Questions pour le porteur

Aucune pour le 052b1.

### 052b2

- **Créneau existant à plus de 50 groupes, en modification** — **répondue par le porteur le 2026-11-30 : option 1, refuser** (ticket fusionné, PR #151). Pour le débloquer, il faut décocher des groupes, ce qui avance `schedule_from` : des données existantes sont touchées.
  - Options :
    1. Refuser tant qu'on n'en retire pas (recommandé, appliqué) ;
    2. accepter le créneau tel quel en modification, tant que ses groupes ne changent pas.
  - Raison de la recommandation :
    - même borne partout ;
    - l'appel de ce créneau est déjà refusé au-delà de 50 groupes (052a) ;
    - le 059 (branche `ticket/059-sauvegarde-calendrier`, à fusionner après le 052b2) refuse aussi la sauvegarde.

## À reporter

- CHANGELOG : Appel : un créneau à plusieurs groupes appelle et crédite tous ses groupes actifs, fixés à l'ouverture ; le brouillon les garde et les reprend (RM-03, EX-14, EX-34, F-11).
- Architecture : §4.2, le brouillon en base est la seule source des groupes appelés : `useRollCallTarget` rend `target.groups` (brouillon de cet appel, sinon groupes figés à l'ouverture encore actifs et liés, sinon groupe choisi) ; `draftsRepo` écrit `DraftTarget.groupIds` à la création, rend `RollCallDraft.groups` et, à chaque écriture, les groupes du brouillon ; `useDraft` rend un numéro de lecture (`readId`) ; `useRoster(groupIds, date, callKey)` fusionne les listes.
- 052b2 : borne de 50 à la création du créneau, aide de validation partagée (le contrôle `calledIds` de `draftsRepo.ts` pourra la reprendre), `TOO_MANY_GROUPS`.
- 052c : titre et sections (aujourd'hui liste plate, titre au premier groupe appelé actif, qui peut changer si ce groupe est archivé pendant l'appel) ; liste vide d'un appel à plusieurs groupes (« Ajouter des membres » vise le premier groupe).
- 052d : « Ajouter un membre » inscrit au premier groupe appelé actif.
- 054b : à l'enregistrement, vérifier que le nombre de `roll_call_draft_groups` du brouillon égale `groupIds.length` (groupes reçus = groupes du brouillon ; `checkDraft` du 052a non élargi au 052b1). `ensure` n'exige pas cette égalité : sur un brouillon existant, il ignore les groupes reçus et rend les siens.
- 054b ou plus tard : `ensure` sans brouillon ne vérifie ni la date du créneau (`isSlotDate`) ni RM-05 (séance déjà enregistrée), et `setStatus` ne vérifie pas que le membre est inscrit à un groupe appelé ; aucun de ces cas n'est atteignable depuis l'écran, qui les vérifie avant.
- 052c : carte « Maintenant » de l'accueil : le compte couvre tous les groupes actifs du créneau, le titre ne nomme que le premier ; titre aux noms joints (`joinFr`), déjà prévu.
- 052c : performance de la liste, une requête `IN (…)` au lieu d'une lecture `listByGroup` par groupe (mesure NF-01).

### Non vérifié

- Aucun écran vu sur un appareil (liste fusionnée, reprise, TalkBack) ; tests Jest et `node:sqlite` seulement, jamais expo-sqlite ni Hermes.
- Durée de la liste d'un appel à beaucoup de groupes (une lecture `listByGroup` par groupe, jusqu'à 50) non mesurée ; NF-01 vérifié seulement par les tests d'un groupe inchangés.
- Figeage par état dérivé pendant le rendu (`setFixed` dans `useRollCallTarget`) : vérifié sous Jest seulement, pas en mode strict de React sur un appareil.
- File des écritures et réponses retenues : reproduites en remplaçant une transaction dans le test (`nextTransaction`) ; ordre réel des réponses sur expo-sqlite non vérifié.
- Accueil (groupe qui entre, séance proposée qui change) et lecture en échec : vérifiés au niveau du hook (`useRoster`, lectures retenues), sans test d'écran (fichier de test d'écran plein).
- Un brouillon abandonné ou effacé pendant l'appel puis recréé ne garde que les statuts touchés depuis ; les autres restent à l'écran et sont enregistrés, mais une fermeture forcée entre les deux les perdrait.
- « Enregistrer » attend la file des écritures de l'écran ; vérifié sous Jest avec une transaction retenue, pas sur expo-sqlite.
- `readId` : un numéro par lecture du brouillon dans `useDraft` ; deux écrans montés ont chacun le leur (vérifié seulement pour l'écran d'appel).

### 052b2

- CHANGELOG : « Créneaux : 50 groupes au plus, comme pour un appel (`TOO_MANY_GROUPS`, « 50 groupes au plus. ») ».
- Architecture : « `validateGroupIds` (`src/domain/validation.ts`) : seule validation d'une liste de groupes (1 à 50, sans doublon), partagée par l'appel (EX-15) et le créneau (EX-34) ».
- `docs/DECISIONS.md` : les lignes 052b2 ci-dessus ; la question vers `docs/QUESTIONS.md`.
- Renommer `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` (il borne aussi les créneaux) sur un ticket qui touche ces fichiers.
- `ETAT.md` : `validation.ts` est à 300 lignes ; le prochain ticket qui le touche commence par le découper.
- Non vérifié :
  - sur téléphone, le message sous les groupes, affiché seulement à l'appui sur « Enregistrer », pas quand on coche une case ;
  - le chemin du dépôt vers `FIELD_OF` (`TOO_MANY_GROUPS`) n'est atteint par aucun test d'écran : le contrôle local de l'écran refuse avant.
