# 077 — Campagne Maestro du jalon 5b

Statut : à faire · Jalon : 5b · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : tous les tickets du jalon 5b, 079 à 090 (séance de lancement du 2026-12-03) · Fichiers touchés : les parcours de `.maestro/` dont un ticket du jalon change un texte ou un écran attendu (après le 086 et le 090, qui reprennent déjà `appel-20-membres`, `alerte-traitee`, `brouillon-fermeture-forcee` et `stage-plusieurs-groupes`), cette fiche.

Créé le 2026-12-03 (décision du porteur : jalon 5b de corrections inséré avant la publication Android, avec seulement ce ticket de fin de jalon pour commencer). Lot prévu : le dernier du jalon 5b.

## Contexte

Parcours de bout en bout de fin de jalon (`docs/CONVENTIONS.md` §5.2), comme les 016, 030, 042, 061 et 071. La campagne est jouée sur l'émulateur, puis sur l'APK de la CI de la PR du jalon 5b vers `main`.

## À lire

- Fiches 061 et 071. On y trouve :
  - l'émulateur seul ;
  - les sauvegardes fictives, générées au lancement et jamais versionnées ;
  - `--appareil-reel`, qui n'est jamais utilisé ici ;
  - les fenêtres de date des tags `statistiques` et `calendrier`.
- `scripts/e2e.sh` et `.maestro/`.
- Les fiches des tickets du jalon 5b, quand ils seront créés.

## Ce qui change

- Les parcours touchés par les corrections du jalon sont retouchés : un texte, un écran ou un ordre attendu qui change.
- Un parcours est ajouté seulement si une correction crée un chemin que la campagne ne couvre pas, et que ce chemin peut être automatisé.
- Les 13 parcours des jalons 1 à 5 restent verts.
- Repris à l'intégration du lot J5b-3 (décision automatique) : commentaires et noms de tests qui parlent encore de la carte ou de la pastille « Maintenant » : `src/app/seances/annuler.tsx` (l. 3, 83), `src/appTests/homeNarrow.test.tsx` (l. 5 ; tests l. 86 à 106), `src/appTests/history.test.tsx` (l. 145), `src/data/stripRepo.ts` (l. 2), `.maestro/seance-annulee.yaml` (l. 3, 22, 129), `.maestro/seance-preparee.yaml` (l. 90), `.maestro/stage-plusieurs-groupes.yaml` (l. 93) ; `docs/ARCHITECTURE.md` (frise, l. 129) est corrigé à l'intégration.

## Critères d'acceptation

- [ ] La campagne complète est verte sur l'émulateur seul (`ANDROID_SERIAL=emulator-5554`), réglé à sa taille de référence 411x914, avec une densité de 160 et un `font_scale` de 1.0.
- [ ] Elle est rejouée sur l'APK de la CI de la PR du jalon. Le SHA-256 doit être identique à celui du journal de la CI, et l'audit SEC-02 conforme.
- [ ] Aucune sauvegarde ni aucun jeu de données nouveau, sauf si `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).

## Tests attendus

- La campagne elle-même : `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh`.
- Le prétest du porteur sur l'A55, à la main : ce qu'aucun parcours ne mesure.

## Hors périmètre

- Les parcours iOS, prévus au jalon 7.
- Les contrôles de mise en page (hauteurs, centrage), laissés au prétest.
- Jamais de campagne sur le téléphone réel.

## Questions prévues

- Aucune réservée. Les réponses du porteur restent celles des 061 et 071 : émulateur seul, sauvegarde fictive générée, A55 noté « non vérifié » s'il n'est pas disponible.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien, aucun changement visible.

## Résultats
