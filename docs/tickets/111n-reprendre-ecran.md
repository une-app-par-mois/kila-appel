# 111n — Écran « Reprendre ? » et ligne des Paramètres

Statut : fait (#302) · Jalon : 6 · Zone sensible : **oui** · Trivial : non

Dépend de : 111m · Lot : J6-6f · Fichiers touchés (estimation) : `src/app/reprendre-anciennes.tsx` (nouveau), `src/hooks/useLegacyResume.ts` (nouveau), `src/app/(tabs)/parametres.tsx`, `src/config/libelles/reprise.ts`, tests, fiche — environ 7 fichiers

Exigences : EX-44, EX-22, EX-45 ; ADR-010.

Créé le 2026-12-04 (découpage du 111d décidé par le porteur à la séance du lot J6-6d).

## But

La ligne « Reprendre les anciennes données » des Paramètres et son écran « Reprendre ? » (maquette `reprendre-anciennes`), branchés sur la séquence du 111m ; message du 111d après réussite.

## Critères d'acceptation

- Décision du porteur : la ligne apparaît quand `presence-illisible.db` existe, et aussi dans le cas `kept` (`presence.db` à côté de `kila.db`) ; relue à chaque retour sur l'onglet et après « Tout effacer » ; aucun message nouveau.
- Résumé puis confirmation selon la maquette ; la carte dit « remplacées » ; la phrase de l'appel en cours seulement s'il y en a un.
- Refus et échecs par la carte existante : « Les anciennes données n'ont pas pu être reprises. Rien n'a été modifié. »

## Décisions du porteur applicables (2026-12-04, séance du lot J6-6)

- Copie de secours `presence-secours.db` (et ses annexes) et `jvp.preferences` (et `.crc`) effacées au premier de : première sauvegarde réussie ; toute suppression (membre, groupe, créneau, contact, saison, purge, retrait d'un membre d'un groupe, suppression d'une séance, modification d'un créneau qui efface des séances) ; toute modification d'un membre (nom, prénom, date de naissance) ou d'un contact (nom, prénom, téléphone) ; toute restauration ; Tout effacer. Pas le nom d'un groupe ni le commentaire de séance.
- `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (`presence-illisible.db`, ou `presence.db` dans le cas `kept`) ; Tout effacer l'efface toujours.
- Toujours une liste blanche de noms fixes dans `expoLegacyFiles.ts`, des erreurs sans chemin, un effacement après l'opération qui le déclenche, jamais pendant une reprise (verrou de `runUpgrade`) ni tant que le témoin existe.

## Décisions

Plan validé par le porteur le 2026-12-05 (zone sensible). Décisions automatiques, toutes « à relire » :

- 2026-12-05 · Message du 111d après une reprise réussie depuis Paramètres ? Options : a) « Vos données ont été reprises » par-dessus l'accueil, « Continuer » y mène ; b) l'accueil sans message. Choix a (`offerResumeNotice`, indépendant du drapeau du démarrage ; `reprise.tsx` inchangé). Raison : maquette `reprendre-anciennes` (« après une réussite, l'écran Vos données ont été reprises »). **À relire.**
- 2026-12-05 · Retour pendant la recopie ? Options : a) sans effet (`usePreventRemove`, pas de flèche, boutons désactivés) ; b) retour à Paramètres, la recopie continuant. Choix a. Raison : comme Restauration ; un échec doit toujours s'afficher. **À relire.**
- 2026-12-05 · Reprise réussie mais promotion en copie de secours en échec (`restored` du 111m) ? Choix : même message que la réussite ; la ligne des Paramètres reste (l'ancienne base est toujours là). Raison : les données ont bien été reprises ; la cause est au journal. **À relire.**
- 2026-12-05 · Ancienne base vide ? Choix d'abord : l'accueil, sans message, comme au démarrage. **Changée après contradiction, décidée par le porteur le 2026-12-05** : après « Reprendre » réussi, « Vos données ont été reprises » s'affiche toujours, avec les comptes, zéros compris (maquette). Le message du démarrage (`isEmpty` du 111d) ne change pas.
- 2026-12-05 · Écran ouvert sans ancienne base (ligne périmée, lien) ? Choix : la carte d'échec unique. Raison : la séquence refuse sans rien toucher ; aucun message nouveau. **À relire.**
- 2026-12-05 · Écarts de la carte de Restauration avec la maquette ? Choix : props facultatives de `RestoreSummary` (`title`, `replaceAfter`, `lastSession`, `footnote`), sans copier le composant ; l'écran Restauration ne les passe pas et ne change pas. **À relire.**
- 2026-12-05 · Carte d'échec : composant local de l'écran (titre et « Rien n'a été modifié. ») plutôt que `RestoreRefusal`, dont la seconde phrase dit « Choisissez un autre fichier. » ; bouton « Annuler » en secondaire, sous la carte (la maquette ne montre que la carte et dit « le seul bouton Annuler »). **À relire.**
- 2026-12-05 · Retour pendant la vérification : l'écran se ferme tout de suite ; la vérification de la copie se termine en arrière-plan puis la confirmation reçoit « non » (rien n'est modifié, la copie est effacée). **À relire.**
- 2026-12-05 · Ligne des Paramètres : lecture en échec traitée comme « pas de ligne », sans message (`expoResumeSource` ne lève pas ; un rejet est rattrapé), et l'ancienne valeur est gardée pendant une nouvelle lecture (pas de clignement au retour sur l'onglet). **À relire.**

Corrections de la revue de sécurité du 2026-12-05 (conclusion « prêt »), toutes « à relire » :

- 2026-12-05 · Écran quitté pendant la vérification puis rouvert aussitôt : la carte d'échec s'affichait à tort (`LEGACY_RESUME_REFUSED_BUSY`, verrou encore tenu par la séquence quittée). Choix : la séquence en cours est gardée au niveau du module du hook ; un écran rouvert l'attend sur « Vérification… », puis lance la sienne (rien n'est lancé si l'écran est quitté pendant l'attente). **À relire.**
- 2026-12-05 · Fenêtre entre « Remplacer mes données » et l'affichage de l'état `restoring` : drapeau `confirmed` (ref et état) posé dès `confirm()` ; `cancel` ne fait plus rien (rend faux) et `leave` ne quitte pas ; `usePreventRemove(restoring || confirmed)` ; boutons désactivés et pas de flèche. Le drapeau est levé à la fin de la séquence (échec, refus : « Annuler » de la carte remarche ; réussite : l'accueil n'est pas bloqué). **À relire.**
- 2026-12-05 · Ligne des Paramètres : le `.catch(() => null)` est retiré. Une lecture en échec (jamais attendue) passe par `useLoaded`, écrit `LEGACY_RESUME_SOURCE_FAILED` au journal et cache la ligne (`loadFailed`), sans message à l'écran. **À relire.**
- Tests ajoutés pour la revue : StrictMode (un seul lancement, « oui » reçu, démontage « non », remontage), « non » sans effet après la confirmation, réouverture pendant la vérification, retour juste après la confirmation, état `rejected`, pas de clignement au retour sur l'onglet, ligne cachée sur une lecture en échec. Mutations vérifiées tuées : garde `started`, attente de la séquence précédente, `confirmed` dans `usePreventRemove`, garde de `cancel`, `keepPrevious`, `rejected`, `loadFailed`.

## Questions pour le porteur

Aucune.

## À reporter

- CHANGELOG : « Reprise : écran « Reprendre ? » et ligne « Reprendre les anciennes données » des Paramètres, qui reprennent les données de l'ancienne version mises de côté, avec résumé, confirmation et message « Vos données ont été reprises » (ticket 111n, EX-44, EX-22). »
- ARCHITECTURE : « `src/app/reprendre-anciennes.tsx` et `src/hooks/useLegacyResume.ts` (111n) : écran de la reprise depuis Paramètres, branché sur `resumeLegacy` (111m) ; `useResumeAvailable` lit `expoResumeSource()` pour la ligne des Paramètres (au retour sur l'onglet et après `notifyDataChanged`) ; `offerResumeNotice` (useUpgradeNotice.ts) ouvre le message du 111d après la réussite. »

## Résultats

- Fichiers : `src/app/reprendre-anciennes.tsx` (nouveau), `src/hooks/useLegacyResume.ts` (nouveau), `src/app/(tabs)/parametres.tsx`, `src/ui/RestoreSummary.tsx`, `src/hooks/useUpgradeNotice.ts`, `src/config/libelles/reprise.ts`, tests `src/appTests/legacyResumeScreen.test.tsx`, `src/appTests/legacyResumeScreenRaces.test.tsx`, `src/appTests/legacyResumeSettings.test.tsx` et `src/hooks/useLegacyResume.test.tsx`, cette fiche (11 fichiers ; au-delà de l'estimation de 7 à cause des tests ajoutés par la revue).
- Tests écrits d'abord et vus en échec : 13 pour l'écran (séquence du 111m imitée) et 4 pour ses courses (`legacyResumeScreenRaces.test.tsx`), 4 pour le hook en StrictMode (`useLegacyResume.test.tsx`), 8 pour la ligne des Paramètres (vraie `expoResumeSource` sans ancienne base : pas de ligne). Restauration, `RestoreSummary` et le message du 111d : tests existants inchangés et verts.
- `./scripts/test.sh` vert.
- Non vérifié : sur appareil (pas d'émulateur pour ce ticket) ; la séquence réelle du 111m n'est pas rejouée de bout en bout depuis l'écran (testée au 111m) ; enchaînement `dismissAll` / `replace('/')` / `push('/reprise')` vérifié sous Jest seulement ; geste de retour iOS pendant la recopie.
