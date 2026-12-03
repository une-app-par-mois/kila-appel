# 079 — Maquettes et PRD du jalon 5b : accueil, Conservation, Nouvel appel, Durée

Statut : à faire · Jalon : 5b · Zone sensible : non (maquette et PRD : documents validés, relus et validés par le porteur avant les tickets qui en dépendent) · Trivial : non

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

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (document).
- Architecture : rien.

## Résultats
