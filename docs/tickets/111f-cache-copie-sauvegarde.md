# 111f — Cache laissé par l'ancienne version

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111e · Lot : J6-6c · Fichiers touchés (estimation) : `src/data/legacy/expoLegacyFiles.ts` (ou un adaptateur voisin) et son test, `src/hooks/cacheCopies.ts` et son test, `src/config/legal/privacy.ts`, `src/config/legal/legalReprise.test.ts`, `docs/adr/ADR-010-reprise-presence.md` (motifs), cette fiche — 10 fichiers au plus

Exigences : EX-44, ABS-05, ABS-08 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6). Redécoupé le 2026-12-04 à la séance du lot J6-6c : la copie de secours après une sauvegarde va au 111k, après une restauration au 111l.

## But

Les fichiers laissés par la 1.1.3 à la racine du cache (`.jvpresence`, `.csv`, `.pdf` de l'ancienne version) sont effacés au démarrage et après Tout effacer.

## Critères d'acceptation

- **Décision du porteur (J6-6c) : motifs exacts** tirés du code de la 1.1.3 (commit `33e19ac`, lecture seule, clone local `/home/dim/Documents/clone_repo/jitavision-presence-app` ; seuls des noms sont relevés, aucun code n'est recopié, le dépôt est « tous droits réservés »), écrits dans l'ADR-010 avec leur source ; vérifiés au 113 sur une vraie 1.1.3 dans l'émulateur.
- Racine du cache seulement, sans descendre dans les sous-dossiers ; des fichiers seulement, jamais un dossier ni un lien ; leurres intacts (SHA-256) ; les sous-dossiers de Ki&La (`sauvegardes/`, `exports/`, `Print/`, `DocumentPicker/`, `restauration/`) jamais touchés.
- Au démarrage dans le nettoyage existant (verrou `cleanup`), et après Tout effacer (verrou `erase`) ; un échec n'empêche pas les autres effacements ; erreurs sans chemin, codes seuls au journal.
- **Décision du porteur (J6-6c) : politique de confidentialité (ABS-08).** La phrase des copies temporaires (`privacy.ts`, vers la ligne 64) reçoit « y compris celles laissées par l'ancienne version » ; texte exact vérifié par `legalReprise.test.ts` ; texte posé au porteur avant fusion.

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6 (intégration du 2026-12-04)

- « Repartir de zéro » dans le cas `kept` laisse `presence-secours.db` comme seule trace des données reprises : la protéger de l'effacement automatique.

## Reports du lot J6-6b (intégration du 2026-12-04)

- Décision du porteur : la copie de secours est effacée par le 111f après **toutes** les restaurations, y compris depuis « Reprise impossible » ; le 111c ne l'efface pas.
- Point d'accroche pour la restauration depuis « Reprise impossible » : la fin de `restoreOverLegacy` (`src/hooks/upgradeChoices.ts`), après la publication de la base.
- Revue du 111c : si `presence.db` est absente après une telle restauration (étape 6 de la reprise interrompue), la copie de secours est la dernière copie de l'ancienne base : la mettre de côté au lieu de l'effacer, ou poser la question au porteur.
- Effaceur à réutiliser : `eraseSafetyCopy(files, dir, settingsPath, { keepSettings: 'whileLegacyBase' })` de `src/data/legacy/legacyErase.ts` (111e) ; il ne fait rien tant que le témoin existe et garde `jvp.preferences` tant que `presence.db` ou `presence-illisible.db` existe.

## Reports du lot J6-6c (séance du 2026-12-04)

- Les reports du J6-6 et du J6-6b sur la copie de secours ci-dessus vont aux 111k (sauvegarde, démarrage, `eraseSafetyCopyLocked`) et 111l (restaurations, dernière copie mise de côté, cas `kept` refusé).
