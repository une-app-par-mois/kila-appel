# 101 — Fiche Google Play dans le dépôt : textes, notes de revue, captures, visuel (mise à jour de la fiche de `com.jitavision.presence`)

Statut : en revue (branche `ticket/101-fiche-play`) · Jalon : 6 · Zone sensible : non (aucune donnée réelle : chaque capture vérifiée) · Trivial : non

Dépend de : 095 (pages légales dans les captures) · Lot : J6-5 · Fichiers touchés : `store/android/fr-FR/title.txt`, `short-description.txt`, `full-description.txt`, `review-notes.txt`, `.maestro/captures-store.yaml`, `scripts/captures-store.sh`, `store/android/feature-graphic.svg` (source du visuel 1024x500, exporté en PNG), `store/android/README.md` (liste des fichiers et tailles exigées), cette fiche — 9 fichiers (captures PNG générées, rangées dans `store/android/captures/`, hors du compte).

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q10 (a). Repris le 2026-12-04 (ticket 105, ADR-010) : Ki&La 2.0.0 est une **mise à jour** de l'appli `com.jitavision.presence`, déjà publiée sur Play ; sa fiche existante est mise à jour, aucune fiche n'est créée.

## Contexte

La fiche Play de `com.jitavision.presence` existe depuis le 2026-09-24 ; la 2.0.0 la met à jour (décision du porteur du 2026-12-04). La Console demande titre, descriptions, icône 512, visuel 1024x500, captures téléphone et tablette, et des instructions pour la revue. Q10 (a) : aucune fonction ajoutée ; notes de revue qui décrivent les étapes ; captures faites par Maestro sur l'émulateur avec des données fictives ; visuel dessiné par le designer ; textes en français seulement. Public 16 ans et plus : rien qui attire les enfants (CONFORMITE § 3) ; à comparer avec le public déclaré sur la fiche actuelle (non vérifié au découpage), tout écart est posé au porteur.

## À lire

- `docs/CONFORMITE.md` — § 3 (public cible, Familles), § 8 (jeu de données fictif)
- `design/CHARTE.md`, icône du 082 (`assets/`)
- `src/__fixtures__/` (jeux fictifs), `.maestro/config.yaml`, `scripts/e2e.sh`

## Ce qui change

