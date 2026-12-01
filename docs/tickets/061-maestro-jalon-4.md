# 061 — Campagne Maestro du jalon 4

Statut : à faire · Jalon : 4 · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

Dépend de : tous les tickets du jalon 4 (048 à 060, 062 et 062b) · Fichiers touchés : `.maestro/stage-plusieurs-groupes.yaml`, `.maestro/seance-preparee.yaml`, `.maestro/seance-annulee.yaml` (nouveaux), `scripts/e2e/sauvegarde-fictive.mjs` et `scripts/e2e/sauvegarde-fictive.test.ts` (jeu du jalon 4), `src/__fixtures__/e2eBackup.ts`, `scripts/e2e.sh` (si un fichier de plus est poussé) — 6 à 7 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-7.

## Contexte

Parcours de bout en bout de fin de jalon (`docs/CONVENTIONS.md` §5.2), sur l'émulateur puis l'APK de la CI, comme les 016, 030 et 042. Critère de sortie (`docs/PLAN.md` §2) : « stage sur 3 dates à 2 groupes ; séance préparée puis enregistrée ; séance annulée puis rétablie ».

## À lire

- Tickets 016, 030, 042 (émulateur seul, sauvegarde fictive générée au lancement et jamais versionnée, `--appareil-reel`) ; `scripts/e2e.sh`, `.maestro/`
- Fiches 050 à 060, 062 et 062b

## Ce qui change

- Sauvegarde fictive du jalon 4, générée au lancement (`sauvegarde-fictive.mjs`, `e2eBackup.ts`) : deux groupes, un stage à trois dates dont une passée, un créneau hebdomadaire ; dates calculées par rapport au jour du lancement (aucune date figée qui périme).
- `stage-plusieurs-groupes.yaml` : Créneaux → « Nouveau créneau » → « À des dates précises » → trois dates, deux groupes, lieu → liste (« 27, 28 et 29/12 · Poussins et Benjamins ») ; accueil : appel manquant du stage nommant les deux groupes → appel commun (deux sections) → enregistrer → Historique : une séance, deux groupes.
- `seance-preparee.yaml` : séance à venir depuis la frise → préparation (Attendu ↔ Excusé) → « Enregistrer la préparation » → frise « Préparée » ; la reprise le jour venu est vérifiée par Jest (heure simulée), l'heure de l'émulateur n'étant pas changée par le parcours.
- `seance-annulee.yaml` : carte « Maintenant » → « Annuler » → « La séance a été annulée » → séance suivante proposée → Historique : « Annulée » → « Rétablir la séance » → appel manquant revenu.
- Annuler une séance à venir (062, 062b ; décision du porteur du 2026-12-01, reportée à l'intégration du lot J4-10) : depuis la préparation (pastille « À venir » ou « Préparée » de la frise → « Annuler la séance » → « La séance a été annulée » → retour à l'accueil, pastille « Annulée ») ; par un appui long sur une pastille « À venir » ou « Préparée » de la frise → « Que s'est-il passé ? » → « Annulée ». Dans `seance-annulee.yaml` ou un parcours à part, au plan du ticket.
- Les parcours des jalons 1 à 3 restent verts.

## Critères d'acceptation

- [ ] Les trois parcours verts sur l'émulateur, puis sur l'APK de la CI de la PR du jalon.
- [ ] Les parcours des jalons 1 à 3 restent verts.
- [ ] `scripts/e2e/sauvegarde-fictive.test.ts` : jeu du jalon 4 accepté par la vérification de la sauvegarde (SEC-10).

## Tests attendus

- **À la main sur l'A55** (non automatisable, prétest du porteur) : relance d'un créneau ponctuel reçue à l'heure, sans nom de membre ; action « Annuler la séance » de TalkBack sur une pastille « À venir » ou « Préparée » (062b) ; **aucune relance pour une séance annulée** ; préparation la veille puis appel le jour venu ; frise sur la tablette (NF-05).

## Hors périmètre

- Parcours iOS (jalon 7).

## Questions prévues

- Aucune réservée : mêmes réponses du porteur que les 016, 030 et 042 (émulateur, sauvegarde fictive générée, A55 « non vérifié » s'il n'est pas disponible).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG : Tests : campagne Maestro du jalon 4 (stage à deux groupes, séance préparée, séance annulée puis rétablie) — ticket 061.
- Architecture : rien.
