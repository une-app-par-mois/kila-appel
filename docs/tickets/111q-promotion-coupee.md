# 111q — Promotion coupée détectée au démarrage

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111m · Lot : J6-6f · Fichiers touchés (estimation) : `src/data/legacy/legacySetAside.ts`, `expoLegacyRestore.ts` ou `expoLegacyFiles.ts`, tests, fiche — environ 5 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-05 (ticket de suivi du 111m, décision du porteur du 2026-12-05).

## But

Si le renommage de l'ancienne base en copie de secours passe par le repli « copie puis effacement » d'expo-file-system et qu'il est coupé entre les deux, la copie de secours est complète et la source reste, sans ses annexes. Une nouvelle « Reprendre » partirait alors d'une source sans son `-wal`. Le démarrage doit le détecter et réparer.

## Critères d'acceptation

- Motif détecté au démarrage, après `finishSetAside` et `finishPromotion` : `presence-secours.db` et la source (`presence-illisible.db` ou `presence.db`) existent toutes les deux, et la copie a une annexe que la source n'a pas. Aucun autre chemin ne produit ce motif (revue du 111m).
- La source fait foi : les annexes de la copie reprennent le nom de la source, puis la base de la copie (doublon partiel) est effacée et la promotion refaite au prochain « Reprendre » ou au démarrage, selon le plan validé.
- Jamais d'effacement de la source sur la foi d'une taille (option écartée par le porteur le 2026-12-05).
- Tests sur de vrais fichiers ; le journal ne reçoit que des codes.

## Décisions du porteur

