# 105b — Maquettes et libellés de la reprise de `presence`

Statut : à faire · Jalon : 6 · Zone sensible : non (document validé : maquette relue et validée par le porteur avant les 111b et 116) · Trivial : non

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

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Maquettes de la reprise des données de l'ancienne version (105b). »

## Actions du porteur hors du dépôt

- Ouvrir `design/maquettes/index.html` dans un navigateur, valider les cinq états.

## Résultats

## Reports du lot J6-2 (intégration du 2026-12-04)

- Règle d'effacement de la copie de secours et de `jvp.preferences` (décision du porteur du 2026-12-04, ABS-05 entière, ADR-010 point 8) : au premier de ces événements : première sauvegarde ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer. Remplace « à la première sauvegarde » partout dans cette fiche. (texte de la maquette).
- Ligne « Reprendre les anciennes données » dans Paramètres, tant que `presence-illisible.db` existe : elle permet de réessayer la reprise des anciennes données depuis cette base (décision du porteur du 2026-12-04, EX-22). À ajouter à la maquette, validée par le porteur.
- Libellé du troisième bouton de l'écran de récupération : « Commencer sans les anciennes données » (EX-22).
