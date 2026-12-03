# 077 — Campagne Maestro du jalon 5b

Statut : fait (PR #238 ; rejeu sur l’APK de la CI : 13/13, SHA-256 identique) · Jalon : 5b · Zone sensible : non (parcours de test, aucun code de l'appli) · Trivial : non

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

- [x] La campagne complète est verte sur l'émulateur seul (`ANDROID_SERIAL=emulator-5554`), réglé à sa taille de référence 411x914, avec une densité de 160 et un `font_scale` de 1.0.
- [x] Elle est rejouée sur l'APK de la CI de la PR du jalon. Le SHA-256 doit être identique à celui du journal de la CI, et l'audit SEC-02 conforme.
- [x] Aucune sauvegarde ni aucun jeu de données nouveau, sauf si `scripts/e2e/sauvegarde-fictive.test.ts` l'accepte (SEC-10).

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
| Terme qui remplace « carte / pastille Maintenant » dans les commentaires et noms de tests | (a) « carte de la séance » (terme déjà employé par `DuoRow.tsx`, `RollCallEntry.tsx`, `welcome.test.tsx`, `rollCall.test.tsx`) ; (b) « carte du moment » | (a) ; « séance de la carte de l'accueil » dans le test de l'Historique ; « est sur la carte » dans `seance-preparee` | Un mot par notion : le terme existe déjà dans le code ; « Maintenant » ne titre plus que la carte sans séance (081, 081b) | à relire |
| Fichiers « Maintenant » hors de la liste de la fiche | (a) les laisser et les reporter ; (b) les corriger ici | (a) : seuls les 7 fichiers listés sont corrigés | Liste fermée de la fiche, limite de 10 fichiers ; les autres sont dans « À reporter » | à relire |

## Questions pour le porteur

Aucune : aucun défaut de l'appli trouvé par la campagne.

## À reporter

- CHANGELOG : rien, aucun changement visible.
- Architecture : rien (la frise, l. 129 de `docs/ARCHITECTURE.md`, est corrigée à l'intégration, comme prévu).
- Commentaires et noms de tests qui parlent encore de la carte ou de la pastille « Maintenant », hors de la liste de la fiche (texte seul, à prendre dans un prochain ticket) : `src/hooks/useMissingRollCalls.ts` (l. 31, 48), `src/hooks/useHistory.ts` (l. 49), `src/ui/TabBar.tsx` (l. 52), `src/ui/SessionStrip.tsx` (l. 28 : « bordure de « Maintenant » (maquette) », nom de la maquette, peut-être à garder), `src/domain/sessionNames.ts` (l. 37), `src/domain/strip.ts` (l. 4), `src/appTests/rollCallMultiGroup.test.tsx` (test l. 271), `src/appTests/rollCallSections.test.tsx` (l. 1 ; tests l. 182, 257).

## Résultats

### Campagne sur l'émulateur (2026-12-03)

APK de version construit en local depuis `8efbac7` (`groupe/jalon-5b-corrections`, `expo prebuild` puis `assembleRelease`, comme la CI), avec les seules retouches de commentaires et de noms de tests de ce ticket (aucun code exécuté changé) ; SHA-256 `f4ccb9cca96bcf38e6658a4b216f578b4495ecb487d737dceb7aa6857a12e954` ; audit SEC-02 conforme (`scripts/audit-apk.js` : RECEIVE_BOOT_COMPLETED, POST_NOTIFICATIONS et la permission interne du paquet, pas d'INTERNET). Installé par `adb install -r`, sans désinstallation : parcours joués par une copie de `scripts/e2e.sh` sans sa désinstallation (mêmes sauvegardes et CSV fictifs générés au lancement, mêmes dates `-e`). Émulateur seul (`emulator-5554`, API 36), 411x914, densité 160, `font_scale` 1.0, vérifiés avant et après ; jour de l'appareil 2026-12-03, dans les fenêtres des tags `statistiques` et `calendrier`, campagne finie avant 22:30.

- `appel-20-membres` seul d'abord (15:31, charge moyenne 4,64 sur 1 min au départ) : vert, appel de 20 membres en **22,4 s**.
- **Campagne complète, de 15:36:58 à 15:59:51 : 13/13 verts en 22 min 48 s**, sans relance ni retouche d'un parcours.

| Parcours | Résultat | Durée |
| --- | --- | --- |
| appel-20-membres | vert | 5 min 47 s |
| brouillon-fermeture-forcee | vert | 5 min 53 s |
| sauvegarde-restauration | vert | 1 min 2 s |
| alerte-traitee | vert | 56 s |
| statistiques | vert | 49 s |
| relance-reglage | vert | 42 s |
| volume-nf08 | vert | 30 s |
| import-csv | vert | 1 min 34 s |
| export-csv | vert | 40 s |
| rapport-pdf | vert | 40 s |
| stage-plusieurs-groupes | vert | 1 min 43 s |
| seance-preparee | vert | 1 min 9 s |
| seance-annulee | vert | 1 min 22 s |

- NF-01 (garde-fou de l'émulateur, temps de Maestro compris) : 24,7 s dans la campagne, charge moyenne 4,81 au départ (4,45 à la fin) ; 22,4 s seul, charge 4,64. La machine n'était pas tout à fait au repos : l'émulateur et un navigateur tournaient, et une suite de tests d'un autre projet a tourné juste avant (charge à 19,8 à 15:28) ; la campagne a attendu une charge sous 5.
- NF-08, indicatif : accueil après un lancement à froid 1,69 s ; onglet Stats 2,59 s.
- Aucun parcours ne demandait de retouche pour un texte ou un écran du jalon 5b : le 086 et le 090 avaient déjà repris `appel-20-membres`, `alerte-traitee`, `brouillon-fermeture-forcee` et `stage-plusieurs-groupes`. Retouches de ce ticket : commentaires seuls, dans `seance-annulee`, `seance-preparee` et `stage-plusieurs-groupes` (« carte « Maintenant » »), aucune assertion touchée.
- `./scripts/test.sh` : vert (245 suites, 4780 tests).
- Rejeu sur l'APK de la CI de la PR du jalon 5b vers `main` : fait, voir plus bas.
- **Non vérifié** : l'A55 (prétest du porteur) ; l'émulateur à 320 dp ; les mises en page (hauteurs, centrage), hors périmètre.

### Rejeu sur l'APK de la CI (2026-12-03)

APK de la CI de la PR #242 (`groupe/jalon-5b-corrections` vers `main`, `b6f1d7d`, CI toute verte) : artefact `kila-apk-test` du travail « Android (APK de version, clé de test) et audit », run 47136381836, téléchargé par `gh run download`.

- SHA-256 de l'APK téléchargé : `922f5ba30eb08122697ed4081c2e895366a6ac6113f366715a83ed824805cb8b`, **identique** à celui de l'étape « Empreinte SHA-256 » du journal de la CI.
- Audit SEC-02 du binaire (`node scripts/audit-apk.js`) : **conforme**. Permissions (`aapt2 dump permissions`) : RECEIVE_BOOT_COMPLETED, POST_NOTIFICATIONS et la permission interne du paquet (`com.jitavision.kila.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`) ; pas d'INTERNET.
- Installé par `adb install -r` sur l'APK local de la première campagne, sans refus de signature et sans désinstallation (`firstInstallTime` inchangé). Parcours joués par la même copie de `scripts/e2e.sh` sans sa désinstallation (sauvegardes et CSV fictifs générés au lancement, mêmes dates `-e`). Émulateur seul (`emulator-5554`, API 36), 411x914, densité 160, `font_scale` 1.0, vérifiés avant et après ; jour de l'appareil 2026-12-03.
- **Campagne complète, de 16:46:23 à 17:09:22 : 13/13 verts en 22 min 53 s**, sans relance ni retouche d'un parcours.

| Parcours | Résultat | Durée |
| --- | --- | --- |
| appel-20-membres | vert | 5 min 51 s |
| brouillon-fermeture-forcee | vert | 5 min 51 s |
| sauvegarde-restauration | vert | 1 min 2 s |
| alerte-traitee | vert | 56 s |
| statistiques | vert | 47 s |
| relance-reglage | vert | 39 s |
| volume-nf08 | vert | 30 s |
| import-csv | vert | 1 min 43 s |
| export-csv | vert | 42 s |
| rapport-pdf | vert | 42 s |
| stage-plusieurs-groupes | vert | 1 min 43 s |
| seance-preparee | vert | 1 min 6 s |
| seance-annulee | vert | 1 min 21 s |

- NF-01 (garde-fou de l'émulateur, temps de Maestro compris) : appel de 20 membres en **22,7 s** (chronomètre de 16:51:55 à 16:52:17). Charge moyenne au départ de `appel-20-membres` : 1,64 sur 1 min (1,62 sur 5 min) ; 4,73 à la fin de la campagne. Seul agent sur l'émulateur ; la suite Jest de ce rejeu a tourné de 16:46:30 environ à 16:47:20, pendant le début du parcours, mais finie plus de 4 min avant la fenêtre chronométrée.
- NF-08, indicatif : accueil après un lancement à froid 1,78 s ; onglet Stats 3,32 s (2,59 s à la première campagne).
- `./scripts/test.sh` : vert (245 suites, 4781 tests).
- **Non vérifié** : l'A55 (prétest du porteur) ; la charge pendant la fenêtre chronométrée elle-même (seule celle du départ du parcours est relevée).
