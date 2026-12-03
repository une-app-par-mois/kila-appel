# 081c — Frise : libellé de la pastille du moment

Statut : fusionné dans le groupe (PR #229) · Jalon : 5b · Zone sensible : non (affichage de la frise) · Trivial : non

Dépend de : 081 (fusionné, PR #225 : `sessionMoment`) · Fichiers touchés (estimation du découpage du 081) : `src/domain/strip.ts` (197 lignes), `src/domain/strip.test.ts`, `src/ui/SessionStrip.tsx`, `src/config/libelles/accueil.ts`, `src/appTests/homeStrip.test.tsx`, cette fiche — 6 fichiers.

Créé à l'intégration du lot J5b-2 (2026-12-03), découpé du 081. **La PR du jalon 5b vers `main` attend ce ticket** : sans lui, la frise dit « Maintenant » quand la carte dit « Terminée » (EX-35).

## Contexte

La frise marque `now` la séance proposée ou en cours (`src/domain/strip.ts` : `isProposed || live`), libellée « Maintenant », même finie depuis des heures. Depuis le 081, la carte de la séance dit le moment (« Plus tard aujourd'hui », « En cours », « Terminée »). Le porteur veut que la pastille suive « la même logique » (séance de lancement du 2026-12-03) ; libellé : décision automatique, recommandation du 079 et du 081 : « En cours », « Plus tard », « Terminée » (mesurés au 081 : tiennent dans 72 dp à 13 pt).

## À lire

- Fiches 081 et 076 (largeur des pastilles : un mot de plus de 80 dp se coupe) ; maquette du 079 (pastille « En cours » dessinée)
- `src/domain/strip.ts`, `src/ui/SessionStrip.tsx`, `src/domain/occurrences.ts` (`sessionMoment`)

## Ce qui change

- La pastille de la séance du moment dit « En cours », « Plus tard » ou « Terminée », selon `sessionMoment` ; une séance enregistrée reste « Fait » (état stocké).
- Le libellé lu au lecteur d'écran suit.

## Critères d'acceptation

- [ ] Pour la même séance, la pastille et le titre de la carte disent la même chose (EX-35, EX-09).
- [ ] Aucun libellé coupé dans la pastille, en taille de texte normale et grande (NF-05, NF-06, fiche 076).

## Tests attendus

- Jest (vus en échec d'abord) : domaine (`strip.test.ts`), un cas par moment et par borne ; écran (`homeStrip.test.tsx`).
- Émulateur seul (`emulator-5554`, 411x914, `adb install -r`) : capture de la frise ; parcours Maestro qui lisent la pastille « Maintenant ».
- `./scripts/test.sh` vert.

## Hors périmètre

- La carte (081, 081b).

## Questions prévues

- Libellé exact de la pastille : décision automatique (recommandation ci-dessus).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Libellé de la pastille du moment | « En cours », « Plus tard », « Terminée » ; reprendre les titres de la carte (« Plus tard aujourd’hui » trop long) | « En cours », « Plus tard », « Terminée » | Recommandation du 079 et du 081 ; « En cours » et « Terminée » sont les mots de la carte, « Plus tard » tient dans la pastille (fiche 076) | à relire |
| Séance préparée, proposée, avant son début : la carte dit « Plus tard aujourd’hui », la pastille ? | « Préparée » (inchangé, EX-36) ; « Plus tard » | « Préparée », avec la bordure de la séance du moment et sans l’appui long « Annuler la séance » (comme les autres pastilles du moment, 062b) ; état `preparedNow`. Une préparée qui n’est pas la séance du moment reste comme avant | Choix du porteur | décidée par le porteur le 2026-12-03 |
| Critère « la pastille et le titre de la carte disent la même chose » | appliquer partout ; exception pour la préparée | Même chose, sauf « Préparée » pour une séance préparée avant son début | Décision du porteur du 2026-12-03 (ligne précédente) | décidée par le porteur le 2026-12-03 |
| Couleur du mot « Préparée » de la séance du moment | encre, comme les autres pastilles du moment ; texte secondaire, comme « Préparée » | encre (même aspect que les pastilles du moment, bordure comprise) | Le porteur la rattache à la séance du moment ; un seul aspect pour la séance du moment | à relire |
| Deux séances en cours en même temps : celle qui n’est pas sur la carte | « En cours » ; « À venir » ou « Appel manquant » | « En cours » | Ce qu’elle était sous « Maintenant » ; le moment dit vrai pour les deux | à relire |
| Séance terminée un autre jour proposée sur la carte (« Terminée · Lundi 24 nov. ») | « Terminée » seul ; avec la date | « Terminée » seul | La pastille montre déjà sa date ; la pastille (92 dp de large, environ 76 dp utiles) ne tient pas plus | à relire |
| Aspect des trois pastilles du moment | bordure épaisse de « Maintenant » (maquette) pour les trois ; aspect propre à chacune | même bordure pour les trois | La maquette ne dessine que la séance du moment ; aucun aspect nouveau sans validation | à relire |
| Représentation dans le domaine | remplacer l’état `now` de `StripState` par `live`, `later`, `ended` ; garder `now` et ajouter un champ moment | trois états | Un état, un libellé : `labels.strip.states[state]` suffit, sans cas particulier dans l’écran | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : « Frise : la pastille de la séance du moment dit « Plus tard », « En cours » ou « Terminée », comme la carte, au lieu de « Maintenant » (081c, EX-35, EX-09). »
- ARCHITECTURE (domaine, `strip.ts`) : « `StripState` : l’état `now` devient `live`, `later` ou `ended`, calculé par `sessionMoment` (081c). »

## Résultats

- Jest : 15 tests vus en échec avant le code (domaine, écran, annulation, textes), puis verts ; `./scripts/test.sh` vert (4 677 tests). Nouveaux : bornes 17:29 / 17:30 / 18:59 / 19:00 (Plus tard, En cours, En cours, Terminée) ; écran « Plus tard » et « Terminée » avec le titre de la carte ; libellés égaux à ceux de la carte.
- Émulateur (`emulator-5554`, APK de version, `adb install -r`) : jeu « calendrier », pastille « En cours » (Poussins), puis, la séance annulée, « Plus tard » (Benjamins), à 411x914 et à 320 dp de large ; aucun libellé coupé (largeur des pastilles fixe, 92 dp).
- Maestro : aucun parcours ne lisait la pastille « Maintenant » (les mentions de `.maestro/` visent la carte) ; `seance-annulee` et `seance-preparee` rejoués : 2/2 réussis.
- Non vérifié : « Terminée » à l’émulateur (aucun jeu fictif ne la donne sans attendre la fin d’une séance) ; grande taille de texte à l’émulateur (consigne : taille 1,0 ; la pastille s’élargit avec le texte) ; lecteur d’écran réel (libellé vérifié en Jest seulement) ; iOS.
- Correction (décision du porteur du 2026-12-03, revue) : Jest vu en échec d’abord (3 tests : domaine `preparedNow`, bordure à l’écran, pas d’appui long), puis vert ; correspondance moment → état par un `Record` exhaustif (plus de conversion forcée).
- Émulateur, correction (APK de version, `adb install -r`) : Benjamins, séance du moment, préparée avant son début → pastille « Préparée » avec la bordure du moment, la carte dit « Plus tard aujourd’hui ». À `font_scale` 1.3, « Plus tard » et « Préparée » sont entiers (la pastille, à droite, déborde de l’écran par le défilement, pas par le texte) ; `font_scale` remis à 1.0 et vérifié, écran à 411x914. « Terminée » reste vérifié en Jest seulement.