- 2026-12-05 : correctif de séance au 111m (copie partielle effacée, annexes remises) et ce ticket de suivi pour la détection au démarrage.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-05 | 111q | Ordre de la réparation d'une promotion coupée | (a) effacer d'abord la base de la copie ; (b) remettre d'abord les annexes de la copie à la source (critères de la fiche) | (a) : dans `finishPromotion`, appelé sous le verrou de la reprise après `finishSetAside` et avant toute ouverture de `kila.db`. Source : `presence-illisible.db`, sinon `presence.db`. Motif : `presence-secours.db` et la source existent toutes deux, et la copie a une annexe que la source n'a pas. Seule la base `presence-secours.db` (le doublon) est effacée ; la suite existante de `finishPromotion` termine la promotion interrompue (annexe sous les deux noms : celle de la source gardée, puis les annexes, puis la base). La source n'est jamais effacée | Remplace l'ordre des critères de la fiche ; complétée par le garde-fou de Q1 (ligne suivante) | décidée par le porteur le 2026-12-05 |
| 2026-12-05 | 111q | Q1 : faux positif à deux bases (garde-fou « la copie est le début de la source ») | SHA-256 identique ; règle gardée ; comparaison du début de la source | Avant d'effacer la base `presence-secours.db`, `finishPromotion` vérifie que ses octets sont exactement le début de la source, ou la source entière : taille de la copie au plus celle de la source, puis comparaison octet par octet, par blocs de 64 Kio, sur toute la longueur de la copie (`LegacyFiles.sameStart`, `legacySameStart.ts`). Sinon rien n'est effacé, résultat null, code `LEGACY_PROMOTION_CUT_MISMATCH` ; l'état reste bloqué par `promotionUnfinished` (effacement et « Reprendre » refusés), les données sont gardées. Lecture au démarrage seulement, et seulement quand le motif est présent ; `promotionUnfinished` reste une comparaison de noms | Une copie coupée, partielle ou complète, est toujours le début de la source ; une autre base ne l'est pas | décidée par le porteur le 2026-12-05 |
| 2026-12-05 | 111q | Défense pendant la séance | élargir `promotionUnfinished` ; nouvelle fonction et nouveaux appels | `promotionUnfinished` reconnaît aussi le motif (`promotionCut`) : effacement de la copie bloqué (`LEGACY_SAFETY_PROMOTION_UNFINISHED`), « Reprendre » refusé (`PROMOTION`), appelants inchangés. Le motif apparaît aussi quand `undoPromotion` échoue (erreurs ignorées dans `promoteToSafety`) | — | décidée par le porteur le 2026-12-05 |
| 2026-12-05 | 111q | Ce que rend `finishPromotion` et code du journal | booléen ; `'finished' \| 'repaired' \| null` avec un code distinct | `'finished' \| 'repaired' \| null` ; `LEGACY_PROMOTION_FINISHED` ou `LEGACY_PROMOTION_REPAIRED` ; `expoLegacyFiles.ts` reste sous 300 lignes (294) | Une réparation se distingue au journal d'une simple fin (vérification sur l'appareil) | à relire |
| 2026-12-05 | 111q | Copie présente sans annexe, ou source et copie sans annexe | motif ; pas le motif | Pas le motif, rien n'est fait. Interprétation : « source sans aucune annexe » de la consigne lue comme « copie sans annexe » ; lue à la lettre (source sans annexe), la règle ne reconnaîtrait jamais une vraie coupure, puisque `promoteToSafety` renomme toutes les annexes de la source avant la base | La règle du porteur exige une annexe de la copie absente de la source | à relire |
| 2026-12-05 | 111q | Marque de blocage et génération | interagir ; ne pas interagir | Aucune interaction | Hors du motif ; rien ne l'exige | à relire |
| 2026-12-05 | 111q | Lecture par blocs côté expo et limite de 300 lignes | `FileHandle` (`File.open(FileMode.ReadOnly)`, `readBytes`) ; `File.bytes()` entier | `FileHandle` d'expo-file-system 58 : blocs de 64 Kio, les bases ne sont jamais chargées entières, les deux fichiers toujours refermés ; noms de la liste blanche seulement, erreurs sans chemin (`guarded`). `clean` et `guarded` sortis de `expoLegacyFiles.ts` dans `legacyGuarded.ts` (même code), pour rester sous 300 lignes | API de lecture séquentielle disponible ; mémoire bornée | à relire |
| 2026-12-05 | 111q | Lecture qui lève pendant la réparation | `failed`/`invalid` (comme tout échec de `finishPromotion`) ; traiter comme une différence | `failed`/`invalid` avec `LEGACY_PROMOTION_FINISH_FAILED`, rien n'est effacé ni ouvert ; nouvel essai au démarrage suivant | Même règle que les autres échecs de la fin d'une promotion (111m) | à relire |
| 2026-12-05 | 111q | Annexes de `presence.db` dans l'adaptateur d'effacement de la copie (`expoSafetyErase.ts`) | ajouter à `TESTABLE` (présence seulement) ; nouvel adaptateur | Ajoutées à `TESTABLE` : présence testée seulement, jamais effacées (`SAFETY_REMOVABLE` inchangé) | `promotionUnfinished` doit tester les annexes de `presence.db` ; sans elles, l'effacement levait (étape 4) | à relire |
| 2026-12-05 | 111q | Deux tests existants dont la préparation forme le motif | les adapter ; les laisser échouer | Adaptés sans retirer de vérification : `expoSafetyErase.test.ts` (`putSafetyCopy` donne à l'ancienne base présente les annexes de la copie, comme une copie du 110a ; annexes de `presence-illisible.db` ajoutées aux fichiers protégés) ; `legacyResume.test.ts` (« copie de secours déjà présente » : ancienne annexe `-wal` au lieu de `-shm`, et l'empreinte du `-wal` promu vérifiée en plus) | Ces préparations, synthétiques, plaçaient une copie avec des annexes que la source n'a pas : le motif. Elles illustrent aussi la question Q1 | à relire |

## Questions pour le porteur

**Q1. Faux positif à deux bases** : tranchée par le porteur le 2026-12-05 (garde-fou « la copie est le début de la source », voir Décisions). Le test qui verrouillait le faux positif est remplacé par ceux du garde-fou : contenu différent, copie plus longue que la source, lecture qui lève ; rien n'est effacé dans les trois cas.

