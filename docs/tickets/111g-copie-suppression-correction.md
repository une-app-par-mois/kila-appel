# 111g — Copie de secours effacée après une suppression ou une correction

Statut : à faire · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111k, 111l · Lot : J6-6d · Fichiers touchés (estimation) : `src/hooks/useMembers.ts`, `useContacts.ts`, `useGroups.ts`, `useSlots.ts`, `useSeasons.ts`, `useErase.ts` (purge), `useHistory.ts`, tests — à redécouper s'il dépasse 10 fichiers

Exigences : ABS-05, EX-44 ; ADR-010.

Créé le 2026-12-04 (découpage des 111 et 111b décidé par le porteur à la séance du lot J6-6).

## But

Chaque événement de la règle étendue (suppressions, retraits, séances effacées, modifications d'un membre ou d'un contact) efface la copie de secours, par l'effaceur du 111e.

## Critères d'acceptation

- Un test par déclencheur ; le nom d'un groupe et le commentaire de séance n'effacent rien.
- Effacement après l'écriture réussie, jamais avant ; échec : code au journal, nouvel essai au déclencheur suivant.
- La PR du jalon vers `main` vérifie que ce ticket est fusionné (ABS-05, politique du 114).

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

## Questions pour le porteur

## À reporter

## Résultats

## Reports du lot J6-6 (intégration du 2026-12-04)

- Décision du porteur du 2026-12-04 (114) : **toute suppression ou modification de présences** efface aussi la copie de secours : rétablir une séance annulée (`sessionStatesRepo.ts`), préparer à nouveau, séance préparée qui devient l'appel (`sessionRecord.ts`), modifier un statut d'une séance enregistrée (`sessionsRepo.ts`). Redécouper si le ticket dépasse 10 fichiers.

## Reports du lot J6-6c (séance du 2026-12-04)

- Réutiliser `eraseSafetyCopyLocked()` du 111k ; même règle de dernière copie et de cas `kept` que le 111l.
