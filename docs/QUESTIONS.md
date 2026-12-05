# File de questions du porteur

Tenue par l'IA principale à l'intégration (`CLAUDE.md` § « Travail par lot »). Posée en QCM à la séance suivante ; une question répondue part dans `docs/DECISIONS.md` ou dans la fiche du ticket, puis sort de cette file.

| Ticket | Question | Options (recommandation en premier) | Appliqué en attendant | Bloque la fusion |
| --- | --- | --- | --- | --- |
| 106b | Le 106b est placé au lot J6-5 (avec 110, 116, 101) et non au J6-4, qui aurait eu 5 tickets. D'accord ? | (a) J6-5 (recommandé) ; (b) J6-4 à 5 tickets | (a) | non |
| 109 | Les caractères invisibles d'un commentaire de séance (retour à la ligne, etc.) sont gardés tels quels à la reprise ; seuls les espaces autour sont retirés et un commentaire vide devient vide. D'accord ? | (a) les garder (recommandé : Ki&La les accepte à la saisie, l'ADR-010 dit « repris tels quels ») ; (b) les retirer et les compter | (a) | non |
| 110a | `too_long` (nom de plus de 100 caractères, commentaire de plus de 500) est classé `too_large` : lécran ne proposera pas « Réessayer », qui échouerait encore. Daccord ? | (a) oui (recommandé, contradicteur) ; (b) le garder en `invalid` | (a) | non |
| 111d | Le message « Vos données ont été reprises » n'annonce pas les corrections des réglages (par exemple une conservation ramenée au défaut) : la maquette ne montre que trois sortes de corrections (membres, groupes, séances). Faut-il les montrer ? | (a) non, comme la maquette (recommandé) ; (b) ajouter une ligne pour les réglages (écart de maquette) | (a) | non |
