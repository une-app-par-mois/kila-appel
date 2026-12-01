# 062b — Frise : appui long pour annuler une séance à venir

Statut : à faire · Jalon : 4 · Zone sensible : non · Trivial : non

Dépend de : **060** (frise), **056** (écran « Que s'est-il passé ? ») · Fichiers touchés : `src/ui/SessionStrip.tsx`, `src/config/libelles/accueil.ts`, `src/appTests/homeStripCancel.test.tsx`, cette fiche

## Contexte

Issu du découpage du 062 (décision automatique). Décision du porteur du 2026-12-01 : deux entrées pour annuler une séance d'un jour à venir (jusqu'à J+7). Le 062 fait l'entrée depuis l'écran de préparation et toute la maquette, y compris la note sur l'appui long de la frise. Le 062b fait la seconde entrée : un appui long sur une pastille « À venir » ou « Préparée » de la frise ouvre « Que s'est-il passé ? » (`/seances/annuler?creneau&date`).

## À lire

- `docs/tickets/062-annuler-seance-a-venir.md`, `docs/tickets/060-frise-semaine.md`, `docs/tickets/056-ecran-que-s-est-il-passe.md`
- `src/ui/SessionStrip.tsx`, `src/domain/strip.ts`, `src/app/seances/annuler.tsx`

## Ce qui change

- `src/ui/SessionStrip.tsx` : `onLongPress`, `accessibilityActions` et `onAccessibilityAction` (action « Annuler la séance »), seulement pour les états `upcoming` et `prepared` avec un créneau.
- `src/config/libelles/accueil.ts` : `strip.cancel`.
- `src/appTests/homeStripCancel.test.tsx` : nouveau test d'écran.

## Critères d'acceptation

- [x] Appui long sur une pastille « À venir » ouvre « Que s'est-il passé ? » avec le bon créneau et la bonne date (EX-38, F-12).
- [x] Idem sur « Préparée » (EX-38, F-12).
- [x] Aucun appui long utile ni action accessible sur Maintenant, Fait, Appel manquant, Annulée (EX-38).
- [x] Le lecteur d'écran propose l'action « Annuler la séance » sur À venir et Préparée seulement, et elle ouvre le même écran (NF-06).
- [x] L'appui simple garde son comportement : la préparation (EX-35, EX-36).

## Tests attendus

- `src/appTests/homeStripCancel.test.tsx` (6 tests, heure simulée, vraie base node:sqlite, jeu fictif).
- À la main, sur l'A55 : l'appui long ne gêne pas le défilement horizontal de la frise ; TalkBack propose l'action « Annuler la séance ».

## Hors périmètre

- Maquette et note de l'appui long (062).
- Entrée depuis l'écran de préparation (062).
- Annuler au-delà de J+7 (la frise s'arrête là).

## Questions prévues

Aucune posée : décisions automatiques ci-dessous.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Sur quels états l'appui long et l'action accessible ? | À venir et Préparée / aussi Maintenant / tous | À venir et Préparée, avec un créneau | Maintenant a déjà « Annuler » sur sa carte ; Fait, Annulée et Appel manquant ont leurs propres chemins ; sans créneau, l'écran ne s'ouvre pas | à relire |
| L'appui simple change-t-il ? | Inchangé / ouvre un choix | Inchangé (préparation) | Comportement validé au 060 | à relire |
| Durée de l'appui long | Défaut React Native / réglée | Défaut de React Native | Rien ne demande autre chose ; geste attendu par la plateforme | à relire |
| Indice visuel sur la pastille ? | Aucun / icône ou texte | Aucun | La maquette n'a qu'une note (062) ; rien d'absent n'est ajouté. Risque « non découvrable » reporté | à relire |
| Retour après annulation | Comportement de l'écran / retour forcé | Comportement d'`annuler.tsx` : `router.back()` vers l'accueil, la frise affiche « Annulée » | Aucun code de plus, même parcours que les autres entrées | à relire |
| ABS-08 | Mise à jour / inchangé | Inchangé | Aucune donnée nouvelle : nouvelle entrée vers un écran existant | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : Accueil : un appui long sur une séance à venir ou préparée de la frise propose de l'annuler (« Que s'est-il passé ? ») ; action « Annuler la séance » au lecteur d'écran.
- Architecture : rien.
- Fiche 061 (parcours sur le téléphone) : couvrir l'appui long sur la frise (À venir, Préparée) jusqu'à « Annulée », et l'action TalkBack.
- À vérifier sur l'A55 : conflit possible entre l'appui long et le défilement horizontal de la frise.
- Risque : l'appui long n'a aucun indice visuel, il peut rester non découvert ; l'entrée de l'écran de préparation (062) reste le chemin visible.
