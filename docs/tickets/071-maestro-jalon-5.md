# 071 — Campagne Maestro du jalon 5

Statut : à faire · Jalon : 5 · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : tous les tickets du jalon 5 (065, 066a, 066b, 066c, 067 à 070, et les tickets des défauts du prétest sur l'A55 placés au jalon 5) · Fichiers touchés : `.maestro/statistiques.yaml` (podium de Poussins), `.maestro/stage-plusieurs-groupes.yaml`, `.maestro/seance-annulee.yaml` et `.maestro/seance-preparee.yaml` (noms des séances après le 066, textes après le 065, si leurs assertions changent), cette fiche — 2 à 5 fichiers

Découpé le 2026-12-02 (séance de découpage du jalon 5). Lot prévu : J5-3, le dernier du jalon, après la fusion du 066c.

## Contexte

Parcours de bout en bout de fin de jalon (`docs/CONVENTIONS.md` §5.2), sur l'émulateur puis l'APK de la CI de la PR du jalon, comme les 016, 030, 042 et 061. Critère de sortie (`docs/PLAN.md` §2) : « podium conforme à la maquette ». Le jeu fictif des statistiques (`statsSeed`, sauvegarde `kila-e2e-statistiques.db`) suffit : son groupe Poussins a deux membres ex æquo à 100 %.

## À lire

- Tickets 030, 042 et 061 (émulateur seul, sauvegardes fictives générées au lancement et jamais versionnées, `--appareil-reel`, fenêtres des tags `statistiques` et `calendrier`) ; `scripts/e2e.sh`, `.maestro/`
- Fiches 065, 066a à 066c, 067 à 070 ; `src/__fixtures__/statsSeed.ts` (tableau des statuts de Poussins)

## Ce qui change

- `statistiques.yaml` : après « Poussins, 88 % », la section « Podium » : rang 1 « Léa M. · Zoé B. » à 100 %, rang 2 « Hugo M. » à 64 % ; 3e marche vide (Q8). Jules Lefebvre, archivé (92 %), n'est pas sur le podium (Q1) ; Emma Durand, que des excusés, n'est pas classée. « Ex æquo au même rang. » visible (Q10). Annonces du lecteur d'écran vérifiées par leur texte.
- Parcours du jalon 4 retouchés là où le 065 ou le 066 change un texte qu'ils attendent. Après le 066 (Q17 du jalon 4 : nom du créneau d'abord), le stage du jeu du calendrier, nommé « Stage », ne s'appelle plus « Benjamins et Poussins » : `seance-annulee.yaml` l. 74 à 102 (historique, « Annuler », « Annulée ») ; `stage-plusieurs-groupes.yaml` l. 90 et 100 (liste des créneaux, pastille de la frise) selon le rendu retenu au 066. Le 066a (historique, frise) ou le 066b (appels manquants) peuvent aussi retoucher ces parcours eux-mêmes : à voir à leur séance de lancement.
- Les parcours des jalons 1 à 4 restent verts (13 parcours).

## Critères d'acceptation

- [ ] Podium vérifié sur l'émulateur, puis sur l'APK de la CI de la PR du jalon (SHA-256 identique au journal de la CI, audit SEC-02).
- [ ] Les 13 parcours des jalons 1 à 4 restent verts.
- [ ] Pas de sauvegarde ni de jeu nouveau si `statsSeed` suffit ; sinon `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).

## Tests attendus

- La campagne elle-même : `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh`.
- **À la main sur l'A55** (prétest du porteur, non automatisable) : podium conforme à la maquette ; grande taille de texte ; TalkBack (ordre 1, 2, 3, noms complets) ; tablette (NF-05).

## Hors périmètre

- Parcours iOS (jalon 7).
- Contrôles de mise en page (hauteurs, centrage) : ni Jest ni Maestro ne les mesurent ; prétest.

## Questions prévues

- Aucune réservée : mêmes réponses du porteur que les 016, 030, 042 et 061 (émulateur, sauvegarde fictive générée, A55 « non vérifié » s'il n'est pas disponible).
- Séance de découpage du jalon 5 (2026-12-02) : classement attendu fixé par les réponses du porteur au 069 et au 070 (Q1, Q2, Q8, Q10).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Où vérifier le podium | Parcours à part ; `statistiques.yaml` | `statistiques.yaml` (même jeu `statsSeed`, même fenêtre du tag) | Pas de jeu ni de fichier de plus | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (parcours de test).
- Architecture : rien.
