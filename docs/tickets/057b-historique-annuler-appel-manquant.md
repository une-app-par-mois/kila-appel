# 057b — Historique : « Annuler » sur un appel manquant

Statut : fait (PR #182 vers `main` ; PR #174 dans le groupe) · Jalon : 4 · Zone sensible : non (écran ; écriture par « Que s'est-il passé ? », 056 ; le contrôle statique EX-14 est élargi d'un fichier, sur décision du porteur) · Trivial : non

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
| Chevron des lignes d'appel manquant | Garder ; retirer | Retiré dans l'historique (`historique.tsx`) et sur l'accueil (`chevron={false}` dans `src/ui/MissingCalls.tsx`) | Fidèle à la maquette | décidée par le porteur le 2026-12-01 (séance du lot J4-9) |
| D1 Lecture de l'appel en cours | `useDraft()` ; accès réduit | Accès réduit : `useRollCallStart(now)` dans `useRollCall.ts` rend `{ route, inProgress: { slotId, date } \| null, inProgressKnown }`, une seule lecture du brouillon (celle qui sert déjà à « Nouvel appel ») ; `useNewRollCallRoute` en dérive ; l'historique n'appelle plus `useDraft()` | Le porteur n'a autorisé que le créneau et la date ; `useDraft()` donnait tout le brouillon et ses écritures, et lisait une deuxième fois | changée après contradiction |
| D11 Focus du lecteur d'écran (NF-06) | `right` absent sans bouton ; toujours un `right` | Une ligne d'appel manquant a toujours un `right` (bouton, ou `<View />` vide) ; `ListRow.tsx` inchangé | La zone d'appui n'est pas recréée quand « Annuler » apparaît (revue de code) | à relire |
| D12 Motif du contrôle EX-14 | Garder ; ajouter `useRollCallStart` | Motif `draftsRepo\|useDraft\|draftRoute\|useRollCallStart` : le contrôle est renforcé (tout lecteur de l'appel en cours doit être listé) ; titre et commentaire nomment l'historique ; commentaire du 057b sous 100 caractères ; 300 lignes | Sans cela, `historique.tsx` ne serait plus détecté et sortirait de la liste ; aucun fichier ajouté, aucun contrôle retiré | à relire |
| D2 « Annuler » avant la lecture du brouillon | Affiché tout de suite ; attendu | Aucun « Annuler » avant `inProgressKnown` (lu ou en échec) ; en échec de lecture, boutons affichés ; testé (`historyCancelDraft.test.tsx`) | Pas de bouton qui disparaît ; le refus du dépôt reste le garde-fou | à relire |
| D3 Libellé lecteur d'écran | Sans l'heure ; avec l'heure | `labels.home.cancelRow` avec l'heure, via `dayParts` exporté de `MissingCalls.tsx` | Même texte que l'accueil (NF-06) | à relire |
| D4 Bouton | Variante ; libellé ; cible | `Button` compact, `labels.home.cancel`, `/seances/annuler?creneau&date` ; le reste de la ligne ouvre `/appel` | Comme le 056 | à relire |
| D5 Ligne de l'appel en cours | Même créneau et date ; même date | Même créneau et même date ; un appel sans créneau ne cache rien | Règle de l'accueil (056) | à relire |
| D6 Fichiers à 300 lignes | Resserrer des commentaires ; scinder | `staticChecks.test.ts` : commentaire du 014 sur une ligne, motif EX-14 en constante ; `useRollCall.ts` (295 → 299) : commentaires de `useRoster`, `MissingRollCall`, `loadMissingRollCalls` et « Nouvel appel » resserrés ; aucune logique ni contrôle retirés | Pas de scission nécessaire | à relire |
| D7 Aides de test `rows()` / `shownRows()` | Changer les attentes ; adapter l'aide | L'aide lit le libellé de la zone d'appui (`rowLabel`) ; aucune attente changée | `ListRow` met `testID` sur le conteneur quand `right` existe | à relire |
| D8 Tests | — | `historyCancel.test.tsx` : bouton, absent sur l'appel en cours, appel sans créneau, libellé avec l'heure, navigation, ligne → `/appel`, pas de chevron (historique, accueil), heure simulée, aucun `findAll…` dans un `waitFor` | Critères du ticket | à relire |
| D9 Après l'annulation | Tester ; ne pas tester | Testé : retour à l'historique, ligne « Annulée · Poussins », plus de « Annuler » | Simple | à relire |
| D10 Politique de confidentialité (ABS-08) | Modifier ; inchangée | Inchangée | Aucune donnée nouvelle, aucun champ, aucune lecture nouvelle hors de l'appareil | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Historique : annuler un appel manquant depuis sa ligne, comme sur l'accueil (F-13, EX-38) ; plus de chevron sur les lignes d'appel manquant (historique et accueil, maquette).
- Architecture : `src/app/(tabs)/historique.tsx` dans la liste autorisée du contrôle EX-14 (créneau et date de l'appel en cours, via `useRollCallStart` de `src/hooks/useRollCall.ts`, ajouté au motif du contrôle) ; `dayParts` exporté de `src/ui/MissingCalls.tsx`.
- Fichiers touchés : `src/app/(tabs)/historique.tsx`, `src/hooks/useRollCall.ts`, `src/ui/MissingCalls.tsx`, `src/staticChecks.test.ts`, `src/appTests/history.test.tsx`, `src/appTests/historyStates.test.tsx`, `src/appTests/historyCancel.test.tsx`, `src/appTests/historyCancelDraft.test.tsx`, la fiche.
