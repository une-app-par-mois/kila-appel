# PRD — Ki&La (appel)

Statut : ✅ validé le 2026-11-26 · Révision 1 (EX-40 à EX-42, pages légales) validée le 2026-11-26 · Révision 2 (EX-43, EX-40 et EX-41 précisées, pages légales) validée le 2026-12-04 · Révision 3 (EX-44 et EX-45, reprise de l'ancienne version ; EX-22 et EX-23 précisées ; contact d'EX-43 corrigé) proposée le 2026-12-04, à valider par le porteur (ticket 105)

Ce document dit précisément ce que fait la v1. Il s'appuie sur `docs/CADRAGE.md` (validé le 2026-11-26), qui fait foi sur le périmètre et le vocabulaire : les mots en gras ci-dessous sont ceux du glossaire. Chaque exigence a un identifiant (`EX-xx`), rattaché à une fonctionnalité `F-xx`, cité dans le code, les tests et les tickets.

Priorité : toutes les exigences sont dans la v1 (décision du 2026-11-26). Le jalon de chacune sera fixé au plan de projet ; F-01 à F-03 forment le premier jalon.

## 1. Persona

**L'encadrant** : il anime un ou plusieurs **groupes** chaque semaine (club de sport d'abord, association, atelier). Il n'a aucun niveau technique. Il fait l'appel debout, d'une main, dans le bruit, souvent sans réseau. Il est seul sur son appareil, sans compte.

## 2. Parcours principaux

- **P1 — Première mise en route** : l'encadrant crée une **saison**, un **groupe**, ajoute des **membres** et un **créneau**, puis fait son premier **appel**.
- **P2 — L'appel du jour** : il ouvre l'appli, le créneau du moment est proposé, il marque les absents et les retards, enregistre. Moins de 30 secondes pour 20 membres.
- **P3 — L'appel interrompu** : il est dérangé, l'appli se ferme ; à la réouverture, son **brouillon d'appel** est là.
- **P4 — Le rattrapage** : il a oublié un appel ; l'historique le signale et il le fait après coup, ou corrige un appel passé.
- **P5 — L'urgence** : un membre se blesse ; il retrouve son **contact d'urgence** en quelques secondes.
- **P6 — Le suivi** : il voit qui décroche (**alertes d'assiduité**, statistiques) et sort un export pour le club.
- **P7 — Le changement de téléphone** : il exporte une **sauvegarde**, puis la restaure sur le nouvel appareil.

## 3. Exigences fonctionnelles

### F-01 — Saisons, groupes et membres

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-01 | Gérer les **saisons** | Créer, renommer, supprimer une saison (dates de début et de fin). Une seule saison est active ; en activer une autre désactive la précédente. Supprimer une saison efface ses groupes, créneaux, séances et présences, mais pas les membres, après une confirmation qui dit ce qui sera effacé. Changer les dates d'une saison est refusé si des séances, des dates de créneau ponctuel, des débuts d'inscription à ses groupes ou l'appel en cours de cette saison (s'il était dans les anciennes dates) tomberaient hors des nouvelles dates ; rien n'est effacé (décisions du porteur du 2026-11-26 ; dates de créneau ponctuel : décision du porteur du 2026-11-30 ; appel en cours : précisé par le porteur le 2026-12-02, Q18, ticket 067). |
| EX-02 | Gérer les **groupes** d'une saison | Créer, renommer, **archiver**, **supprimer**. Un groupe archivé disparaît des écrans courants, son historique reste dans les statistiques. |
| EX-03 | Gérer les **membres** | Créer avec nom et prénom obligatoires ; date de naissance facultative, et l'interface dit qu'elle l'est. Modifier, **archiver**, **supprimer** (efface ses présences et contacts, après confirmation). Aucun autre champ personnel. |
| EX-04 | **Inscrire** un membre à un ou plusieurs groupes | L'**inscription** a une date de début et une date de fin facultative. Retirer un membre d'un groupe pose une date de fin sans effacer ses présences passées. La date de début tombe dans les dates de la saison active, sinon elle est refusée ; la date proposée est aujourd'hui, ramené au premier ou au dernier jour de la saison (décision du porteur du 2026-11-26). |
| EX-05 | Gérer les **contacts d'urgence** | Zéro, un ou plusieurs par membre, chacun avec un nom (« sa mère ») et un téléphone obligatoires, dans un ordre choisi. Un appui sur le numéro lance l'appel téléphonique du système. |
| EX-06 | Retrouver un contact d'urgence vite | Depuis l'accueil, une recherche par nom ou prénom du membre affiche ses contacts en 2 appuis au plus après la saisie. |