- Textes : titre (30 caractères au plus), description courte (80), description longue (4 000) : 100 % hors ligne, aucun compte, aucune donnée collectée, sauvegarde en clair dite sans détour (ABS-06) ; écrits pour remplacer ceux de la fiche existante (la reprise des données de l'ancienne version est dite dans les notes de version du 114, pas ici).
- Notes de revue : aucun compte ; étapes Bienvenue → groupe → membres → appel ; l'appli n'a pas accès à Internet (normal).
- Parcours Maestro des captures sur l'émulateur à 411x914 (taille de référence, `ETAT.md`) et en tablette, données fictives seulement ; émulateur remis à 411x914 après.
- Visuel 1024x500 et icône 512x512 exportés depuis les sources de `design/` et `assets/`.

## Critères d'acceptation

- [ ] Longueurs des textes dans les limites (vérifiées par le script).
- [ ] Chaque capture ne montre que des noms des jeux fictifs ; aucune donnée réelle (règle « Données » de `CLAUDE.md`).
- [ ] Au moins 4 captures téléphone et 2 tablette ; tailles conformes à la Console (relues le jour du ticket dans l'aide Play).
- [ ] Textes et visuels validés par le porteur.

## Tests attendus

- Script : longueurs des textes ; dimensions des PNG.
- Relecture à la main de chaque capture (liste dans « Résultats »).

## Hors périmètre

- Saisie dans la Console, formulaires (porteur). Démo vidéo (après la production). Notes de version « Quoi de neuf » de la 2.0.0 (114).

## Questions prévues

- Tailles exactes des captures et du visuel : relues dans l'aide de la Console au moment du ticket (non vérifiées au découpage).

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |
| Public dans la description | « à partir de 16 ans » ; sans âge | « Ki&La s’adresse aux encadrants. Les membres du groupe n’utilisent pas l’appli. » ; l'âge sera fixé après le relevé du public déclaré dans la Console | Porteur, 2026-12-04 | décidée par le porteur |
| Textes et captures neutres | tels quels ; neutralisés | Sans « accueil périscolaire » ; les taux par membre décrits sans « classement » ni « podium » ; groupes « Groupe du <jour> » et « Adultes », sans « Poussins » ni « Benjamins » | Porteur, 2026-12-04 : rien qui attire les enfants | décidée par le porteur |
| Phrase des statuts de l'appel | « un appui passe un membre à Absent, Retard ou Excusé » ; statut suivant | « Tous les membres sont présents au départ ; chaque appui passe au statut suivant : Absent, Retard, Excusé. » (et de même dans les notes de revue) | Revue : c'est le comportement de l'appel | à relire |
| Où ranger le parcours des captures ? | `.maestro/captures/` ; racine de `.maestro/` | `.maestro/captures/captures-store.yaml` | `config.yaml` lance `flows: '*'` : à la racine, la campagne le jouerait | à relire |
| Taille des captures téléphone | 1080x2160 ; 1080x1920 | 1080x1920 (9:16) à 420 dpi, soit 411x731 dp | Aide Play relue le 2026-12-04 : 1080x2160 serait probablement accepté (le grand côté ne doit pas dépasser le double du petit, la formulation de l'aide est ambiguë sur l'égalité) ; le 9:16 est gardé pour être éligible aux recommandations | changée après contradiction |
| Taille des captures tablette | 16:10 natif (1600x2560) ; 9:16 | 1440x2560 (9:16) à 320 dpi, soit 720x1280 dp, AVD `Tablet_API_36` déjà sur le poste | Aide Play : grands écrans en 9:16, de 1 080 à 7 680 px ; l'appli est en portrait | à relire |
| Nombre de captures | 2 tablette (fiche) ; 4 | 5 téléphone, 5 tablette | L'aide Play demande au moins 4 captures, téléphone comme grand écran, pour les recommandations | à relire |
| Données des captures | sauvegardes de la campagne (calendrier, statistiques) ; sauvegarde propre | `scripts/e2e/sauvegarde-captures.mjs` : « Groupe du <jour de l'appareil> » (16 membres, créneau de 90 min commencé à l'heure pile, donc « En cours »), « Groupe du <jour -3> » (6), « Adultes » (4), huit semaines d'appels ; noms fictifs (Exemple, Fictif, Modèle, Essai, Témoin, Démo), sans date de naissance ni contact | Contradicteur : un appel de 2 ou 3 membres et « 00:00 – 23:59 » ne sont pas réalistes ; groupes neutres (porteur) | changée après contradiction |
| Générateur de la sauvegarde des captures | dans `e2eBackup.ts` (déjà à 283 lignes) ; script à part | Script à part, même crochet « @/ » que `sauvegarde-fictive.mjs` (recopié, 10 lignes), testé dans `store-android.test.js` | Plafond de 300 lignes et de 10 fichiers ; la campagne et ses sauvegardes ne changent pas | à relire |
| Un seul script pour la fiche | `visuels-store.sh` et `captures-store.sh` ; `store-android.sh` | `scripts/store-android.sh visuels` et `scripts/store-android.sh telephone\|tablette <apk>` | Libère une place pour le générateur sous le plafond de 10 fichiers | à relire |
| Restauration dans le parcours | sous-parcours `restaurer` ; étapes écrites dans le parcours | Étapes écrites, ligne amenée au centre (`centerElement`) | `restaurer` touche « Nouvel appel » à 822 dp de haut (ETAT.md) | à relire |
| Barre d'état des captures | telle quelle ; mode démonstration | Mode démonstration de SystemUI (10:00, batterie pleine, Wi-Fi plein, sans notification ni icône d'état) et Ne pas déranger coupé ; tous deux remis comme avant à la fin, comme la taille et la densité lues avant (ou `reset`) | Aide Play : barre de notification nettoyée ; revue : l'émulateur retrouve ses réglages | à relire |
| Capture du podium | oui ; non | Non : accueil, appel, historique, statistiques, sauvegarde | Un classement peut passer pour un jeu (CONFORMITE § 3) | à relire |
| Visuel 1024x500 | SVG exporté (fiche) ; script ImageMagick | `store-android.sh visuels` : carreaux, marge, symbole de l'avant-plan adaptatif, « Ki&La », « L’appel de votre groupe », « Hors ligne · sans compte », Plex et couleurs de la charte | Le rendu SVG d'ImageMagick du poste ne suit pas les couleurs (`scripts/icones.sh`) ; le script refait le PNG à l'identique | à relire |
| Icône 512 | 24 bits ; 32 bits | `store/android/icon-512.png`, PNG 32 bits réduit depuis `assets/images/icon.png` | L'aide Play demande un PNG 32 bits (avec alpha), 1 024 Ko au plus | à relire |
| `store/android/README.md` (fiche) | le créer ; tableau dans cette fiche | Tableau « champ de la Console → fichier → limite » dans « Actions du porteur hors du dépôt » ; les limites sont vérifiées par `scripts/store-android.test.js` | Contradicteur ; plafond de 10 fichiers | changée après contradiction |
| Avertissement de la sauvegarde dans la description | phrase résumée ; texte de l'écran | Texte de l'écran Sauvegarde cité au caractère près ; le test le compare au libellé de `src/config/libelles/donnees.ts` | ABS-06 : jamais réduit | à relire |

