# 111i — Tout effacer : écran et fichiers de l'ancienne version

Statut : fait (#284) · Jalon : 6 · Zone sensible : **oui** (Tout effacer, EX-23, ABS-05 ; fichiers de l'ancienne version) · Trivial : non

Dépend de : 111e · Lot : J6-6b · Fichiers touchés : `src/hooks/useErase.ts`, `src/hooks/useEraseAll.test.tsx`, `src/app/tout-effacer.tsx`, `src/config/libelles/effacement.ts`, `src/appTests/eraseAllEdges.test.tsx`, `src/appTests/eraseAll.test.tsx`, `jest.setup.js`, `scripts/maquettes.mjs` (et `design/maquettes/index.html`, qu'il produit), `docs/SECURITE.md`, cette fiche — 10 fichiers écrits à la main, 11 avec la maquette produite.

Exigences : EX-23, ABS-04, ABS-05, SEC-11 ; ADR-010.

Créé le 2026-12-04 (découpage du 111e en 111e, données, et 111i, écran, décidé par le porteur le 2026-12-04). Débloque la piste interne avec le 111e.

## But

Tout effacer efface les fichiers de l'ancienne version (effaceur du 111e) avant les données de Ki&La, et l'écran le dit par la phrase unique de la maquette quand de tels fichiers existent.

## Critères d'acceptation

- Sous `fileLock.acquire('erase')`, d'abord `eraseLegacyLocked` (file `exclusive` de la reprise), puis `eraseAll(db)`, les relances et le cache, comme avant.
- Échec des fichiers hérités (dossier des bases inconnu compris) : la base de Ki&La n'est pas touchée, l'écran dit « L'effacement n'a pas abouti. Réessayez. », le bouton reste utilisable.
- La phrase de la maquette, 3e paragraphe en texte normal (15, Texte), affichée si au moins un fichier hérité existe, ou si le test échoue ; testée au montage ; le bouton n'attend pas ce test. Aucun nom de fichier.
- `eraseNow` rend `'done' | 'failed' | 'legacyFailed'`.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6b)

- Mêmes décisions que le 111e (fiche `111e-tout-effacer-heritage.md`), plus celles de l'écran ci-dessus.

## Décisions

| date | ticket | question | options | choix | raison | état |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111i | Phrase, détection et issue de l'écran | — | Phrase de la maquette en 3e paragraphe, texte normal ; test au montage, phrase affichée s'il échoue ; bouton indépendant du test ; `eraseNow` rend `done`, `failed` ou `legacyFailed` | Plan validé | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111i | Texte quand la base de Ki&La échoue après l'effacement des fichiers hérités | (a) selon le relevé fait à l'ouverture de l'écran ; (b) toujours « Rien n'a été effacé » ; (c) toujours « Réessayez » ; (d) selon ce que l'effacement dit avoir effacé (`erased`, 111e) | (d) : « Réessayez » si un fichier hérité a été effacé, sinon « Rien n'a été effacé » comme avant ; le relevé d'ouverture ne sert plus qu'à la phrase | Contradicteur : le relevé peut être faux ou ne jamais répondre ; « Rien n'a été effacé » ne doit jamais être faux | changée après contradiction (2026-12-04, (a) au départ) |
| 2026-12-04 | 111i | Où brancher l'effacement et le test des fichiers hérités | (a) deux dépendances de plus dans `EraseAllDeps` (`eraseLegacy`, `legacyPresent`), branchées par l'écran ; (b) importées dans le hook | (a) | Même forme que le cache et les relances ; le hook se teste sans fichiers | à relire |
| 2026-12-04 | 111i | Dossier des bases dans les tests d'écran | (a) `jest.setup.js` remplace le dossier « mock » de jest-expo par un chemin absolu fictif, jamais créé ; (b) imiter l'effacement dans `jest.setup.js` | (a) | Décision du porteur (fournir un dossier) ; les tests d'écran passent par le vrai effaceur, rien n'existe à ce chemin | à relire |
| 2026-12-04 | 111i | Imitation de `@/data/expoFiles` dans `eraseAll.test.tsx` et `eraseAllEdges.test.tsx` | (a) compléter par le vrai module (`pathToUri`, `refused`) ; (b) imiter l'effaceur | (a), une ligne par fichier | L'adaptateur des fichiers hérités s'en sert ; 11e fichier, la maquette produite par le script | à relire |
| 2026-12-04 | 111i | Marge de la phrase | (a) 16 au-dessus, comme la note qui la précède ; (b) aucune | (a) | Paragraphe distinct dans la maquette (`<p>`) | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG (Modifié) : « Tout effacer : les fichiers de l'ancienne version sont effacés d'abord ; l'écran le dit quand il en reste ; un échec dit « L'effacement n'a pas abouti. Réessayez. » sans toucher aux données de Ki&La (111i). »
- `docs/ARCHITECTURE.md` : « `useEraseAll` : `EraseAllDeps.eraseLegacy` (`eraseLegacyLocked`, `{ outcome, erased }`) et `legacyPresent` (`expoLegacyFilesPresent`, phrase seulement) ; `eraseNow` rend `done`, `failed` ou `legacyFailed` (111i). »
- `docs/tickets/README.md` : ajouter le 111i (lot J6-6b, dépend du 111e, zone sensible).

## Résultats

- 2026-12-04 : tests vus en échec puis verts : `useEraseAll.test.tsx` (fichiers hérités effacés d'abord sous le verrou `erase`, échec : `legacyFailed`, base intacte, rien vidé, verrou rendu ; issue d'une base en échec après eux selon la détection ; détection au montage, un échec compte comme présent), `eraseAllEdges.test.tsx` (dossier fictif : phrase, tout effacé sauf `kila.db` intacte par SHA-256, Bienvenue ; sans fichier hérité : pas de phrase ; dossier inconnu : phrase et « Réessayez », base intacte ; échec du témoin : ancienne base intacte, codes seuls au journal, nouvel essai qui aboutit). Mutations tuées : phrase toujours affichée, `failed` rendu après les fichiers hérités. `./scripts/test.sh` vert (5777 tests).
- 2026-12-04, émulateur seul (`emulator-5554`, `ro.kernel.qemu` = 1), données fictives : APK de version construit depuis `e468692` (`expo prebuild` puis `assembleRelease`), SHA-256 `6b4de46f57e6776bbf1d01d9c648f08ffa197a89991e4cc8710ae8e1b1cec7f2`, audit « conforme (SEC-02) » ; `adb install -r`. Paramètres › Tout effacer : phrase des anciennes données absente (aucun fichier hérité), EFFACER, « Tout effacer » : Bienvenue, saison 2026-2027 recréée ; journal `DB_READY`, `LEGACY_ERASE_DONE`, `ERASE_ALL_DONE`, codes seuls. `android/` effacé ensuite. Un premier build a échoué sur un disque plein (passager, partagé avec d'autres builds), le second a réussi.
- **Non vérifié** : l'effacement de vrais fichiers de l'ancienne version sur un appareil (APK non débogable, image de l'émulateur sans `adb root` : impossible d'en déposer ; au 113) ; la phrase affichée à l'écran sur l'appareil ; l'échec « Réessayez » sur l'appareil ; grande taille de texte et 320 dp avec la phrase ; TalkBack ; iOS.
- 2026-12-04, corrections de la revue de sécurité et du contradicteur : 111e corrigé fusionné (sans rebase) ; le texte d'un échec de la base suit `erased` rendu par l'effacement, plus le relevé d'ouverture ; test du relevé qui ne répond jamais (constat 2) ; `stepId` vérifié au journal de l'écran. Mutations tuées : `failed` toujours, `legacyFailed` toujours, choix selon le relevé d'ouverture, échec des fichiers hérités ignoré, phrase toujours affichée. L'essai sur l'émulateur n'a pas été refait.
