# 057 — Historique : séances annulées et non planifiées, rétablir

Statut : fait (PR #182 vers `main` ; PR #172 dans le groupe) · Jalon : 4 · Zone sensible : non (lecture et écran ; rétablir est écrit par le 054) · Trivial : non

Dépend de : **054b** (`useSessionState` vient du 054a ; aucun écran du 055 au 057 avant le 054b ; 054 découpé le 2026-11-30), **056** (`MissingCalls.tsx`, bouton « Annuler ») · Fichiers touchés : `src/data/sessionsHistoryRepo.ts` (nouveau : `history` sorti de `sessionsRepo.ts`, 299 lignes ; états et groupes joints), `src/data/sessionsHistoryStates.test.ts` (nouveau ; `sessionsHistory.test.ts` est à 283 lignes), `src/data/sessionsRepo.ts` (`history` délègue ; nom de groupe joint au lieu du plus petit identifiant, l. 66-68), `src/hooks/useHistory.ts`, `src/app/(tabs)/historique.tsx`, `src/app/seances/[id].tsx` (séance annulée ou non planifiée), `src/ui/ClosedSession.tsx` (nouveau : « Rétablir la séance »), `src/config/libelles/historique.ts`, `src/appTests/historyStates.test.tsx` (nouveau) — 9 fichiers

Découpé le 2026-11-30 (séance de découpage du jalon 4). Lot prévu : J4-5.

## Contexte

Maquettes « Historique » (lignes grises « Annulée », « Non planifiée ») et « Séance annulée : rétablir ». L'historique ne lit que les séances enregistrées (`sessionsRepo.ts` l. 220, 250) et nomme le groupe de plus petit identifiant.

## À lire

- `design/maquettes/` : « Historique », « Séance annulée : rétablir » (mises à jour le 2026-11-30) ; `design/CHARTE.md` (texte gris)
- Fiches 013 (historique), 054, 056 ; `docs/PRD.md` EX-16, EX-17, EX-18, EX-38

## Ce qui change

- Historique : les séances **annulées** et **non planifiées** de la période apparaissent à leur date (jusqu'à aujourd'hui ; une séance à venir annulée se voit sur la frise, 060), en gris, « Annulée · Poussins mercredi » et « Non planifiée · Adultes jeudi », **sans motif** (Q7) ; une séance préparée n'apparaît pas (EX-36) ; le filtre par groupe s'applique.
- Séance commune : groupes joints (« Poussins et Benjamins »), dans l'historique et le détail.
- Appel manquant de l'historique : bouton « Annuler » sur la ligne, comme l'accueil (056, Q5).
- Appui sur une ligne annulée ou non planifiée : écran « Rétablir la séance » (`src/ui/ClosedSession.tsx` dans `seances/[id].tsx`) : « Cette séance est marquée annulée. Elle ne réclame pas d'appel et ne compte pas dans les statistiques. » (ou « non planifiée »), bouton « Rétablir la séance » ; après rétablissement, retour à l'historique : la date redevient un appel manquant ou à venir, une préparation revient intacte (054).

- Reports du lot J4-2 (051, fusionné) : `src/hooks/useHistory.ts` filtre les appels manquants sur `m.groupId` (premier groupe actif seulement) : passer à `m.groupIds` (`MissingRollCall.groupIds`, 051), pour le filtre par groupe **et** pour `recentGroups` (groupes proposés dans le filtre) ; retirer le `slot as WeeklySlot` de `useHistory.ts` (l. 113) sur le type `Slot` à deux cas du 049b.
- Reports du lot J4-3 (054a, fusionné) :
  - `get` (`sessionStatesRepo`, 054a) rend l'état d'une séance d'une saison inactive alors que toute écriture y répond `NOT_FOUND` : masquer « Rétablir » hors de la saison active.
  - Refus `DRAFT_IN_PROGRESS` au rétablissement pendant l'appel de la séance : texte selon Q16 (`docs/QUESTIONS.md`).
- Report du lot J4-7 (056, fusionné, PR #168) : **risque actuel** : jusqu'à ce ticket, une annulation ou une non-planification faite par erreur (« Que s'est-il passé ? », carte « Maintenant » ou appel manquant de l'accueil) ne se défait pas à l'écran ; « Annuler » est caché sur la ligne de l'appel en cours (décision du porteur du 2026-12-01) : l'historique fait de même ; bouton de ligne avec la variante et le libellé lecteur d'écran du 056 (« Annuler, <groupes>, <date> · <heure> »).

## Critères d'acceptation

- [ ] EX-16, EX-38 : séances annulées et non planifiées distinguées dans l'historique, sans motif ; jamais dans les statistiques.
- [ ] EX-38 : rétablir depuis l'historique ; une séance passée rétablie redevient un appel manquant.
- [ ] Séance commune nommée par tous ses groupes.
- [ ] Report du lot J4-2 : un appel manquant d'un créneau commun apparaît sous le filtre de chacun de ses groupes.
- [ ] NF-05, NF-06 (« Annulée » écrit, pas seulement gris) ; écran comparé à la maquette, écarts listés dans la PR.

## Tests attendus

- `src/data/sessionsHistoryStates.test.ts` : états lus, préparée absente, filtre par groupe, groupes joints.
- `src/appTests/historyStates.test.tsx` : lignes grises, écran « Rétablir la séance », retour en appel manquant, bouton « Annuler » d'un appel manquant.

## Hors périmètre

- Frise (060).

## Questions prévues

Séance de découpage du jalon 4 (2026-11-30) : Q7 reportée (« · vacances » retiré de la maquette).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Motif d'une séance non planifiée (Q7) | Motif libre ; aucun | Aucun motif, dans l'historique comme ailleurs | ABS-03 ; choix du porteur | décidée par le porteur le 2026-11-30 |
| Séance à venir annulée dans l'historique | Affichée ; jusqu'à aujourd'hui seulement | Jusqu'à aujourd'hui ; la frise (060) montre les séances à venir | L'historique ne liste que le passé (EX-16) | prévue, à relire |
| Fichier plein (`sessionsRepo.ts`, 299 lignes) | Ajouter ; sortir `history` | `src/data/sessionsHistoryRepo.ts` | Fichiers de 300 lignes au plus | remplacée : `sessionsRepo.ts` n'a que 204 lignes, voir ligne suivante |
| Où lire les séances fermées | `sessionsRepo.ts` ; nouveau `sessionsHistoryRepo.ts` | `sessionsRepo.ts` : `closedHistory`, `getClosed`, `hasClosed` (296 lignes) ; `history()` et `get()` gardent leur contrat « enregistrées seulement » | Le fichier avait la place ; un fichier de moins | à relire |
| Découpage (décision du porteur du 2026-12-01 : l'historique autorisé dans le garde-fou EX-14 pour cacher « Annuler » sur la ligne de l'appel en cours, 11 fichiers) | Un ticket ; 057 + 057b | 057 : séances fermées, groupes joints, rétablir, reports J4-2 et J4-3 (10 fichiers) ; **057b** : « Annuler » sur l'appel manquant de l'historique, caché pendant l'appel en cours, `historique.tsx` ajouté à la liste autorisée de `src/staticChecks.test.ts` | Plus de 10 fichiers : découpé avant | à relire |
| Route de l'écran « Rétablir la séance » | `/seances/[id]` ; nouvelle route | `/seances/[id]` rend `ClosedSession` pour une séance annulée ou non planifiée ; rétablir par `sessionStatesRepo.restore` (dépôt des états inchangé) | Une ligne de l'historique a déjà un identifiant de séance | à relire |
| Lignes fermées de l'historique | Selon la période ; toutes | Date ≤ aujourd'hui, toute la journée ; préparées absentes (EX-36) ; filtre par groupe sur `session_groups` ; toutes périodes, saisons passées comprises ; leurs groupes proposés au filtre « 30 derniers jours » (`include` de `listForHistory`) | Même règle que les séances enregistrées | à relire |
| Texte d'une ligne fermée | Avec heure ou motif ; sans | « Annulée · Poussins mercredi » / « Non planifiée · … », « Annulée » en Texte secondaire 600 (prop `prefix` de `ListRow`) ; sous-titre « Mer. 12/11 » sans heure ni motif (Q7) | Maquette Historique ; NF-06 : l'état est écrit | à relire |
| Écran « Rétablir la séance » | — | Comme la maquette : titre = groupes joints, sous-titre « Mer. 03/12/2026 · Annulée » (état en Texte secondaire 600), carte du message, bouton secondaire « Rétablir la séance » | Maquette | à relire |
| Nom d'une séance commune | Groupe de plus petit identifiant ; groupes joints | Noms joints de ses groupes restants (`sortGroups`, `joinFr`, comme la carte « Maintenant »), dans l'historique, le détail et « Rétablir » ; « Groupe supprimé » s'il n'en reste aucun. `HistorySession.groupId` garde le plus petit identifiant (contrat inchangé) | Critère d'acceptation | en attente du porteur (Q17, élargie à l'historique, au détail et à « Rétablir » à l'intégration) |
| Groupes qui nomment une séance fermée | Tous les groupes restants ; groupes actifs seulement | Groupes **actifs** restants, comme « Que s'est-il passé ? » (056), pour qu'une même séance ne porte pas deux noms ; aucun actif : tous les groupes restants (archivés compris) ; aucun : « Groupe supprimé ». Les séances enregistrées (historique, détail) gardent tous leurs groupes, archivés compris (c'est le passé) | Contradicteur | changée après contradiction |
| Bouton « Rétablir » d'une séance qui n'est plus due | Affiché, refus à l'appui ; masqué | Masqué : saison inactive, créneau supprimé (ou sans groupe actif), date qui n'est plus une séance du créneau (`isDue`, mêmes contrôles que le 054a ; report J4-3) | Une action vouée au refus n'est pas proposée | à relire |
| Refus à l'appui | — | `ALREADY_RECORDED` (texte des erreurs) ; `NOT_FOUND`, `NOT_A_SLOT_SESSION`, `DATE_OUTSIDE_SEASON` (« Cet élément n'existe plus. ») : message puis bouton retiré ; `DRAFT_IN_PROGRESS` : texte actuel « Un autre appel est en cours. », bouton gardé (Q16 en attente) | Comme « Que s'est-il passé ? » (056) | en attente du porteur (Q16) |
| Pendant l'écriture | — | Bouton désactivé, un seul appui, `usePreventRemove` ; l'écran parent (`seances/[id].tsx`) est marqué « en cours » **avant** l'écriture (défait si elle échoue) : la séance reste affichée même si le rechargement finit avant la fin de l'écriture, sans « Cet élément n'existe plus. ». Rétablir appelle `sessionStatesRepo(...).restore` puis `notifyDataChanged`, sans relire l'état (`useSessionState` abandonné : lecture inutile, journal `SESSION_STATE_LOAD_FAILED` à tort) | Comme le 056 et le détail (013) ; revue du code | à relire |
| Confirmation avant de rétablir | Oui ; non | Non | Rien de visible n'est effacé (054a F2, ABS-05) | à relire |
| Retour après « Rétablir la séance » | — | Écran précédent, sinon l'historique (ouvert par son adresse), sans message | Décision du porteur du 2026-12-01 (écart de maquette validé) | décidée par le porteur le 2026-12-01 |
| État vide de l'historique | Selon les appels seuls ; séances fermées comprises | Masqué s'il existe une séance fermée jusqu'à aujourd'hui (`hasClosed`) | Sinon une ligne existante serait cachée derrière « Aucun appel enregistré » | à relire |
| Politique de confidentialité, déclarations | Mise à jour ; inchangées | Inchangées (ABS-08) : aucun champ ni donnée nouvelle, lecture de lignes existantes | — | à relire |
| Test d'écran : `waitFor` imbriqué | — | Pas de `findAll…` dans un `waitFor` (`historyStates.test.tsx`) : il laissait les tests suivants du fichier sans rendu | Constat pendant le ticket | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : Historique : séances annulées et non planifiées affichées à part, rétablissables ; séance commune nommée par tous ses groupes (F-13, EX-16, EX-38).
- Architecture : `src/ui/ClosedSession.tsx` (écran « Rétablir la séance », rendu par `seances/[id].tsx`) ; `sessionsRepo.ts` lit aussi les séances fermées (`closedHistory`, `getClosed`, `hasClosed`) et nomme une séance par tous ses groupes (`sessionsHistoryRepo.ts` non créé).
- **057b** (lot suivant, requis avant la PR du jalon vers `main`) : « Annuler » sur la ligne d'un appel manquant de l'historique, comme l'accueil (056, Q5 ; variante et libellé lecteur d'écran du 056 : « Annuler, <groupes>, <date> · <heure> »), caché sur la ligne de l'appel en cours (décision du porteur du 2026-12-01) ; `src/app/(tabs)/historique.tsx` ajouté à la liste autorisée de `src/staticChecks.test.ts` (l. ~267-284, commentaire « 057b : créneau et date de l'appel en cours seulement, pour cacher « Annuler » » ; le fichier est à 300 lignes : compenser une ligne sans retirer de contrôle) ; un test ; sa fiche. Jusque-là, une annulation faite par erreur se défait depuis l'historique (ce ticket).
- À vérifier sur le téléphone : le passage aux groupes joints se voit sur les séances enregistrées existantes d'un créneau commun (historique et détail : « Aînés et Poussins » au lieu d'un seul groupe).
- Ne pas tester sur le téléphone une séance préparée, annulée puis rétablie avant le 055b (préparation revenue intacte, écran d'appel).
- Écarts de maquette à lister dans la PR : retour sans message après « Rétablir la séance » (au lieu de l'accueil de la maquette, décision du porteur du 2026-12-01) ; bouton « Rétablir la séance » masqué quand la séance n'est plus due (saison inactive, créneau supprimé ou sans groupe actif, date hors du créneau) ; bouton « Annuler » des appels manquants de l'historique reporté au 057b.
- `src/data/sessionsRepo.ts` est à 299 lignes : le prochain ticket qui y ajoute doit le scinder (par exemple `sessionsHistoryRepo.ts`).
- Une séance à venir annulée ne se rétablit qu'au 060 (frise) : l'historique s'arrête à aujourd'hui.
