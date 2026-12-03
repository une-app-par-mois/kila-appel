# 090 — Créneau : heure avec « : » automatique, durée en minutes

Statut : fusionné dans le groupe (PR #231) · Jalon : 5b · Zone sensible : non (saisie d'un créneau ; la règle de validation `validateSlot` ne change pas : durée de 1 à 1440 minutes) · Trivial : non

Dépend de : 088 (`maskTime`, option `format`), 079 (maquette du champ Durée validée) ; après le 085 (`SlotForm.tsx` commun) · Fichiers touchés (14 au final, sans découpage : décision du ticket, contradicteur d'accord) : `src/ui/SlotForm.tsx` (268 lignes), `src/domain/slots.ts` (27 lignes, `parseDuration`, `normalizeTime`), `src/domain/slots.test.ts`, `src/app/creneaux/[id].tsx` (**300 lignes**, préremplissage en minutes), `src/config/libelles/creneaux.ts` (« Durée (minutes) », « 90 »), `src/config/libelles/commun.ts` (`DURATION_INVALID`), `src/appTests/slots.test.tsx` et/ou `src/appTests/slotsOneOff.test.tsx`, `.maestro/stage-plusieurs-groupes.yaml`, cette fiche — 9 à 10 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décision du porteur du 2026-12-03. Lot prévu : J5b-4, avec le 086 et le 089.

## Contexte

Vérifié :

- Début : texte libre, « HH:MM » indiqué (`src/config/libelles/creneaux.ts` l. 79-80), ramené à « HH:MM » par `normalizeTime` (`src/domain/slots.ts` l. 22-27 ; « 9:00 », « 9h00 », « 18 h 30 ») ; seul appelant : `SlotForm` (l. 9 et 59).
- Durée : « 90 », « 45 min », « 2 h », « 1 h 30 » acceptés par `parseDuration` (`src/domain/slots.ts` l. 4-13) ; texte indicatif « 1 h 30 » (`creneaux.ts` l. 81-82) ; seul appelant : `SlotForm` (l. 60). Le formulaire de modification est prérempli en « 1 h 30 » (`src/app/creneaux/[id].tsx` l. 81, `labels.duration`).
- Message : `DURATION_INVALID` = « Durée de 1 min à 24 h, sous la forme « 1 h 30 » ou en minutes. » (`src/config/libelles/commun.ts` l. 68).
- Validation : entier de 1 à 1440 (`src/domain/slotRules.ts` l. 56-57), inchangée.
- `.maestro/stage-plusieurs-groupes.yaml` : `tapOn: 'Durée'` (l. 53), `inputText: '1 h 30'` (l. 54), `assertVisible: '1 h 30'` dans la liste (l. 80).

## À lire

- Maquette validée du 079 (champ Durée) ; fiche 088 (`maskTime`)
- `src/ui/SlotForm.tsx` (l. 190-206), `src/domain/slots.ts`, `src/app/creneaux/[id].tsx`, `src/config/libelles/creneaux.ts` (l. 51 `duration`, affichage des listes)
- `docs/PRD.md` EX-07, EX-33 ; fiche 050

## Ce qui change

- **Début** : `format="time"` (« : » automatique, 0 devant un premier chiffre de 3 à 9, pavé numérique).
- **Durée** : libellé « Durée (minutes) », texte indicatif « 90 », pavé numérique ; validation stricte : 1 à 4 chiffres, de 1 à 1440 ; **aucun format automatique**.
- `parseDuration` ne garde que les minutes (branches « h » et « min » supprimées) ; `normalizeTime` supprimé s'il ne sert plus (le masque donne déjà « HH:MM »).
- Formulaire de modification prérempli en minutes (« 90 »).
- Les listes gardent l'affichage « 1 h 30 » (`labels.duration`).
- `DURATION_INVALID` : « Durée en minutes, de 1 à 1440. »
- `.maestro/stage-plusieurs-groupes.yaml` : champ de la durée trouvé sous son nouveau libellé, « 90 » tapé ; l'assertion « 1 h 30 » de la liste reste.

## Critères d'acceptation

- [ ] Taper « 930 » dans Début affiche « 09:30 » ; « 1830 » affiche « 18:30 » ; une heure impossible est refusée comme avant (EX-07).
- [ ] Durée : « 90 » accepté ; « 0 », « 1441 », « 1 h 30 », « 12345 », « 9 0 » refusés avec « Durée en minutes, de 1 à 1440. » sous le champ (EX-07, EX-33).
- [ ] Modifier un créneau de 90 minutes montre « 90 » dans Durée ; l'enregistrer sans rien changer ne modifie rien (aucune séance réécrite, 058a).
- [ ] Les listes de créneaux affichent toujours « 1 h 30 » et « 24 h ».
- [ ] `src/app/creneaux/[id].tsx` reste à 300 lignes au plus (CONVENTIONS) ; aucun code mort (`normalizeTime` et branches retirées, avec leurs tests).
- [ ] `stage-plusieurs-groupes.yaml` vert sur l'émulateur seul.

## Tests attendus

- **Jest** (vus en échec d'abord) : `slots.test.ts` (`parseDuration` : minutes seules, bornes, refus des anciennes formes) ; écran du créneau (création et modification : préremplissage en minutes, message, masque du début).
- **Maestro** : `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh` sur `stage-plusieurs-groupes.yaml` (tag `calendrier` : pas du 29/08 au 01/09 ni après 22:30).
- **Prétest sur l'A55**.
- `./scripts/test.sh` vert.

## Hors périmètre

- L'import CSV (aucune durée importée) et la sauvegarde (durée déjà en minutes, `duration_min`).
- Les autres heures de l'appli (aucune autre saisie d'heure vérifiée dans `src/app/`).

## Questions prévues

- `src/app/creneaux/[id].tsx` est à 300 lignes : le préremplissage change une ligne (`labels.duration(slot.durationMin)` vers `String(slot.durationMin)`) ; si une ligne s'ajoute, extraire d'abord (décision automatique, sans changer le comportement).
- Le Nouvel appel (085) réutilise-t-il les champs de `SlotForm` ? Si oui, il reçoit ces changements ; sinon, appliquer les mêmes au formulaire du 085 dans ce ticket (fichier `src/app/appel-libre.tsx` en plus, commun au 089 : à signaler à l'intégration).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Heure : « : » automatique (`maskTime`), 0 devant un premier chiffre de 3 à 9 | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Durée en minutes : « Durée (minutes) », « 90 », pavé numérique, 1 à 4 chiffres de 1 à 1440, sans format automatique ; branche « h » de `parseDuration` et `normalizeTime` supprimés ; modification préremplie en minutes ; listes en « 1 h 30 » ; `DURATION_INVALID` nouveau ; Maestro tape « 90 » | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Découpage : 14 fichiers, fiche comprise, au lieu de 10 (mises à jour des tests existants qui tapaient « 1 h 30 », « 3 h », « 2 h », et `TextField.tsx` pour le pavé numérique de la durée) | garder un ticket ; découper heure / durée | Garder un ticket | Tout découpage laisse la partie « durée » au-delà de 10 fichiers, et les deux parties touchent les mêmes fichiers (`SlotForm.tsx`, `slots.ts`, `slots.test.ts`) : dépendance artificielle sans gain | à relire |
| Pavé numérique de la durée sans masque | nouvelle option `digits` de `TextField` ; `format="minutes"` | Option `digits` (pavé numérique, aucune mise en forme) | La fiche exclut tout format automatique ; `format` met en forme | à relire |
| Espaces autour de la durée (« 90 ») | refusés ; retirés avant lecture | Retirés (`text.trim()` avant `/^\d{1,4}$/`) ; « 9 0 » reste refusé | Revue : le pavé numérique Samsung et un collage peuvent ajouter une espace ; choix d'abord « refusés » | changée après revue |
| `normalizeTime` retiré du Nouvel appel (`appel-libre.tsx`, comparaison du début à l'heure actuelle) | retirer ; garder | Retiré : la comparaison se fait sur le début masqué, déjà « HH:MM » quand il est valide (l'erreur d'heure passe avant) | Plus aucun autre appelant ; `appel-libre.tsx` perd une ligne (297) | à relire |
| `stage-plusieurs-groupes.yaml` : l'assertion « 1 h 30 » vérifiait le champ Durée du formulaire, pas la liste (la liste d'un ponctuel n'affiche pas la durée) ; ajuste la décision « l'assertion « 1 h 30 » reste » | remplacer par « 90 » ; supprimer | Supprimée, avec un commentaire qui renvoie à la fin « 10:00 – 11:30 » vérifiée sur l'accueil | « 90 » passerait aussi champ vide (texte indicatif « 90 ») ; choix d'abord « remplacer par 90 » | changée après contradiction ; en attente du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG (Modifié) : « Créneaux et Nouvel appel : l'heure de début se tape au pavé, le « : » s'ajoute tout seul ; la durée se saisit en minutes, champ « Durée (minutes) » (090). »
- ARCHITECTURE : `TextField` reçoit l'option `digits` (pavé numérique sans masque) ; `parseDuration` ne lit plus que des minutes, `normalizeTime` supprimé (le masque `maskTime` donne « HH:MM »).

## Résultats
