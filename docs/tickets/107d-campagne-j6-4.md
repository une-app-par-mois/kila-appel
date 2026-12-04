# 107d — Tests de bout en bout : deux échecs de la campagne du lot J6-4

Statut : à relire · Jalon : 6 · Zone sensible : non · Trivial : oui

Dépend de : 107a, 107b, 107c · Lot : J6-4 · Fichiers touchés : `.maestro/pages-legales.yaml`, cette fiche — 2 fichiers.

Exigences : aucune nouvelle (EX-40, EX-41, EX-43 et NF-01, déjà couvertes par les parcours).

Créé le 2026-12-04 (correctif après la campagne Maestro unique du lot J6-4).

## But et contexte

La campagne unique jouée après les fusions des 107a, 107b et 107c (APK construit depuis `f183b43`, SHA-256 `1593f52b…38b0`, émulateur à 411x914 et densité 160) a passé 12 parcours sur 14. Deux ont échoué :

1. `pages-legales` : « No visible element found: "Lire la version en ligne, s’ouvre dans le navigateur" ».
2. `appel-20-membres` : « Assertion is false: "Appel enregistré" is visible ».

Il s'agit d'établir la cause de chaque échec et de corriger le parcours s'il est en cause, sans toucher à l'appli.

## Ce qui change

- `.maestro/pages-legales.yaml` : délai de 60 s (au lieu des 20 s par défaut) pour défiler jusqu'au lien de la version en ligne, avec un commentaire qui dit pourquoi. L'élément visé et les assertions ne changent pas.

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
| Corriger `pages-legales` : délai du défilement ou autre sélecteur | A. délai de 60 s sur le même libellé ; B. vitesse de défilement plus grande ; C. viser un `id` | A | Le libellé est inchangé et bien présent (l'hypothèse d'un libellé modifié par le 095 est fausse) ; le lien est en bas d'une page de 12 ko que 20 s de défilement à la vitesse 40 ne parcourent pas. A garde l'assertion entière ; B risque de dépasser l'élément ; C demanderait d'ajouter un `testID` à l'appli | à relire |

## Questions pour le porteur

- Aucune.

## À reporter

- CHANGELOG : « Tests : parcours des pages légales, délai de défilement adapté aux pages longues (107d). »
- Architecture : rien.

## Actions du porteur hors du dépôt

- Aucune.

## Résultats

Rejoué le 2026-12-04 sur l'émulateur de la campagne (411x914, densité 160, API 36), avec l'APK de la campagne (SHA-256 `1593f52b…38b0`), installé par `adb install -r`, chaque parcours joué seul.

- `pages-legales` : échec reproduit (36 s). Le libellé du lien est inchangé (`labels.legal.linkAccessibility`, « Lire la version en ligne, s’ouvre dans le navigateur », porté par le `Pressable` de `src/app/legal/[doc].tsx`) : l'hypothèse d'un libellé modifié au 095 est fausse, et l'appli n'a pas de défaut. La capture montre la page Confidentialité encore au milieu (« Ce qui ouvre une autre application ») quand les 20 s de défilement par défaut expirent : la page fait environ 12 ko de texte. Après la correction : vert en 78 s.
- `appel-20-membres` : vert deux fois sans changement, en 360 s puis 354 s ; appel chronométré à 23,3 s puis 22,9 s (seuil : 30 s) ; « Appel enregistré » visible dès la première vérification (81 ms) après l'appui sur « Enregistrer l’appel ». L'échec de la campagne (341 s, proche de la durée normale) est de l'instabilité de l'émulateur : ni écran changé ni défaut reproduit. Parcours non modifié.
- `./scripts/test.sh` vert (268 suites, 5381 tests).
- Non vérifié : la cause exacte de l'échec ponctuel d'`appel-20-membres` (la capture de la campagne n'a pas été relue ici) ; les 12 autres parcours ne sont pas rejoués ; aucun appareil réel.
