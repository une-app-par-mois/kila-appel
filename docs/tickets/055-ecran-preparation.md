# 055 — Écran : préparation d'un appel

Statut : à faire · Jalon : 4 · Zone sensible : non (écran ; écritures au 054) · Trivial : non

Dépend de : **052c** (`RollCallList.tsx`, cible à plusieurs groupes ; 052 découpé le 2026-11-30), **054b** (`useSessionState` vient du 054a ; aucun écran du 055 au 057 avant le 054b) · Fichiers touchés : `src/app/appel.tsx` (mode préparation), `src/ui/RollCallList.tsx` (Attendu ↔ Excusé), `src/ui/Attendance.tsx` (pastille « Attendu »), `src/config/theme.ts` (jeton `preparedPresent`, depuis `design/jetons.json` l. 17), `src/hooks/useRollCallTarget.ts` (mode selon l'heure, état de la séance), `src/config/libelles/appel.ts`, `src/appTests/rollCallPreparation.test.tsx` (nouveau) — 7 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-4.

## Contexte

Maquette « Préparation d'un appel » : avant la séance, l'encadrant note les excusés ; le jour venu, l'appel reprend la préparation. Le porteur a précisé le 2026-11-30 (Q3) que la préparation vaut aussi le jour même, avant l'heure de début.

## À lire

- `design/maquettes/` : « Préparation d'un appel », « Appel » ; `design/CHARTE.md` l. 47-49 et 105 (pastille « Attendu », fond blanc à contour) ; `design/jetons.json` l. 17
- Fiches 048 (règles), 052, 054 ; `docs/PRD.md` EX-10, EX-36, NF-06

## Ce qui change

- Ouvrir l'appel d'une séance **avant son heure de début** (même le jour même, Q3 ; au plus 7 jours avant) l'ouvre **en préparation** : sous-titre « Jeu. 27/11/2026 · 20:00 · **préparation** », carte d'explication « La séance n'a pas commencé : notez les excusés à l'avance. Elle ne compte nulle part avant d'être enregistrée le jour venu. », deux statuts **Attendu ↔ Excusé** (un appui bascule), pastille « Attendu » à fond blanc et contour (charte), bouton « **Enregistrer la préparation** ».
- La préparation n'est écrite qu'à l'appui sur « Enregistrer la préparation » (Q12, file du porteur) ; **aucun brouillon** n'est écrit pendant une préparation (le brouillon est l'appel en cours, EX-14).
- Pas de commentaire ni d'ajout de membre en préparation (absents de la maquette).
- À partir de l'heure de début : l'appel reprend la préparation (Attendu → Présent, Excusé gardé), inscrits ajoutés depuis à « Présent », partis retirés ; enregistrer passe la séance à `recorded` (054).
- Séance annulée ou non planifiée : l'appel ne s'ouvre pas ; texte « Cette séance est annulée. » ou « Cette séance n'est pas planifiée. », sans bouton, comme « L'appel de cette séance est déjà enregistré. » (rétablir se fait depuis l'historique, 057, ou la frise, 060).
- Report du lot J4-5 (054c, fusionné) : avant l'heure de début, l'appel d'un créneau s'ouvre et l'enregistrement est refusé à l'appui (`SESSION_NOT_STARTED`, brouillon gardé) ; avec ce ticket, l'ouverture avant l'heure devient une préparation : décider ce que devient un brouillon écrit avant l'heure (Absent, Retard) face à une préparation de la même séance (avec le 054b).
- Reports du lot J4-6 (054b, 054b3, 054b4, fusionnés) :
  - à l'ouverture d'une séance préparée, **la préparation sert de base et le brouillon s'applique par-dessus** (décision du porteur du 2026-11-30, réponse à la question du report précédent) ; aujourd'hui l'écran d'appel ne montre pas encore les statuts préparés (**point bloquant : le 055 est requis avant la PR du jalon vers `main`**, relecture du 054b par le porteur) ;
  - les membres inscrits depuis la préparation s'affichent à « Attendu » ; l'écran n'envoie jamais un membre parti (sinon `NOT_ENROLLED` refuse tout l'appel ; le 054b remplace tous les statuts préparés par ceux de l'appel) ;
  - le refus à l'ouverture d'une séance annulée, non planifiée ou d'une date de créneau hors saison est **fait au 054b4** (textes existants, même écran que `ALREADY_RECORDED`) ; il reste le **texte propre à la place de `writeFailed`** pour les refus du brouillon encore atteignables (avec Q16) ;
  - le 055 est fusionné **avant tout écran qui mène à une séance annulée (056, 057, 060)** et avant la PR du jalon vers `main` ;
  - appel sans créneau d'un groupe le jour d'une séance préparée du même groupe : séance séparée (comportement existant, inchangé) ; à vérifier à l'écran.

## Critères d'acceptation

- [ ] EX-36, Q3 : à 19:59 le jour même d'une séance de 20:00, l'appel s'ouvre en préparation ; à 20:00, en appel normal avec la préparation reprise.
- [ ] EX-36 : seuls Attendu et Excusé proposés ; « Attendu » enregistré comme Présent ; la séance préparée n'apparaît ni dans l'historique ni dans les statistiques.
- [ ] Q12 : rien n'est écrit avant l'appui sur « Enregistrer la préparation » ; aucun brouillon.
- [ ] NF-06 : « Attendu » se distingue de « Présent » sans la couleur (libellé, icône ○, contour) ; lecteur d'écran.
- [ ] Écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/appTests/rollCallPreparation.test.tsx` (heure simulée) : préparation avant l'heure, bascule Attendu ↔ Excusé, enregistrement, reprise à l'heure de début, séance à plus de 7 jours non préparable, séance annulée, aucun brouillon écrit.

## Hors périmètre

- Entrée depuis la frise (060) ; annulation (056).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q3 reportée ; Q12 appliquée, en attente du porteur.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Préparation le jour même (Q3) | Jours suivants seulement ; avant l'heure de début, même le jour même | Avant l'heure de début, même le jour même ; enregistrement à partir du début | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Moment d'écriture de la préparation (Q12) | À l'appui sur « Enregistrer la préparation » ; à chaque appui | À l'appui sur « Enregistrer la préparation » | Recommandation (bouton de la maquette) ; file du porteur | en attente du porteur |
| Brouillon pendant une préparation | Oui ; non | Non : la préparation n'est pas un appel en cours | Glossaire : « brouillon » n'est pas une séance préparée ; suit Q12 | prévue, à relire |
| Appel d'une séance annulée ou non planifiée | S'ouvre ; ne s'ouvre pas | Ne s'ouvre pas, texte sans bouton ; rétablir depuis l'historique (057) ou la frise (060) | EX-38 : une séance annulée ne réclame pas d'appel | prévue, à relire ; fait au 054b4 |
| Brouillon face à une préparation de la même séance | Préparation seule ; brouillon seul ; préparation comme base et brouillon par-dessus | Préparation comme base, brouillon par-dessus | Choix du porteur | décidée par le porteur le 2026-11-30 (séance de lancement du lot J4-6) |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : préparer l'appel d'une séance à venir (Attendu, Excusé), repris tel quel le jour venu (F-13, EX-36).
- Architecture : rien de nouveau (mode préparation dans `appel.tsx` et `RollCallList.tsx`).
