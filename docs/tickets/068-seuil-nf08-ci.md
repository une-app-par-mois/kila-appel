# 068 — Test NF-08 de l'import : seuil de 6 s en CI seulement

Statut : à faire · Jalon : 5 · Zone sensible : non (seuil d'un test ; changement de contrôle décidé par le porteur le 2026-12-02) · Trivial : oui

Dépend de : aucun · Fichiers touchés : `src/data/memberImportDuplicates.test.ts` (test « NF-08 volume », l. 183-199), cette fiche — 2 fichiers ; `.github/workflows/` non modifié

## Contexte

Le test NF-08 de l'import (2 000 lignes, 500 membres déjà présents, « mesure indicative ») a échoué deux fois dans la CI de la PR du jalon 4 (2 027 et 2 110 ms pour un seuil de 2 000 ms), puis il est passé à la troisième relance. En local, il prend environ 480 ms, sur la branche comme sur `main` : aucune régression, le runner de la CI est plus lent. Décision du porteur à la séance de clôture du jalon 4 (2026-12-02) : **garder 2 s sur le poste, seuil de 6 s (3 fois) en CI seulement**.

Variable repérée à la clôture : aucun test du dépôt ne lit encore `process.env.CI`. GitHub Actions pose `CI=true` sur tous ses runners ; `builds.yml` la pose aussi à `"1"` pour certaines étapes, et `scripts/licences.js` la passe à `npx`. Le test lit donc `process.env.CI` sans toucher aux workflows.

## À lire

- `docs/PRD.md` NF-08 ; `CLAUDE.md` (« Ne désactive ni n'affaiblis jamais un contrôle » : ici, décision datée du porteur)
- `src/data/memberImportDuplicates.test.ts`

## Ce qui change

- Seuil du test : 2 000 ms sur le poste ; 6 000 ms quand `process.env.CI` est posée (non vide).
- Le nom du test et un commentaire disent les deux seuils et citent la décision du porteur du 2026-12-02.

## Critères d'acceptation

- [ ] Sans `CI`, le seuil reste 2 000 ms (NF-08).
- [ ] Avec `CI` posée, le seuil est 6 000 ms (NF-08).
- [ ] Aucun autre test de volume n'est changé ; aucun workflow modifié.

## Tests attendus

- `./scripts/test.sh` en local (seuil de 2 s) et `CI=1 ./scripts/test.sh` (seuil de 6 s) : verts.
- La CI de la PR du jalon 5 fait foi.

## Hors périmètre

- Les autres tests de volume (`statsVolume`, `alertsVolume`, `attendanceExportVolume`, `memberImportVolume`…) : un seuil instable en CI se signale et devient une question au porteur.

## Questions prévues

Aucune : seuils fixés par le porteur ; confirmé à la pré-analyse du 2026-12-02.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Quand appliquer le seuil de 6 s | `CI` non vide ; `CI === 'true'` | `process.env.CI` non vide (GitHub pose `true`, `builds.yml` pose `1`) | Couvre les deux valeurs | décidée par le porteur le 2026-12-02 |
| Comment vérifier les deux seuils dans un test | fonction `nf08ImportLimitMs(ci)` dans le fichier de test, testée pour `undefined`, `''`, `true` et `1` ; seul `CI=1 ./scripts/test.sh` | fonction locale au fichier de test, deux tests unitaires « NF-08 » | Les deux seuils sont vérifiés à chaque passage, sans dépendre de la variable du poste ; rien n'est ajouté à `src/` hors tests | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : test NF-08 de l'import, seuil de 6 s en CI, 2 s sur le poste (décision du porteur du 2026-12-02).
- Architecture : rien.

## Résultats

- `./scripts/test.sh` (sans `CI`) : vert, seuil de 2 000 ms.
- `CI=1 npx jest src/data/memberImportDuplicates.test.ts` : vert, seuil de 6 000 ms.
- Tests ajoutés : « NF-08 : 2 000 ms sans CI », « NF-08 : 6 000 ms quand CI est posée » ; vus en échec avant le code.
- Non vérifié : la CI GitHub (elle tourne sur la PR du jalon 5).
