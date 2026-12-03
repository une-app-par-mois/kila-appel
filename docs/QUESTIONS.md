# File de questions du porteur

Tenue par l'IA principale à l'intégration (`CLAUDE.md` § « Travail par lot »). Posée en QCM à la séance suivante ; une question répondue part dans `docs/DECISIONS.md` ou dans la fiche du ticket, puis sort de cette file.

| Ticket | Question | Options (recommandation en premier) | Appliqué en attendant | Bloque la fusion |
| --- | --- | --- | --- | --- |
| 082 | Variante monochrome de l'icône (icônes à thème d'Android) | (a) traits seuls en Encre, quadrillage à 40 % ; (b) silhouette pleine (la coche disparaît) ; (c) cahier plein, traits évidés | (a) | non (fusionné, PR #218) |
| 082 | Écran de démarrage d'Android 12+ : fond Papier au lieu du blanc (ajuste « écran de démarrage inchangé ») | (a) fond Papier par le plugin local `withSplashPaper` ; (b) fond blanc (retirer le plugin) | (a) | non (fusionné, PR #218) |
| 081 | Carte « Appel enregistré » sans bouton jusqu'au 081b (ajuste « toujours au moins un bouton ») | (a) sans bouton jusqu'au 081b, dans le même jalon ; (b) garder la ligne « Appel enregistré » en plus du titre | (a) | non (le 081b est dans le jalon ; la PR vers `main` l'attend) |
| 088 | Image fugace (environ 16 ms) d'un 11e caractère tapé sur une date complète, valeur juste | (a) l'accepter, le collage reste juste ; (b) `maxLength` 10 seulement sur une date complète ; (c) sélection contrôlée | (a) | non (fusionné, PR #224) |
| 080 | Libellé lu du bouton « Urgence » (« Contact d'urgence : rechercher un membre ») : il ne commence pas par le mot affiché, la commande vocale « Appuyer sur Urgence » peut ne pas le trouver (WCAG 2.5.3) — écart de maquette | (a) « Urgence : rechercher le contact d'un membre » ; (b) garder le libellé de la maquette | (b) appliqué (maquette) | non (fusionné, PR #223) |
| 081b | Accueil sans séance : deux boutons « Nouvel appel » annoncés par TalkBack (carte et onglet, même écran) | (a) garder ; (b) `accessibilityHint` sur le bouton de la carte (texte à valider) | (a) | non (fusionné, PR #228) |
| 090 | Assertion Maestro « 1 h 30 » du formulaire (le porteur l'avait gardée) supprimée : le texte indicatif « 90 » la rendait toujours vraie ; durée vérifiée par « 10:00 – 11:30 » sur l'accueil | (a) supprimée ; (b) vérifier le champ par un autre moyen (id) | (a) appliqué | non (fusionné, PR #231) |
| 086 | NF-01 ne chronomètre plus que le chemin du Nouvel appel, pas celui de la carte de la séance proposée | (a) garder ; (b) ajouter une mesure du chemin par la carte au 077 | (a) | non (information ; à trancher avant le 077 si (b)) |
| 091b | À 320 dp en taille de texte 1,0, « Supprimer la séance » (« Supprimer » : 76,6 dp pour 65 au tiers) et « Importer (CSV) » (seuil 0,99) passent en deux moitiés : ajuste le critère « en taille normale, chaque rangée reste au tiers » | (a) moitiés (aucun mot coupé) ; (b) tiers gardé à 320 dp, mot coupé | (a) appliqué | non (fusionné, PR #236) |
