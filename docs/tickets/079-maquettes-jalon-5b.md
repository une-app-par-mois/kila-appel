# 079 — Maquettes et PRD du jalon 5b : accueil, Conservation, Nouvel appel, Durée

Statut : fusionné dans le groupe (PR #217) · Jalon : 5b · Zone sensible : non (maquette et PRD : documents validés, relus et validés par le porteur avant les tickets qui en dépendent) · Trivial : non

Dépend de : aucun · Fichiers touchés : `scripts/maquettes.mjs` (770 lignes), `design/maquettes/index.html` (régénérée), `docs/PRD.md` (EX-09, EX-39, journal des révisions), cette fiche — 4 fichiers.

Créé à la séance de lancement du jalon 5b (2026-12-03), sur décisions du porteur du 2026-12-03. Lot prévu : J5b-1, avec le 082 et le 087. **Le porteur valide la maquette avant les tickets 080, 081, 084, 085 et 090.**

## Contexte

Les décisions du porteur du 2026-12-03 changent quatre écrans dessinés : la maquette fait foi (`CLAUDE.md`), elle est donc mise à jour d'abord, puis validée par le porteur. EX-39 (appel sans créneau) est réécrite, EX-09 précisée.

État actuel vérifié :

- **Accueil** (`scripts/maquettes.mjs` l. 51 « accueil » et l. 404 « accueil-complet ») : recherche du contact d'urgence en ligne pleine largeur, frise, puis carte « Maintenant ». Dans l'appli, même ordre (`src/app/(tabs)/index.tsx` l. 72-80 recherche, l. 81 frise, l. 82 carte).
- **Paramètres** (`scripts/maquettes.mjs` l. 145) : « Conservation » mène à l'écran `donnees` (section « Conservation », l. 239), comme dans l'appli (`src/app/(tabs)/parametres.tsx` l. 123-127).
- **Nouvel appel** (`scripts/maquettes.mjs` l. 94-100) : groupe puis date, appel sans créneau ; note des décisions du 2026-11-27.
- **Champ Durée** (`scripts/maquettes.mjs` l. 224, 325, 570) : « 1 h 30 » ou « 3 h ».
- **PRD** : EX-09 (`docs/PRD.md` l. 42) ne dit rien des titres ni des boutons de la carte ; EX-39 (l. 48) décrit l'appel sans créneau (groupe et date, heure de l'ouverture, avertissement si un appel du groupe existe déjà ce jour-là).

## À lire

- `CLAUDE.md` (« la maquette fait foi »), `design/CHARTE.md` §1, §4, §6, §7, §10
- `scripts/maquettes.mjs` (écrans `accueil`, `accueil-complet`, `parametres`, `donnees`, `appel` « Nouvel appel », créneaux)
- `docs/PRD.md` EX-06, EX-09, EX-33, EX-36, EX-38, EX-39 ; journal des révisions en fin de fichier
- Décisions du porteur du 2026-12-03 (`docs/DECISIONS.md`, lignes du jalon 5b)

## Ce qui change

