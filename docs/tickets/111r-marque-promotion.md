# 111r — Marque « promotion en cours »

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111q · Fichiers touchés (estimation) : `src/data/legacy/legacySetAside.ts`, `legacyResumeLocked.ts`, `legacyPromotionStartup.ts`, tests, fiche — environ 6 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-05 (ticket de suivi du 111q, décision du porteur du 2026-12-05).

## But

Le 111q reconnaît une promotion coupée par les noms des fichiers (copie de secours et source présentes, une annexe de la copie absente de la source). Avec deux anciennes bases, un « Reprendre » normal depuis `presence-illisible.db` forme ce motif sans aucune interruption : la copie de secours n'est alors jamais effacée et « Reprendre » est refusé pour `presence.db` (seconde revue du 111q, constat 1). Une marque « promotion en cours », posée avant la promotion et retirée après, remplace la détection par les noms.

## Critères d'acceptation

- La marque est posée avant le premier renommage de la promotion et retirée seulement quand elle est finie ; son emplacement (fichier témoin dans le dossier des bases ou réglage de `kila.db`) est décidé au plan.
- Sans marque, le motif par les noms ne bloque plus ; avec la marque, le comportement du 111q est gardé (réparation au démarrage, garde-fou du début de la source, appli ouverte si `kila.db` existe).
- Aucun fichier de l'ancienne version n'est effacé sur la foi des noms seuls ; la source n'est jamais effacée.
- Les états du 111q (promotion coupée réelle, promotion interrompue du 111m) restent couverts ; test du cas à deux anciennes bases sans interruption.
- Politique de confidentialité relue (ABS-08) : la phrase « ne concordent pas » reste-t-elle utile ?

## Décisions du porteur

- 2026-12-05 : ticket de suivi plutôt que correction dans le 111q ; phrase légale sans « après une interruption ».

## Décisions

Décidées par le porteur le 2026-12-05 (séance de lancement, plan validé) :

| Question | Choix | État |
| --- | --- | --- |
| Emplacement de la marque | Fichier témoin `promotion-en-cours` dans le dossier des bases ; il contient le nom de la source (`presence-illisible.db` ou `presence.db`), contrôlé contre `LEGACY_SOURCES` ; aucune donnée personnelle | décidée par le porteur le 2026-12-05 |
| Promotion interrompue du 111m | Dépend aussi de la marque : sans marque, ni l'interrompue ni la coupée ne bloquent pendant la séance, et `finishPromotion` ne répare rien sur la foi des seuls noms | décidée par le porteur le 2026-12-05 |
| Promotion coupée sans marque | Filet par le contenu, au démarrage seulement : réparation seulement si `sameStart` reconnaît la copie comme le début exact de la source (garde-fou du 111q) ; sinon rien n'est fait et rien ne bloque. Promotion interrompue sans marque : rien au démarrage (le 110a gère ses restes). Sans marque, pendant la séance, ni l'effacement de la copie ni « Reprendre » ne sont bloqués | décidée par le porteur le 2026-12-05 |
| Taille | Un seul ticket (environ 15 à 18 fichiers) ; politique de confidentialité inchangée | décidée par le porteur le 2026-12-05 |
| Plan | `PROMOTION_MARK` dans `LEGACY_NAMES`, `ERASABLE` et `TESTABLE` (jamais `SAFETY_REMOVABLE`) ; marque écrite après la vérification « copie absente » et avant le premier renommage, retirée après le renommage de la base ou un `undoPromotion` réussi ; marque périmée retirée au démarrage avec un code ; Tout effacer l'efface en dernier ; logique de promotion sortie dans `legacyPromotion.ts` | décidée par le porteur le 2026-12-05 |

