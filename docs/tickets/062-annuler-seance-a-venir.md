# 062 — Annuler une séance d'un jour à venir

Statut : fait (PR #182 vers `main` ; PR #177 dans le groupe) · Jalon : 4, avant le 061 (décision du porteur du 2026-12-01) · Zone sensible : non (entrée d'écran ; l'écriture passe par « Que s'est-il passé ? », 056, et le dépôt du 054a, inchangés) · Trivial : non

Dépend de : **056** (écran « Que s'est-il passé ? », PR #168), **055** (écran de préparation, PR #167), **060** (frise, PR #175) · Créé à l'intégration du lot J4-9 (décision du porteur du 2026-12-01 : annuler une séance à venir est hors du 060, ticket à suivre) · Fichiers touchés (à préciser au plan, selon l'entrée choisie) : `scripts/maquettes.mjs` et `design/maquettes/index.html` (maquette de l'entrée, validée avant le code), `src/ui/RollCallPreparation.tsx` (entrée depuis l'écran de préparation) ou `src/ui/SessionStrip.tsx` (appui long sur la pastille), `src/config/libelles/` (libellé lecteur d'écran), un test d'écran, la fiche — environ 5 à 6 fichiers

## Contexte

EX-38 : annuler une séance est « possible tant que la séance n'a pas commencé ». Aujourd'hui aucun écran ne le permet pour une séance d'un jour à venir : « Annuler » n'existe que sur la carte « Maintenant » et sur les lignes d'appel manquant (056, 057b). La maquette de la frise montre une pastille « Mer. 03 Annulée » sans dire comment on y arrive. Le dépôt (`sessionStatesRepo.cancel` et `unschedule`, `canCancel`) et l'écran « Que s'est-il passé ? » (`/seances/annuler?creneau=&date=`) acceptent déjà une date future : il manque seulement une entrée. Une séance à venir annulée par erreur se rétablit déjà depuis la frise (060).

## À lire

- `docs/PRD.md` EX-38, EX-36, EX-35 ; `docs/CADRAGE.md` F-13
- `design/maquettes/` : « Accueil complet (frise et alertes) », « Préparation d'un appel », « Annuler une séance », « Séance annulée : rétablir »
- Fiches 055, 056 (« Annuler » de ligne, libellé lecteur d'écran), 057b, 060 (décisions, priorité des états, appuis)

## Ce qui change

- **Maquette d'abord** : l'entrée choisie est dessinée dans `scripts/maquettes.mjs`, `design/maquettes/index.html` régénéré (`node scripts/maquettes.mjs`), et validée par le porteur avant le code (CLAUDE.md : rien d'absent de la maquette n'est ajouté sans validation).
- Options d'entrée, à faire valider au porteur (recommandation en premier) :
  1. **Écran de préparation** (055) : bouton « Annuler la séance » sous « Enregistrer la préparation », qui ouvre « Que s'est-il passé ? » pour ce créneau et cette date. On y arrive déjà depuis la frise (pastilles « À venir » et « Préparée ») ; bouton visible, lu par le lecteur d'écran.
  2. **Appui long sur la pastille** de la frise : action d'accessibilité nommée (`accessibilityActions`) en plus, sinon l'entrée est invisible (NF-06).
  3. Les deux.
- Après l'annulation : retour à l'écran d'où l'on vient ; la pastille passe à « Annulée » (lecture de la frise après `notifyDataChanged`).

## Critères d'acceptation

- [ ] EX-38 : une séance d'un jour à venir (et du jour même avant l'heure de début) s'annule ou se marque non planifiée depuis l'entrée validée ; la frise l'affiche ensuite « Annulée » ou « Non planifiée » et elle se rétablit (060).
- [ ] Une préparation annulée puis rétablie revient intacte (EX-38).
- [ ] NF-06 : entrée lue par le lecteur d'écran, zone d'appui de 44 points.
- [ ] Écran comparé à la maquette validée, écarts listés dans la PR.
- [ ] Fichiers à 300 lignes au plus.

## Tests attendus

- Test d'écran (heure simulée) : entrée présente sur une séance à venir ; ouverture de « Que s'est-il passé ? » avec le bon créneau et la bonne date ; après l'annulation, pastille « Annulée ».
- Dans un test d'écran, ne jamais appeler `findAll…` dans un `waitFor` (décision d'outillage du 057).
- À la main : TalkBack et VoiceOver sur l'entrée.

## Hors périmètre

- Dépôt et écran « Que s'est-il passé ? » (inchangés).
- Annuler une séance au-delà de 7 jours (la frise s'arrête à J+7).

## Questions prévues

- **Placement** : jalon 4 (avant le 061, qui devrait alors couvrir ce parcours) ou jalon suivant ; décision du porteur, notée « à placer » dans `ETAT.md`.
- **Entrée** : écran de préparation, appui long sur la pastille, les deux ; avec la maquette à valider.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Annuler une séance à venir | Dans le 060 ; ticket à suivre | Ticket à suivre (ce ticket) | — | décidée par le porteur le 2026-12-01 (séance du lot J4-9) |
| Placement et entrée | Jalon 4 ou suivant ; préparation, appui long, les deux | Jalon 4, avant le 061 ; les deux entrées (bouton sous « Enregistrer la préparation », appui long sur « À venir » / « Préparée » avec action nommée) ; frise remise dans l'ordre des dates | — | décidée par le porteur le 2026-12-01 (séance de lancement) |
| Découpage | Un ticket ; 062 (bouton + toute la maquette) et 062b (appui long : `SessionStrip.tsx`, `accueil.ts`, son test) | Découpé en 062 et 062b | Les deux entrées dépassent 10 fichiers ; deux agents en parallèle sans fichier commun | à relire |
| D1 Quand le bouton s'affiche | Toujours ; liste prête seulement | Liste prête seulement, désactivé pendant l'enregistrement, caché si la relecture échoue | Comme « Enregistrer la préparation » ; rien à annuler sur un écran en erreur | à relire |
| D2 Après l'annulation ou la non-planification | Rester sur la préparation (écran mort) ; `router.replace('/')` ; `canGoBack() ? back() : replace('/')` ; `canDismiss() ? dismissTo('/') : replace('/')` | Au retour au premier plan (`useIsFocused`), séance relue fermée : `router.canDismiss() ? router.dismissTo('/') : router.replace('/')` ; `annuler.tsx` inchangé | `replace('/')` empilait un second accueil (le retour Android le rouvrait) ; `back()` ramène à l'écran précédent, qui n'est pas forcément l'accueil (préparation ouverte depuis un autre onglet) ; `dismissTo('/')` revient à l'accueil de la pile, un seul, comme `useSavedReturn` vers l'Historique | changée après contradiction |
| D3 « Garder la séance » | Retour à la préparation ; accueil | Retour à la préparation, statuts non enregistrés gardés | Rien n'est écrit, rien ne se perd | à relire |
| D4 Statuts non enregistrés au moment d'annuler | Avertir ; ne rien dire | Aucun avertissement (comme Q12) | L'annulation se rétablit et garde une préparation enregistrée | à relire |
| D5 Brouillon d'un autre appel | Cacher le bouton ; l'afficher | Bouton affiché, l'annulation passe | Le dépôt l'accepte ; le brouillon ne concerne pas cette séance | à relire |
| D6 Séance du jour avant l'heure | Autre entrée ; même bouton | Même bouton | Même écran de préparation (Q3) | à relire |
| D7 Séance commencée pendant que la préparation est ouverte | Cacher ; garder | Bouton gardé ; « Que s'est-il passé ? » et le dépôt tranchent | Pas de relecture de l'horloge à l'écran (CONV-11) | à relire |
| D8 Au-delà de J+7 | Nouvelle entrée ; aucune | Aucune entrée (hors périmètre) ; idée notée à reporter | La frise et la préparation s'arrêtent à J+7 | à relire |
| D9 Validation de « Que s'est-il passé ? » | Changer ; inchangée | Inchangée (seule la phrase d'en-tête du fichier cite la nouvelle entrée) | Le dépôt accepte déjà les dates futures | à relire |
| D10 Libellé et forme | « Annuler » ; « Annuler la séance » | « Annuler la séance », bouton secondaire, zone d'appui ≥ 44 pt (`minTouchTarget`) | Libellé clair hors d'une ligne ; un seul bouton principal par écran (charte §7) | à relire |
| D11 Maquette | — | Frise dans l'ordre des dates ; bouton sous « Enregistrer la préparation » vers « Annuler une séance » ; notes de la frise, de la préparation et d'« Annuler une séance » complétées (appui long décrit, codé au 062b) | Validée par le porteur à la séance de lancement | à relire |
| D12 Tests | — | `cancelUpcoming.test.tsx` (nouveau, `rollCallPreparation.test.tsx` est à 292 lignes), heure simulée, aucun `findAll…` dans un `waitFor` | — | à relire |
| D13 Recette du 061 | — | La fiche 061 devra couvrir ce parcours (à reporter) | — | à relire |
| D14 ABS-08 | — | Inchangé : aucune donnée nouvelle, aucune écriture nouvelle | — | à relire |
| D15 Sortie de « Enregistrer la préparation » (055) | Garder `router.replace('/')` ; même sortie que D2 | Même sortie que D2 (un seul accueil dans la pile) | Défaut existant du 055, même cause que D2 | à relire |
| D16 Double appui sur « Annuler la séance » | Laisser faire ; bloquer | Bloqué dès le premier appui (drapeau synchrone), débloqué quand la séance relue au retour est ouverte | Deux écrans « Que s'est-il passé ? » s'empilaient | à relire |
| D17 Boutons au retour de « Que s'est-il passé ? » | Actifs tout de suite ; désactivés jusqu'à la relecture | Au retour au premier plan, une relecture est demandée (`notifyDataChanged`) ; « Enregistrer la préparation » et « Annuler la séance » restent désactivés jusqu'à une relecture plus récente qui dit la séance ouverte | La relecture lancée par l'annulation peut finir après le retour ; « Garder » n'écrit rien et ne relance aucune lecture, d'où la relecture demandée au retour | à relire |
| D18 Relecture en échec au retour | Rester (écran mort, état inconnu) ; retour à l'accueil | Retour à l'accueil, quelle que soit l'issue choisie (y compris « Garder », indiscernable sans relecture) | `useLoaded` garde l'ancienne valeur en cas d'échec : l'écran ne saurait pas si la séance est encore à préparer ; `annuler.tsx` inchangé | à relire |
| D19 En-tête de `annuler.tsx` | Citer le 062 seul ; citer 062 et 062b | Cite les deux entrées (préparation, 062 ; appui long ou action du lecteur d'écran sur « À venir » / « Préparée », 062b), jusqu'à J+7 | Les deux tickets sont fusionnés dans le même lot, le 062 d'abord | à relire |
| D20 Test de relecture en échec | Fragment SQL interne ; table et paramètres | Échec des lectures de la table `attendances` qui portent l'identifiant de la séance | Ne dépend pas du texte de la requête du dépôt | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Préparation d'un appel : bouton « Annuler la séance » qui ouvre « Que s'est-il passé ? » pour une séance à venir (jusqu'à 7 jours avant), puis retour à l'accueil (EX-38, ticket 062).
- Architecture : `RollCallPreparation` ouvre `/seances/annuler?creneau=&date=` et rend la main à l'accueil quand sa séance relue est annulée ou non planifiée, une fois revenue au premier plan (`useIsFocused`).
- `docs/IDEES.md` : marquer non planifiées des séances à plus de 7 jours (vacances), hors de la frise et de la préparation (D8).
- Fiche 061 : la recette couvre l'annulation d'une séance à venir depuis la préparation et depuis la frise (D13).
- À vérifier sur l'A55 : double navigation (retour depuis « Que s'est-il passé ? » puis remplacement par l'accueil), sans écran qui clignote ; TalkBack et VoiceOver sur « Annuler la séance ».
- EX-38 : précision du PRD à l'intégration (décision du porteur), pas dans ce ticket.
- Séance de clôture : citer Q12 (en attente du porteur) pour D4, aucun avertissement sur des statuts non enregistrés au moment d'annuler.
- À vérifier à l'œil sur le téléphone : « Annuler la séance » (secondaire, contour, texte 15, hauteur 44) reste plus petit que « Enregistrer la préparation » (principal, plein, texte 17, hauteur 54).