1. **Accueil** (les deux écrans) :
   - en-tête : la date ferrée à gauche, le bouton **« Urgence »** à droite sur la même ligne (44 dp de haut, sans icône, cadre et texte rouges, couleur Marge) ; la ligne de recherche disparaît ;
   - ordre : carte d'appel (ou « Appel en cours »), frise avec le titre de section **« Séances »**, appels manquants, alertes, bandeau de sauvegarde ;
   - carte : le titre suit le moment (« En cours », « Plus tard aujourd'hui », « À venir », « Terminée » avec sa date si ce n'est pas aujourd'hui, « Appel enregistré ») ; heure et nom de la séance dans la carte ; boutons « Annuler » et « Préparer » avant le début, « Annuler » et « Faire l'appel » après, « Voir la séance » une fois l'appel enregistré. Une variante par état dessinée (au moins avant le début, en cours, terminée un autre jour, enregistrée).
2. **Paramètres** : la ligne « Conservation » mène au nouvel écran **Conservation** ; écran **Sauvegarde** sans la section « Tout effacer » ; écran **Conservation** avec le contenu actuel de la section (« Garder les [3 ▾] dernières saisons », purge).
3. **Nouvel appel** : formulaire d'un créneau ponctuel d'une seule date (date préremplie à aujourd'hui, début, durée, groupes, lieu, nom) ; texte qui dit que c'est un appel fait maintenant ; bouton qui ouvre l'appel.
4. **Champ Durée** des créneaux : « Durée (minutes) », texte indicatif « 90 » ; listes inchangées (« 1 h 30 »).
5. **PRD** :
   - EX-39 réécrite : l'encadrant crée un créneau ponctuel d'une seule date (début, durée, un ou plusieurs groupes, lieu et nom facultatifs), puis fait son appel ; date préremplie à aujourd'hui, jamais future, dans la saison active ; le jour même, un début après maintenant est refusé (EX-36 : pas d'enregistrement avant le début) ; si l'appel est abandonné, le créneau reste et sa séance peut être annulée (EX-38) ; plus la règle retenue pour l'avertissement d'un appel déjà enregistré (Questions prévues) ;
   - EX-09 précisée : titres de la carte selon le moment et boutons ci-dessus ;
   - une ligne datée au journal des révisions (décisions du porteur du 2026-12-03).
6. Notes de la maquette : décisions du 2026-12-03 citées sous chaque écran changé ; les anciennes notes contredites (Nouvel appel du 2026-11-27, « séance déjà faite : Appel enregistré, sans bouton ») sont corrigées.

## Critères d'acceptation

- [ ] `node scripts/maquettes.mjs` régénère `design/maquettes/index.html` sans erreur, et le fichier commité est celui qu'il produit.
- [ ] Les quatre écrans changés sont conformes aux décisions du porteur du 2026-12-03 (EX-06, EX-09, EX-35, EX-39, EX-24, EX-23, EX-07) ; aucun élément absent de ces décisions n'est ajouté sans être signalé dans « Questions pour le porteur ».
- [ ] Bouton « Urgence » : zone d'appui de 44 dp au moins (NF-06), couleur Marge des jetons (`design/jetons.json`), aucune couleur nouvelle.
- [ ] EX-09 et EX-39 réécrites au PRD, avec une ligne datée au journal des révisions ; aucune autre exigence modifiée.
- [ ] **Maquette et PRD validés par le porteur** (statut de la fiche « en attente du porteur » jusque-là) ; date de la validation notée dans « Décisions ».

## Tests attendus

- Aucun test Jest (document). `./scripts/test.sh` vert (le générateur n'est ni testé ni lu par Biome : `!scripts/maquettes.mjs` dans `biome.json`).
- Page ouverte dans un navigateur et lue à la main (largeur de téléphone 390 px), captures jointes au rapport si possible.

## Hors périmètre

- Le code de l'appli (tickets 080, 081, 084, 085, 090).
- Les pages légales et EX-43 (jalon 6, décision du porteur du 2026-12-03).
- L'icône et les barres système (082, 083) ; le clavier (087) ; les masques de saisie des dates et de l'heure (088 à 090), qui ne changent pas le dessin des champs.

## Questions prévues

- **Écarts de maquette** : toute la maquette est relue par le porteur, donc chaque cas absent des décisions est dessiné avec la recommandation et signalé :
  - carte sans séance (« Aucune séance à proposer. », `src/ui/RollCallEntry.tsx` l. 184) : recommandation, titre « Maintenant » gardé, texte seul, sans bouton (la règle « toujours au moins un bouton » vise une carte de séance) ;
  - « À venir » (un autre jour) : **aujourd'hui inatteignable**, `proposedSession` ne propose jamais un jour futur (`src/domain/occurrences.ts` l. 165-168, EX-09). Recommandation : dessiner le titre, noter qu'il ne s'affiche que si EX-09 change ;
  - Nouvel appel : début prérempli à l'heure actuelle (recommandé, pour NF-01), durée vide à saisir ; avertissement si un des groupes choisis a déjà un appel enregistré ce jour-là (recommandé : garder la décision du porteur du 2026-11-27, adaptée à plusieurs groupes) ;
  - séance déjà préparée, avant le début : bouton « Préparer » (recommandé), qui rouvre la préparation.
- Libellé de la pastille de la frise pour l'état `now` : décision automatique du 081, dessinée ici pour être vue.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Accueil : ordre, titres et boutons de la carte, bouton « Urgence », titre « Séances » | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Nouvel appel par créneau ponctuel d'une seule date, EX-39 réécrite | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Conservation à part, « Tout effacer… » retiré de Sauvegarde | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Durée en minutes, « Durée (minutes) », « 90 » | — | Voir « Ce qui change » | Séance de lancement du jalon 5b | décidée par le porteur le 2026-12-03 |
| Où va le titre de la carte qui suit le moment | (a) titre de section au-dessus de la carte, à la place de « Maintenant » ; (b) titre dans la carte, au-dessus du nom | (a) | Même forme que « Séances » et les autres sections, et la carte garde nom puis horaire comme aujourd'hui | à relire |
| Format de « Terminée » un autre jour | (a) « Terminée · Lundi 24 nov. » ; (b) « Terminée le lundi 24 nov. » ; (c) « Terminée · Lun. 24/11 » | (a) | Même date que la ligne d'un appel manquant (« Lundi 24 nov. ») et le séparateur « · » des sous-titres | à relire |
| Carte « Appel enregistré » | (a) un bouton secondaire pleine largeur « Voir la séance », sans ligne « Appel enregistré » dans la carte ; (b) bouton principal ; (c) garder la ligne en plus du titre | (a) | L'appel est fait : rien n'appelle une action forte ; la ligne répéterait le titre | à relire |
| Titre « À venir » (un autre jour) | (a) dessiné, noté jamais affiché tant qu'EX-09 ne propose pas de jour futur ; (b) non dessiné | (a) | Recommandation de la fiche ; EX-09 n'est pas changée | à relire |
| Séance déjà préparée, avant le début | (a) « Préparer », qui rouvre la préparation ; (b) autre libellé (« Modifier la préparation ») | (a) | Recommandation de la fiche : libellé de la décision du porteur, un seul cas à apprendre | à relire |
| Libellé de la pastille du moment dans la frise | (a) « En cours » dans l'exemple, même logique que le titre de la carte ; (b) « Maintenant » gardé | (a), dessiné pour être vu ; la décision appartient au 081 | Décision du porteur : « selon la même logique » | à relire |
| Nouvel appel : préremplissage et bouton | (a) début à l'heure actuelle, durée vide (texte indicatif « 90 »), aucun groupe choisi d'avance, lieu vide, nom avec le texte indicatif des créneaux, bouton « Faire l'appel » ; (b) même chose, mais durée préremplie à 90, modifiable | (b) (d'abord (a)) | Chemin rapide (NF-01) ; un « 90 » grisé passe pour une valeur saisie et mène à `DURATION_INVALID` ; formulaires de créneau inchangés ; « Faire l'appel » est le libellé connu | changée après contradiction |
| Texte du Nouvel appel | (a) « Un appel fait maintenant, pour une séance sans créneau. Elle est ajoutée comme créneau ponctuel à cette date. » ; (b) « Un appel fait maintenant, hors des créneaux prévus. Un créneau ponctuel est créé à cette date. » | (b) (d'abord (a)) | Le glossaire fait de la séance l'occurrence d'un créneau : (a) mélangeait les deux notions | changée après contradiction |
| Avertissement si un groupe choisi a déjà un appel enregistré ce jour-là | (a) garder l'avertissement du 2026-11-27, adapté à plusieurs groupes (« Un appel de Benjamins lundi et Poussins mercredi est déjà enregistré le 26/11/2026. En faire un autre ? », « Annuler » / « Faire un autre appel ») ; (b) le retirer | (a), écrit aussi dans EX-39 | Ajuste une décision du porteur du 2026-11-27 ; facile à défaire (texte de maquette et phrase du PRD) | décidée par le porteur le 2026-12-03 |
| Retours après le déplacement de Conservation | (a) après une purge, retour à Conservation ; « Garder » et retour de « Tout effacer ? » vers Paramètres ; (b) retours inchangés vers Sauvegarde | (a) ; les anciennes notes 015b (`purge`) et 015f (`tout-effacer`) de la maquette sont marquées remplacées | Sauvegarde n'est plus l'écran d'où l'on vient | à relire |
| Accueil (lot 1) et Accueil complet | (a) Accueil : en-tête, carte, appels manquants, bandeau, sans frise comme avant ; Accueil complet : tout l'ordre décidé, appels manquants et bandeau ajoutés pour le montrer ; (b) un seul écran | (a) | Montre l'ordre entier sans retirer d'écran déjà validé | à relire |
| Bouton « Urgence » : dessin | (a) fond blanc, cadre 1,5 et texte Marge, 15 pt semi-gras, rayon des boutons, 44 de haut ; (b) fond transparent | (a) | Même dessin que les boutons secondaires, seule la couleur change ; aucune couleur nouvelle | à relire |
| Exemples de durée | (a) nouveau créneau : « 90 » en texte indicatif ; modification : « 90 » ; ponctuel : « 180 » | (a) | Montre le texte indicatif et le préremplissage en minutes | à relire |
| Carte sans séance (« Aucune séance à proposer. ») : la décision dit « toujours au moins un bouton » | (a) titre « Maintenant », texte seul ; (b) bouton « Nouvel appel » vers l'écran Nouvel appel | (b) : texte gardé, bouton secondaire « Nouvel appel », comme « Voir la séance » ; EX-09 le mentionne | Réponse du porteur | décidée par le porteur le 2026-12-03 : bouton Nouvel appel |
| Validation de la maquette et du PRD | — | Validés | Relecture des captures | décidée par le porteur le 2026-12-03 |
| Repérage des écrans à revalider | (a) mention « (jalon 5b) » dans le menu, et un écran catalogue « Accueil : états de la carte de la séance » ; (b) rien | (a) | Le porteur retrouve d'un coup les écrans à revalider ; les variantes demandées tiennent dans un écran | à relire |
| `scripts/maquettes.mjs` au-delà de 300 lignes (770, puis 815) | (a) ne pas le découper dans ce ticket ; (b) le découper | (a) | Déjà au-delà avant ce ticket, hors Biome ; un découpage dépasse le périmètre (idée à reprendre sur un ticket) | à relire |

## Questions pour le porteur

Aucune : la question de la carte sans séance a reçu sa réponse le 2026-12-03 (voir Décisions).

## À reporter

- CHANGELOG : rien (document).
- Architecture : rien.

## Résultats

- `node scripts/maquettes.mjs` : 65 écrans (41 au lot 1), sans erreur ; `design/maquettes/index.html` commité tel que produit.
- Écrans changés : Accueil, Accueil complet, Accueil avec un appel interrompu, nouvel écran « Accueil : états de la carte de la séance », Nouvel appel (appel sans créneau), Paramètres, Sauvegarde, nouvel écran Conservation, Tout effacer, Purge (retour), Créneau récurrent, Modification d'un créneau, Créneau ponctuel.
- Captures lues à 390 px de large (Chromium sans interface), hors dépôt.
- PRD : EX-09 précisée, EX-39 réécrite, ligne du 2026-12-03 au journal ; aucune autre exigence modifiée.
- Maquette et PRD validés par le porteur le 2026-12-03 (carte sans séance avec un bouton « Nouvel appel », avertissement gardé pour chaque groupe choisi).