### F-02 — Créneaux récurrents et appel

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-07 | Gérer les **créneaux** récurrents | Jour de la semaine, heure de début, durée, lieu facultatif, nom facultatif, groupe. Modifier ou supprimer un créneau ne modifie aucune **séance** déjà enregistrée. Un nouveau jour, une nouvelle heure ou un autre groupe s'appliquent à partir du jour de la modification ; une séance de créneau enregistrée tombe un jour du créneau, à son heure, et n'est jamais future (décisions du porteur du 2026-11-27). Les séances préparées, annulées ou non planifiées qui ne tombent plus sur un créneau modifié ou supprimé sont effacées, et la confirmation le dit (décision du porteur du 2026-11-30). |
| EX-08 | Calculer les **séances** à la volée | Les séances d'un créneau ne sont pas créées d'avance : une séance n'existe en base qu'une fois son appel enregistré. Un créneau ne réclame aucun appel pour les semaines antérieures à sa création. |
| EX-09 | Lancer l'**appel** | À l'ouverture, l'appli propose la séance du créneau en cours ou le plus proche du jour, jamais une séance d'un jour à venir (décision du porteur du 2026-11-27). La liste contient les membres inscrits au groupe à la date de la séance, triés par nom. Précisé par le porteur le 2026-12-03 : sur l'accueil, la carte de la séance est la première section ; son titre suit le moment (« Plus tard aujourd'hui » avant le début le jour même, « En cours », « À venir » un autre jour, « Terminée » après la fin sans appel, avec sa date si ce n'est pas aujourd'hui, « Appel enregistré ») ; elle montre l'heure et le nom de la séance ; un appui sur la carte ne fait rien, mais elle a toujours au moins un bouton : « Annuler » et « Préparer » avant le début, « Annuler » et « Faire l'appel » ensuite, « Voir la séance » (détail de l'historique) une fois l'appel enregistré ; sans séance à proposer, « Aucune séance à proposer. » et un bouton « Nouvel appel » (EX-39). |
| EX-10 | Saisir les **présences** | Tous les membres démarrent à Présent. Un appui sur un membre change son statut ; Absent et Retard s'obtiennent en 1 et 2 appuis au plus. Chaque statut a une couleur, **un libellé et une icône** (jamais la couleur seule). Un compteur affiche le nombre de présents. |
| EX-11 | Trouver un membre dans l'appel | Au-delà de 20 membres, un champ de recherche filtre la liste. |
| EX-12 | Ajouter un membre pendant l'appel | Un nouveau membre peut être créé et inscrit au groupe sans quitter l'appel, à partir de la date de la séance (décision du porteur du 2026-11-27). |
| EX-13 | Commenter la séance | Un commentaire libre facultatif, au niveau de la séance uniquement (ABS-03), 500 caractères au plus (décision du porteur du 2026-11-27). |
| EX-14 | Conserver le **brouillon d'appel** | Chaque changement est conservé aussitôt. Après une fermeture forcée de l'appli ou un redémarrage de l'appareil, l'appel est retrouvé tel quel à la réouverture. Le brouillon disparaît à l'enregistrement ou si l'encadrant l'abandonne explicitement. |
| EX-39 | Faire l'appel sans créneau | L'encadrant crée un créneau ponctuel d'une seule date (début, durée, un ou plusieurs groupes, lieu et nom facultatifs), puis fait son appel ; la séance compte comme les autres. La date est préremplie à aujourd'hui, modifiable vers le passé, jamais future, et tombe dans la saison active ; le jour même, un début après maintenant est refusé (EX-36 : pas d'enregistrement avant le début). Si l'appel est abandonné, le créneau reste et sa séance peut être annulée (EX-38). Si un des groupes choisis a déjà un appel enregistré ce jour-là, l'appli prévient et laisse choisir (décisions du porteur du 2026-11-27 et du 2026-12-03). |
| EX-15 | Enregistrer l'appel | Un appui enregistre la séance et ses présences, puis affiche une confirmation. |

### F-03 — Historique et sauvegarde

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-16 | Consulter l'**historique** | Liste des séances enregistrées, la plus récente en haut, avec date, groupe et nombre de présents ; filtre par groupe et par période. |
| EX-17 | Signaler les appels manquants | Les séances passées d'un créneau sans appel apparaissent dans l'historique et sur l'accueil, et s'ouvrent sur un appel à faire. |
| EX-18 | Corriger ou supprimer un appel passé | Modifier les statuts et le commentaire d'une séance enregistrée ; supprimer une séance après confirmation. |
| EX-19 | Exporter une **sauvegarde** | Un fichier unique contenant toutes les données, enregistré ou partagé là où l'encadrant le choisit (sélecteur du système). Avant l'export, l'écran dit ce que contient le fichier, qu'il n'est **pas protégé** et que sa garde revient à l'encadrant (ABS-06). |
| EX-20 | **Restaurer** une sauvegarde | Choisir un fichier ; l'appli vérifie qu'il est une sauvegarde valide avant de toucher à quoi que ce soit, dit qu'elle va remplacer toutes les données, demande confirmation, puis remplace. Un fichier invalide laisse les données intactes avec un message clair. |
| EX-21 | Rappeler de sauvegarder | Une invitation après le premier appel enregistré ; un bandeau si aucune sauvegarde depuis 30 jours. |
| EX-22 | Survivre à une base illisible | Si la base ne s'ouvre pas au démarrage : un écran propose de restaurer une sauvegarde ou de repartir de zéro. Jamais de plantage ni de message technique. Précisé le 2026-12-04 (révision 3, EX-44) : si la **reprise des anciennes données** échoue (ancienne base illisible, version ou schéma inconnus, texte trop long, vérification en échec, place manquante), le même écran, avec un message adapté, propose « Réessayer », « Restaurer une sauvegarde » (de Ki&La, ou de l'ancienne version par EX-45) et « Commencer sans les anciennes données » ; l'ancienne base n'est ni modifiée ni effacée ; ce dernier choix la met de côté intacte (empreinte SHA-256 identique), et seul Tout effacer l'efface ; tant qu'elle existe, une ligne « Reprendre les anciennes données » apparaît dans Paramètres et permet de réessayer la reprise des anciennes données depuis cette base (décisions du porteur du 2026-12-04). |
| EX-23 | Tout effacer | Un réglage efface toutes les données de l'appareil, après une double confirmation. Précisé le 2026-12-04 (révision 3, ABS-05) : efface aussi tout fichier laissé par l'ancienne version ou par la reprise des anciennes données (ancienne base et ses fichiers annexes, copie de secours, fichiers de travail de la reprise, réglages de l'ancienne version, ancienne base mise de côté) ; après Tout effacer, aucun de ces fichiers ne reste dans le dossier de l'appli ; l'écran les mentionne quand ils existent. |
| EX-24 | **Purger** les anciennes saisons | Durée de conservation réglable, 3 saisons par défaut. Au-delà, l'appli propose la purge ; la saison active n'est jamais purgée. |

### F-04 — Alertes d'assiduité

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-25 | Lever une **alerte d'assiduité** | Un membre dont la **série d'absences** atteint le seuil (3 par défaut, réglable) apparaît sur l'accueil. |
| EX-26 | Traiter une alerte | « Marquer comme traitée » la retire ; elle réapparaît si la série s'allonge ensuite. |

### F-05 — Statistiques simples

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-27 | **Taux de présence** par groupe et par membre | Sur une période choisie (saison, mois, dates libres), avec le détail par statut. Une présence compte pour le groupe du membre à la date de la séance. |

### F-06 — Relance

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-28 | Envoyer une **relance** | Notification locale si aucun appel n'est enregistré X minutes après le début d'un créneau (30 par défaut, réglable, désactivable). Elle nomme le groupe, jamais un membre (ABS-04). |
| EX-29 | Demander la permission au bon moment | La permission de notification n'est demandée qu'à l'activation de la relance. Le réglage affiche l'état effectif (préférence et permission du système). |

### F-07 à F-14

| ID | F | Exigence | Critères d'acceptation |
| --- | --- | --- | --- |
| EX-30 | F-07 | Importer des membres depuis un CSV | Colonnes nom et prénom obligatoires ; date de naissance, téléphone d'urgence et groupe facultatifs. Aperçu avant toute écriture ; lignes invalides signalées ; doublons (nom, prénom, date de naissance) repérés, avec le choix de les ignorer. Toute autre colonne est ignorée. |
| EX-31 | F-08 | Exporter les présences en CSV | Une ligne par séance et par membre (date, créneau, groupe, nom, prénom, statut), sur une période et un groupe choisis ; partage par le sélecteur du système. |
| EX-32 | F-09 | Produire un rapport PDF | Format A4 : synthèse de la période, puis taux par groupe et par membre (portrait), puis, pour chaque groupe, la grille séance par séance de chaque membre (paysage, par blocs d'environ 25 séances, noms répétés sur chaque bloc) ; ni date de naissance, ni contact, ni commentaire ; partage par le sélecteur du système. |
| EX-33 | F-10 | Gérer les créneaux ponctuels | Un créneau sans jour de semaine, avec une ou plusieurs dates. Il réclame un appel pour chacune de ses dates passées. |
| EX-34 | F-11 | Réunir plusieurs groupes dans un créneau | Un créneau peut avoir plusieurs groupes ; l'appel liste les membres de tous ses groupes ; chaque présence compte pour le groupe du membre. |
| EX-35 | F-12 | Afficher la frise des séances | Sur l'accueil, les séances passées et à venir, chacune marquée faite, manquante ou à venir ; un appui ouvre l'appel ou la séance. |
| EX-36 | F-13 | **Préparer** une séance à venir (7 jours glissants) | Ouvrir l'appel d'une séance qui n'a pas commencé la prépare, même le jour même avant l'heure de début ; l'appel ne s'enregistre qu'à partir de l'heure de début (décision du porteur du 2026-11-30) : seuls deux statuts sont proposés, affichés « Attendu » et « Excusé » (« Attendu » est enregistré comme Présent, il n'y a pas de cinquième statut). Une séance préparée n'est comptée nulle part (statistiques, historique, appel fait) et la relance part quand même. Le jour venu, la préparation est reprise telle quelle et il ne reste qu'à l'enregistrer. |
| EX-38 | F-13 | **Annuler** une séance | « Que s'est-il passé ? », trois issues : « La séance a été annulée » (séance **annulée**), « Aucune séance prévue ce jour-là » (séance **non planifiée** : vacances, salle fermée), « Garder la séance ». Annulée et non planifiée : aucune relance, rien dans les statistiques, distinguées dans l'historique, et rétablissables (une préparation revient intacte). Possible tant que la séance n'a pas commencé, appel enregistré ou non ; impossible une fois la séance commencée et l'appel enregistré, refusé aussi par la base. Précisé par le porteur le 2026-11-30 : possible tant qu'aucun appel n'est enregistré, même pour une séance passée, depuis la séance du moment et depuis un appel manquant ; une séance non planifiée n'a pas de motif (ABS-03). Précisé par le porteur le 2026-12-01 : possible aussi depuis la préparation d'une séance à venir et par un appui long sur sa pastille de la frise (jusqu'à J+7). |
| EX-37 | F-14 | Afficher le podium d'un groupe | Classement des membres d'un groupe par taux de présence sur la période, ex æquo au même rang. |

### Transverse — pages légales (révision 1 du 2026-11-26, révision 2 du 2026-12-04)

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-40 | Consulter la politique de confidentialité | Accessible depuis Paramètres, lisible hors ligne dans l'appli ; même texte que la version en ligne exigée par les stores. Contenu : document de conformité. Affiche sa date de version et, en bas, un lien « Lire la version en ligne » qui ouvre le navigateur du système (décision datée du porteur du 2026-12-03 au titre d'ABS-01 : l'appli n'émet elle-même aucune requête, la permission INTERNET reste absente). |
| EX-41 | Consulter les conditions d'utilisation | Accessible depuis Paramètres, lisible hors ligne ; dit notamment que les données ne vivent que sur l'appareil et que la sauvegarde est le seul moyen de les retrouver. Affiche sa date de version et, en bas, un lien « Lire la version en ligne » qui ouvre le navigateur du système (décision datée du porteur du 2026-12-03 au titre d'ABS-01 : l'appli n'émet elle-même aucune requête, la permission INTERNET reste absente). |
| EX-42 | Consulter les licences tierces | Accessible depuis Paramètres, hors ligne : chaque bibliothèque, police et ressource redistribuée, avec sa licence et sa mention obligatoire. |
| EX-43 | Consulter les mentions légales | Accessible depuis Paramètres (ligne « Mentions légales », entre « Conditions d'utilisation » et « Licences »), lisible hors ligne ; nomme l'éditeur (entreprise individuelle : nom et adresse), le contact (adresse de contact de l'éditeur et téléphone professionnel ; décision du porteur du 2026-12-04, révision 3) et le directeur de la publication ; dit que l'appli n'héberge aucune donnée : tout reste sur l'appareil. La version en ligne nomme son hébergeur. Affiche sa date de version et, en bas, un lien « Lire la version en ligne » qui ouvre le navigateur du système (décision datée du porteur du 2026-12-03 au titre d'ABS-01 : l'appli n'émet elle-même aucune requête, la permission INTERNET reste absente). Aucune valeur réelle dans ce document : le porteur les fournit au ticket 094. |

### Transverse — reprise de `presence` (révision 3 du 2026-12-04)

Ki&La 2.0.0 met à jour l'**ancienne version** `com.jitavision.presence` 1.1.x et reprend ses données (décisions du porteur du 2026-12-04 ; `docs/adr/ADR-010-reprise-presence.md`). Zone sensible du cadrage : reprise des anciennes données.

| ID | Exigence | Critères d'acceptation |
| --- | --- | --- |
| EX-44 | Reprendre les données de l'ancienne version | Au premier lancement de la 2.0.0, si l'ancienne base existe, la **reprise des anciennes données** a lieu **avant toute ouverture** de la base de Ki&La. **Rien n'est perdu** : pour chaque table, le nombre de lignes reprises est égal à celui de l'ancienne base, et les taux de présence par membre et par groupe sont identiques avant et après (RM-01), sur les jeux fictifs et sur une mise à jour réelle de la 1.1.3 sur l'émulateur. L'ancienne base n'est **jamais modifiée** tant que la reprise n'est pas vérifiée (empreinte SHA-256 identique) ; une **copie de secours** est faite avant toute lecture. Une interruption à n'importe quelle étape, puis un nouvel essai, donne le même résultat qu'une reprise sans interruption. Corrections minimales (Q3 a) : caractères invisibles retirés, date facultative invalide vidée, fin d'inscription antérieure ramenée à son début ; un texte trop long refuse la reprise, rien n'est tronqué ; les corrections sont comptées et annoncées sans nom. Quatre réglages repris (Q2 a) : seuil d'alerte, conservation, relance et son délai ; le lieu et le nom de chaque séance ne sont pas repris, ils restent dans la copie de secours (Q2 a). Un message affiché une seule fois dit que les données ont été reprises, avec les comptes, sans nom. Les relances programmées par l'ancienne version sont annulées. Un échec garde tout et mène à l'écran de récupération (EX-22). Après la reprise vérifiée, l'ancienne base est effacée ; la copie de secours et le fichier de réglages de l'ancienne version le sont au **premier** de ces événements : première sauvegarde réussie faite dans Ki&La ; toute suppression (membre, groupe, créneau, contact d'urgence, saison, purge) ; toute correction d'un nom ou d'un téléphone ; Tout effacer (Q4 a, ABS-05, décision du porteur du 2026-12-04). Aucun nom dans un journal ni un message (ABS-04). |
| EX-45 | Restaurer une sauvegarde de l'ancienne version | Un fichier `.jvpresence` fait par la 1.1.x est accepté par la restauration (EX-20) et converti par la même conversion qu'EX-44, avec les mêmes garanties qu'EX-20 : vérifié et converti avant de toucher à quoi que ce soit, confirmation qui dit que toutes les données seront remplacées, puis remplacement ; un fichier invalide ou non reconnu laisse les données intactes (empreinte de la base identique) avec un message clair. Une sauvegarde `.jvpresence` fictive restaurée redonne les mêmes comptes par table que la reprise de la même base par EX-44. Disponible avant la publication de la 2.0.0 (Q5 a). Zones sensibles : restauration, reprise des anciennes données. |

## 4. Règles métier

- **RM-01** Taux de présence = (Présent + Retard) / (Présent + Retard + Absent). Excusé n'entre pas dans le calcul. Sans séance, le taux s'affiche « — » et non 0 %.
- **RM-02** Série d'absences : seules les séances enregistrées comptent, dans l'ordre des dates. Absent l'allonge ; Excusé l'interrompt sans la remettre à zéro ; Présent ou Retard la remet à zéro.
- **RM-03** Une présence compte pour le groupe auquel le membre était inscrit à la date de la séance.
- **RM-04** Les dates sont stockées en `AAAA-MM-JJ` et affichées en `JJ/MM/AAAA` ; seules les années 1900 à 2100 sont acceptées.
- **RM-05** Une seule séance par créneau et par date.
- **RM-06** Une saison se termine par défaut le 31 juillet.

## 5. Exigences non fonctionnelles

| ID | Exigence | Mesure |
| --- | --- | --- |
| NF-01 | Rapidité de l'appel | 20 membres, de l'ouverture à l'enregistrement, en moins de 30 s sur un téléphone réel |
| NF-02 | Hors ligne | Toutes les fonctionnalités marchent en mode avion ; aucune requête réseau (ABS-01) |
| NF-03 | Confidentialité | Permission INTERNET absente du binaire Android de production ; déclarations « aucune donnée collectée » |
| NF-04 | Fiabilité des données | Aucun appel perdu (EX-14) ; cycle sauvegarde → effacement → restauration identique sur Android réel |
| NF-05 | Plateformes | Android et iOS, téléphone et tablette, en portrait seulement |
| NF-06 | Accessibilité | Statuts jamais distingués par la seule couleur ; zones d'appui d'au moins 44 × 44 points ; textes lisibles avec la taille de police agrandie du système |
| NF-07 | Langue | Français seul ; tous les libellés dans un seul fichier |
| NF-08 | Volume | Fluide avec 500 membres et 3 saisons d'historique |

## 6. Indicateurs de succès

Aucune mesure d'usage dans l'appli (ABS-01). Les indicateurs viennent des consoles des stores (installations, notes) et des retours des encadrants testeurs pendant la bêta.

## 7. Exclusions définitives

Serveur, compte, synchronisation, chiffrement dans l'appli, verrouillage à l'ouverture, données de santé, commentaire au niveau d'un membre, courriel et photo des membres : voir « Hors périmètre » du cadrage.

## 8. Écarts relevés

- 2026-11-26 : les maquettes affichaient des pages légales (Confidentialité, Conditions, Licences) sans exigence au PRD. Ajout d'EX-40 à EX-42, révision 1 validée par le porteur.
- 2026-11-26 : EX-36 et EX-38 introduisaient des notions absentes du glossaire : **séance enregistrée**, **préparée**, **annulée**, **non planifiée** et le libellé « Attendu ». Ajoutées au glossaire du cadrage, révision validée par le porteur le 2026-11-26.
- 2026-12-04 (ticket 093) : la maquette n'avait pas de page « Mentions légales », et « Confidentialité » et « Conditions d'utilisation » ouvraient le même écran. Ajout d'EX-43, EX-40 et EX-41 précisées (date de version, lien vers la version en ligne) ; maquette à quatre lignes et trois écrans légaux distincts ; révision 2 validée par le porteur le 2026-12-04.
- 2026-12-04 (ticket 105) : Ki&La 2.0.0 met à jour l'ancienne version `com.jitavision.presence` et reprend ses données (décisions du porteur du 2026-12-04), ce qu'aucune exigence ne couvrait, et le cadrage disait le contraire. Ajout d'EX-44 et EX-45 (section « Transverse — reprise de `presence` ») ; EX-22 et EX-23 précisées ; contact d'EX-43 corrigé (adresse de contact de l'éditeur) ; révision 3 à valider par le porteur.

## 9. Questions ouvertes

~~Ordre des statuts au fil des appuis (EX-10)~~ : Présent → Absent → Retard → Excusé, tranché dans `design/CHARTE.md` le 2026-11-26.
- ~~Contenu exact du rapport PDF (EX-32)~~ : tranché par le porteur le 2026-11-28 (option B, voir « Décisions du porteur » ; tickets 039 et 039b).

## Décisions du porteur

- 2026-11-26 : EX-09 (créneau en cours ou le plus proche), EX-36 et EX-38 (version de l'ancienne appli), RM-01, RM-06, EX-21, EX-23, EX-06, NF-06 et NF-08 validés tels que proposés. EX-17 et EX-33 gardés ; tablette en portrait seul (NF-05) ; appel sans créneau ajouté (EX-39).
- 2026-11-26 (revue du ticket 001) : RM-04 complétée, années acceptées de 1900 à 2100.
- 2026-11-28 (séance de découpage du jalon 3) : contenu du rapport PDF (EX-32), option B : synthèse de la période (taux, séances, comptes par statut, tableau des groupes), puis une page par groupe avec le taux de chaque membre, en A4 portrait ; puis la grille séance par séance de chaque membre, en A4 paysage, coupée par blocs d'environ 25 séances, noms répétés sur chaque bloc. Ni date de naissance, ni contact, ni commentaire. Si la WebView ne mélange pas les orientations, tout le rapport passe en paysage (repli, à confirmer par le porteur).
- 2026-11-30 (séance de découpage du jalon 4) : EX-07 précisée (séances non enregistrées d'un créneau modifié ou supprimé effacées, confirmation qui le dit) ; EX-36 précisée (préparation même le jour même, avant l'heure de début ; enregistrement à partir du début) ; EX-38 précisée (annulation tant qu'aucun appel n'est enregistré, même pour une séance passée, depuis la séance du moment et un appel manquant ; pas de motif pour une séance non planifiée) ; EX-35 (F-12, frise) avancée au jalon 4.
- 2026-12-01 (séance de lancement du lot J4-10) : EX-38 précisée (annulation d'une séance à venir aussi depuis sa préparation et par un appui long sur sa pastille de la frise, jusqu'à J+7 ; tickets 062 et 062b).
- 2026-12-03 (séance de lancement du jalon 5b, ticket 079) : EX-39 réécrite (appel sans créneau par un créneau ponctuel d'une seule date, date préremplie à aujourd'hui et modifiable vers le passé, début après maintenant refusé le jour même, créneau gardé si l'appel est abandonné) ; EX-09 précisée (place, titres et boutons de la carte de la séance sur l'accueil, bouton « Nouvel appel » quand aucune séance n'est proposée) ; maquette et PRD validés par le porteur le 2026-12-03.
- 2026-12-04 (ticket 105) : révision 2 validée ; contact d'EX-43 : adresse de contact de l'éditeur, plus d'adresse propre à l'appli (remplace la décision ci-dessous sur ce point) ; Ki&La 2.0.0 reprend l'ancienne version et ses données (Q1 à Q6), d'où la révision 3, à valider.
- 2026-12-03 et 2026-12-04 (séance de découpage du jalon 6 et lancement du lot J6-1, ticket 093) : ligne « Mentions légales » de plus dans Paramètres et EX-43 ; éditeur publié en entreprise individuelle, contact propre à l'appli et téléphone professionnel ; chaque page légale porte sa date de version et un lien cliquable vers sa version en ligne, qui ouvre le navigateur du système (décision datée au titre d'ABS-01) ; la version en ligne est servie sur un site qui nomme son hébergeur.
