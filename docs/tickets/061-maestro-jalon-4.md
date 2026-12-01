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
| Où vit le jeu du calendrier ? | `e2eBackup.ts` ; fichier à part `e2eCalendarBackup.ts` | `e2eBackup.ts` (281 lignes), écrit par `writeE2eBackups` sous `kila-e2e-calendrier.db` | Tient sous 300 lignes ; `sauvegarde-fictive.mjs` inchangé ; un fichier de moins | à relire |
| Contenu du jeu | — | Groupes « Poussins » (3) et « Benjamins » (2) ; stage « Stage » des deux groupes à J-1, J+2, J+3, 10:00, 1 h 30, Gymnase ; créneau de Poussins du jour 00:00 pour 1439 min ; créneau de Benjamins du jour 23:59 pour 1 min ; séance du jour de 00:00 préparée la veille (heure simulée J-1 12:00), Sam Fictif excusé | Plan de la pré-analyse ; la restauration accepte la séance préparée (Jest) | à relire |
| Reprise d'une préparation « le jour venu » | Jest seul (texte de la fiche) ; aussi par Maestro | Aussi par Maestro : fin de `seance-preparee.yaml`, « Faire l’appel » sur la séance préparée du jeu → Sam Fictif Excusé | Le jeu le permet sans changer l'heure de l'émulateur ; le test Jest existant reste | à relire |
| Fenêtre du tag `calendrier` | — | Jeu non écrit du 25/08 au 01/09 (`isCalendarDay`) ; `e2e.sh` exclut le tag avec un avertissement dans ce cas et après 22:30 (heure de l'appareil) | J-1 et J+3 dans la saison du jour ; la campagne (25 min) doit finir avant minuit | à relire |
| Dates du stage saisi à l'écran | 27-29/12 fixes ; relatives | J-1, J+1, J+2 de l'appareil, passées par `e2e.sh` (`-e DATE_J_1…`) ; liste vérifiée par expression régulière | Aucune date figée qui périme ; J-1 donne l'appel manquant | à relire |
| Appel manquant du stage dans `stage-plusieurs-groupes` | Section « Appels manquants » de l'accueil (`id: missing-call`) ; Historique | Historique (« Appel manquant · Benjamins samedi et Poussins mercredi ») ; l'accueil est vérifié par la carte « Maintenant » et la pastille de J-1 | Sans séance du jour, EX-09 propose la séance passée la plus proche dans la carte « Maintenant », et elle ne figure pas dans les appels manquants : comportement prévu, pas un défaut | à relire |
| Parcours de l'annulation d'une séance à venir (062, 062b) | Parcours à part ; dans les parcours existants | Depuis la préparation dans `seance-preparee.yaml` ; appui long sur la pastille J+3 dans `seance-annulee.yaml` | Pas de fichier de plus ; chaque chemin vérifie aussi l'état « Annulée » de la pastille | à relire |
| Défilement de la frise | Sous-parcours ; glissements en ligne | Glissement vers la gauche depuis la pastille de 23:59, en ligne (`repeat`, 3 fois au plus) | Un sous-parcours ferait 11 fichiers ; la pastille de J+2 est souvent coupée (visibilité 100 %) | à relire |
| `hideKeyboard` dans le formulaire du créneau | — | Seulement juste après une saisie (clavier ouvert) ; clavier déjà fermé, il fait un retour qui quitte le formulaire. Lieu et Nom touchés par `index: 1` (l'étiquette, index 0, ne prend pas le focus) | Constaté sur l'émulateur | à relire |
| `sauvegardes-jalon-2.test.ts` modifié | — | Attend aussi `kila-e2e-calendrier.db` dans la liste de `writeE2eBackups` | Conséquence directe du jeu ajouté | à relire |
| Retouches des parcours anciens (risque de la carte vide de la frise) | Retouches ; 061b | Aucune : les 10 parcours des jalons 1 à 3 passent tels quels ; pas de 061b | Campagne verte sans changement | à relire |

## Questions pour le porteur

Aucune.

## Résultats de la campagne (émulateur, 2026-12-01)

APK de version construit depuis 2c5b2ae (sha256 6a7c9a57…23e9c3), copié dans le worktree ; `ANDROID_SERIAL=emulator-5554 ./scripts/e2e.sh`, Medium_Phone_API_36.1, jour de l'appareil 2026-12-01, de 12:39 à 13:04. **13/13 verts en 24 min 29 s** :

| Parcours | Résultat | Durée |
| --- | --- | --- |
| appel-20-membres | vert | 5 min 52 s |
| brouillon-fermeture-forcee | vert | 5 min 58 s |
| sauvegarde-restauration | vert | 1 min 12 s |
| alerte-traitee | vert | 52 s |
| statistiques | vert | 58 s |
| relance-reglage | vert | 43 s |
| volume-nf08 | vert | 36 s |
| import-csv | vert | 2 min |
| export-csv | vert | 50 s |
| rapport-pdf | vert | 50 s |
| stage-plusieurs-groupes | vert | 1 min 54 s |
| seance-preparee | vert | 1 min 16 s |
| seance-annulee | vert | 1 min 27 s |

- Appel de 20 membres : 28,2 s (temps de Maestro compris).
- NF-08, indicatif : accueil après un lancement à froid 1,37 s ; onglet Stats 2,45 s.
- Une première campagne (11:59) s'est arrêtée après 3 parcours verts : l'émulateur s'est fermé (« device offline »), puis une seconde fois pendant la mise au point ; relancé (`-gpu swiftshader_indirect`), sans lien avec l'appli.
- Non vérifié : l'APK de la CI de la PR du jalon (à rejouer à l'intégration).

### Preuve A55 (RZCX8052Y7L, lecture seule)

- Avant (11:58) : `firstInstallTime=2026-11-27 20:27:01`, `lastUpdateTime=2026-12-01 11:50:01`.
- Après (13:05) : l'A55 n'est plus branché (`adb: device 'RZCX8052Y7L' not found`, absent depuis environ 12:11) : relevé impossible. Aucune commande n'a visé ce numéro hormis les deux lectures ci-dessus ; tout est passé par `ANDROID_SERIAL=emulator-5554` ou `adb -s emulator-5554`.

## À reporter

- CHANGELOG : Tests : campagne Maestro du jalon 4 (stage à deux groupes, séance préparée, séance annulée puis rétablie) — ticket 061.
- Architecture : rien.
