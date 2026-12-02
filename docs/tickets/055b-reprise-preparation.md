# 055b — Appel : reprise de la préparation à l'heure de début

Statut : fait (PR #182 vers `main` ; PR #171 dans le groupe) · Jalon : 4 · Zone sensible : non (écran et hooks ; écritures par `recordSession` et le brouillon, déjà relus) — **oui si le ticket doit toucher un dépôt** (`src/data/`) : le plan est alors validé par le porteur · Trivial : non

Dépend de : **055** (écran de préparation, fusionné, PR #167), **054b** (séance préparée enregistrée, PR #161), **054b2** (`sessionToResume`, PR #166) · Découpé du 055 le 2026-12-01 (décision automatique, plus de 10 fichiers) · **Requis avant la PR du jalon vers `main`** · Fichiers touchés (à préciser au plan) : `src/app/appel.tsx` (**300 lignes : à découper d'abord**, par exemple un hook ou un composant de l'appel en mode `call`), un nouveau module issu de ce découpage, `src/hooks/useRollCall.ts` (295 lignes) ou `src/hooks/useRollCallTarget.ts` (statuts de départ), `src/config/libelles/appel.ts` (texte propre des refus du brouillon), `src/appTests/rollCallPreparation.test.tsx` ou un nouveau test de la reprise, `src/appTests/rollCall.test.tsx` — environ 7 à 8 fichiers, fiche comprise.

## Contexte

Le 055 ouvre une séance en préparation avant son heure de début et enregistre les Attendus et Excusés (`prepare`). À l'heure de début, l'écran d'appel ne relit pas encore la préparation : **risque actuel** (revue du 055) : l'appel d'une séance préparée repart de « Présent » pour tous, et « Enregistrer l'appel » remplace tous les statuts préparés, donc **efface les Excusés préparés** (EX-36). Ne pas tester cette reprise sur le téléphone avant ce ticket.

## À lire

- `docs/PRD.md` EX-14, EX-36, Q3, Q16 ; `design/maquettes/` « Appel », « Préparation d'un appel »
- Fiches 055 (décisions, « À reporter »), 054b (reprise d'une préparée), 054b3 et 054b4 (refus du brouillon, `writeFailed`), 054b2 (`sessionToResume`)

## Ce qui change

- **D'abord** : découper `src/app/appel.tsx` (300 lignes) sans changer le comportement.
- À l'ouverture en appel (mode `call`) d'une séance préparée : **la préparation sert de base et le brouillon s'applique par-dessus** (décision du porteur du 2026-11-30) : Attendu → Présent, Excusé gardé, puis chaque statut du brouillon remplace celui de la préparation.
- Membres inscrits depuis la préparation : « Présent » ; membres partis depuis : retirés (jamais envoyés, sinon `NOT_ENROLLED` refuse tout l'appel).
- Texte propre à la place de `writeFailed` pour les refus du brouillon encore atteignables : `errorMessage(e)` quand le code est connu (`SESSION_CANCELLED`, `SESSION_UNSCHEDULED`, `DATE_OUTSIDE_SEASON`, `NOT_A_SLOT_SESSION`, `NOT_ENROLLED`…), `writeFailed` seulement pour une erreur inconnue ; `DRAFT_IN_PROGRESS` selon Q16.
- Reports de la fiche 055 :
  - appel sans créneau d'un groupe le jour d'une séance préparée du même groupe : séance séparée (comportement existant) ; à vérifier à l'écran ;
  - refus passager « ne se prépare pas » pendant le chargement : corrigé au 055 par une garde, **aucun test ne le reproduit** : en écrire un.

## Critères d'acceptation

- [ ] EX-36, Q3 : à 19:59 le jour même d'une séance de 20:00, l'appel s'ouvre en préparation ; **à 20:00, en appel normal avec la préparation reprise** (Excusés gardés, Attendus à Présent).
- [ ] EX-36 : « Enregistrer l'appel » d'une séance préparée garde les Excusés préparés non modifiés ; un statut changé dans le brouillon l'emporte.
- [ ] EX-14 : le brouillon s'applique par-dessus la préparation après une fermeture forcée.
- [ ] Inscrit depuis la préparation à « Présent » ; membre parti jamais envoyé.
- [ ] Refus du brouillon : texte propre quand le code est connu, jamais `writeFailed` pour un code connu ; ABS-04.
- [ ] Fichiers à 300 lignes au plus (`appel.tsx` découpé).

## Tests attendus

- Heure simulée : préparation posée, ouverture à 20:00, statuts de départ ; brouillon par-dessus ; enregistrement (Excusés gardés) ; inscrit depuis la préparation, membre parti.
- Refus du brouillon affichés avec leur texte (séance annulée entre-temps, membre parti).
- Refus passager pendant le chargement (report du 055).

## Hors périmètre

- Renommage `ROLL_CALL_GROUPS_MAX` en `GROUPS_MAX` et `toWeekday` partagé (054b2) : ticket 054b5.
- Historique et rétablir (057) ; frise (060).

## Questions prévues

- Plan à valider par le porteur si un dépôt doit changer (zone sensible).
- Q16 (texte de `DRAFT_IN_PROGRESS`) toujours ouverte : texte actuel gardé en attendant.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Brouillon face à une préparation de la même séance | Préparation seule ; brouillon seul ; préparation comme base et brouillon par-dessus | Préparation comme base, brouillon par-dessus | Choix du porteur | décidée par le porteur le 2026-11-30 (séance de lancement du lot J4-6) |
| Découpage du 055 | Tout au 055 ; 055 et 055b | 055b : reprise, texte propre, critère « à 20:00 » | Plus de 10 fichiers | à relire (lot J4-7) |
| D1 Découpage d'`appel.tsx` (300 lignes) | Hook ; composant | `src/hooks/useRollCallStatuses.ts` (statuts, commentaire, file du brouillon, texte des refus), commit à part d'abord, sans changement de comportement | Le hook garde l'écran lisible ; suites de l'appel vertes sans changement d'attente au premier commit | à relire (lot J4-8) |
| D1 bis Le hook et le contrôle EX-14 (`staticChecks`) | Écritures passées par l'écran sans nommer le brouillon ; ajouter le hook à la liste autorisée | `useRollCallStatuses.ts` ajouté à la liste autorisée du contrôle EX-14 ; il reçoit les écritures de l'écran (type `useDraft`, une seule lecture du brouillon par écran) ; deux commentaires du test resserrés (300 lignes), aucun contrôle retiré | Décision du porteur du 2026-12-01 | changée : décision du porteur |
| D2 Lecture de la préparation | `useSessionState` (relu) ; `get` seul ; état par `sessionState` puis `get` | État lu comme avant (`useRollCall().sessionState`), puis `sessionStatesRepo.get` seulement pour une séance préparée ; les deux lectures rangées avec leur clé (créneau, date), seule celle de la clé courante compte ; figées, jamais relues | Une lecture de plus seulement pour une séance préparée ; `rollCallRefused` revenu à l'identique, `rollCallPreparation` inchangé | changée après revue |
| D2 bis Séance préparée dont la ligne est modifiée hors de l'appli (SEC-10) | Ouvrir ; « illisible » | « Les données n'ont pas pu être lues » (`get` refuse, `SESSION_STATE_FAILED`) ; les autres états gardent la lecture d'avant | Rien d'enregistrable sur une copie modifiée | à relire (lot J4-8) |
| D3 Statuts de départ d'une séance préparée en mode `call` | — | Préparés (Attendu → Présent, Excusé gardé), puis brouillon par-dessus membre par membre, puis Présent pour les autres | Décision du porteur du 2026-11-30 | à relire (lot J4-8) |
| D4 Avant la lecture de la préparation | Liste à Présent ; rien | Ni liste ni « Enregistrer l'appel » ; échec → `labels.common.loadFailed` | Sinon « Enregistrer » effacerait les Excusés ; test écrit d'abord | à relire (lot J4-8) |
| D5 Membres envoyés | — | Seuls les membres de la liste (un membre parti n'est pas lu par `get`, ni envoyé) | Sinon `NOT_ENROLLED` refuse tout l'appel | à relire (lot J4-8) |
| D6 Relais préparation → appel | Excusés seulement ; tout statut qui diffère de la préparation enregistrée | Tout statut qui diffère de la préparation lue à l'ouverture, Présent compris ; `RollCallPreparation` passe tous les statuts de la liste | Une réouverture (préparation puis brouillon) rend les mêmes statuts | à relire (lot J4-8) |
| D7 Texte des refus du brouillon | `writeFailed` ; message du code | Message du code connu (`DRAFT_IN_PROGRESS` : texte actuel, Q16), `writeFailed` pour une erreur inconnue, `COMMENT_TOO_LONG` sous le champ ; effacé à la prochaine écriture réussie ; jamais le texte de l'erreur (ABS-04) | Critère du ticket | à relire (lot J4-8) |
| D8 Après un refus de code connu | Bloquer ; laisser | Statuts gardés, liste et bouton laissés | « Enregistrer » redit le refus s'il tient | à relire (lot J4-8) |
| D9 Message à l'ouverture à l'heure d'une séance préparée | Message ; rien | Aucun message | Rien d'ajouté à l'écran (maquette) | à relire (lot J4-8) |
| D10 Refus passager « ne se prépare pas » | Test existant ; nouveau test | Nouveau test dans `rollCallResume.test.tsx` (état retenu) : le test du 055 passait encore sans la garde | Vérifié en retirant la garde : seul le nouveau test échoue | à relire (lot J4-8) |
| D11 Appel sans créneau d'un groupe le jour d'une séance préparée | — | Séance séparée, préparation intacte (comportement existant, testé) | Report de la fiche 055 | à relire (lot J4-8) |
| D12 Heure du test | Créneau du jeu fictif (17:30) ; 20:00 | Créneau passé à 20:00 dans le test, 19:59 puis 20:00 | Critère du ticket à la lettre | à relire (lot J4-8) |
| D13 Attente changée dans `rollCall.test.tsx` (« séance préparée : l'appel s'ouvre ») | Garder l'attente ; la corriger | Sam démarre « Excusé » (préparé) au lieu de « Présent » | L'ancienne attente décrivait le défaut corrigé ici ; 9e fichier touché, hors de la liste prévue | à relire (lot J4-8) |
| D14 `useRollCall().sessionState` | Le retirer ; le garder | Gardé : il relit l'état à l'ouverture (D2) | Revue du 055b | changée après revue |
| D15 Clé de l'appel changée, écran monté (« Reprendre l'appel », paramètres remplacés) | — | La lecture de la séance précédente n'est jamais utilisée (lecture rangée avec sa clé) ; test qui le reproduit (`router.setParams`), vu en échec | Sinon les Excusés d'une autre séance étaient copiés (revue du 055b) | à relire (lot J4-8) |
| D16 Texte des refus | Recopie de `errorMessage` ; `errorMessage` | `errorMessage(e)`, `writeFailed` à la place du texte d'erreur inconnue | Revue du 055b : une seule règle | à relire (lot J4-8) |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : à l'heure de début, l'appel d'une séance préparée reprend la préparation (Excusés gardés, brouillon par-dessus, inscrits depuis à Présent) ; refus du brouillon expliqués par leur texte (F-13, EX-36, EX-14).
- Architecture : **Reprise de la préparation (055b)** : `src/hooks/useRollCallStatuses.ts` (nouveau, découpé d'`src/app/appel.tsx`) : statuts de départ (préparation, brouillon par-dessus, Présent pour les autres), commentaire, file des écritures du brouillon (écritures reçues de l'écran), texte des refus (`labels.errors` du code, `writeFailed` pour une erreur inconnue), relais de la préparation (ce qui diffère de la préparation enregistrée) ; `useRollCallTarget` lit l'état par `useRollCall().sessionState`, puis les statuts d'une séance préparée par `sessionStatesRepo.get`, lectures rangées avec leur clé (créneau, date) et figées à l'ouverture, et rend `target.prepared` ; `useRollCallStatuses.ts` est dans la liste autorisée du contrôle EX-14 de `src/staticChecks.test.ts` (décision du porteur du 2026-12-01).
