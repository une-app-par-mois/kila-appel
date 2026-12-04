# 111j — Écran « Restaurer une sauvegarde » depuis « Reprise impossible »

Statut : fait (#288) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111c · Lot : J6-6c · Fichiers touchés (estimation) : `src/ui/LegacyUpgrade.tsx`, `src/hooks/useRecovery.ts` (ou voisin), `src/ui/RestoreSummary.tsx`, `src/config/libelles/reprise.ts`, `src/app/_layout.tsx`, tests d'écran — 10 fichiers au plus

Exigences : EX-22, EX-20, EX-45, ABS-05 ; ADR-010.

Créé le 2026-12-04 (découpage du 111c en 111c, données, et 111j, écran, décidé par le porteur à la séance du lot J6-6b).

## But

Brancher le bouton « Restaurer une sauvegarde » de l'écran « Reprise impossible » (maquette `reprise-impossible`) sur l'action `restoreOverLegacy(deps, ui)` du 111c, exportée par `useDatabase.ts`.

## Critères d'acceptation

- `ui.show` reçoit `LegacyRestoreState`. Si `replaces` est vrai (une `kila.db` existe ou sa présence ne peut pas être lue), la carte dit « remplacées » et le bouton est « Remplacer mes données » en couleur Marge. Sinon, le texte et le bouton « Restaurer » de la maquette.
- `ui.decide` : Annuler, le retour Android ou l'écran démonté rendent faux (comme `useRecovery`).
- Issues :
  - `declined` et `cancelled` : retour à l'écran sans message ;
  - `rejected` : le refus de l'écran Restauration ;
  - `failed` : la carte « La restauration n'a pas abouti » / « Rien n'a été modifié » ;
  - `done` : rien à afficher, la base publiée mène à l'accueil ;
  - `ignored` : rien.
- Boutons désactivés par `useFileLock()` (`restore`) et par `pending` ; retour Android bloqué pendant `restoring`.
- « Réessayer » et « Commencer sans » désactivés pendant le sélecteur et la vérification : `retryUpgrade` et `startWithoutLegacy` ne regardent pas `fileLock` (revue du 111c).
- Tests d'écran ; journal sans nom ni chemin.

## Décisions du porteur applicables (2026-12-04)

- Séance du lot J6-6 : « Reprendre » et « Restaurer » suivent la chaîne de restauration ; avec des données déjà présentes, la carte dit « remplacées ».
- Séance du lot J6-6b :
  - « `kila.db` lisible » veut dire « présente » : jamais ouverte tant que le témoin existe ;
  - un échec après la confirmation annule tout (« Rien n'a été modifié ») ;
  - la copie de secours n'est pas touchée ici (111l).
- Séance du lot J6-6c :
  - écart de maquette : quand `replaces` est vrai, la carte dit « Toutes les données actuelles de l'appareil seront **remplacées** par celles de ce fichier. » puis « Vos anciennes données restent sur l'appareil. », bouton « Remplacer mes données » en couleur Marge ; la note de la maquette `reprise-impossible` le dit ;
  - plan de zone sensible validé.

## Décisions

| Date | Ticket | Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 111j | Où vit l'état de l'écran | (a) nouveau hook `useLegacyRestore.ts`, appelé par `_layout.tsx` comme `useRecovery` ; (b) dans `useRecovery` | (a) ; `useRecovery.ts`, `upgradeChoices.ts` et `startupUpgrade.ts` ne changent pas | La séquence du 111c reste telle quelle | à relire |
| 2026-12-04 | 111j | Carte sans données dans Ki&La | — | Texte de la maquette mot pour mot (« Les données de ce fichier seront mises dans Ki&La. », « Vos anciennes données restent sur l'appareil. »), bouton « Restaurer » en Encre | Maquette `reprise-impossible` | à relire |
| 2026-12-04 | 111j | Carte avec `replaces` | — | « Toutes les données actuelles de l'appareil seront **remplacées** par celles de ce fichier. », puis « Vos anciennes données restent sur l'appareil. », bouton « Remplacer mes données » en Marge ; note ajoutée à la maquette | Écart de maquette | décidée par le porteur le 2026-12-04 |
| 2026-12-04 | 111j | Contenu de la carte | — | Aucune ligne d'appel en cours ; un `.jvpresence` a le titre « Sauvegarde de l'ancienne version » et les lignes du 116 (`LegacyLines`) | `kila.db` n'est pas lue tant que le témoin existe | à relire |
| 2026-12-04 | 111j | Issues | — | `rejected` et `failed` : carte au-dessus des trois boutons, actifs, effacée au choix suivant ou quand le statut de la base change ; `done` : rien (accueil) ; `ignored`, `declined`, `cancelled` : retour sans message | Comme « Base illisible » (014f) | à relire |
| 2026-12-04 | 111j | Boutons désactivés | — | Tous tant que `useFileLock()` est pris ou que `pending` est vrai ; « Réessayer » et « Commencer sans » aussi du choix du fichier à son issue ; « Restaurer une sauvegarde » aussi tant que le nettoyage du démarrage n'est pas fini | Revue du 111c ; même garde que `Recovery` | à relire |
| 2026-12-04 | 111j | Retour Android à la confirmation | (a) vaut Annuler (écouteur qui rend faux à `decide`) ; (b) laissé au système, qui ferme l'appli (écran racine) | (a) ; bloqué pendant la recopie et `pending` | Le critère dit « Annuler, le retour Android… rendent faux » : sur l'écran racine, sans écouteur, le retour fermerait l'appli au lieu d'annuler | à relire |
| 2026-12-04 | 111j | Titre et mise en page de la confirmation | (a) titre de « Reprise impossible » gardé, seule la carte et ses deux boutons ; (b) carte sous les trois choix | (a) | Comme « Base illisible » (décision du 014f) | à relire |
| 2026-12-04 | 111j | Position et style de « Restaurer une sauvegarde » | — | Entre « Réessayer » et « Commencer sans », secondaire ; premier bouton quand « Réessayer » est masqué (`too_large`) | Maquette `reprise-impossible` | à relire |
| 2026-12-04 | 111j | Action qui lève (jamais attendu) | (a) carte de l'échec, choix de nouveau possibles ; (b) rien | (a) | Jamais un écran figé sur « sélecteur » | à relire |
| 2026-12-04 | 111j | Phrases de la carte dans `RestoreSummary` | (a) prop `into` qui remplace la phrase « remplacées », phrase de plus par `note` (renommée depuis `erase` après contradiction : elle porte aussi « Vos anciennes données restent sur l'appareil », un mot par notion) ; bouton de `RestoreActions` paramétrable (défaut inchangé) ; (b) carte propre à l'écran | (a) | Une seule carte de résumé (titres, comptes, lignes de l'ancienne version) ; Restauration et récupération inchangées | à relire |
| 2026-12-04 | 111j | Journal | — | Un seul code ajouté par l'écran, `LEGACY_RESTORE_SCREEN_THREW` (action qui lève, jamais attendu ; ajouté après contradiction) ; sinon ceux du 111c et de `restoreOnce` ; tests : ni chemin ni nom au journal | ABS-04 | à relire |
| 2026-12-04 | 111j | Nombre de fichiers après les corrections de la revue | (a) 11 : `src/ui/Recovery.tsx` change d'un mot (`erase` devient `note`) ; (b) garder `erase` pour rester à 10 | (a) | Renommage demandé par la revue (contradicteur) ; changement d'une ligne, sans effet à l'écran | à relire |

## Questions pour le porteur

Aucune.

## À reporter

- **CHANGELOG** : « Reprise : « Restaurer une sauvegarde » sur l'écran « Reprise impossible » (Ki&La ou ancienne version) : vérification et confirmation sur l'écran, « remplacées » et « Remplacer mes données » quand l'appareil a déjà des données (111j). »
- **ARCHITECTURE** : « `src/hooks/useLegacyRestore.ts` : état de la restauration depuis « Reprise impossible » (états montrés, décision de l'encadrant, retour Android), appelé par `_layout.tsx` comme `useRecovery` ; il branche `restoreOverLegacy` (111c) sur `LegacyUpgradeFailed`. `RestoreSummary` prend une phrase `into` et `RestoreActions` un bouton de confirmation paramétrable. »
- **DECISIONS** : les lignes du tableau « Décisions » ci-dessus.
- **IDEES** : retour Android à la confirmation : il vaut Annuler sur « Reprise impossible » (111j), alors qu'il ferme l'appli sur « Base illisible » (014f, `useRecovery` sans écouteur à la confirmation). À aligner plus tard, sur un ticket.
- **Pour la clôture du lot** : à vérifier sur le téléphone, avec des fichiers hérités, « Reprise impossible » → « Restaurer une sauvegarde » (Ki&La et `.jvpresence`, avec et sans `kila.db`).

## Résultats

- Fichiers (11, sans la maquette produite) : `src/hooks/useLegacyRestore.ts` (nouveau), `src/ui/LegacyUpgrade.tsx`, `src/ui/RestoreSummary.tsx` (phrase `into`, prop `note`, bouton de confirmation paramétrable), `src/ui/Recovery.tsx` (`note`), `src/config/libelles/reprise.ts`, `src/app/_layout.tsx`, `src/appTests/legacyRestore.test.tsx` (nouveau), `src/appTests/legacyRestoreFlow.test.tsx` (nouveau), `src/appTests/legacyUpgrade.test.tsx`, `scripts/maquettes.mjs` (notes de `reprise-impossible`, `design/maquettes/index.html` régénéré), cette fiche.
- Tests (écran, action imitée) : ordre des choix par cause (`invalid`, `space`, `too_large`) ; carte sans données (texte de la maquette, « Restaurer » en Encre, aucun appel en cours, boutons désactivés pendant la recopie) ; carte avec `replaces` sur un `.jvpresence` (« remplacées », lignes du 116, « Remplacer mes données » en Marge, Annuler) ; retour Android à la confirmation (Annuler) et pendant la recopie (bloqué, puis libéré) ; sélecteur fermé et action ignorée ; refus (message de Restauration, boutons actifs, effacé au choix suivant et par « Réessayer ») ; échec ; action qui lève (code au journal) ; double appui dans un même rendu (seconde action `ignored`, « Réessayer » et « Commencer sans » toujours désactivés) ; écran démonté à la confirmation (`decide` rend faux, avant et après, plus aucun écouteur du retour) ; verrou des fichiers. Journal sans nom ni chemin vérifié après chaque test.
- Tests (bout en bout, vraie action du 111c) : sans `kila.db`, carte « Restaurer » puis l'accueil, base publiée avec autant de membres que la sauvegarde, ancienne base mise de côté intacte, témoin effacé ; avec `kila.db`, carte « remplacées » et Annuler ne touche à rien ; nettoyage du démarrage ; refus effacé par « Réessayer », par « Commencer sans » en échec avant le témoin (`failedBeforeMarker`), et par un changement de statut seul (`retryUpgrade` appelé hors de l'écran).
- Mutants de la revue tués : garde du double appui (`useLegacyRestore.ts`), M15 (`reply(false)` au démontage), M16 (`decide` après le démontage, vrai ou jamais tenu), écouteur du retour laissé au démontage, `dismiss` de « Commencer sans » (`LegacyUpgrade.tsx`), effacement au changement de statut, recopie vide (`upgradeChoices.ts`), code du journal.
- `./scripts/test.sh` vert.
