# 111h — Écrans « Reprise en cours » et « Reprise impossible »

Statut : en cours · Jalon : 6 · Zone sensible : **oui** (écran de récupération, EX-22 ; ancienne base, ABS-05) · Trivial : non

Dépend de : 111b · Lot : J6-6 · Fichiers touchés : `src/app/_layout.tsx`, `src/ui/LegacyUpgrade.tsx`, `src/config/libelles/reprise.ts`, `src/config/libelles/index.ts`, `src/hooks/useDatabase.ts`, `src/hooks/databaseState.ts`, `src/hooks/useDatabaseLegacy.test.tsx`, `src/hooks/useDatabaseChoices.test.tsx`, `src/appTests/legacyUpgrade.test.tsx`, cette fiche — 10 fichiers.

Exigences : EX-22, EX-44 ; ABS-04, ABS-05 ; SEC-11 ; ADR-010.

Créé le 2026-12-04 (découpage du 111b en 111b, données, et 111h, écrans, décidé par le porteur le 2026-12-04). Débloque la piste interne avec le 111b.

## But

Ce que l'utilisateur voit de la reprise au démarrage (maquettes « Reprise : en cours » et « Reprise : impossible » du 105b, mot pour mot), branché dans le layout racine.

## Critères d'acceptation

- « Reprise en cours » seulement si une ancienne base existe (test de présence avant `upgrading`), sinon la vue neutre ; aussi pendant « Réessayer ». Aucun bouton, retour Android sans effet, `kila.db` jamais ouverte avant la fin.
- « Reprise impossible » : un même message pour toute cause, sauf `space` (sa carte) ; « Réessayer » (`retryUpgrade`), masqué pour `too_large` avec la 2e phrase du porteur ; « Commencer sans les anciennes données » ; pas encore « Restaurer » (111c).
- « Commencer sans » : mise de côté du 111b sous le verrou commun, puis `kila.db` ouverte telle quelle (jamais effacée) ou une base neuve.
- Base abîmée juste après la reprise : `presence-secours.db` renommée en `presence-illisible.db` avant « Repartir de zéro », sans écrasement.
- Aucun code ni nom de fichier à l'écran ; rien d'autre n'est ouvert pendant ces écrans.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Mêmes décisions que le 111b (fiche `111b-effacer-recuperation-reprise.md`, « Périmètre après découpage »).

## Décisions