## À reporter

- CHANGELOG (Corrigé) : « Une promotion de l'ancienne base en copie de secours coupée pendant la copie de la base est détectée et réparée au démarrage ; tant qu'elle ne l'est pas, la copie n'est pas effacée et « Reprendre » est refusé (111q). »
- ARCHITECTURE (`src/data/legacy/`) : « `legacySetAside.ts` : `promotionCut` (copie de secours et source présentes, annexe de la copie absente de la source) élargit `promotionUnfinished` ; `finishPromotion` n'efface la base de la copie que si `LegacyFiles.sameStart` (comparaison par blocs de `legacySameStart.ts`) la reconnaît comme le début de la source, et rend `finished`, `repaired` ou null (codes `LEGACY_PROMOTION_FINISHED`, `LEGACY_PROMOTION_REPAIRED`, `LEGACY_PROMOTION_CUT_MISMATCH`) ; `legacyGuarded.ts` : erreurs des adaptateurs sans chemin. »
- ADR-010, à la fin de l'amendement du 2026-12-05 (111m), remplacer « une promotion coupée dans ce repli est traitée au ticket 111q » par : « une promotion coupée dans ce repli (copie de secours et source présentes, une annexe de la copie absente de la source) bloque aussi l'effacement de la copie et « Reprendre » ; au démarrage, seule la base de la copie, doublon, est effacée, et seulement si ses octets sont exactement le début de la source ou la source entière (taille au plus celle de la source, comparaison par blocs sur toute sa longueur), puis la promotion interrompue est terminée ; sinon rien n'est effacé, l'état reste bloqué et un code va au journal ; la source n'est jamais effacée (ticket 111q, décisions du porteur du 2026-12-05). »

## Résultats

- Tests vus en échec d'abord : `legacyPromotionCut.test.ts` (8 sur 15 en échec avant le code), puis verts.
- Tests ajoutés (`src/data/legacy/legacyPromotionCut.test.ts`, vrais fichiers sur node:fs) : coupure à chaque étape du repli (avant la copie de la base, pendant la copie d'une annexe, copie de la base partielle ou complète, sources `presence.db` et `presence-illisible.db`) ; convergence en deux démarrages (premier coupé par un déplacement ou un effacement en échec) ; `undoPromotion` en échec (effacement `skipped`, promotion inachevée vue, réparation au démarrage) ; états légitimes sans effet (cas `kept` avec copie du 110a, « Commencer sans » avec copie, deux anciennes bases après une promotion depuis `presence-illisible.db`, copie sans annexe, annexe présente des deux côtés) ; garde-fou de Q1 (contenu différent de même longueur, copie plus longue que la source, lecture qui lève : rien effacé, état bloqué, code `LEGACY_PROMOTION_CUT_MISMATCH` ou `LEGACY_PROMOTION_FINISH_FAILED`), copies coupées réelles écrites comme le début de la source.
- Tests ajoutés (`src/data/legacy/legacySameStart.test.ts`) : début exact, copie entière et copie vide, avec des blocs de 1, 3, 64 et 1000 octets ; un octet différent au début, au milieu et à la fin ; copie plus longue ; lecture qui lève (erreur remontée, deux fichiers refermés). Vus en échec d'abord (module absent ; 3 tests du garde-fou en échec).
- Tests adaptés : `expoSafetyErase.test.ts`, `legacyResume.test.ts` (voir Décisions) ; imitation de `FileHandle` (`expoModules.ts`) : la position avance à chaque lecture et la taille est donnée, comme le module.
- Non vérifié : `FileHandle.readBytes` réel d'expo-file-system 58 sur un appareil (imité par node:fs) ; le repli « copie puis effacement » réel d'expo-file-system sur un appareil (imité par node:fs) ; le refus `PROMOTION` de « Reprendre » est vérifié par `expoPromotionUnfinished`, son appelant étant inchangé.
