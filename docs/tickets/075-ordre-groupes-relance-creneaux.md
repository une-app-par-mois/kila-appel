# 075 — Ordre des groupes de la relance et de la liste des créneaux

Statut : à faire · Jalon : 5 · Zone sensible : à confirmer au lancement (voir « Zone sensible » ; recommandation : oui, légère, pour la relance) · Trivial : non

Dépend de : aucun (073 fait) · Fichiers touchés (estimation de l'intégration du lot J5-4, à recompter à la séance de lancement) : `src/domain/reminders.ts` (l. 105, tri par `sortGroups`), `src/domain/remindersOneOff.test.ts` (81 lignes) ou `src/domain/reminders.test.ts` (252 lignes) (test d'ordre de `groupNames`), `src/app/creneaux/index.tsx` (l. 31, tri par `sortGroups`), `src/appTests/slots.test.tsx` (256 lignes) ou `slotsOneOff.test.tsx` (249 lignes) (test d'ordre du sous-titre), cette fiche — 5 fichiers. **Aucun fichier commun avec le 074** (`RollCallEntry.tsx`, tests de l'accueil, `.maestro/`).

Créé à l'intégration du lot J5-4 (2026-12-02), sur décision du porteur du 2026-12-02 : l'écart relevé par la revue du 073 est corrigé dans le même lot que le 074. Lot prévu : J5-5, avec le 074.

## Contexte

- **Écart antérieur relevé par la revue du 073** : `withGroups` de `src/data/slotsRepo.ts` (l. 56-62) lit les groupes d'un créneau `ORDER BY g.name, g.id`, en ordre binaire de SQLite (« Zèbres » avant « Écureuils », majuscules avant minuscules).
- Deux endroits joignent ces noms tels quels :
  - **la relance** : `plannedReminders` (`src/domain/reminders.ts` l. 105) garde l'ordre de `slot.groups` dans `groupNames`, joint par `labels.reminder.title` (`src/config/libelles/relance.ts` l. 12, « Appel non fait : … ») et affiché par `src/data/expoNotifications.ts` l. 75 ;
  - **la liste des créneaux** : `rowTexts` (`src/app/creneaux/index.tsx` l. 31) joint `slot.groups` dans le sous-titre.
- Partout ailleurs (historique, frise, carte « Maintenant », appels manquants, carte « Appel en cours », résumé de restauration depuis le 073), les groupes joints suivent `sortGroups` (`src/domain/attendance.ts` l. 40 : `collator` français, puis identifiant). Exemple : « Appel non fait : Poussins et Écureuils » contre « Écureuils et Poussins » sur l'accueil.
- La relance garde les groupes joints, sans le nom du créneau (décision du porteur du 2026-12-02, fiches 066c et 073) : seul l'ordre change.

## Zone sensible

- `docs/SECURITE.md` ne définit pas les zones sensibles ; c'est `docs/CADRAGE.md` § « Zones sensibles » : « Permissions et dépendances […], **notifications (aucun nom de membre sur l'écran verrouillé)** […] ».
- Fonctions qui touchent aux notifications : `plannedReminders` (`src/domain/reminders.ts`, calcule la liste et le titre de chaque relance), `src/data/expoNotifications.ts` (seul importeur d'expo-notifications, liste fermée SEC-03), `labels.reminder` (`src/config/libelles/relance.ts`). Le calcul des relances (027, qui a créé `plannedReminders`) et leur programmation (028 à 028c) ont été traités **en zone sensible** (`docs/tickets/README.md` ; `docs/SECURITE.md`, reports du 027 vers le 028). On ne peut donc pas dire qu'aucune fonction qui touche aux notifications est hors zone sensible : `plannedReminders` en est une.
- Ce que le 075 change : l'ordre des noms de groupe dans `groupNames`, rien d'autre. Ni nom de membre (SEC-12, ABS-04), ni moment de la relance, ni permission, ni `expoNotifications.ts`, ni le test `src/config/reminderTexts.test.ts`.
- **À confirmer au lancement, choix proposé** : 1. (recommandé) zone sensible légère pour la partie relance, comme le 045 : plan validé à la séance de lancement, `/security-review`, relecture du porteur avant la fusion ; coût faible (un tri et un test) ; 2. hors zone sensible : la règle de la zone (aucun nom de membre) n'est pas touchée ; 3. découper : la liste des créneaux (hors zone) et la relance (zone sensible) en deux tickets.

## À lire

- Fiche 073 (« À reporter », écart antérieur) ; fiches 027 et 028 (relance)
- `src/domain/reminders.ts`, `src/domain/attendance.ts` (`sortGroups`), `src/data/slotsRepo.ts` (`withGroups`), `src/app/creneaux/index.tsx`, `src/config/libelles/relance.ts`
- `docs/CADRAGE.md` § « Zones sensibles » ; `docs/SECURITE.md` SEC-03, SEC-12

## Ce qui change

- `plannedReminders` : les groupes actifs du créneau triés par `sortGroups` avant d'en prendre les noms (`groupNames`).
- `rowTexts` de la liste des créneaux : groupes du créneau triés par `sortGroups` avant `t.groups`.
- `withGroups` (`slotsRepo.ts`, 298 lignes, liste du contrôle EX-14) n'est pas touché : son `ORDER BY` reste (l'ordre de `slot.groups` sert aussi aux sections de l'appel, `useRollCallTarget.ts` l. 145, hors de ce ticket). Autre option, écartée par défaut : trier à la source dans `withGroups`, qui corrige tous les lecteurs d'un coup mais touche un fichier à 298 lignes de la liste EX-14 et change l'ordre de `slot.groups` pour tous ses lecteurs (à poser seulement si le lancement la préfère).

## Critères d'acceptation

- [ ] La relance d'un créneau à plusieurs groupes nomme ses groupes actifs dans l'ordre de `sortGroups` (EX-28), comme l'accueil.
- [ ] La liste des créneaux joint les groupes dans le même ordre (EX-07, EX-34).
- [ ] Aucun nom de membre dans la relance (SEC-12, ABS-04) ; aucun autre champ de la relance ne change.
- [ ] Aucune écriture, aucune requête nouvelle.

## Tests attendus

- `plannedReminders` : créneau à deux groupes actifs « Poussins » et « Écureuils », dans l'ordre binaire en entrée → `groupNames` `['Écureuils', 'Poussins']` ; vu en échec d'abord (ordre binaire), puis vert.
- Liste des créneaux : même paire, sous-titre « Écureuils et Poussins … » ; vu en échec d'abord, puis vert.
- `./scripts/test.sh` vert.

## Hors périmètre

- Le nom du créneau dans la relance (le porteur garde les groupes joints, 2026-12-02).
- L'ordre des pastilles de groupe dans le formulaire d'un créneau (`SlotForm.tsx`) et des sections de l'appel.

## Questions prévues

- Zone sensible (voir plus haut), à poser à la séance de lancement du lot J5-5 avec le plan.
- `src/domain/reminders.ts` et `src/app/creneaux/index.tsx` importeront `sortGroups` de `@/domain/attendance`, usage établi.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

- Classement en zone sensible (voir « Zone sensible »).

## À reporter

- CHANGELOG (Modifié) : « La relance et la liste des créneaux rangent les groupes comme l'accueil (accents compris : « Écureuils et Poussins ») (075). »
- Architecture : entrée « Nom d'une séance (066a, Q17) », phrase « Seuls le résumé de restauration (`draftGroupName`) et la relance gardent les groupes joints » : ajouter « dans l'ordre de `sortGroups` (relance depuis le 075) ».