Décisions automatiques :

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Marque illisible, inconnue, ou lecture en échec (plan, point 6) | posée ; absente | Posée, source déduite par les noms comme au 111q, code `LEGACY_PROMOTION_MARK_UNREADABLE` | Prudence : une marque existe, donc une promotion a commencé | à relire |
| Filet sans marque : arrêt pendant la réparation | réparer sans marque ; poser d'abord la marque | La marque (source des noms) est écrite avant d'effacer la base de la copie ; écriture en échec : rien n'est effacé, `LEGACY_PROMOTION_FINISH_FAILED` | Sans marque, un arrêt après l'effacement laisserait une promotion interrompue non reconnue, dont `removeLeftovers` du 110a effacerait les annexes de la copie (le `-wal` d'origine) | à relire |
| Filet sans marque, copie qui n'est pas le début de la source | code `MISMATCH` ; aucun code | Aucun code (`LEGACY_PROMOTION_CUT_MISMATCH` seulement avec la marque) | C'est l'état normal à deux anciennes bases : un code à chaque démarrage n'apprendrait rien | à relire |
| Retrait de la marque en échec après une promotion réussie | lever ; un code | Un code `LEGACY_PROMOTION_MARK_REMOVE_FAILED`, la promotion est réussie ; la marque périmée est retirée au démarrage | Elle est sans effet pendant la séance : la source qu'elle nomme n'existe plus | à relire |
| Écriture de la marque en échec | rien ; essayer de retirer un fichier partiel | Essai de retrait (erreur ignorée), puis l'erreur remonte, rien n'est renommé | Un fichier partiel serait de toute façon retiré comme périmé au démarrage | à relire |
| Source d'une promotion interrompue avec la marque | toute ancienne base présente (111m) ; celle de la marque | Celle de la marque | Décision 1 : la source est celle qu'indique la marque | à relire |
| Fin de promotion où toutes les annexes de la copie étaient des doublons (rien renommé) | retirer la marque dans `finishPromotion` ; laisser le retrait des marques périmées | Laisser : retirée juste après comme périmée (`LEGACY_PROMOTION_MARK_STALE`) | Un seul chemin de retrait hors fin réelle ; la promotion n'a pas eu lieu | à relire |
| Étape de Tout effacer pour la marque | étape 2 (témoin) ; nouvelle étape | Nouvelle étape 6 (`stepId`), après les réglages | La marque s'efface en dernier ; un `stepId` distinct se lit au journal | à relire |
| Lecture de la marque par l'adaptateur d'effacement de la copie | adaptateur complet ; `read` limité | `read` limité au seul nom `promotion-en-cours` (type `SafetyEraseFiles`) ; jamais les réglages ni une base | Moindre privilège : `promotionUnfinished` doit lire la marque | à relire |
| Tests du 111q dont la préparation forme le motif | les adapter | Préparations synthétiques avec la marque (`legacyPromotionCut*`, `legacyPromotion.test.ts`, `legacyPromotionNoApp.test.ts`, `useDatabasePromotion.test.tsx`, `legacyResumeGuards.test.ts`) ; garde-fou du 111q vérifié avec une marque `presence.db` ; dans `legacyPromotionCutEdges.test.ts`, la fin du cas à deux bases attend maintenant « rien ne bloque » au lieu de « bloqué » (c'est le constat corrigé) ; `legacyErase.test.ts` et `expoLegacyFiles.test.ts` comptent la marque | Aucune vérification retirée | à relire |
| Taille | 19 fichiers de code et de tests (dont 2 nouveaux), plus la fiche | Ticket entier | Décision 4 du porteur (15 à 18 fichiers) ; un fichier nouveau de tests (`legacyPromotionMark.test.ts`) | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- **CHANGELOG** (Corrigé) : « Reprise des anciennes données : une marque « promotion en cours » remplace la détection par les noms. Avec deux anciennes bases, un « Reprendre » normal ne bloque plus l'effacement de la copie de secours ni un second « Reprendre » (111r). »
- **ARCHITECTURE** (`src/data/legacy/`) : « `legacyPromotion.ts` (111m, 111q, 111r) : promotion de l'ancienne base en copie de secours (`promoteToSafety`, `undoPromotion`, `promotionUnfinished`, `finishPromotion`), sortie de `legacySetAside.ts`. Marque `promotion-en-cours` (`PROMOTION_MARK`, nom de la source seulement) posée avant le premier renommage, retirée à la fin ; sans elle, rien ne bloque et seul le démarrage répare une promotion coupée dont la copie est le début exact de la source (`sameStart`). Codes : `LEGACY_PROMOTION_MARK_UNREADABLE`, `LEGACY_PROMOTION_MARK_STALE`, `LEGACY_PROMOTION_MARK_REMOVE_FAILED`. Tout effacer efface la marque en dernier (étape 6). »
- **ADR-010, point 5, amendement daté** : « **Amendement du 2026-12-05** (ticket 111r, décisions du porteur du 2026-12-05) : une marque « promotion en cours », fichier `promotion-en-cours` du dossier des bases qui ne contient que le nom de la source (`presence-illisible.db` ou `presence.db`), est écrite avant le premier renommage de la promotion et retirée quand elle est finie (ou après une annulation réussie ; si l'écriture échoue, rien n'est renommé). Seule la marque fait reconnaître une promotion interrompue ou coupée : avec elle, le comportement du 111q est gardé (réparation au démarrage avec le garde-fou du début de la source, appli ouverte si `kila.db` existe, « Reprise impossible » sinon, effacement et mise de côté de la copie refusés, « Reprendre » refusé). Sans elle, rien ne bloque pendant la séance ; au démarrage seulement, une promotion coupée est réparée si la copie est exactement le début de la source (la marque est alors posée avant la réparation), sinon rien n'est fait. Une marque illisible compte comme posée, source déduite par les noms. Une marque restée alors que rien n'est inachevé est retirée au démarrage. Tout effacer efface la marque en dernier ; `kila.db` n'est jamais touchée. Le cas accepté de deux anciennes bases ne bloque plus après un « Reprendre » normal. »
- **Politique de confidentialité** : inchangée (décision 4). La phrase « ne concordent pas » reste exacte : avec la marque, une copie qui n'est pas le début de la source est gardée jusqu'à Tout effacer.

## Résultats

- `./scripts/test.sh` vert : 321 suites, 6191 tests.
- Nouveau : `src/data/legacy/legacyPromotion.ts` (199 lignes) ; `legacySetAside.ts` passe de 273 à 133 lignes ; `expoLegacyFiles.ts` à 291 lignes. Aucune dépendance circulaire (`legacyPromotion.ts` n'importe pas `legacySetAside.ts`).
- Tests ajoutés (`legacyPromotionMark.test.ts`, vrais fichiers, expo imité) : deux anciennes bases et « Reprendre » normal (copie effacée ensuite, second « Reprendre » permis) ; écriture de la marque en échec (rien renommé) ; `undoPromotion` réussi (marque retirée) ou en échec (marque gardée, bloqué) ; coupée avec marque (réparée) ; sans marque, copie début de la source (filet) ; filet dont la marque ne s'écrit pas ; sans marque, copie qui n'est pas le début (rien, rien ne bloque) ; avec marque et sans `kila.db` (« Reprise impossible ») ; marque illisible (prudence) ; interrompue sans marque (rien) et avec marque (terminée) ; marque périmée (retirée) et retrait en échec (code, pas de blocage) ; Tout effacer (marque en dernier, `kila.db` gardée). `expoSafetyErase.test.ts` : la marque se teste et se lit, ne s'efface pas ; aucune autre lecture permise. `legacyErase.test.ts` : ordre et échec à l'étape 6.
- Non vérifié : comportement sur un appareil réel (écriture de la marque par `File.write` d'expo-file-system, coupure de courant réelle entre l'écriture de la marque et les renommages) ; l'A55 n'a pas été touché.
