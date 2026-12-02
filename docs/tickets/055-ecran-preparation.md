# 055 — Écran : préparation d'un appel

Statut : fait (PR #182 vers `main` ; PR #167 dans le groupe) · Jalon : 4 · Zone sensible : non (écran ; écritures au 054) · Trivial : non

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
| Découpage du ticket (11-12 fichiers) | Tout au 055 ; 055 (ouverture en préparation, écran, enregistrement) et 055b (reprise à l'heure de début, texte propre à la place de `writeFailed`, critère « à 20:00, en appel normal avec la préparation reprise ») | 055 et 055b ; le 055b au lot suivant, avant la PR du jalon vers `main` | Plus de 10 fichiers (CLAUDE.md) | à relire (lot J4-7) |
| Écran de préparation : sous-titre et liste | Maquette seule ; lieu et « N groupes », sections, recherche | « Jeu. 27/11/2026 · 20:00 · Gymnase · 2 groupes · **préparation** », sections par groupe, recherche à partir de 20 membres ; sans compteur, ligne « Brouillon enregistré… », commentaire ni ajout de membre | Choix du porteur | décidée par le porteur le 2026-12-01 |
| Préparation ouverte avant l'heure, enregistrée après (refus `SESSION_NOT_PREPARABLE`) | Message d'erreur ; l'écran passe en appel en silence ; l'écran passe en appel avec un message | L'écran passe en appel sans rien perdre (Attendu → Présent ; Excusé des membres de la liste gardé et écrit tout de suite dans le brouillon ; rien d'écrit en séance), avec « La séance a commencé : faites l'appel. » dans la zone d'erreur | Rien n'est perdu ; un changement d'écran sans un mot déroutait (contradicteur) | changée après contradiction (message ajouté) ; à relire |
| Brouillon d'une autre séance pendant une préparation | Bloque (« Un appel est en cours ») ; ne bloque pas | Ne bloque pas l'ouverture ni l'enregistrement de la préparation (elle n'écrit aucun brouillon ; le dépôt ne refuse que le brouillon de cette séance) | Ajustement de la décision du 2026-11-27 (un brouillon bloque tout autre appel) ; facile à défaire | en attente du porteur |
| Séance commencée avant l'appui, avec le brouillon d'un autre appel | L'appel prend le relais sans brouillon ; l'écran reste en préparation | Reste en préparation, statuts gardés, message « Un appel est en cours : <groupe>, <date>. Reprenez-le ou abandonnez-le depuis l'accueil. » (texte existant, plus précis que « Un autre appel est en cours. ») | Un appel sans brouillon contredit EX-14 et NF-04 (contradicteur) | changée après contradiction ; à relire |
| Moment où le mode est choisi | À chaque rendu ; à l'ouverture | Figé à l'ouverture : une lecture de l'horloge (CONV-11), `canPrepare` sur l'état lu ; une séance qui commence pendant la préparation reste en préparation jusqu'à l'appui | Comportement stable à l'écran | à relire |
| Modes exclus | — | Appel sans créneau : jamais en préparation. Brouillon de cette séance déjà écrit avant l'heure : appel, jamais préparation | Le brouillon est l'appel en cours (EX-14) ; EX-39 | à relire |
| Statut d'un membre sans statut | — | « Attendu » en préparation, « Présent » en appel | EX-36 | à relire |
| Membres envoyés | Tous les statuts connus ; ceux de la liste | Seuls les membres de la liste affichée (jamais un membre parti : `NOT_ENROLLED`) | Report du 054b | à relire |
| Préparation déjà posée | Repartir de zéro ; la montrer | Elle revient intacte (statuts relus par `useSessionState`) : sinon l'enregistrement, qui remplace tout (Q12), effacerait les excusés | Note de la maquette « Une préparation déjà posée revient intacte » | à relire |
| Liste vide | Préparation refusée ; permise | Texte « Ce groupe n'a aucun membre à appeler. » gardé, bouton « Ajouter des membres » masqué, préparation vide permise | Pas d'ajout en préparation (maquette) ; le dépôt admet la liste vide | à relire |
| Refus à l'enregistrement (autre que la séance commencée) | — | `errorMessage(e)`, statuts gardés à l'écran | Comme l'appel | à relire |
| Après « Enregistrer la préparation » | Rester ; accueil | Retour à l'accueil (`router.replace('/')`), sans message | Bouton de la maquette vers l'accueil | à relire |
| Quitter sans enregistrer | Confirmation ; sans | Statuts perdus, sans confirmation | Lié à Q12 (contradicteur : choix du porteur, pas une recommandation nette) | changée après contradiction : en attente du porteur (avec Q12) |
| Date au-delà de J+7 à l'ouverture | `NOT_A_SLOT_SESSION` ; `SESSION_NOT_PREPARABLE` | `SESSION_NOT_PREPARABLE` (texte existant), une fois l'état de la séance lu, la limite comptée depuis le jour d'ouverture (CONV-11, comme `canPrepare`) ; `NOT_A_SLOT_SESSION` gardé pour un jour qui n'est pas celui du créneau ; une séance annulée ou enregistrée garde son propre texte | Le texte dit pourquoi ; aucun refus affiché puis changé (revue) | à relire |
| Pastille « Attendu » | — | Fond blanc, contour 1,5 pt couleur `bordure` du jeton `preparedPresent`, retranché du remplissage (même taille que les autres pastilles), icône ○ (lucide `circle`, paquet déjà installé), texte Encre ; lecteur d'écran « Prénom Nom, Attendu », indication « Touchez pour basculer entre Attendu et Excusé » | Charte §6-7, NF-06 ; `theme.ts` inchangé (le jeton y est déjà par `jetons.json`) | à relire |
| « préparation » dans le sous-titre | — | En gras (Plex Sans 600) dans la ligne Plex Mono, comme `<b>` de la maquette | Maquette | à relire |
| Q12, Q13 | — | Appliquées telles qu'en attente | Décisions en attente du porteur | en attente du porteur |

## Questions pour le porteur

## À reporter

- CHANGELOG : Appel : préparer l'appel d'une séance à venir, jusqu'à 7 jours avant (Attendu, Excusé ; F-13, EX-36).
- Architecture : écran de préparation `src/ui/RollCallPreparation.tsx`, choisi par `appel.tsx` selon `target.mode` (`useRollCallTarget`, mode figé à l'ouverture) ; écriture par `useSessionState.prepare`.
- **055b** (lot suivant, avant la PR du jalon vers `main`, découpage du 2026-12-01) : reprise à l'heure de début (préparation comme base, brouillon par-dessus, décision du porteur du 2026-11-30 ; inscrits depuis à « Présent », partis retirés) ; texte propre à la place de `writeFailed` (Q16) ; critère « à 20:00, en appel normal avec la préparation reprise ». La revue du 055 confirme que, tant que le 055b n'est pas fusionné, l'appel d'une séance préparée repart de « Présent » pour tous et « Enregistrer l'appel » efface les Excusés préparés (EX-36) : ne pas tester cette reprise sur téléphone avant. **055b requis avant la PR du jalon vers `main`.**
- Pour `docs/QUESTIONS.md` (en attente du porteur) : brouillon d'une autre séance face à la préparation ; quitter la préparation sans enregistrer, sans confirmation (avec Q12).
