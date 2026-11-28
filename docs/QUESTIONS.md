# File de questions du porteur

Tenue par l'IA principale à l'intégration (`CLAUDE.md` § « Travail par lot »). Posée en QCM à la séance suivante ; une question répondue part dans `docs/DECISIONS.md` ou dans la fiche du ticket, puis sort de cette file.

| Ticket | Question | Options (recommandation en premier) | Appliqué en attendant | Bloque la fusion |
| --- | --- | --- | --- | --- |
| 035 | Nom lu par le lecteur d'écran sur la bascule « Ignorer » d'un doublon (ajuste le critère du porteur « Ignorer, coché ») | « Ignorer Léo Garcia », annoncé « case cochée », texte affiché « Ignorer » (recommandé : plusieurs bascules « Ignorer » ne se distinguent pas au lecteur d'écran) ; « Ignorer » seul, comme le critère | « Ignorer Léo Garcia » (changée après contradiction, en attente du porteur) | non |
| 043c (contradicteur), clôture du jalon 3 | Contact d'urgence : le CADRAGE (l. 89, « Données manipulées ») dit « nom et téléphone (facultatifs, plusieurs par membre) », alors que le PRD EX-05 rend le nom et le téléphone obligatoires (`validateContact`) et que la colonne `label` peut rester NULL en base (écart ancien, sans effet sur l'appli : elle n'écrit jamais de contact sans nom) | Aligner le CADRAGE sur EX-05 : « contacts facultatifs, chacun avec un nom et un téléphone obligatoires » (recommandé : c'est ce que fait l'appli depuis le ticket 008) ; rendre le nom facultatif (changer `validateContact` et l'écran du contact) | Rien : l'appli suit EX-05 | non |