| date | ticket | question | options | choix | raison | état |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111h | Textes de « Reprise impossible » qui annoncent le 111c et le 111d (« restaurer une sauvegarde », « depuis Paramètres ») | (a) mot pour mot ; (b) adaptés en attendant | (a) | La maquette fait foi ; les 111c et 111d sont du même jalon | à relire (acceptée par le porteur le 2026-12-04) |
| 2026-12-04 | 111h | Style de « Commencer sans » quand il est seul (`too_large`) | (a) secondaire, comme la maquette ; (b) principal | (a) | Aucun écart de maquette ; « Restaurer » s'y ajoutera au 111c | à relire (acceptée par le porteur le 2026-12-04) |
| 2026-12-04 | 111h | Issues de la reprise qui mettent la copie de secours de côté avant « Repartir de zéro » | (a) `done`, `empty` et `resumed`, sans écraser une `presence-illisible.db` existante ; (b) `done` seul | (a) | Dans les trois cas l'ancienne base vient d'être effacée et seule reste la copie de secours | à relire (acceptée par le porteur le 2026-12-04) |
| 2026-12-04 | 111h | « Commencer sans » quand la mise de côté échoue | (a) `kila.db` ouverte seulement une fois le témoin disparu : échec avant lui, l'écran reste et les boutons reviennent, sans texte nouveau ; échec au renommage seulement, `kila.db` s'ouvre (cas `kept`, sûr) ; (b) toujours ouvrir | (a) | ADR-010 point 4 (revue de sécurité) | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111h | Copie de secours impossible à mettre de côté avant « Repartir de zéro » | (a) rien n'est effacé, message existant « L'effacement n'a pas abouti. Réessayez. » ; (b) effacer quand même | (a) | La copie de secours est alors la seule trace des anciennes données | à relire |
| 2026-12-04 | 111h | Retour Android | (a) sans effet pendant « Reprise en cours » et pendant « Commencer sans » ; sur « Reprise impossible » au repos, celui du système ; (b) toujours bloqué | (a) | Rien d'autre ne peut s'ouvrir (pas de pile) ; même règle que l'écran de récupération (014f) | à relire |
| 2026-12-04 | 111h | Test de présence qui échoue | (a) vue neutre, la reprise a lieu quand même ; (b) « Reprise en cours » | (a) | L'écran ne s'affiche qu'avec une ancienne base constatée ; un échec de la reprise mène toujours à « Reprise impossible » | à relire |
| 2026-12-04 | 111h | Issue de la reprise après « Commencer sans » | (a) `ready` sans issue (aucun message) ; (b) `kept` | (a) | Rien n'a été repris ; le message et `kept` sont au 111d | à relire |
| 2026-12-04 | 111h | Taille de `useDatabase.ts` (plus de 300 lignes avec les nouvelles actions) | (a) types de l'état dans `src/hooks/databaseState.ts`, réexportés ; (b) actions dans un fichier voisin avec un accès à l'état | (a) | Simple déplacement de types, sans changer le comportement | à relire |
| 2026-12-04 | 111h | Style de la ligne « en cours… », de « Rien n'a été modifié ni effacé. » (place manquante) et de l'aide | (a) Texte secondaire, 14 ; (b) Texte secondaire, 15 | (a) | Classes `l-sous` et `aide` de la maquette et charte (14) | changée après contradiction (15 au départ) |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Ajouté) : « Écrans de la reprise des anciennes données au démarrage : reprise en cours, reprise impossible avec Réessayer et Commencer sans les anciennes données (111h). »
- `docs/ARCHITECTURE.md` : « Layout racine : `upgrading` et `upgradeFailed` affichent `src/ui/LegacyUpgrade.tsx` ; `useDatabase.startWithoutLegacy` ; types de l'état dans `src/hooks/databaseState.ts` (111h). »
- `docs/tickets/README.md` : ajouter le 111h (lot J6-6, dépend du 111b).

## Résultats

- 2026-12-04 : tests `legacyUpgrade.test.tsx` (8, layout), `useDatabaseChoices.test.tsx` (15), `useDatabaseLegacy.test.tsx` mis à jour (présence constatée, `pending`, test du layout déplacé). `./scripts/test.sh` vert. Un échec isolé d'un test non identifié au premier `git push` (hook pre-push), non reproduit sur trois passes complètes ensuite.
- Émulateur seul (`emulator-5554`, `ro.kernel.qemu` = 1), sans ancienne base : APK de version construit depuis `2d6b240` (`expo prebuild` puis `assembleRelease`), SHA-256 `31519651eab4ee63d1a3cc61bb507ee791ac34695208c268b024dc84355d6ca4`, audit « conforme (SEC-02) » ; `adb install -r` (données fictives gardées). Démarrage normal : vue neutre puis accueil, seul code au journal `DB_READY` version 3, aucun `LEGACY_*`. `android/` effacé ensuite.
- 2026-12-04, corrections de la revue de sécurité et du contradicteur : « Commencer sans » n'ouvre `kila.db` qu'une fois le témoin disparu (issue `failedBeforeMarker` du 111b), deux tests ; retour Android bloqué et bouton « Commencer sans » désactivé pendant l'action, testés ; `fontSize: 14`. Mutations tuées : `useBlockBack(false)`, `disabled` retiré de « Commencer sans », garde `failedBeforeMarker` neutralisée. 111b fusionné (avec le 111). L'essai sur l'émulateur n'a pas été refait.
- **Non vérifié** : les écrans « Reprise en cours » et « Reprise impossible » sur l'appareil, « Commencer sans » et le renommage réels (aucune `presence.db` sur l'émulateur, APK non débogable : au 113) ; grande taille de texte et 320 dp ; TalkBack ; iOS.
