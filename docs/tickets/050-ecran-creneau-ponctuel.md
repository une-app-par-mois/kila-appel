# 050 — Écran : créneau ponctuel et plusieurs groupes

Statut : fait (PR #182 vers `main` ; PR #148 dans le groupe, 2026-11-30) · Jalon : 4 · Zone sensible : non (écran ; règles et données aux 049 et 049b) · Trivial : non

Dépend de : **049b** (ponctuels dans le dépôt), **051** (fusionné ; noms de groupes joints par `joinFr`, `src/config/libelles/outils.ts`) · Fichiers touchés : `src/app/creneaux/[id].tsx` (298 lignes : le formulaire sort dans un composant), `src/ui/SlotForm.tsx` (nouveau : bascule, jour ou dates, groupes), `src/ui/DateChips.tsx` (nouveau : saisie JJ/MM/AAAA puis pastilles), `src/app/creneaux/index.tsx` (ligne d'un ponctuel, groupes joints), `src/config/libelles/creneaux.ts`, `src/appTests/slots.test.tsx` (173 lignes), `src/appTests/slotsOneOff.test.tsx` (nouveau) — 7 fichiers prévus ; **9 fichiers réels** : `src/domain/slotRules.ts` et `src/domain/slotRules.test.ts` en plus (tableau à trou refusé, après la revue de sécurité du 052a)

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot J4-3 (050, 052a, 054a), fusionné en deuxième.

## Contexte

Maquette « Créneau ponctuel (plusieurs groupes) » et « Créneaux » : un seul formulaire pour les deux types, plusieurs groupes possibles dans les deux cas. Le porteur a fixé la forme le 2026-11-30 (Q6).

## À lire

- `design/maquettes/` : « Créneaux », « Créneau récurrent », « Modification d'un créneau », « Créneau ponctuel (plusieurs groupes) » (mises à jour le 2026-11-30) ; `design/CHARTE.md` (pastilles, zones d'appui)
- Fiches 009b (écran du créneau), 049, 049b ; `docs/PRD.md` EX-07, EX-33, EX-34, NF-05, NF-06

## Ce qui change

- **Un seul bouton « Nouveau créneau »** sur la liste (Q6) ; le formulaire s'ouvre sur la bascule « Chaque semaine / À des dates précises », **« Chaque semaine » par défaut**.
- Hebdomadaire : jour, début, durée, groupes, lieu, nom. Ponctuel : dates, début, durée, groupes, **lieu** (Q6 : gardé dans les deux cas), nom.
- **Type fixé à la création** (Q6) : la modification n'affiche pas la bascule, seulement le type du créneau.
- Dates : champ texte JJ/MM/AAAA (RM-04), bouton « + date », chaque date ajoutée devient une pastille triée, retirée par un appui (libellé lu « Retirer le 27/12/2026 ») ; aucune dépendance, aucun sélecteur du système (ABS-07). Erreurs sous le champ (format, hors saison, en double, 60 dates au plus).
- Groupes : pastilles des groupes non archivés de la saison, plusieurs choix ; au moins un exigé (erreur sous les pastilles). Report du lot J4-1 (contradicteur du 049) : en modification, les **groupes archivés déjà liés** au créneau s'affichent aussi (cochés) ; sinon enregistrer les retirerait sans le dire, et un groupe archivé retiré ne peut plus être rajouté (règle de `expectGroup`, 049). Le 050 remplace aussi l'état intermédiaire du 049 (`keptGroupIds` : choisir un autre groupe sur un créneau à plusieurs groupes ne garde que celui-là). Libellé de la pastille archivée à comparer à la maquette (écart éventuel posé au porteur).
- Liste : un ponctuel s'affiche « Stage de Noël » puis « 27, 28 et 29/12 · Poussins et Benjamins » (dates courtes, groupes joints par `joinFr` de `src/config/libelles/outils.ts`, comme le 051 ; pas de `joinNames`) ; un hebdomadaire à deux groupes, « Poussins mercredi et Benjamins lundi · Gymnase Jean-Moulin ». Ponctuels après les hebdomadaires, par première date.
- Reports du lot J4-2 (049b, fusionné) :
  - l'écran d'édition (`src/app/creneaux/[id].tsx`) ouvre un ponctuel mais ne peut pas l'enregistrer : l'enregistrement envoie `weekday ?? 0` sans dates, refusé (`WEEKDAY_INVALID`, ou `SLOT_KIND_CHANGED`) ; le formulaire doit envoyer `{ weekday: null, dates }` pour un ponctuel ;
  - la liste (`src/app/creneaux/index.tsx`) et le titre de l'écran affichent un **jour vide** pour un ponctuel : afficher ses dates ;
  - `DATE_OUTSIDE_SEASON` : montrer **la date fautive** sous le champ des dates (le dépôt ne rend que le code) ;
  - avertissement éventuel dans le formulaire selon la réponse du porteur à Q15 (`docs/QUESTIONS.md` : nouveaux groupes ou nouvelle heure d'un ponctuel appliqués à ses dates passées sans appel enregistré) ; rien à faire si le porteur garde l'option (a).

## Critères d'acceptation

- [x] Q6 : un seul bouton « Nouveau créneau » ; bascule dans le formulaire, « Chaque semaine » par défaut ; Lieu dans les deux types ; pas de bascule en modification.
- [x] EX-33 : créer un ponctuel de trois dates à deux groupes depuis l'écran ; il apparaît dans la liste avec ses dates et ses groupes joints.
- [x] EX-34 : un hebdomadaire à deux groupes se crée et se modifie.
- [x] EX-34 : modifier le lieu d'un créneau lié à un groupe archivé garde ce groupe (report du lot J4-1).
- [x] Erreurs de date et de groupe affichées sous le bon champ, annoncées au lecteur d'écran (NF-06).
- [x] NF-05, NF-06 (zones d'appui de 44 points, pastilles avec libellé) ; écran comparé à la maquette, écarts listés dans la PR.
- [x] Report du lot J4-2 : un ponctuel s'ouvre, se modifie et s'enregistre depuis l'écran d'édition ; liste et titre montrent ses dates, jamais un jour vide ; une date hors saison est nommée dans l'erreur.
- [x] `creneaux/[id].tsx` sous 300 lignes.

Critères vérifiés par Jest (`slotsOneOff.test.tsx`, `slots.test.tsx`, `slotRules.test.ts`) ; lecteur d'écran, zones d'appui et rendu réel jamais vus sur un appareil (« Non vérifié »).

## Tests attendus

- `src/appTests/slotsOneOff.test.tsx` : bascule, ajout et retrait de dates, erreurs (format, doublon, hors saison), groupes multiples, liste.
- `src/appTests/slots.test.tsx` : création d'un hebdomadaire inchangée (type par défaut), modification sans bascule.

## Hors périmètre

- Confirmation de l'effacement des séances non enregistrées d'un créneau modifié ou supprimé (058).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30), réponse du porteur Q6 reportée ci-dessus (écart de maquette validé, maquette mise à jour).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Boutons de la liste et bascule (Q6) | Deux boutons ; un bouton et une bascule dans le formulaire | Un seul bouton « Nouveau créneau », bascule dans le formulaire, Lieu dans les deux cas, type fixé à la création | Choix du porteur ; maquette mise à jour | décidée par le porteur le 2026-11-30 |
| Saisie des dates | Sélecteur du système ; texte JJ/MM/AAAA | Texte JJ/MM/AAAA puis pastilles | Aucune dépendance (ABS-07) ; même saisie que les autres dates de l'appli | prévue, à relire |
| Saisie d'une date | Champ toujours visible ; champ ouvert par « + date » | Un appui sur « + date » ouvre un champ JJ/MM/AAAA sous les pastilles ; « + date » ou Entrée ajoute la date tapée ; au repos, l'écran de la maquette | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Groupe archivé déjà lié, en modification | Caché ; affiché coché avec une mention | Pastille cochée « Benjamins · Archivé », même libellé que `exports.archivedGroup` et `rapport.archived` (le libellé est repris de `attendanceExport.archivedGroup`) | Choix du porteur ; un archivé retiré ne se rajoute plus (049) | décidée par le porteur le 2026-11-30 |
| Ponctuel dans la liste | Comme la maquette ; autre forme | Avec un nom : le nom, puis « 27, 28 et 29/12 · Poussins et Benjamins » ; sans nom : « 27, 28 et 29/12 10:00 – 13:00 », puis groupes · lieu | Choix du porteur | décidée par le porteur le 2026-11-30 |
| Avertissement en modifiant un ponctuel (Q15) | Aucun ; avertissement | Aucun avertissement tant que Q15 attend | Choix du porteur : Q15 reste en attente | décidée par le porteur le 2026-11-30 |
| D1 Bascule du type | Liste ; deux segments | Deux segments de 44 pt en tête, « Chaque semaine » par défaut, état sélectionné annoncé (NF-06) | Maquette ; Q6 | à relire |
| D2 Changer de type pendant la création | Tout vider ; tout garder | Début, durée, groupes, lieu, nom gardés ; jour et dates gardés en mémoire ; seul le champ du type affiché est envoyé ; erreurs du champ masqué effacées | Rien de perdu sur un appui par erreur | à relire |
| D3 Type en modification | Bascule grisée ; mention ; rien | Lu sur `slot.weekday`, ni bascule ni mention ; un ponctuel part `{ weekday: null, dates }` | Q6 ; maquette « Modification d'un créneau » | à relire |
| D4 Groupes | Liste déroulante ; pastilles | `FilterChip` `role="checkbox"`, actifs par nom puis archivés déjà liés ; étiquette « Groupes » ; `GROUP_REQUIRED` sous les pastilles (`FieldError`) | Maquette | à relire |
| D5 `keptGroupIds` | Garder ; supprimer | Supprimé avec ses tests ; l'écran envoie l'ensemble des groupes cochés | État intermédiaire du 049 | à relire |
| D6 Archivé décoché | Disparaît ; reste affiché | Reste affiché et recochable tant que l'écran est ouvert | Un décochage par erreur se répare | à relire |
| D7 Contrôles à l'ajout d'une date | À l'enregistrement ; à l'ajout | À l'ajout, sous le champ : `DATE_INVALID`, `DATE_DUPLICATE`, `TOO_MANY_DATES`, hors saison nommée (« Le 27/12/2027 est en dehors de la saison. ») ; saison active à la création, celle du créneau en modification ; champ vidé si l'ajout réussit | Erreur au plus près de la saisie | à relire |
| D8 Date tapée non ajoutée à l'enregistrement | Ignorée ; ajoutée | Valide : ajoutée puis envoyée ; invalide : erreur sous les dates (avec les erreurs des autres champs), rien envoyé | Ne pas perdre une date tapée | à relire |
| D9 `DATE_OUTSIDE_SEASON` du dépôt | Texte générique ; date nommée | Date fautive nommée grâce aux bornes chargées, sinon texte générique ; `FIELD_OF` étendu (`DATES_REQUIRED`, `DATE_INVALID`, `DATE_DUPLICATE`, `TOO_MANY_DATES`, `DATE_OUTSIDE_SEASON` → dates ; `SLOT_KIND_CHANGED` en erreur du formulaire) | Report du lot J4-2 | à relire |
| D10 Pastilles de date | `FilterChip` ; composant à part | JJ/MM en police mono, « Retirer le 27/12/2026 » au lecteur d'écran, rôle bouton, triées, dans `DateChips` | `FilterChip` est un fichier du 052 ; une pastille de date n'a pas d'état | à relire |
| D11 Dates courtes | — | Un mois : « 27, 28 et 29/12 » (`joinFr`) ; plusieurs : « 30/12, 31/12 et 02/01 » ; plus de 4 : « 12 dates, du 27/12 au 15/03 » ; aucune : « Aucune date » | Ligne courte, comme la maquette | à relire |
| D12 Titre de modification d'un ponctuel | Dates et heure toujours ; nom d'abord | Son nom s'il en a un (comme la liste) ; sans nom, « 27, 28 et 29/12 10:00 » jusqu'à 4 dates, « 12 dates » seul au-delà | Contradicteur : « 12 dates, du 27/12 au 15/03 10:00 » serait illisible, et le nom est ce que la liste montre | changée après contradiction |
| D13 Ligne d'un hebdomadaire | — | Groupes joints par `joinFr`, puis lieu, « · » ; un seul groupe inchangé | Maquette et fiche | à relire |
| D14 Saison sans groupe | — | Renvoi actuel vers les groupes | Inchangé | à relire |
| Champ de la date | `TextField` ; `TextInput` dans `DateChips` | `TextInput` propre à `DateChips`, même style que `TextField` (charte §6), étiquette lue « Date à ajouter » | `TextField` n'a pas `onSubmitEditing` (Entrée) et n'est pas dans les fichiers du ticket | à relire |
| Lecture de « + date » | « plus date » ; « Ajouter une date » ; selon l'état | Selon l'état : champ fermé, « Saisir une date » ; ouvert, « Ajouter la date » ; « + date » affiché | Revue : le même geste ouvre puis ajoute, le lecteur d'écran doit dire lequel (NF-06) | changée après revue |
| « + date » ou Entrée sur un champ ouvert et vide | `DATE_INVALID` ; rien | Le curseur revient dans le champ, aucune erreur (Entrée de même) | Contradicteur et revue : un appui de plus après un ajout n'est pas une faute de saisie | changée après contradiction |
| Dates courtes et RM-04 | Découper la chaîne AAAA-MM-JJ ; passer par `toDisplayDate` | `toDisplayDate(iso)` puis le début « JJ/MM » (libellés et `DateChips`) ; une date stockée invalide lève l'erreur RM-04, sans la valeur | Revue : seul `formats.ts` convertit une date (ARCHITECTURE §4) ; `toShortDisplayDate` à ajouter sur un ticket qui touche `formats.ts` | à relire |
| Tableau à trou dans `validateSlot` | `every` / `map` ; `Array.from` | `Array.from` : une case vide de `groupIds` donne `GROUP_REQUIRED`, une case vide de `dates` `DATE_INVALID` | Revue de sécurité du 052a (même motif) : `every` et `map` sautent les cases vides | changée après revue |
| Formulaire en modification au premier rendu | Rendu tout de suite ; attendre | Rendu une fois les valeurs du créneau remplies et les groupes chargés | Revue : sans cela, un groupe actif paraît « · Archivé » et le formulaire vide le temps d'un rendu | changée après revue |
| Noms des groupes dans la ligne d'un ponctuel (écart de maquette) | Noms complets ; abrégés au premier mot | Noms complets joints par `joinFr` (« 27, 28 et 29/12 · Poussins mercredi et Benjamins lundi ») ; maquette à corriger | Choix du porteur ; aucune règle d'abréviation | décidée par le porteur le 2026-11-30 |
| Champ après un ajout réussi | Se referme ; reste ouvert et vide | Reste ouvert, vidé ; Entrée garde le clavier (`submitBehavior="submit"`) | Enchaîner trois dates d'un stage | à relire |
| Liste des créneaux | Une carte ; deux cartes | Deux cartes : hebdomadaires, puis ponctuels | Maquette « Créneaux » | à relire |
| Pastille d'une date ajoutée | Style « actif » complet ; bordure et texte Encre | Bordure et texte Encre (« filtre on » de la maquette), chiffres en Plex Mono Medium | Seule police mono embarquée ; écart de maquette accepté par le porteur | décidée par le porteur le 2026-11-30 |
| Dates du même mois, années différentes | Même mois ; mois différents | Mois différents (clé MM/AAAA) ; l’année n’apparaît pas (« 05/09 et 05/09 ») | Cas rare d’une saison de plus d’un an ; la fiche du créneau montre les dates complètes au lecteur d’écran | à relire |
| Ponctuel sans nom de 24 h | « 10:00 – 10:00 » ; durée | « 27/12 10:00 · 24 h », comme un hebdomadaire | Même règle que la liste du 009b | à relire |

## Questions pour le porteur

Aucune (la question des noms de groupes est tranchée par le porteur le 2026-11-30, voir « Décisions »).

## À reporter

- CHANGELOG : Créneaux : créer un créneau ponctuel (stage, rattrapage) à une ou plusieurs dates, et un créneau à plusieurs groupes (F-10, F-11, EX-33, EX-34).
- Architecture : `src/ui/SlotForm.tsx` (formulaire d'un créneau : bascule du type à la création, jour ou dates, groupes en pastilles, valeurs et contrôles par champ ; l'écran `creneaux/[id].tsx` charge, enregistre et supprime) ; `src/ui/DateChips.tsx` (dates d'un ponctuel : champ JJ/MM/AAAA ouvert par « + date », pastilles triées, contrôle à l'ajout `withNewDate`) ; `keptGroupIds` retiré de `src/domain/slotRules.ts`.
- ETAT.md : le point « Jusqu'au 050 » est levé ; un créneau à plusieurs groupes se crée maintenant depuis l'écran, et l'appel n'en appelle qu'un groupe jusqu'au 052b : pas de prétest avant le 052b et le 052c.
- Ticket à venir qui touche `src/domain/formats.ts` : ajouter `toShortDisplayDate` (« 27/12 ») et l'utiliser dans `creneaux.ts` et `DateChips.tsx` à la place de `toDisplayDate(iso).slice(0, 5)`.
- Écarts avec la maquette, pour la PR : noms complets des groupes dans la ligne d'un ponctuel (décidé par le porteur) ; champ JJ/MM/AAAA sous les pastilles après un appui sur « + date » (absent de la maquette, décidé par le porteur) ; messages d'erreur sous les dates et les groupes (absents de la maquette) ; modification d'un ponctuel sans maquette propre (même formulaire, sans bascule, titre : son nom, sinon « 27, 28 et 29/12 10:00 » ou « 12 dates », bouton « Supprimer le créneau » comme l'hebdomadaire) ; pastilles de date en Plex Mono Medium au lieu du demi-gras (accepté par le porteur).

### Non vérifié

- Aucun écran vu sur un téléphone, une tablette ni sous TalkBack : bascule, pastilles, champ de la date, clavier (Entrée qui garde le clavier avec `submitBehavior="submit"`, clavier par défaut sans « / » sur certains Android), défilement quand le champ s'ouvre sous les pastilles.
- Rendu de la bascule (texte blanc demi-gras sur Encre) et des pastilles de date en Plex Mono : contrastes déjà vérifiés par `scripts/contrastes.mjs` pour Encre et blanc, rendu réel non vu.
- Création d'un créneau à plusieurs groupes depuis l'écran puis appel de ce créneau : inatteignable proprement avant le 052 (l'appel n'envoie qu'un groupe).
- Vérifié par Jest et `node:sqlite` seulement (`slotsOneOff.test.tsx`, `slots.test.tsx`).
