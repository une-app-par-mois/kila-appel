# 066e — Texte « ne peut plus être enregistré » : appel bloqué, préparation, carte sans groupe

Statut : fusionné dans le groupe (PR #202) · Jalon : 5 · Zone sensible : non (choix de texte à l'affichage ; aucune lecture ni écriture changée) · Trivial : non

Dépend de : **065**, **066c** · Fichiers touchés : `src/app/appel.tsx` (le texte du refus y est choisi, l. 108-112), `src/ui/RollCallPreparation.tsx` (`start()`, l. 134-141), `src/ui/RollCallEntry.tsx` (carte « Appel en cours », l. 67-69), `src/config/libelles/appel.ts`, `src/appTests/rollCallSameSession.test.tsx`, `src/appTests/draft.test.tsx`, cette fiche — 7 fichiers

Découpé du 066d le 2026-12-02 (décision du porteur). Lot J5-3, en parallèle du 066d (aucun fichier commun) ; `src/hooks/useRollCallTarget.ts` ne change pas.

## Contexte

Reports du 065 et du 066c :

- **Écran d'appel bloqué** par le brouillon de la même séance devenu impossible à reprendre : `appel.tsx` affiche `labels.draft.inProgress` (« Reprenez-le »), alors que le bouton « Reprendre » est déjà masqué. Il doit afficher `notRecordable`. `blockingDraft` porte déjà `slotId`, `date` et `resumable` ; `target` vaut `null` au refus, donc la comparaison se fait avec `params.creneau` et `params.date`.
- **`otherDraft` de la préparation** (`start()`) : même texte erroné. Le prédicat existe déjà, `blockedBy()` (l. 144-147, 065, pour `save()`) : `start()` le réutilise. Cas réel : la séance commence entre l'ouverture et l'appui.
- **Carte « Appel en cours » d'un brouillon sans aucun groupe** (créneau nommé, groupes supprimés, 066c) : elle dit « Ce groupe n’est plus actif… » alors qu'aucun groupe n'est affiché.

## Décision du porteur (2026-12-02)

Carte : « Cet appel ne peut plus être repris, seulement abandonné. » (nouvelle clé de `labels.draft`, par exemple `unresumableNoGroup`) **quand le brouillon n'a plus aucun groupe**. `unresumable` et `unresumableMany` restent dans les autres cas. Options écartées : texte neutre dès que la carte dit le créneau ; garder le texte.

## Critères d'acceptation

- [ ] Appel bloqué et préparation : `notRecordable` pour le brouillon de la même séance (créneau non nul, même date) qui ne peut plus être repris ; texte actuel sinon (EX-14, Q16).
- [ ] Carte : le nouveau texte quand `draft.groups` est vide ; textes actuels sinon.
- [ ] Aucune lecture ni écriture changée ; aucun nom dans un message ni un journal (ABS-04).

## Tests attendus

Vraie base, jeu fictif, créneau à deux groupes dont un archivé (sinon `NOT_FOUND` passe avant) :

- `rollCallSameSession.test.tsx` : appel bloqué → `notRecordable`, pas de « Reprendre », pas de `inProgress` ; préparation dont la séance commence avant l'appui → `notRecordable`.
- `draft.test.tsx` : carte d'un créneau nommé sans groupe restant → nouveau texte ; brouillon avec un groupe archivé → `unresumable`.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Nom de la clé du texte de la carte sans groupe | `unresumableNoGroup` ; autre nom | `labels.draft.unresumableNoGroup`, à côté de `unresumable` et `unresumableMany` | Nom proposé par la fiche, voisin des deux autres | à relire |
| Comment l'écran d'appel bloqué reconnaît le brouillon de sa séance | Comparer avec `params.creneau` et `params.date` ; relire le brouillon | `creneau` lu comme le hook (`/^\d+$/`, puis `Number`), égal à `blockingDraft.slotId`, et même `date`, brouillon non repris (`!resumable`) ; un brouillon d'appel sans créneau (`slotId` nul) n'est pas celui de la séance | La fiche le prévoit (`target` vaut `null` au refus) ; aucune lecture de plus, `useRollCallTarget.ts` inchangé ; lecture du hook (`id()`) : `creneau=0x7` n'est pas le créneau 7. Pas de test pour ce cas : il exige un lien fabriqué | à relire ; changée après revue (`/^\d+$/` ajouté) |
| Prédicat partagé dans la préparation | Réutiliser `blockedBy()` tel quel ; en extraire le test | `stuckHere()` extrait de `blockedBy()`, lu par `blockedBy()` (texte `sameSession` sinon) et par `start()` (texte `inProgress` sinon) | `blockedBy()` rend `sameSession` par défaut, faux pour `start()` qui garde `inProgress` pour un autre appel | à relire |
| Texte quand le brouillon d'un **autre** appel bloque et ne peut plus être repris (écran d'appel bloqué, `start()` de la préparation) ; défaut antérieur relevé par la revue | Garder `inProgress` (« Reprenez-le ou abandonnez-le depuis l’accueil. ») ; variante sans « Reprenez-le » | Nouvelle clé `labels.draft.inProgressUnresumable` : « Un appel est en cours : {nom}, {date}. Abandonnez-le depuis l’accueil. » | « Reprendre » est masqué et l'accueil n'offre que « Abandonner » ; même début que `inProgress` | à relire ; ajoutée après revue |
| Test du brouillon d'un groupe archivé (critère de la fiche) | Nouveau test ; compléter celui qui existe | Test existant « brouillon d'un groupe archivé » complété : `unresumable` affiché, pas le nouveau texte | Même montage, pas de doublon | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : texte juste quand l'appel en cours ne peut plus être enregistré, aussi pour l'écran d'appel bloqué et la préparation ; carte sans groupe (Q16).
- Architecture : rien.

## Résultats

- `src/app/appel.tsx` : `notRecordable` quand le brouillon qui bloque est celui de la séance demandée et ne peut plus être repris (le bouton « Reprendre » était déjà masqué).
- `src/ui/RollCallPreparation.tsx` : `start()` affiche `notRecordable` dans le même cas (`stuckHere()`, partagé avec `blockedBy()`).
- `src/ui/RollCallEntry.tsx` et `src/config/libelles/appel.ts` : nouvelle clé `labels.draft.unresumableNoGroup`, affichée quand `draft.groups` est vide.
- `src/app/appel.tsx` et `src/ui/RollCallPreparation.tsx` (revue) : `inProgressUnresumable` quand le brouillon d'un autre appel ne peut plus être repris.
- Tests (vus en échec avant le code) : `rollCallSameSession.test.tsx` (appel bloqué ; préparation dont la séance commence avant l'appui ; ABS-04 étendu aux nouveaux textes ; revue : appel du créneau B bloqué par le brouillon non repris du créneau A, et préparation du créneau B commencée avant l'appui), `draft.test.tsx` (carte sans groupe ; carte d'un groupe archivé sans le nouveau texte).
- Aucune lecture ni écriture changée ; `useRollCallTarget.ts` inchangé ; 7 fichiers.
- Non vérifié : affichage sur un téléphone.