## Questions pour le porteur

## À reporter

- CHANGELOG : rien (hors appli).
- Architecture : `store/android/` (fiche Play : `fr-FR/` textes et notes de revue, `feature-graphic.png`, `icon-512.png`, `captures/`) ; `scripts/store-android.sh` (visuels ImageMagick ; captures sur émulateur seulement, avec sa garde) ; `scripts/e2e/sauvegarde-captures.mjs` (sauvegarde fictive des captures) ; `.maestro/captures/` (parcours hors campagne).

## Actions du porteur hors du dépôt

- Valider textes et visuels ; les saisir dans la fiche existante de `com.jitavision.presence` (aucune création) ; relever le public déclaré sur la fiche actuelle (l'âge de la description sera fixé ensuite).

| Champ de la Console | Fichier | Limite |
| --- | --- | --- |
| Nom de l'appli | `store/android/fr-FR/title.txt` | 30 caractères |
| Description courte | `store/android/fr-FR/short-description.txt` | 80 caractères |
| Description complète | `store/android/fr-FR/full-description.txt` | 4 000 caractères |
| Accès à l'appli (instructions) | `store/android/fr-FR/review-notes.txt` | limite du champ non vérifiée |
| Icône de l'appli | `store/android/icon-512.png` | 512x512, PNG 32 bits, 1 024 Ko |
| Image de présentation | `store/android/feature-graphic.png` | 1024x500, PNG 24 bits sans alpha |
| Captures d'écran du téléphone | `store/android/captures/telephone-*.png` | 2 à 8 ; 9:16, 1 080 px au moins pour les recommandations |
| Captures d'écran de tablette (7 et 10 pouces) | `store/android/captures/tablette-*.png` | 4 au moins ; 9:16, de 1 080 à 7 680 px |

## Résultats

- Aide Play Console relue le 2026-12-04 (« Ajouter des éléments graphiques d'aperçu ») : captures en JPEG ou PNG 24 bits sans alpha, de 320 à 3 840 px, grand côté au plus le double du petit ; recommandations : 4 captures, 9:16, 1 080 px au moins ; grands écrans : 9:16, de 1 080 à 7 680 px ; visuel 1024x500 PNG 24 bits sans alpha ; icône 512x512 PNG 32 bits, 1 024 Ko au plus.
- Longueurs : titre 26/30, description courte 79/80, longue 2 465/4 000 (vérifiées par `scripts/store-android.test.js`).
- Captures prises sur l'émulateur avec un APK construit depuis la branche (groupe du jalon 6 fusionné), sauvegarde fictive des captures seulement, relues une à une :
  - `1-accueil` : « Groupe du vendredi » en cours, 14:00 – 15:30, 16 membres ; frise (Adultes « Fait », séance suivante « À venir ») ;
  - `2-appel` : Chloé Démo, Inès Démo (Absent), Adam Essai (Excusé), Léna Essai, Noa Essai (Retard), Alix Exemple, Nina Exemple, Rémi Exemple, Jade Fictif… ;
  - `3-historique` : Groupe du vendredi, Adultes, Groupe du mardi ; aucun nom de membre ;
  - `4-statistiques` : taux de la saison, Adultes, Groupe du mardi, Groupe du vendredi ;
  - `5-sauvegarde` : avertissement « en clair » en entier ;
  - mêmes écrans en `telephone-*` (1080x1920) et `tablette-*` (1440x2560).
- Barre d'état des tablettes : l'icône restante (un bouclier) n'est pas Ne pas déranger (`zen_mode` à 0) mais une notification du Centre de sécurité d'Android sur l'AVD (« aucun verrouillage d'écran ») ; le mode démonstration ne la masque pas, et elle n'est pas supprimée (réglage de l'émulateur) : non masquée.
- Émulateur téléphone remis à 411x914, densité 160, `sysui_demo_allowed` non réglé ; émulateur tablette arrêté après les captures.

## Reports du lot J6-4 (intégration du 2026-12-04)

- **Porteur (2026-12-04)** : titre « Ki&La : appel et présences » ; garde propre au script de captures (émulateur seulement : `ro.kernel.qemu` = 1 et numéro `emulator-*`, aucune option pour un appareil réel, arrêt si `presence` vient d'un store), `e2e.sh` inchangé.
