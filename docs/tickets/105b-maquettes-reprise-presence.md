# 105b — Maquettes et libellés de la reprise de `presence`

Statut : fusionné dans le groupe (PR #258), maquette validée par le porteur le 2026-12-04 · Jalon : 6 · Zone sensible : non (document validé : maquette relue et validée par le porteur avant les 111b et 116) · Trivial : non

Dépend de : 105 (EX-44, EX-45) · Lot : J6-3 · Fichiers touchés : `scripts/maquettes.mjs`, `design/maquettes/index.html` (régénéré), cette fiche — 3 fichiers.

Exigences : EX-44, EX-45, EX-22, EX-23 ; NF-05, NF-06 ; ABS-04 (aucun nom dans les messages).

Créé le 2026-12-04 (découpage de la migration de `presence`). « La maquette fait foi, rien d'absent n'est ajouté sans validation » : la reprise montre des écrans et des messages qui n'existent pas encore.

## But et contexte

La reprise des données de `presence` (110, 111b) et la restauration d'une sauvegarde `.jvpresence` (116) affichent des choses nouvelles. Ce ticket les dessine avant le code, sur le modèle du 093.

## À lire

- `docs/PRD.md` — EX-20, EX-22, EX-23, EX-44, EX-45 (105) ; `docs/adr/ADR-010` (105)
- `design/CHARTE.md` ; `scripts/maquettes.mjs` (écrans `recuperation`, `restauration`, `tout-effacer`, `sauvegarde`)
- `src/config/libelles/recuperation.ts`, `donnees.ts`, `effacement.ts` (ton des textes existants)

## Ce qui change

Écrans ou états ajoutés à la maquette, téléphone 411 dp et 320 dp, grande taille de texte :

1. **Reprise en cours** au premier lancement (attente courte, sans bouton, texte rassurant ; NF-08 : la mesure de durée vient du 112).
2. **Reprise réussie** : message unique « Vos données ont été reprises », avec les comptes (saisons, membres, séances) et, s'il y en a, le **nombre** de corrections (Q3 a), sans aucun nom ; rappel de faire une sauvegarde dans Ki&La (la copie de secours est effacée à la première sauvegarde, Q4 a).
3. **Reprise impossible** (écran de récupération EX-22, variante) : l'ancienne base est gardée intacte ; boutons « Réessayer », « Restaurer une sauvegarde » (Ki&La ou `.jvpresence`), « Commencer sans les anciennes données » (l'ancienne base reste sur l'appareil jusqu'à Tout effacer).
4. **Restauration d'une `.jvpresence`** : résumé avant remplacement (comme EX-20), mention « sauvegarde de l'ancienne version », comptes et corrections.
5. **Tout effacer** : la liste de ce qui est effacé cite l'ancienne base et sa copie de secours quand elles existent.

Les libellés exacts sont écrits dans la maquette ; le code les reprend mot pour mot.

## Critères d'acceptation

- [ ] Chaque état ci-dessus a sa maquette, en clair et en sombre, à 411 dp et à 320 dp.
- [ ] Aucun nom de membre, aucun nom de fichier technique (`presence.db`) ni message SQLite à l'écran (ABS-04, EX-22 « jamais de message technique »).
- [ ] Le porteur a validé la maquette (noté dans la PR) avant le lancement des 111b et 116.

## Tests attendus

- `node scripts/maquettes.mjs` régénère `design/maquettes/index.html` sans écart ; `./scripts/test.sh` vert. Contrastes vérifiés (`scripts/contrastes.mjs`).

## Hors périmètre

- Le code des écrans (111b, 116). Notes de version de la Play Console (114).

## Questions prévues

- Libellé du troisième bouton de l'état 3 (texte, décision automatique, à relire). L'option elle-même est posée à la séance de lancement du lot J6-3 : commencer sans les anciennes données en les gardant sur l'appareil est un choix de produit sur des données personnelles.

## Décisions

