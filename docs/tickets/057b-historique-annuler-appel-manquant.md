# 057b — Historique : « Annuler » sur un appel manquant

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; écriture par « Que s'est-il passé ? », 056 ; le contrôle statique EX-14 est élargi d'un fichier, sur décision du porteur) · Trivial : non

Dépend de : **057** (historique des séances fermées, rétablir, fusionné, PR #172), **056** (`MissingCalls.tsx`, écran « Que s'est-il passé ? », PR #168) · Découpé du 057 le 2026-12-01 (décision automatique, plus de 10 fichiers) · **Requis avant la PR du jalon vers `main`** · Fichiers touchés (à préciser au plan) : `src/app/(tabs)/historique.tsx` (bouton de ligne, appel en cours lu), `src/staticChecks.test.ts` (**300 lignes** : liste autorisée du contrôle EX-14), `src/hooks/useHistory.ts` si la ligne doit porter le créneau, `src/appTests/historyStates.test.tsx` ou un nouveau test, la fiche — environ 4 à 5 fichiers

## Contexte

Le 056 a mis « Annuler » sur les lignes d'appel manquant de l'accueil (Q5), caché sur la ligne de l'appel en cours (décision du porteur du 2026-12-01). Le 057 affiche les séances annulées et non planifiées dans l'historique et permet de les rétablir, mais n'a pas mis « Annuler » sur ses appels manquants : l'historique doit lire l'appel en cours (créneau et date), ce que le contrôle EX-14 réservait à l'appel et à l'accueil. Le porteur a autorisé l'historique dans ce contrôle le 2026-12-01.

## À lire

- Fiches 056 (« Annuler » de ligne, variante, libellé lecteur d'écran) et 057 (« À reporter ») ; `design/maquettes/` « Historique »
- `src/staticChecks.test.ts` (contrôle « EX-14 seuls l'appel et l'accueil importent le dépôt ou le hook du brouillon ») ; `docs/SECURITE.md` (EX-14)

## Ce qui change

- Historique : bouton « Annuler » sur la ligne d'un appel manquant, comme l'accueil (056, Q5) : libellé `labels.home.cancel`, libellé lecteur d'écran `labels.home.cancelRow` avec l'heure (« Annuler, <groupes>, <date> · <heure> »), même variante que le 056 ; l'appui ouvre « Que s'est-il passé ? » (`/seances/annuler?creneau=&date=`).
- « Annuler » caché sur la ligne de l'appel en cours (même créneau et même date que le brouillon), comme l'accueil (décision du porteur du 2026-12-01) ; le refus du dépôt reste pour une course.
- `src/app/(tabs)/historique.tsx` ajouté à la liste autorisée du contrôle EX-14 de `src/staticChecks.test.ts`, avec le commentaire « 057b : créneau et date de l'appel en cours seulement, pour cacher « Annuler » (décision du porteur du 2026-12-01) ». Le fichier est à 300 lignes : compenser (resserrer un commentaire) **sans retirer de contrôle** ; si ce n'est pas possible, scinder le fichier (ticket plus gros : le dire).

## Critères d'acceptation

- [ ] Q5 : « Annuler » sur chaque ligne d'appel manquant de l'historique, sauf celle de l'appel en cours ; l'appui ouvre « Que s'est-il passé ? » pour ce créneau et cette date.
- [ ] NF-06 : libellé lecteur d'écran avec les groupes, la date et l'heure.
- [ ] EX-14 : la liste autorisée du contrôle compte `historique.tsx` et rien d'autre de nouveau ; aucun contrôle retiré ; l'historique ne lit que le créneau et la date de l'appel en cours.
- [ ] Fichiers à 300 lignes au plus.

## Tests attendus

- Test d'écran (heure simulée) : bouton présent sur un appel manquant, absent sur celui de l'appel en cours, navigation vers « Que s'est-il passé ? ».
- `src/staticChecks.test.ts` vert avec la liste élargie.
- Dans un test d'écran, ne jamais appeler `findAll…` dans un `waitFor` (décision d'outillage du 057).

## Hors périmètre

- Rétablir une séance à venir (frise, 060).
- Texte de `DRAFT_IN_PROGRESS` (Q16).

## Questions prévues

- Aucune : décisions du porteur du 2026-12-01 (autorisation EX-14, ligne de l'appel en cours).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Historique dans le contrôle EX-14 | Autoriser ; ne pas cacher « Annuler » | Autoriser `historique.tsx` (créneau et date de l'appel en cours seulement) | Cacher « Annuler » sur la ligne de l'appel en cours, comme l'accueil | décidée par le porteur le 2026-12-01 |
| Découpage du 057 | Un ticket ; 057 et 057b | 057b à part | Plus de 10 fichiers | à relire (lot J4-8) |
| Chevron des lignes d'appel manquant | Garder ; retirer | Retiré dans l'historique et sur l'accueil (`chevron={false}`, `MissingCalls.tsx`) | Fidèle à la maquette | décidée par le porteur le 2026-12-01 |
| D1 Lecture de l'appel en cours | `useDraft()` ; nouveau hook réduit | `useDraft()`, seuls `draft.slotId` et `draft.date` utilisés (commentaire EX-14) | Aucun fichier de plus ; `useRollCall.ts` inchangé | à relire |
| D2 « Annuler » avant la lecture du brouillon | Affiché tout de suite ; attendu | Aucun « Annuler » avant `loaded` ou `loadFailed` ; en échec de lecture, boutons affichés | Pas de bouton qui disparaît ; le refus du dépôt reste le garde-fou | à relire |
| D3 Libellé lecteur d'écran | Sans l'heure ; avec l'heure | `labels.home.cancelRow` avec l'heure, via `dayParts` exporté de `MissingCalls.tsx` | Même texte que l'accueil (NF-06) | à relire |
| D4 Bouton | Variante ; libellé ; cible | `Button` compact, `labels.home.cancel`, `/seances/annuler?creneau&date` ; le reste de la ligne ouvre `/appel` | Comme le 056 | à relire |
| D5 Ligne de l'appel en cours | Même créneau et date ; même date | Même créneau et même date ; un appel sans créneau ne cache rien | Règle de l'accueil (056) | à relire |
| D6 `staticChecks.test.ts` à 300 lignes | Resserrer un commentaire ; scinder | Commentaire du 014 sur une ligne ; `historique.tsx` avec son commentaire en fin de ligne (comme le 014e) ; 300 lignes, aucun contrôle retiré | Pas de scission nécessaire | à relire |
| D7 Aides de test `rows()` / `shownRows()` | Changer les attentes ; adapter l'aide | L'aide lit le libellé de la zone d'appui (`rowLabel`) ; aucune attente changée | `ListRow` met `testID` sur le conteneur quand `right` existe | à relire |
| D8 Tests | — | `historyCancel.test.tsx` : bouton, absent sur l'appel en cours, appel sans créneau, libellé avec l'heure, navigation, ligne → `/appel`, pas de chevron (historique, accueil), heure simulée, aucun `findAll…` dans un `waitFor` | Critères du ticket | à relire |
| D9 Après l'annulation | Tester ; ne pas tester | Testé : retour à l'historique, ligne « Annulée · Poussins », plus de « Annuler » | Simple | à relire |
| D10 Politique de confidentialité (ABS-08) | Modifier ; inchangée | Inchangée | Aucune donnée nouvelle, aucun champ, aucune lecture nouvelle hors de l'appareil | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Historique : annuler un appel manquant depuis sa ligne, comme sur l'accueil (F-13, EX-38) ; plus de chevron sur les lignes d'appel manquant (historique et accueil, maquette).
- Architecture : `src/app/(tabs)/historique.tsx` dans la liste autorisée du contrôle EX-14 (créneau et date de l'appel en cours, via `useDraft()`) ; `dayParts` exporté de `src/ui/MissingCalls.tsx`.
