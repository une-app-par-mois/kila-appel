# 107d — Tests de bout en bout : deux échecs de la campagne du lot J6-4

Statut : fusionné dans le groupe (PR #268) · Jalon : 6 · Zone sensible : non · Trivial : oui

Dépend de : 107a, 107b, 107c · Lot : J6-4 · Fichiers touchés : `.maestro/pages-legales.yaml`, `.maestro/appel-20-membres.yaml`, cette fiche — 3 fichiers.

Exigences : aucune nouvelle (EX-40, EX-41, EX-43 et NF-01, déjà couvertes par les parcours).

Créé le 2026-12-04 (correctif après la campagne Maestro unique du lot J6-4).

## But et contexte

La campagne unique jouée après les fusions des 107a, 107b et 107c (APK construit depuis `f183b43`, SHA-256 `1593f52b…38b0`, émulateur à 411x914 et densité 160) a passé 12 parcours sur 14. Deux ont échoué :

1. `pages-legales` : « No visible element found: "Lire la version en ligne, s’ouvre dans le navigateur" ».
2. `appel-20-membres` : « Assertion is false: "Appel enregistré" is visible ».

Il s'agit d'établir la cause de chaque échec et de corriger le parcours s'il est en cause, sans toucher à l'appli.

## Ce qui change

- `.maestro/pages-legales.yaml` : délai de 60 s (au lieu des 20 s par défaut) pour défiler jusqu'au lien de la version en ligne, avec un commentaire qui dit pourquoi. L'élément visé et les assertions ne changent pas.
- `.maestro/appel-20-membres.yaml` : le chronomètre NF-01 s'arrête sur l'invitation « Premier appel enregistré » au lieu de « Appel enregistré », affiché 1,2 s seulement ; seuil de 30 s inchangé, ces 1,2 s comprises.

## Critères d'acceptation

- [x] La cause de chaque échec est établie (défaut de l'appli, écran changé, délai ou instabilité).
- [x] Aucun fichier de l'appli n'est modifié.
- [x] `pages-legales` et `appel-20-membres` passent sur l'émulateur avec l'APK de la campagne.
- [x] `./scripts/test.sh` vert.

## Tests attendus

- Les deux parcours rejoués seuls sur l'émulateur (pas de test Jest : fichiers de test eux-mêmes).

## Hors périmètre

- Les 12 autres parcours de la campagne.
- Toute modification de l'appli.

## Questions prévues

- Aucune.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Corriger `pages-legales` : délai du défilement ou autre sélecteur | A. délai de 60 s sur le même libellé ; B. vitesse de défilement plus grande ; C. viser un `id` | A | Le libellé est inchangé et bien présent (l'hypothèse d'un libellé modifié par le 095 est fausse) ; le lien est en bas d'une page de 12 ko que 20 s de défilement à la vitesse 40 ne parcourent pas. A garde l'assertion entière et c'est la solution la plus simple à défaire. B marcherait aussi : le lien est en bas de page, le défilement s'arrête en butée et ne peut pas le dépasser ; mais A change moins le comportement du parcours. C demanderait d'ajouter un `testID` à l'appli | à relire |
| `appel-20-membres` : instabilité, ou course entre le parcours et l'appli | A. parcours inchangé (instabilité) ; B. chronomètre arrêté sur l'écran stable qui suit, l'invitation « Premier appel enregistré », seuil de 30 s gardé sans retrancher les 1,2 s ; C. vérification non bloquante de « Appel enregistré » en plus | B (au lieu de A) | Contradiction retenue : « Appel enregistré » ne reste que 1,2 s (`SAVED_DELAY_MS`, `src/hooks/useSavedReturn.ts`) ; la capture de la campagne montre l'invitation déjà affichée au moment de la vérification (l'appui sur « Enregistrer » a pris 1,3 s à se stabiliser chez Maestro). L'invitation ne s'ouvre qu'après un enregistrement réussi, et l'Historique « 17/20 présents » est vérifié juste après : la preuve de l'enregistrement reste. La mesure est plus stricte (1,2 s de plus comptées). C écarté : une vérification qui ne peut pas échouer ne prouve rien ; le message est couvert par Jest (`src/appTests/rollCall.test.tsx`, « EX-13 EX-15 enregistrer… » ; `src/appTests/backupReminder.test.tsx`, « EX-21 « Appel enregistré » 1,2 s… ») | changée après contradiction |

## Questions pour le porteur

- Aucune.

## À reporter

- CHANGELOG : « Tests : parcours des pages légales, délai de défilement adapté aux pages longues ; appel de 20 membres chronométré jusqu'à l'invitation qui suit l'enregistrement (107d). »
- Architecture : rien.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

Rejoué le 2026-12-04 sur l'émulateur de la campagne (411x914, densité 160, API 36), avec l'APK de la campagne (SHA-256 `1593f52b…38b0`), installé par `adb install -r`, chaque parcours joué seul.

- `pages-legales` : échec reproduit (36 s). Le libellé du lien est inchangé (`labels.legal.linkAccessibility`, « Lire la version en ligne, s’ouvre dans le navigateur », porté par le `Pressable` de `src/app/legal/[doc].tsx`) : l'hypothèse d'un libellé modifié au 095 est fausse, et l'appli n'a pas de défaut. La capture montre la page Confidentialité encore au milieu (« Ce qui ouvre une autre application ») quand les 20 s de défilement par défaut expirent : la page fait environ 12 ko de texte. Après la correction : vert en 78 s.
- `appel-20-membres`, premier examen : vert deux fois sans changement, en 360 s puis 354 s ; appel chronométré à 23,3 s puis 22,9 s. Conclu d'abord à de l'instabilité.
- `appel-20-membres`, après contradiction : la capture de la campagne (`~/.maestro/tests/2026-12-04_130511/appel-20-membres/`, étape 240) montre déjà l'invitation « Premier appel enregistré » quand Maestro cherche « Appel enregistré ». Le journal le confirme : l'appui sur « Enregistrer l’appel » part à 13:10:49,09 et Maestro ne voit l'écran changer qu'à 13:10:50,40, soit 1,3 s, plus que les 1,2 s d'affichage du message ; la vérification échoue à 13:10:55,70. C'est une course entre le parcours et l'appli, pas un défaut de l'appli. Parcours corrigé, puis rejoué : vert en 375 s, appel chronométré à 24,4 s jusqu'à l'invitation (seuil : 30 s), puis Historique « Groupe E2E, … 17/20 présents » vérifié.
- `./scripts/test.sh` vert (268 suites, 5381 tests).
- Non vérifié : les 12 autres parcours ne sont pas rejoués ; aucun appareil réel. L'invitation ne s'ouvre que si la lecture de ses réglages finit en 1,2 s (`useSavedReturn`) : sur un émulateur très chargé, elle pourrait ne pas venir, et le parcours échouerait ; il en dépendait déjà avant ce ticket.