Réponses du porteur reçues au lancement du lot J6-3 (2026-12-04) : restauration depuis « reprise impossible » = ancienne base mise de côté intacte, ligne « Reprendre les anciennes données » dans Paramètres, seul Tout effacer la supprime, confirmation « Vos anciennes données restent sur l'appareil » ; « Reprendre les anciennes données » remplace les données actuelles avec résumé et confirmation (EX-20 : comptes, corrections, « L'appel en cours sera aussi remplacé »), échec sur place « Rien n'a été modifié. » ; troisième bouton « Commencer sans les anciennes données » ; aucune promesse sur l'effacement dans « reprise réussie » (ADR-010 point 8).

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Thème des maquettes | (a) clair seul ; (b) clair et sombre | (a) | CHARTE § 8 : clair seul en v1 (même choix qu'au 096). Corrige le critère « en clair et en sombre » de la fiche | à relire |
| Revue à 320 dp et grande taille de texte | (a) deux bascules dans le cadre de revue ; (b) écrans en double | (a) « 320 dp » (cadre de 340 px, bordure comprise) et « Texte agrandi (130 %) » ; cadre par défaut à 390 px | Pas de doublon d'écrans ; vaut pour toutes les maquettes | à relire |
| Rendu du texte agrandi | (a) `zoom: 1.3` sur le contenu ; (b) réécrire toutes les tailles en unités relatives | (a) | Approximation pessimiste (le zoom agrandit aussi marges et boutons) ; (b) toucherait tout le script | à relire |
| Code | (a) dans `maquettes.mjs`, gabarit commun ; (b) fichier à part | (a) `ecranReprise`, `comptesReprise`, `corrections` ; écrans ajoutés à `JALON_6` (avec `tout-effacer`) | Un seul générateur. `maquettes.mjs` passe de 832 à 896 lignes : précédent accepté (fichier hors Biome, au-dessus de 300 lignes depuis le lot 1) | à relire |
| Identifiants des écrans | — | `reprise-en-cours`, `reprise-reussie`, `reprise-impossible`, `restauration-ancienne`, `reprendre-anciennes` ; `illisible` inchangé | Un écran par état ; l'écran EX-22 existant garde ses variantes | à relire |
| État 1, reprise en cours | avec ou sans bouton, barre | Titre « Reprise des anciennes données », texte rassurant (liste avec « contacts d'urgence »), « Reprise des anciennes données en cours… », ni bouton ni barre ; retour du système sans effet ; aussi pendant « Réessayer » | NF-08 : attente courte ; une barre promettrait une durée non mesurée (112). « Reprise » n'est jamais employé seul | changée après contradiction (2026-12-04) |
| Ancienne base vide | message ; rien | Aucun message : Bienvenue comme une installation neuve | Rien à annoncer | à relire |
| État 2, reprise réussie | — | Affiché une fois ; carte « Données de l'ancienne version », « 65 membres · 3 groupes · 112 séances », « Corrections faites : 2 dates invalides vidées, 1 fin d'inscription ramenée à son début. » (seules les sortes qui ont eu lieu, chacune avec son nombre ; absente sans correction), « Le lieu et le nom de chaque séance n'ont pas été repris. » ; carte « Pensez à sauvegarder » ; « Faire une sauvegarde » (principal, vers Sauvegarde) et « Continuer » (vers l'accueil) | EX-44 : comptes sans nom ; rappel sans promesse d'effacement (porteur). Comptes d'EX-20 et corrections par sorte, sans « mineures » | changée après contradiction (2026-12-04) |
| Mention du lieu et du nom de séance non repris (Q2 a) dans l'état 2 | (a) rien ; (b) « Le lieu et le nom de chaque séance n'ont pas été repris. » | (b), dans `reprise-reussie`, `restauration-ancienne` et `reprendre-anciennes` | Réponse du porteur | décidée par le porteur le 2026-12-04 |
| État 3, reprise impossible | ordre, confirmation | Titre « Vos anciennes données n'ont pas pu être reprises » ; « Réessayer » principal, « Restaurer une sauvegarde », « Commencer sans les anciennes données » sans confirmation, avec la phrase d'aide « Vos anciennes données restent sur l'appareil. Vous pourrez réessayer de les reprendre depuis Paramètres. » (« Seul Tout effacer les efface. » retiré après contradiction le 2026-12-04) ; « Rien n'a été modifié ni effacé » ; variante « place manquante » ; même message pour toutes les autres causes | Ordre d'EX-22 ; rien n'est effacé, donc pas de confirmation | à relire |
| Bouton de la restauration depuis l'état 3 | (a) « Restaurer », en Encre ; (b) « Remplacer mes données », en Marge | (a), carte « Les données de ce fichier seront mises dans Ki&La. » puis « Vos anciennes données restent sur l'appareil. » | Ki&La n'a encore aucune donnée à remplacer et rien n'est effacé : Marge est réservée à la destruction | à relire |
| État 4, sauvegarde de l'ancienne version | — | Titre « Sauvegarde de l'ancienne version », sans date ; mêmes comptes que Restauration (membres, groupes, séances) ; « Dernière séance : 15/10/2026 », lue dans les données converties (changé après contradiction le 2026-12-04) ; « Corrections qui seront faites : … » par sorte ; phrase du lieu et du nom de séance (porteur) ; « Remplacer mes données » ; refus propre « Cette sauvegarde de l'ancienne version ne peut pas être reprise », les autres refus gardent ceux de Restauration | Même écran qu'EX-20 ; le fichier n'a pas de date fiable | à relire |
| État 5, Tout effacer | — | Phrase « Vos anciennes données, laissées par l'ancienne version de l'appli, seront aussi effacées ; une sauvegarde de Ki&La ne les contient pas. », placée après « Sans sauvegarde… », seulement si de tels fichiers existent, sans nom de fichier | EX-23 précisée ; ABS-04 et EX-22 (aucun nom technique) | changée après contradiction (2026-12-04) |
| Ligne de Paramètres | place, sous-titre | Section Données, sous « Sauvegarde et restauration » ; sous-titre « Données de l'ancienne version, gardées sur l'appareil » | Proche de la restauration, qui fait la même chose | à relire |
| Écran « Reprendre ? » | — | Vérification sur place (« Vérification des anciennes données… »), carte « Données de l'ancienne version » (membres, groupes, séances ; corrections par sorte ; phrase du lieu et du nom de séance), puis « Faites d'abord une sauvegarde pour garder les appels faits depuis. » (changé après contradiction le 2026-12-04), « Toutes les données actuelles de l'appareil seront remplacées par celles de l'ancienne version. », « L'appel en cours sera aussi remplacé. » s'il y en a un ; « Annuler » / « Remplacer mes données » ; échec « Les anciennes données n'ont pas pu être reprises » et « Rien n'a été modifié. » à la place de la carte ; réussite : écran « Vos données ont été reprises » | Réponse du porteur ; Ki&La n'est jamais vide à ce moment (Bienvenue a créé une saison) | à relire (comptes et phrase de sauvegarde changés après contradiction, 2026-12-04) |
| Q1 : ancienne base mise de côté après une reprise réussie depuis « Reprendre les anciennes données » | (a) copie de secours, règle d'ADR-010 point 8 ; (b) effacée tout de suite ; (c) gardée jusqu'à Tout effacer | (a) ; la ligne disparaît de Paramètres | Réponse du porteur | décidée par le porteur le 2026-12-04 |

## Questions pour le porteur

- **Q1 — répondue le 2026-12-04 : (a)**, voir « Décisions ». Que devient l'ancienne base mise de côté après une reprise réussie depuis « Reprendre les anciennes données » ?** (ABS-05, données personnelles : cas réservé ; ne change pas les textes de la maquette, seulement la présence de la ligne dans Paramètres après la reprise.)
  - (a) **Recommandée** : elle devient la copie de secours et suit la règle d'ADR-010 point 8 (effacée à la première sauvegarde, suppression, correction d'un nom ou d'un téléphone, ou Tout effacer) ; la ligne disparaît de Paramètres. Même traitement qu'une reprise réussie au premier lancement.
  - (b) Elle est effacée tout de suite après la reprise vérifiée ; la ligne disparaît.
  - (c) Elle reste jusqu'à Tout effacer ; la ligne reste et permet de recommencer.

## À reporter

- CHANGELOG (Ajouté) : « Maquettes de la reprise des données de l'ancienne version (105b). »
- Architecture : aucune ligne (maquette seule, aucun module ajouté).
- Pour le 110 : ne jamais déduire que la reprise est faite de la seule présence de `kila.db` (après « Commencer sans les anciennes données » ou une restauration depuis l'écran « reprise impossible », `kila.db` existe alors que la reprise n'a pas eu lieu ; l'état se lit sur les fichiers de l'ancienne version, ADR-010 point 4).
- Pour les 110 et 111b : risque à connaître, un seul texte trop long dans l'ancienne base empêche toute reprise (rien n'est tronqué, ADR-010 point 6) ; il ne reste alors que « Restaurer une sauvegarde » ou « Commencer sans les anciennes données ».
- Pour les 110, 111b et 116 : les libellés de la maquette (écrans `reprise-en-cours`, `reprise-reussie`, `reprise-impossible`, `restauration-ancienne`, `reprendre-anciennes`, phrase de `tout-effacer`, ligne de `parametres`) sont repris mot pour mot.
- Pour l'intégration : la ligne de `docs/DECISIONS.md` de chaque décision ci-dessus (dont Q1, décidée par le porteur le 2026-12-04).
- Pour les 110 et 111b (Q1, porteur du 2026-12-04) : après une reprise réussie depuis « Reprendre les anciennes données », les anciennes données mises de côté deviennent la copie de secours (règle d'ADR-010 point 8) et la ligne disparaît de Paramètres.
- Pour les 110 et 116 : la ligne « Dernière séance » de la sauvegarde de l'ancienne version est lue dans les données converties.

## Actions du porteur hors du dépôt

- Ouvrir `design/maquettes/index.html` dans un navigateur, valider les cinq états.

## Résultats

- Cinq écrans ajoutés (`reprise-en-cours`, `reprise-reussie`, `reprise-impossible`, `restauration-ancienne`, `reprendre-anciennes`), `parametres` et `tout-effacer` modifiés, tous marqués « jalon 6 » ; deux bascules de revue (« 320 dp », « Texte agrandi (130 %) »). 72 écrans.
- Vérifié : `node scripts/maquettes.mjs` régénère `design/maquettes/index.html` à l'identique (deux passes comparées) ; script de contrôle hors dépôt (écrans présents, textes décidés, aucun bouton ni barre dans « reprise en cours », aucun mot « effac » dans « reprise réussie », aucun nom de membre, `.db`, `SQLite`, `MMKV`, `.jvpresence` à l'écran), vu en échec avant le changement puis vert ; captures à 390 px et à 320 dp avec texte agrandi (`reprise-impossible`, `reprise-reussie`, `reprendre-anciennes`) ; `./scripts/test.sh` vert ; aucune couleur nouvelle (contrastes inchangés).
- Non vérifié : rendu sur un vrai téléphone ; le zoom à 130 % n'est qu'une approximation de la taille de police d'Android ; pas de test automatique du générateur de maquettes dans le dépôt (le ticket se limite à trois fichiers).
- Corrections du 2026-12-04 (contradiction et réponses du porteur) : textes ci-dessus mis à jour ; script de contrôle étendu (aucun « reprise » seul dans un titre ou une ligne, « mineure » absent, comptes d'EX-20, phrase du lieu, « Dernière séance », phrase de Tout effacer placée après « Sans sauvegarde… »), vu en échec puis vert ; régénération identique ; capture de `restauration-ancienne` à 320 dp avec texte agrandi.
- Statut proposé : en attente du porteur (validation de la maquette dans la PR).

## Reports du lot J6-2 (intégration du 2026-12-04)

- Règle d'effacement de la copie de secours et de `jvp.preferences` (décision du porteur du 2026-12-04, ABS-05 entière, ADR-010 point 8) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Remplace « à la première sauvegarde » partout dans cette fiche. (texte de la maquette).
- Ligne « Reprendre les anciennes données » dans Paramètres, tant que `presence-illisible.db` existe : elle permet de réessayer la reprise des anciennes données depuis cette base (décision du porteur du 2026-12-04, EX-22). À ajouter à la maquette, validée par le porteur.
- Libellé du troisième bouton de l'écran de récupération : « Commencer sans les anciennes données » (EX-22).
