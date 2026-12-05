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

## Questions pour le porteur

## À reporter

## Résultats
