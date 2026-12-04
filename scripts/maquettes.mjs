#!/usr/bin/env node
// Génère les maquettes cliquables (design/maquettes/index.html) depuis design/jetons.json.
// Sans dépendance, sans réseau : une seule page HTML locale. Données fictives uniquement.
// Usage : node scripts/maquettes.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const j = JSON.parse(readFileSync(new URL('design/jetons.json', racine), 'utf8'));
const c = j.couleurs;
const st = j.statuts;
const m = j.matieres;

// ---------- Données fictives ----------
const membres = [
  'Adam Bernard', 'Alice Petit', 'Arthur Robert', 'Chloé Richard', 'Emma Durand', 'Gabriel Leroy',
  'Hugo Moreau', 'Inès Simon', 'Jade Laurent', 'Jules Lefebvre', 'Léa Michel', 'Léo Garcia',
  'Louis David', 'Louise Bertrand', 'Lucas Roux', 'Manon Vincent', 'Mila Fournier', 'Nathan Morel',
  'Noah Girard', 'Rose André', 'Sacha Mercier', 'Zoé Blanc',
].map((n) => { const [p, f] = n.split(' '); return { prenom: p, nom: f }; })
  .sort((a, b) => a.nom.localeCompare(b.nom));

// ---------- Écrans ----------
// Chaque écran : id, lot, titre, exigences couvertes, onglet actif, contenu HTML.
const ecrans = [];
const ecran = (id, lot, titre, exigences, onglet, corps) => ecrans.push({ id, lot, titre, exigences, onglet, corps });
// Écrans validés au lot 1 et modifiés au lot 2 : à revalider.
const MODIFIES = ['parametres', 'creneaux', 'accueil'];
// Écrans changés par les décisions du porteur du 2026-12-03 (ticket 079) : à revalider.
const JALON_5B = ['accueil', 'accueil-complet', 'accueil-carte', 'accueil-brouillon', 'appel-libre', 'parametres', 'donnees', 'conservation', 'tout-effacer', 'purge', 'creneau', 'creneau-modif', 'creneau-ponctuel'];
// Écrans changés par les décisions du porteur des 2026-12-03 et 2026-12-04 (ticket 093) : à revalider.
// Ticket 105b : écrans de la reprise des données de l'ancienne version (EX-44, EX-45, EX-22, EX-23).
const JALON_6 = ['parametres', 'confidentialite', 'conditions', 'mentions', 'licences', 'reprise-en-cours', 'reprise-reussie', 'reprise-impossible', 'restauration-ancienne', 'reprendre-anciennes', 'tout-effacer'];

const go = (id, txt, cls = 'btn-p') => `<button class="${cls}" data-go="${id}">${txt}</button>`;
const section = (t) => `<h3 class="section">${t}</h3>`;
const carte = (html, cls = '') => `<div class="carte ${cls}">${html}</div>`;
const ligne = (g, d, extra = '') => `<div class="ligne" ${extra}><div><div class="l-titre">${g}</div>${d ? `<div class="l-sous">${d}</div>` : ''}</div><span class="chev">›</span></div>`;
const titre = (t, retour) => `<div class="entete">${retour ? `<button class="retour" data-go="${retour}">‹</button>` : ''}<h1>${t}</h1></div>`;
// En-tête de l'accueil (décision du porteur du 2026-12-03) : date à gauche, « Urgence » à droite.
const enteteAccueil = () => `<div class="entete accueil"><h1>Mercredi 26 nov.</h1><button class="btn-urgence" data-go="urgence" aria-label="Urgence : rechercher le contact d'un membre">Urgence</button></div>`;
// Carte d'appel de l'accueil (EX-09, décision du porteur du 2026-12-03) : titre selon le moment,
// heure et nom dans la carte, toujours au moins un bouton.
const BOUTONS_CARTE = {
  avant: () => `<div class="duo">${go('annuler', 'Annuler', 'btn-s tiers')}${go('preparation', 'Préparer', 'btn-p deuxtiers')}</div>`,
  apres: () => `<div class="duo">${go('annuler', 'Annuler', 'btn-s tiers')}${go('appel', "Faire l'appel", 'btn-p deuxtiers')}</div>`,
  enregistree: () => go('seance', 'Voir la séance', 'btn-s'),
};
const carteSeance = (moment, nom, horaire, boutons) => `${section(moment)}${carte(`<div class="l-titre gros">${nom}</div><div class="l-sous">${horaire}</div>${BOUTONS_CARTE[boutons]()}`)}`;
const HORAIRE = '14:00 – 15:30 · Gymnase Jean-Moulin · 22 membres';
const pastille = (k) => `<span class="pastille s-${k}">${ico[k]} ${st[k].libelle}</span>`;
const ico = { present: '✓', absent: '✕', late: '◷', excused: '≈', preparedPresent: '○' };

// 01 — Bienvenue (mise en route, P1)
ecran('bienvenue', 1, 'Bienvenue (mise en route)', 'P1', 'accueil', `
${titre('Bienvenue')}
<p class="aide">Quatre étapes avant votre premier appel.</p>
${carte(`
<div class="etape faite"><span class="coche">✓</span><div><div class="l-titre">Créer la saison</div><div class="l-sous">Saison 2026-2027, créée automatiquement</div></div></div>
<div class="etape"><span class="num">2</span><div><div class="l-titre">Créer un groupe</div><div class="l-sous">Par exemple « Poussins mercredi »</div></div></div>
${go('groupe-nouveau', 'Créer un groupe')}
<div class="etape"><span class="num">3</span><div><div class="l-titre">Ajouter les membres</div></div></div>
<div class="etape"><span class="num">4</span><div><div class="l-titre">Déclarer les créneaux</div></div></div>
`)}
<p class="note">Un seul bouton à l'écran, sur la première étape qui reste. Décisions du porteur du 2026-11-27 : affiché à la place de l'accueil tant qu'une étape reste et qu'aucun appel n'est enregistré dans la saison, jamais pendant un appel en cours ; saison créée sur une base vide seulement, du 1er septembre au 31 août (dès le 1er juillet, celle de la rentrée).</p>`);

// 02 — Accueil
ecran('accueil', 1, 'Accueil', 'EX-09, EX-17, EX-21, EX-06', 'accueil', `
${enteteAccueil()}
${carteSeance('En cours', 'Poussins mercredi', HORAIRE, 'apres')}
${section('Appels manquants')}
${carte(`
<div class="rang"><div data-go="appel"><div class="l-titre"><span class="rouge">●</span> Benjamins lundi</div><div class="l-sous">Lundi 24 nov. · 18:00</div></div><button class="btn-mini" data-go="annuler">Annuler</button></div>
`)}
${carte(`<div class="l-titre">Pas de sauvegarde depuis 34 jours</div><div class="l-sous">Vos données ne vivent que sur cet appareil.</div>${go('donnees', 'Sauvegarder maintenant', 'btn-s')}`, 'bandeau')}
<p class="note">Version finale avec frise et alertes : <a class="lien" data-go="accueil-complet">Accueil complet</a> (lot 2). Ticket 012 (décisions du 2026-11-27) : sans « Annuler » (jalon 2) ni bandeau de sauvegarde (ticket 014) ; appels manquants : 5 au plus, puis « et N autres » ; onglets Accueil, Nouvel appel, Paramètres jusqu'au ticket 013. La règle « séance déjà faite : Appel enregistré, sans bouton » est remplacée par les décisions du 2026-12-03 ci-dessous.</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, Q5, ticket 056) : « Annuler » sur la carte de la séance et sur la ligne d'un appel manquant, tant qu'aucun appel n'est enregistré, même pour une séance passée ; un appui sur le reste de la ligne ouvre l'appel.</p>
<p class="note">Jalon 5b (décisions du porteur du 2026-12-03, tickets 079 et 080) : en-tête sur une ligne, la date à gauche et le bouton « Urgence » à droite (44 dp de haut, sans icône, cadre et texte en couleur Marge, lu « Urgence : rechercher le contact d'un membre », décision du porteur du 2026-12-03, ticket 092), à la place de la ligne de recherche ; sur un écran étroit, la date passe à la ligne entre ses mots. Ordre : carte de la séance (ou « Appel en cours »), frise « Séances », appels manquants, alertes, bandeau de sauvegarde. Titre de la carte selon le moment, heure et nom dans la carte, un appui sur la carte ne fait rien : voir <a class="lien" data-go="accueil-carte">États de la carte</a>.</p>`);

// 03 — Recherche contact d'urgence
ecran('urgence', 1, "Recherche d'un contact d'urgence", 'EX-06, EX-05', 'accueil', `
${titre("Contact d'urgence", 'accueil')}
<div class="champ actif">gar|</div>
${carte(`
<div class="l-titre gros">Léo Garcia</div><div class="l-sous">Poussins mercredi</div>
<div class="contact"><div><div class="l-titre">Sa mère</div><div class="l-sous mono">06 00 00 00 01</div></div><button class="btn-appel">📞 Appeler</button></div>
<div class="contact"><div><div class="l-titre">Son père</div><div class="l-sous mono">06 00 00 00 02</div></div><button class="btn-appel">📞 Appeler</button></div>
`)}
<p class="note">Contacts affichés dès la saisie, appel en un appui (EX-06 : 2 appuis au plus).</p>`);

// 04 — Appel (interactif)
ecran('appel', 1, 'Appel', 'EX-09 à EX-15', 'appel', `
${titre('Poussins mercredi', 'accueil')}
<div class="l-sous sous-titre">Mer. 26/11/2026 · 14:00 · Gymnase Jean-Moulin</div>
<div class="carte compteur mono" id="compteur"></div>
<div class="brouillon"><span id="chrono" class="mono">0,0 s</span> · <span>Brouillon enregistré à chaque appui</span></div>
<input class="champ" id="filtre" placeholder="🔍 Rechercher (plus de 20 membres)">
<div id="liste-appel"></div>
<button class="btn-s" data-go="ajout">+ Ajouter un membre</button>
<div class="champ multi">Commentaire de la séance (facultatif)</div>
<button class="btn-p" id="enregistrer">Enregistrer l'appel</button>
<p class="note">Le chronomètre ne sert qu'à la démonstration (mesurer NF-01) : absent de l'appli. Après l'enregistrement, retour à l'accueil jusqu'à l'Historique (ticket 013). Séance déjà enregistrée : « L'appel de cette séance est déjà enregistré. », sans bouton (décisions du 2026-11-27). Décision du porteur du 2026-11-27 : « N présents dont M retards », retards compris dans les présents.</p>`);

// 05 — Appel sans créneau (EX-39)
ecran('appel-libre', 1, 'Appel sans créneau', 'EX-39', 'appel', `
${titre('Nouvel appel')}
<p class="aide">Un appel fait maintenant, hors des créneaux prévus. Un créneau ponctuel est créé à cette date.</p>
<label>Date</label><div class="champ mono">26/11/2026</div>
<div class="deux"><div><label>Début</label><div class="champ mono">16:10</div></div><div><label>Durée (minutes)</label><div class="champ mono">90</div></div></div>
<label>Groupes</label><div class="filtres"><span class="filtre on">Poussins mercredi</span><span class="filtre">Benjamins lundi</span><span class="filtre">Adultes jeudi</span></div>
<label>Lieu <span class="facultatif">facultatif</span></label><div class="champ"></div>
<label>Nom <span class="facultatif">facultatif</span></label><div class="champ vide">Par exemple « Technique »</div>
${go('appel', "Faire l'appel")}
<p class="note">S'affiche quand on touche « Nouvel appel » sans séance à faire : aucune proposée, ou la proposée déjà enregistrée (inchangé).</p>
<p class="note">Jalon 5b (décisions du porteur du 2026-12-03, tickets 079 et 085, EX-39) : formulaire d'un créneau ponctuel d'une seule date (début, durée, un ou plusieurs groupes, lieu et nom facultatifs), qui crée le créneau puis ouvre son appel ; date préremplie à aujourd'hui, modifiable vers le passé, jamais future, toujours dans la saison active ; le jour même, un début après maintenant est refusé (EX-36) ; durée en minutes comme les créneaux ; si l'appel est abandonné, le créneau reste et sa séance peut être annulée (EX-38). Remplace le choix d'un groupe et d'une date des décisions du 2026-11-27.</p>
<p class="note">Décisions à relire (ticket 079) : début prérempli à l'heure actuelle (16:10 ici) ; durée préremplie à 90 minutes, modifiable (changée après contradiction : chemin rapide, NF-01, et un « 90 » grisé passerait pour une valeur saisie) ; aucun groupe choisi d'avance, montré ici après le choix ; bouton « Faire l'appel ». Décision du porteur du 2026-12-03 : si un des groupes choisis a déjà un appel enregistré ce jour-là, l'avertissement du 2026-11-27 est gardé, adapté à plusieurs groupes : « Un appel de Poussins mercredi est déjà enregistré le 26/11/2026. En faire un autre ? » (avec deux groupes ou plus : « Un appel de Benjamins lundi et Poussins mercredi est déjà enregistré… »), boutons « Annuler » et « Faire un autre appel ».</p>`);

// 06 — Ajout d'un membre pendant l'appel (EX-12)
ecran('ajout', 1, "Ajout d'un membre pendant l'appel", 'EX-12, EX-03', 'appel', `
${titre('Nouveau membre', 'appel')}
<label>Prénom</label><div class="champ">Yanis</div>
<label>Nom</label><div class="champ">Colin</div>
<label>Date de naissance <span class="facultatif">facultative</span></label><div class="champ vide">JJ/MM/AAAA</div>
<p class="aide">Il sera inscrit à « Poussins mercredi » à partir d'aujourd'hui.</p>
<p class="note">Inscrit à la date de la séance : « à partir du 18/11/2026 » pour le rattrapage d'une séance passée (décision du 2026-11-27).</p>
${go('appel', "Ajouter et revenir à l'appel")}`);

// 07 — Historique
ecran('historique', 1, 'Historique', 'EX-16, EX-17', 'historique', `
${titre('Historique')}
<div class="filtres"><span class="filtre on">Tous les groupes</span><span class="filtre">30 derniers jours</span></div>
${carte(`
<div class="rang"><div data-go="appel"><div class="l-titre"><span class="rouge">● Appel manquant</span> · Benjamins lundi</div><div class="l-sous">Lun. 24/11 · 18:00</div></div><button class="btn-mini" data-go="annuler">Annuler</button></div>
${ligne('Poussins mercredi', 'Mer. 19/11 · <span class="mono">19/22</span> présents', 'data-go="seance"')}
${ligne('Adultes jeudi', 'Jeu. 20/11 · <span class="mono">21/25</span> présents', 'data-go="seance"')}
${ligne('Benjamins lundi', 'Lun. 17/11 · <span class="mono">16/18</span> présents', 'data-go="seance"')}
${ligne('<span class="gris">Annulée</span> · Poussins mercredi', 'Mer. 12/11', 'data-go="seance-annulee"')}
${ligne('<span class="gris">Non planifiée</span> · Adultes jeudi', 'Jeu. 30/10', 'data-go="seance-annulee"')}
`)}
<p class="note">Annulée et Non planifiée viennent du lot 2 (F-13) : montrées ici pour le rendu. Décision du porteur du 2026-11-27 : la période propose aussi « Toutes les saisons », pour consulter les saisons passées.</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30) : aucun motif pour une séance non planifiée (Q7, ABS-03) ; « Annuler » sur la ligne d'un appel manquant, comme l'accueil (Q5) ; une ligne annulée ou non planifiée ouvre « Rétablir la séance » (ticket 057).</p>`);

// 08 — Détail et correction d'une séance (EX-18)
ecran('seance', 1, "Détail d'une séance", 'EX-18, EX-13', 'historique', `
${titre('Poussins mercredi', 'historique')}
<div class="l-sous sous-titre">Mer. 19/11/2026 · 14:00 · enregistrée</div>
<div class="carte compteur mono"><span><i class="carre s-present"></i>19 présents</span><span><i class="carre s-absent"></i>2 absents</span><span><i class="carre s-excused"></i>1 excusé</span></div>
${carte(membres.slice(0, 5).map((p, i) => `<div class="rang"><span class="nom">${p.prenom} ${p.nom}</span>${pastille(['present', 'absent', 'present', 'excused', 'present'][i])}</div>`).join(''))}
<p class="aide">Touchez un statut pour le corriger.</p>
<div class="duo">${go('suppression-seance', 'Supprimer la séance', 'btn-s tiers danger')}${go('historique', 'Enregistrer les corrections', 'btn-p deuxtiers')}</div>
<p class="note">Décision du porteur du 2026-11-27 (EX-18) : champ « Commentaire de la séance (facultatif) », comme à l'appel, entre la liste et les boutons.</p>`);

// 09 — Paramètres
ecran('parametres', 1, 'Paramètres', 'EX-01 à EX-07, EX-19 à EX-24', 'parametres', `
${titre('Paramètres')}
${section('Organisation')}
${carte(`${ligne('Saisons', 'Active : 2026-2027', 'data-go="saisons"')}${ligne('Groupes', '3 groupes', 'data-go="groupes"')}${ligne('Membres', '65 membres', 'data-go="membres"')}${ligne('Créneaux', '3 créneaux', 'data-go="creneaux"')}`)}
${section('Réglages')}
${carte(`${ligne('Relance', 'Activée · 30 min', 'data-go="relance"')}${ligne("Alertes d'assiduité", 'Après 3 absences', 'data-go="assiduite"')}`)}
${section('Données')}
${carte(`${ligne('Sauvegarde et restauration', 'Dernière : il y a 34 jours', 'data-go="donnees"')}${ligne('Reprendre les anciennes données', "Données de l'ancienne version, gardées sur l'appareil", 'data-go="reprendre-anciennes"')}${ligne('Conservation', '3 saisons', 'data-go="conservation"')}${ligne('Tout effacer', '', 'data-go="tout-effacer"')}`)}
${section('À propos')}
${carte(`${ligne('Confidentialité', '', 'data-go="confidentialite"')}${ligne("Conditions d'utilisation", '', 'data-go="conditions"')}${ligne('Mentions légales', '', 'data-go="mentions"')}${ligne('Licences', '', 'data-go="licences"')}`)}
<p class="note">Jalon 6 (décision du porteur du 2026-12-03, ticket 093) : quatre lignes dans « À propos », chacune vers son écran.</p>
<p class="note">Jalon 6 (décisions du porteur du 2026-12-04, EX-22, ticket 105b) : la ligne « Reprendre les anciennes données » n'apparaît que tant que les anciennes données mises de côté (« Commencer sans les anciennes données », ou restauration depuis l'écran <a class="lien" data-go="reprise-impossible">Reprise impossible</a>) sont sur l'appareil ; elle se place sous « Sauvegarde et restauration » et ouvre <a class="lien" data-go="reprendre-anciennes">Reprendre ?</a> ; après une reprise réussie depuis cet écran, elle disparaît (Q1). Décision automatique, à relire : sous-titre « Données de l'ancienne version, gardées sur l'appareil ».</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 084) : « Conservation » ouvre la page <a class="lien" data-go="conservation">Conservation</a> ; « Tout effacer » reste l'entrée de « Tout effacer ? » (double confirmation, EX-23).</p>`);

// 10 — Saisons (EX-01)
ecran('saisons', 1, 'Saisons', 'EX-01', 'parametres', `
${titre('Saisons', 'parametres')}
${carte(`
<div class="rang" data-go="saison-edition"><div><div class="l-titre">2026-2027</div><div class="l-sous mono">01/09/2026 – 31/07/2027</div></div><span class="badge">Active</span></div>
<div class="rang"><div><div class="l-titre">2025-2026</div><div class="l-sous mono">01/09/2025 – 31/07/2026</div></div><button class="btn-mini">Activer</button></div>
`)}
${go('saison-edition', 'Nouvelle saison', 'btn-s')}
<p class="note">Supprimer une saison : confirmation qui liste ce qui sera effacé (groupes, créneaux, séances, présences ; pas les membres).</p>`);

// 11 — Groupe (EX-02, EX-04)
ecran('groupe', 1, "Groupe et ses membres", 'EX-02, EX-04', 'parametres', `
${titre('Poussins mercredi', 'groupes')}
<div class="l-sous sous-titre">Saison 2026-2027 · 22 membres inscrits · <a class="lien" data-go="groupe-edition">Renommer ou supprimer</a></div>
${carte(membres.slice(0, 6).map((p) => ligne(`${p.prenom} ${p.nom}`, 'Inscrit depuis le 03/09/2026', 'data-go="membre"')).join(''))}
<div class="duo">${go('groupe', 'Archiver', 'btn-s tiers')}${go('inscription', 'Ajouter des membres', 'btn-p deuxtiers')}</div>`);

// 11a — Liste des groupes (EX-02)
ecran('groupes', 1, 'Groupes', 'EX-02', 'parametres', `
${titre('Groupes', 'parametres')}
<div class="l-sous sous-titre">Saison 2026-2027</div>
${carte(`${ligne('Poussins mercredi', '22 membres · mercredi 14:00', 'data-go="groupe"')}${ligne('Benjamins lundi', '18 membres · lundi 18:00', 'data-go="groupe"')}${ligne('Adultes jeudi', '25 membres · jeudi 20:00', 'data-go="groupe"')}`)}
${go('groupe-nouveau', 'Nouveau groupe')}
<div class="filtres"><span class="filtre">Voir les groupes archivés (1)</span></div>`);

// 11b — Création d'un groupe (EX-02)
ecran('groupe-nouveau', 1, "Création d'un groupe", 'EX-02', 'parametres', `
${titre('Nouveau groupe', 'groupes')}
<label>Nom du groupe</label><div class="champ actif">Poussins mercredi|</div>
<p class="aide">Rattaché à la saison active : 2026-2027.</p>
${go('groupe', 'Créer le groupe')}
<p class="note">Ensuite : ajouter ses membres, puis déclarer son créneau.</p>`);

// 11c — Liste des membres (EX-03)
ecran('membres', 1, 'Membres', 'EX-03', 'parametres', `
${titre('Membres', 'parametres')}
<input class="champ" placeholder="🔍 Rechercher un membre">
<div class="filtres"><span class="filtre on">Tous les groupes</span><span class="filtre">Archivés (4)</span></div>
${carte(membres.slice(0, 7).map((p, i) => ligne(`${p.prenom} ${p.nom}`, ['Poussins mercredi', 'Benjamins lundi', 'Poussins mercredi', 'Adultes jeudi', 'Poussins mercredi', 'Benjamins lundi', 'Aucun groupe'][i], 'data-go="membre"')).join(''))}
<div class="duo">${go('import', 'Importer (CSV)', 'btn-s tiers')}${go('membre-nouveau', 'Nouveau membre', 'btn-p deuxtiers')}</div>
<p class="note">« Importer (CSV) » : lot 2 (F-07).</p>`);

// 14a — Liste des créneaux (EX-07)
ecran('creneaux', 1, 'Créneaux', 'EX-07', 'parametres', `
${titre('Créneaux', 'parametres')}
${carte(`${ligne('Mercredi 14:00 – 15:30', 'Poussins mercredi · Gymnase Jean-Moulin', 'data-go="creneau-modif"')}${ligne('Lundi 18:00 – 19:30', 'Benjamins lundi · Dojo municipal', 'data-go="creneau"')}${ligne('Jeudi 20:00 – 21:30', 'Adultes jeudi · Dojo municipal', 'data-go="creneau"')}`)}
${carte(ligne('Stage de Noël', '27, 28 et 29/12 · Poussins et Benjamins', 'data-go="creneau-ponctuel"'))}
${go('creneau', 'Nouveau créneau')}
<p class="note">Lot 1 : un seul bouton « Nouveau créneau », vers le créneau hebdomadaire (décision du 2026-11-27).</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, Q6, ticket 050) : un seul bouton « Nouveau créneau » ; le formulaire s'ouvre sur la bascule « Chaque semaine / À des dates précises », « Chaque semaine » par défaut. Ponctuels après les hebdomadaires ; groupes joints par « et ».</p>`);

// 12 — Fiche membre (EX-03, EX-04, EX-05)
ecran('membre', 1, 'Fiche membre', 'EX-03, EX-04, EX-05', 'parametres', `
${titre('Léo Garcia', 'membres')}
<label>Prénom</label><div class="champ">Léo</div>
<label>Nom</label><div class="champ">Garcia</div>
<label>Date de naissance <span class="facultatif">facultative</span></label><div class="champ mono">14/03/2017</div>
${section("Contacts d'urgence")}
${carte(`<div class="contact" data-go="contact"><div><div class="l-titre">Sa mère</div><div class="l-sous mono">06 00 00 00 01</div></div><span class="chev">≡</span></div><div class="contact" data-go="contact"><div><div class="l-titre">Son père</div><div class="l-sous mono">06 00 00 00 02</div></div><span class="chev">≡</span></div>`)}
${go('contact', '+ Ajouter un contact', 'btn-s')}<p class="note">≡ : glisser pour changer l'ordre des contacts.</p>
${section('Groupes')}
${carte(`<div class="rang"><div><div class="l-titre">Poussins mercredi</div><div class="l-sous">Depuis le 03/09/2026</div></div><button class="btn-mini" data-go="retrait">Retirer</button></div>`)}${go('inscription', '+ Ajouter à un groupe', 'btn-s')}
<div class="duo">${go('membre', 'Archiver', 'btn-s tiers')}${go('suppression', 'Supprimer', 'btn-s tiers danger')}</div>`);

// 13 — Confirmation de suppression (ABS-05)
ecran('suppression', 1, "Suppression d'un membre", 'EX-03, ABS-05', 'parametres', `
${titre('Supprimer Léo Garcia ?', 'membre')}
${carte(`<p>Seront effacés <b>définitivement</b> :</p><ul><li>sa fiche et sa date de naissance ;</li><li>ses 2 contacts d'urgence ;</li><li>ses <span class="mono">41</span> présences ;</li><li>ses 2 inscriptions.</li></ul><p class="l-sous">Pour le retirer des listes sans rien effacer, utilisez plutôt « Archiver ».</p>`, 'bandeau')}
<div class="duo">${go('membre', 'Garder', 'btn-s tiers')}${go('groupe', 'Supprimer définitivement', 'btn-p deuxtiers fond-marge')}</div>`);

// 14 — Créneau (EX-07)
ecran('creneau', 1, 'Créneau récurrent', 'EX-07', 'parametres', `
${titre('Nouveau créneau', 'creneaux')}
<div class="bascule"><span class="on">Chaque semaine</span><span data-go="creneau-ponctuel">À des dates précises</span></div>
<label>Jour</label><div class="jours">${['L', 'M', 'Me', 'J', 'V', 'S', 'D'].map((d) => `<span class="jour ${d === 'Me' ? 'on' : ''}">${d}</span>`).join('')}</div>
<div class="deux"><div><label>Début</label><div class="champ mono">14:00</div></div><div><label>Durée (minutes)</label><div class="champ mono vide">90</div></div></div>
<label>Groupes</label><div class="filtres"><span class="filtre on">Poussins mercredi</span><span class="filtre">Benjamins lundi</span><span class="filtre">Adultes jeudi</span></div>
<label>Lieu <span class="facultatif">facultatif</span></label><div class="champ">Gymnase Jean-Moulin</div>
<label>Nom <span class="facultatif">facultatif</span></label><div class="champ vide">Par exemple « Technique »</div>
${go('creneaux', 'Enregistrer le créneau')}
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, Q6, tickets 049 et 050) : bascule en tête du formulaire, « Chaque semaine » par défaut ; un groupe au moins, plusieurs possibles (pastilles).</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 090) : durée saisie en minutes, champ « Durée (minutes) », texte indicatif « 90 », pavé numérique, de 1 à 1440 ; les listes gardent « 1 h 30 ».</p>`);

// 15 — Sauvegarde et restauration (Conservation à part, décision du porteur du 2026-12-03)
ecran('donnees', 1, 'Sauvegarde et restauration', 'EX-19, EX-20, ABS-06', 'parametres', `
${titre('Sauvegarde', 'parametres')}
${carte(`<div class="l-titre">Ce fichier n'est pas protégé</div><p>Il contient les noms, dates de naissance et contacts d'urgence de vos membres, et toutes leurs présences, <b>en clair</b>. Toute personne qui l'obtient peut les lire. Gardez-le en lieu sûr : sa garde vous revient.</p>`, 'bandeau')}
${go('donnees', 'Exporter une sauvegarde')}
<p class="l-sous">Dernière sauvegarde : il y a 34 jours.</p>
${section('Restaurer')}
${carte(`<p>Remplace <b>toutes</b> les données de l'appareil par celles du fichier. Le fichier est vérifié avant tout changement.</p>${go('restauration', 'Choisir un fichier…', 'btn-s')}`)}
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 084) : la section « Conservation » devient la page <a class="lien" data-go="conservation">Conservation</a>, et la section « Tout effacer » est retirée ; avertissement (SEC-09, ABS-06) inchangé.</p>`);

// 15b — Conservation (EX-24), page à part depuis le jalon 5b
ecran('conservation', 1, 'Conservation', 'EX-24, ABS-05', 'parametres', `
${titre('Conservation', 'parametres')}
${carte(`<div class="rang"><span>Garder les</span><span class="champ mini mono">3 ▾</span><span>dernières saisons</span></div><p class="l-sous">1 saison dépasse cette durée : 2023-2024.</p>${go('purge', 'Purger 2023-2024…', 'btn-s')}`)}
<p class="note">Réponses du porteur du 2026-11-27 (ticket 015b) : conservation de 1 à 3 saisons, 3 par défaut ; seules les saisons commencées comptent parmi les gardées, une saison à venir est toujours gardée en plus.</p>
<p class="note">Décisions automatiques, à relire (ticket 015b) : changer la durée ne purge rien ; la saison active n'est jamais purgée et, si elle est ancienne, elle est gardée en plus des N plus récentes ; aucune saison au-delà : « Aucune saison ne dépasse cette durée. » ; plusieurs : « 2 saisons dépassent cette durée : 2022-2023, 2023-2024. » et « Purger 2 saisons… » ; pendant une purge, l'export, la restauration et le choix de la durée sont désactivés, et inversement. Réponse du porteur du 2026-11-27 (ticket 020) : pour 1, « Garder la [1 ▾] dernière saison », lue « Garder la dernière saison » ; inchangée pour 2 et 3.</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 084) : page à part, même contenu que l'ancienne section de Sauvegarde, sans autre titre de section. Décision à relire (ticket 079) : après la purge, retour à cette page (et non plus à Sauvegarde) ; pendant une purge, le choix de la durée reste désactivé, et l'export ou la restauration de Sauvegarde aussi, comme avant.</p>`);

// 16 — Base illisible (EX-22)
ecran('illisible', 1, 'Base illisible au démarrage', 'EX-22', null, `
${titre('Vos données ne peuvent pas être ouvertes')}
${carte(`<p>Le fichier de données de l'appli est abîmé. Rien n'a été effacé pour l'instant.</p><p>Vous pouvez restaurer votre dernière sauvegarde, ou repartir de zéro.</p>`)}
${go('accueil', 'Restaurer une sauvegarde')}
${go('illisible', 'Réessayer', 'btn-s')}
${go('bienvenue', 'Repartir de zéro', 'btn-s')}
<p class="note">Jamais de message technique ni de plantage. Une seule maquette, trois variantes.</p>
<p class="note">Réponses du porteur du 2026-11-27 (ticket 014c) : « Repartir de zéro » demande une confirmation (« Repartir de zéro ? », « Les données abîmées seront effacées définitivement. », « Garder » et « Effacer et repartir de zéro »), puis Bienvenue. (1) <b>Abîmée</b> seulement si le fichier est illisible (lecture d'essai ou contrôle du fichier) : cet écran, avec « Réessayer » au-dessus de « Repartir de zéro ». Toute autre erreur montre la variante « réglage refusé ». (2) Si l'effacement échoue : « L'effacement n'a pas abouti. Réessayez. » sous les boutons ; un fichier déjà absent compte comme effacé. (3) Le texte « Vous pouvez restaurer… » reste tel quel jusqu'au ticket 014f, qui ajoute « Restaurer une sauvegarde ». (4) <b>Réglage refusé</b> (ou erreur non reconnue, fichier gardé) : « L'appli n'a pas pu préparer le fichier de données. Rien n'a été effacé. » et un seul bouton, « Réessayer ». <b>Version plus récente</b> : « Vos données viennent d'une version plus récente de l'appli : mettez l'appli à jour. Rien n'a été effacé. », sans aucun bouton.</p>
<p class="note">Décisions automatiques, à relire (ticket 014c) : même titre pour les trois variantes ; avant le 014f, « Réessayer » est le bouton principal et « Repartir de zéro » reste secondaire ; boutons désactivés pendant un nouvel essai ; au démarrage, une vue vide (Papier) tant que la base n'est pas prête.</p>
<p class="note">Réponses du porteur du 2026-11-27 (ticket 014f) : « Restaurer une sauvegarde » est le bouton principal, au-dessus de « Réessayer » (secondaire) et de « Repartir de zéro ». Le fichier est vérifié sur cet écran, sans navigation : « Vérification du fichier… », puis un refus avec le message de l'écran Restauration, ou la carte de résumé de l'écran Restauration avec « Les données abîmées seront effacées définitivement. », sans ligne d'appel en cours, et « Annuler » / « Remplacer mes données » (une seule confirmation). Refus ou Annuler : le fichier abîmé n'est pas touché. Si la recopie échoue après l'effacement : titre « La restauration n'a pas abouti », « Les données abîmées ont été effacées. Choisissez un autre fichier, ou repartez de zéro. », avec « Choisir un fichier… » (principal) et « Repartir de zéro » (vers Bienvenue, sans confirmation). Si l'effacement échoue : la carte « La restauration n'a pas abouti », « Rien n'a été modifié. Choisissez un autre fichier. », au-dessus des trois boutons. Si la base neuve ne s'ouvre pas après l'effacement (restauration ou « Repartir de zéro ») : « Les données abîmées ont été effacées, mais l'appli n'a pas pu préparer un nouveau fichier de données. Réessayez. » et « Réessayer », qui ouvre une base vide puis mène à Bienvenue ; jamais « Rien n'a été effacé » après un effacement ; titre « La restauration n'a pas abouti » après une restauration. La carte de confirmation garde ses deux phrases. Retour Android sans effet pendant l'effacement et la recopie.</p>
<p class="note">Décisions automatiques, à relire (ticket 014f) : la carte de résumé garde « Toutes les données actuelles de l'appareil seront remplacées par celles de ce fichier. », suivie de la phrase des données abîmées ; pendant la confirmation, l'écran ne montre que la carte et ses deux boutons ; un refus s'affiche au-dessus des trois boutons, qui restent actifs ; sélecteur fermé ou Annuler : retour à l'écran sans message ; tous les boutons sont désactivés du choix du fichier à la fin de la recopie, et « Restaurer une sauvegarde » aussi pendant le nettoyage du démarrage ; titre de l'écran après « Repartir de zéro » quand la base neuve ne s'ouvre pas ; un refus disparaît à l'appui sur « Réessayer » ou « Repartir de zéro » ; après « Choisir un fichier… », la confirmation est celle de l'écran Restauration, sans la phrase des données abîmées ; après une réussite, l'accueil, sans message.</p>`);

// ---------- Reprise des données de l'ancienne version (ticket 105b ; EX-44, EX-45, EX-22) ----------
// Gabarit commun : titre, corps, notes de relecture. Aucun nom de membre ni de fichier à l'écran (ABS-04).
const ecranReprise = (id, nom, exigences, onglet, entete, corps, notes) =>
  ecran(id, 1, nom, exigences, onglet, `${entete}${corps}${notes.map((n) => `<p class="note">${n}</p>`).join('')}`);
// Comptes d'EX-20 partout (changé après contradiction, 2026-12-04).
const comptesReprise = '<div class="l-sous mono">65 membres · 3 groupes · 112 séances</div>';
// Seules les sortes de corrections qui ont eu lieu, chacune avec son nombre (changé après contradiction).
const SORTES = { date: ['date invalide vidée', 'dates invalides vidées'], fin: ["fin d'inscription ramenée à son début", "fins d'inscription ramenées à leur début"], invisible: ['caractère invisible retiré', 'caractères invisibles retirés'] };
const corrections = (liste, futur) => `<p>${futur ? 'Corrections qui seront faites' : 'Corrections faites'} : ${liste.map(([k, n]) => `${n} ${SORTES[k][n > 1 ? 1 : 0]}`).join(', ')}.</p>`;
const EXEMPLE = [['date', 2], ['fin', 1]];
const LIEU_NON_REPRIS = "<p>Le lieu et le nom de chaque séance n'ont pas été repris.</p>";
const NOTE_CORRECTIONS = "Phrase des corrections : seules les sortes qui ont eu lieu, chacune avec son nombre (« 2 dates invalides vidées », « 1 fin d'inscription ramenée à son début », « 3 caractères invisibles retirés »), sans aucun nom ; absente sans correction (Q3 a ; changé après contradiction le 2026-12-04). Phrase du lieu et du nom de séance : décidée par le porteur le 2026-12-04 (Q2 a).";

ecranReprise('reprise-en-cours', 'Reprise : en cours', 'EX-44, NF-08', null, titre('Reprise des anciennes données'),
  `${carte(`<p>Ki&La reprend les données de l'ancienne version de l'appli : saisons, membres, contacts d'urgence, groupes, créneaux, séances et présences.</p><p>Cela ne prend que quelques instants. Vos anciennes données restent intactes pendant la reprise.</p>`)}
<p class="l-sous">Reprise des anciennes données en cours…</p>`, [
  "Décisions automatiques, à relire (ticket 105b) : au premier lancement, avant tout autre écran ; aucun bouton, aucune barre de progression ; « reprise » n'est jamais employé seul, titre « Reprise des anciennes données » (changé après contradiction le 2026-12-04) ; le retour du système est sans effet. La durée est mesurée au ticket 112 (NF-08). Aussi affiché pendant « Réessayer » de l'écran <a class=\"lien\" data-go=\"reprise-impossible\">Reprise impossible</a>. Une ancienne base vide ne montre aucun message : Bienvenue, comme une installation neuve.",
]);

ecranReprise('reprise-reussie', 'Reprise : réussie', 'EX-44, ABS-04', null, titre('Vos données ont été reprises'),
  `${carte(`<div class="l-titre">Données de l'ancienne version</div>${comptesReprise}${corrections(EXEMPLE, false)}${LIEU_NON_REPRIS}`)}
${carte(`<div class="l-titre">Pensez à sauvegarder</div><p>Vos données ne vivent que sur cet appareil. Faites une sauvegarde dans Ki&La pour pouvoir les retrouver.</p>`)}
${go('donnees', 'Faire une sauvegarde')}
${go('accueil', 'Continuer', 'btn-s')}`, [
  `Décisions automatiques, à relire (ticket 105b) : affiché une seule fois, juste après la reprise ; « Faire une sauvegarde » ouvre Sauvegarde, « Continuer » l'accueil. Comptes d'EX-20 (changé après contradiction le 2026-12-04). ${NOTE_CORRECTIONS}`,
  "Décision du porteur du 2026-12-04 (ADR-010, point 8) : aucune promesse sur l'effacement de la copie de secours dans cet écran.",
]);

ecranReprise('reprise-impossible', 'Reprise : impossible', 'EX-22, EX-44, EX-45', null, titre("Vos anciennes données n'ont pas pu être reprises"),
  `${carte(`<p>Ki&La n'a pas pu reprendre les données de l'ancienne version de l'appli. Rien n'a été modifié ni effacé.</p><p>Vous pouvez réessayer, restaurer une sauvegarde (de Ki&La ou de l'ancienne version), ou commencer sans les anciennes données.</p>`)}
${go('reprise-en-cours', 'Réessayer')}
${go('reprise-impossible', 'Restaurer une sauvegarde', 'btn-s')}
${go('bienvenue', 'Commencer sans les anciennes données', 'btn-s')}
<p class="aide">Vos anciennes données restent sur l'appareil. Vous pourrez réessayer de les reprendre depuis Paramètres.</p>
${section('Si la place manque')}
${carte(`<p>Il n'y a pas assez de place sur l'appareil pour reprendre vos anciennes données. Libérez de la place, puis réessayez.</p><p class="l-sous">Rien n'a été modifié ni effacé.</p>`)}
${section('Restaurer une sauvegarde')}
${carte(`<div class="l-titre">Sauvegarde du 22/10/2026</div><div class="l-sous mono">65 membres · 3 groupes · 112 séances</div><p>Les données de ce fichier seront mises dans Ki&La.</p><p>Vos anciennes données restent sur l'appareil.</p>`, 'bandeau')}
<div class="duo">${go('reprise-impossible', 'Annuler', 'btn-s tiers')}${go('accueil', 'Restaurer', 'btn-p deuxtiers')}</div>`, [
  "Décisions du porteur du 2026-12-04 (EX-22, ADR-010 point 5) : boutons « Réessayer », « Restaurer une sauvegarde », « Commencer sans les anciennes données » ; l'ancienne base n'est ni modifiée ni effacée. « Commencer sans les anciennes données » et une restauration réussie depuis cet écran mettent l'ancienne base de côté, intacte ; la ligne « Reprendre les anciennes données » apparaît alors dans <a class=\"lien\" data-go=\"parametres\">Paramètres</a> ; seul Tout effacer l'efface. La confirmation de la restauration dit « Vos anciennes données restent sur l'appareil ».",
  "Décisions automatiques, à relire (ticket 105b) : « Réessayer » en bouton principal ; « Commencer sans les anciennes données » mène à Bienvenue sans confirmation, avec la phrase d'aide sous les boutons (sans « Seul Tout effacer les efface », retiré après contradiction le 2026-12-04). Même message pour toute cause d'échec (ancienne base illisible, version ou schéma inconnus, texte trop long, vérification en échec), sauf la place manquante, qui remplace la première carte par la sienne. Un nouvel échec de « Réessayer » ramène ici. « Restaurer une sauvegarde » vérifie le fichier sur cet écran, comme l'écran <a class=\"lien\" data-go=\"illisible\">Base illisible</a> : « Vérification du fichier… », refus avec les messages de <a class=\"lien\" data-go=\"restauration\">Restauration</a>, ou la carte de résumé ci-dessus ; une sauvegarde de l'ancienne version a pour titre « Sauvegarde de l'ancienne version » et sa ligne de corrections. Bouton « Restaurer » et non « Remplacer mes données » : Ki&La n'a encore aucune donnée à remplacer ; en Encre et non en Marge, rien n'étant effacé.",
  "Décision du porteur du 2026-12-04 (ticket 111j, écart de cette maquette) : si l'appareil a déjà des données Ki&La (ou si leur présence ne peut pas être lue), la carte dit « Toutes les données actuelles de l'appareil seront <b>remplacées</b> par celles de ce fichier. » puis « Vos anciennes données restent sur l'appareil. », et le bouton est « Remplacer mes données » en Marge. Sinon, la carte et le bouton « Restaurer » en Encre ci-dessus. Aucune ligne d'appel en cours.",
  "Décisions automatiques, à relire (ticket 111j) : pendant la confirmation, l'écran garde son titre et ne montre que la carte et ses deux boutons ; le retour du système y vaut Annuler, et reste sans effet pendant la restauration ; un refus ou un échec (« La restauration n'a pas abouti », « Rien n'a été modifié. Choisissez un autre fichier. ») s'affiche au-dessus des trois boutons, qui restent actifs, et disparaît au choix suivant ; sélecteur fermé ou Annuler : retour à l'écran sans message ; réussite : l'accueil, sans message ; « Réessayer » et « Commencer sans les anciennes données » sont désactivés du choix du fichier à son issue, et « Restaurer une sauvegarde » aussi pendant le nettoyage du démarrage.",
]);

ecranReprise('restauration-ancienne', "Restauration d'une sauvegarde de l'ancienne version", 'EX-45, EX-20', 'parametres', titre('Restaurer ?', 'donnees'),
  `${carte(`<div class="l-titre">Sauvegarde de l'ancienne version</div>${comptesReprise}<div class="l-sous">Dernière séance : <span class="mono">15/10/2026</span></div>${corrections(EXEMPLE, true)}${LIEU_NON_REPRIS}<p>Toutes les données actuelles de l'appareil seront <b>remplacées</b> par celles de ce fichier.</p><p>L'appel en cours (Poussins mercredi) sera aussi remplacé.</p>`, 'bandeau')}
<div class="duo">${go('donnees', 'Annuler', 'btn-s tiers')}${go('accueil', 'Remplacer mes données', 'btn-p deuxtiers fond-marge')}</div>
${section('Si le fichier ne peut pas être repris')}
${carte(`<div class="l-titre">Cette sauvegarde de l'ancienne version ne peut pas être reprise</div><p class="l-sous">Rien n'a été modifié. Choisissez un autre fichier.</p>`)}
${go('restauration-ancienne', 'Choisir un fichier…', 'btn-s')}`, [
  "Décisions automatiques, à relire (ticket 105b) : même écran et mêmes garanties que <a class=\"lien\" data-go=\"restauration\">Restauration</a> (EX-20) ; titre « Sauvegarde de l'ancienne version », sans date ; mêmes comptes que Restauration (membres, groupes, séances). Ligne « Dernière séance : 15/10/2026 », lue dans les données converties (changé après contradiction le 2026-12-04). " + NOTE_CORRECTIONS,
  "Décision automatique, à relire (ticket 105b) : un fichier de l'ancienne version reconnu mais impossible à reprendre (version ou schéma inconnus, texte trop long, vérification en échec) montre « Cette sauvegarde de l'ancienne version ne peut pas être reprise » ; les autres refus gardent les messages de Restauration.",
]);

ecranReprise('reprendre-anciennes', 'Reprendre les anciennes données', 'EX-22, EX-44, EX-20', 'parametres', titre('Reprendre ?', 'parametres'),
  `<p class="l-sous">Vérification des anciennes données…</p>
${carte(`<div class="l-titre">Données de l'ancienne version</div>${comptesReprise}${corrections(EXEMPLE, true)}${LIEU_NON_REPRIS}<p>Toutes les données actuelles de l'appareil seront <b>remplacées</b> par celles de l'ancienne version.</p><p>L'appel en cours sera aussi remplacé.</p><p class="l-sous">Faites d'abord une sauvegarde pour garder les appels faits depuis.</p>`, 'bandeau')}
<div class="duo">${go('parametres', 'Annuler', 'btn-s tiers')}${go('reprise-reussie', 'Remplacer mes données', 'btn-p deuxtiers fond-marge')}</div>
${section('Si la reprise échoue')}
${carte(`<div class="l-titre">Les anciennes données n'ont pas pu être reprises</div><p class="l-sous">Rien n'a été modifié.</p>`)}`, [
  "Décisions du porteur du 2026-12-04 : la reprise remplace les données actuelles, avec un résumé et une confirmation comme une restauration (EX-20) : comptes, corrections, « L'appel en cours sera aussi remplacé » ; un échec s'affiche sur place : « Rien n'a été modifié. »",
  "Décisions automatiques, à relire (ticket 105b) : la vérification se fait sur cet écran (« Vérification des anciennes données… »), puis la carte ; la phrase de l'appel en cours n'apparaît que s'il y en a un ; « Annuler » et le retour ramènent à Paramètres ; après une réussite, l'écran <a class=\"lien\" data-go=\"reprise-reussie\">Vos données ont été reprises</a> ; l'échec remplace la carte de résumé, avec le seul bouton « Annuler ». Ki&La n'est jamais vide à ce moment (Bienvenue a créé une saison) : la carte dit toujours « remplacées ». Comptes d'EX-20 (membres, groupes, séances) et phrase « Faites d'abord une sauvegarde pour garder les appels faits depuis. » (changés après contradiction le 2026-12-04). " + NOTE_CORRECTIONS,
  "Décision du porteur du 2026-12-04 (Q1) : après une reprise réussie depuis cet écran, les anciennes données mises de côté deviennent la copie de secours et suivent la règle d'ADR-010 point 8 ; la ligne « Reprendre les anciennes données » disparaît de Paramètres.",
]);

// ---------- Écrans ajoutés à la deuxième passe ----------
const confirmer = (t, retour, corps, oui, ouiVers, non = 'Garder') => `${titre(t, retour)}${carte(corps, 'bandeau')}<div class="duo">${go(retour, non, 'btn-s tiers')}${go(ouiVers, oui, 'btn-p deuxtiers fond-marge')}</div>`;

ecran('accueil-brouillon', 1, 'Accueil avec un appel interrompu', 'EX-14', 'accueil', `
${enteteAccueil()}
${carte(`<div class="l-titre">Appel en cours</div><div class="l-sous">Poussins mercredi · commencé à 14:03 · 3 absents notés</div><div class="duo">${go('abandon-brouillon', 'Abandonner', 'btn-s tiers')}${go('appel', "Reprendre l'appel", 'btn-p deuxtiers')}</div>`, 'bandeau')}
<p class="note">S'affiche à la réouverture si un brouillon d'appel existe (fermeture forcée, redémarrage). L'appel s'ouvre aussi directement sur le brouillon depuis « Nouvel appel » (« Appel en cours : Poussins mercredi »). Le brouillon naît au premier changement ; tant qu'il existe, un autre appel affiche « Un appel est en cours : … Reprenez-le ou abandonnez-le depuis l'accueil. » avec « Reprendre l'appel » (décisions du 2026-11-27).</p>
<p class="note">Jalon 5b (décisions du porteur du 2026-12-03, ticket 080) : même en-tête que l'accueil (date et « Urgence ») ; la carte « Appel en cours » est la première section, à la place de la carte de la séance, avant la frise.</p>`);

ecran('abandon-brouillon', 1, "Abandon d'un brouillon d'appel", 'EX-14', 'accueil', confirmer("Abandonner l'appel en cours ?", 'accueil-brouillon',
  `<p>Les statuts déjà notés pour <b>Poussins mercredi</b> seront perdus. Aucune séance ne sera enregistrée.</p>`, 'Abandonner', 'accueil', 'Revenir'));

ecran('invitation-sauvegarde', 1, 'Invitation à sauvegarder (premier appel)', 'EX-21', 'appel', `
${titre('Premier appel enregistré')}
${carte(`<div class="l-titre">Pensez à sauvegarder</div><p>Vos données ne vivent que sur cet appareil. Si vous le perdez ou le changez, seule une sauvegarde permet de les retrouver.</p>`)}
${go('donnees', 'Sauvegarder maintenant')}
${go('historique', 'Plus tard', 'btn-s')}
<p class="note">Une seule fois, après le premier appel enregistré.</p>`);

ecran('saison-edition', 1, "Création ou modification d'une saison", 'EX-01', 'parametres', `
${titre('Saison', 'saisons')}
<label>Nom</label><div class="champ">2026-2027</div>
<div class="deux"><div><label>Début</label><div class="champ mono">01/09/2026</div></div><div><label>Fin</label><div class="champ mono">31/07/2027</div></div></div>
${go('saisons', 'Enregistrer')}
${go('suppression-saison', 'Supprimer la saison', 'btn-s danger')}`);

ecran('suppression-saison', 1, "Suppression d'une saison", 'EX-01, ABS-05', 'parametres', confirmer('Supprimer 2025-2026 ?', 'saison-edition',
  `<p>Seront effacés <b>définitivement</b> : ses <span class="mono">3</span> groupes, <span class="mono">3</span> créneaux, <span class="mono">96</span> séances et toutes leurs présences.</p><p class="l-sous">Les membres sont conservés.</p>`, 'Supprimer définitivement', 'saisons'));

ecran('groupe-edition', 1, "Renommer ou supprimer un groupe", 'EX-02', 'parametres', `
${titre('Modifier le groupe', 'groupe')}
<label>Nom du groupe</label><div class="champ">Poussins mercredi</div>
${go('groupe', 'Enregistrer')}
${go('suppression-groupe', 'Supprimer le groupe', 'btn-s danger')}`);

ecran('suppression-groupe', 1, "Suppression d'un groupe", 'EX-02, ABS-05', 'parametres', confirmer('Supprimer Poussins mercredi ?', 'groupe-edition',
  `<p>Seront effacés <b>définitivement</b> : ses inscriptions, son créneau, ses <span class="mono">31</span> séances et leurs présences.</p><p class="l-sous">Les membres sont conservés. Pour le retirer des écrans sans rien effacer, utilisez plutôt « Archiver ».</p>`, 'Supprimer définitivement', 'groupes'));

ecran('membre-nouveau', 1, "Création d'un membre", 'EX-03, EX-04', 'parametres', `
${titre('Nouveau membre', 'membres')}
<label>Prénom</label><div class="champ">Yanis</div>
<label>Nom</label><div class="champ">Colin</div>
<label>Date de naissance <span class="facultatif">facultative</span></label><div class="champ vide">JJ/MM/AAAA</div>
<label>Groupe <span class="facultatif">facultatif</span></label><div class="champ">Poussins mercredi ▾</div>
${go('membre', 'Créer le membre')}
<p class="note">Les contacts d'urgence s'ajoutent ensuite depuis sa fiche.</p>`);

ecran('inscription', 1, 'Inscription de membres à un groupe', 'EX-04', 'parametres', `
${titre('Ajouter à Poussins mercredi', 'groupe')}
<input class="champ" placeholder="🔍 Rechercher parmi les membres">
${carte(membres.slice(8, 13).map((p, i) => `<div class="rang"><span class="nom">${p.prenom} ${p.nom}</span><span class="case ${i < 2 ? 'on' : ''}">${i < 2 ? '✓' : ''}</span></div>`).join(''))}
<label>À partir du</label><div class="champ mono">26/11/2026</div>
<div class="duo">${go('membre-nouveau', 'Nouveau membre', 'btn-s tiers')}${go('groupe', 'Inscrire 2 membres', 'btn-p deuxtiers')}</div>`);

ecran('retrait', 1, "Retrait d'un membre d'un groupe", 'EX-04', 'parametres', confirmer('Retirer Léo Garcia de Poussins mercredi ?', 'membre',
  `<p>Il n'apparaîtra plus dans l'appel de ce groupe à partir du :</p><div class="champ mono">26/11/2026</div><p class="l-sous">Ses présences passées sont conservées.</p>`, 'Retirer du groupe', 'membre', 'Annuler'));

ecran('contact', 1, "Contact d'urgence", 'EX-05', 'parametres', `
${titre("Contact d'urgence", 'membre')}
<label>Qui est-ce ?</label><div class="champ">Sa mère</div>
<label>Téléphone</label><div class="champ mono">06 00 00 00 01</div>
${go('membre', 'Enregistrer')}
${go('membre', 'Supprimer ce contact', 'btn-s danger')}`);

ecran('creneau-modif', 1, "Modification d'un créneau", 'EX-07', 'parametres', `
${titre('Mercredi 14:00', 'creneaux')}
<label>Jour</label><div class="jours">${['L', 'M', 'Me', 'J', 'V', 'S', 'D'].map((d) => `<span class="jour ${d === 'Me' ? 'on' : ''}">${d}</span>`).join('')}</div>
<div class="deux"><div><label>Début</label><div class="champ mono">14:00</div></div><div><label>Durée (minutes)</label><div class="champ mono">90</div></div></div>
<label>Groupes</label><div class="filtres"><span class="filtre on">Poussins mercredi</span><span class="filtre">Benjamins lundi</span><span class="filtre">Adultes jeudi</span></div>
<label>Lieu <span class="facultatif">facultatif</span></label><div class="champ">Gymnase Jean-Moulin</div>
<label>Nom <span class="facultatif">facultatif</span></label><div class="champ vide">Par exemple « Technique »</div>
${go('creneaux', 'Enregistrer')}
${go('suppression-creneau', 'Supprimer le créneau', 'btn-s danger')}
<p class="note">Modifier ou supprimer un créneau ne touche à aucune séance déjà enregistrée (EX-07). Lieu et nom modifiables (décision du 2026-11-27).</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30) : type fixé à la création, pas de bascule en modification (Q6) ; si la modification efface des séances préparées, annulées ou non planifiées qui ne tombent plus sur le créneau, une confirmation le dit avant (Q4, ticket 058a) : « Enregistrer les modifications ? », « 2 séances préparées, annulées ou non planifiées de ce créneau seront effacées. », « Les séances déjà enregistrées sont conservées. », boutons « Garder » et « Enregistrer » (textes du porteur du 2026-11-30) ; une modification qui empêcherait d'enregistrer l'appel en cours est refusée.</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 090) : durée saisie en minutes, champ « Durée (minutes) », préremplie en minutes à la modification, pavé numérique, de 1 à 1440 ; les listes gardent « 1 h 30 ».</p>`);

ecran('suppression-creneau', 1, "Suppression d'un créneau", 'EX-07', 'parametres', confirmer('Supprimer ce créneau ?', 'creneau-modif',
  `<p>Le créneau sera supprimé. L'appel interrompu sur ce créneau sera effacé.</p><p>2 séances préparées, annulées ou non planifiées de ce créneau seront effacées.</p><p class="l-sous">Les séances déjà enregistrées sont conservées.</p>`, 'Supprimer', 'creneaux') + `
<p class="note">La phrase sur l'appel interrompu n'apparaît que s'il y en a un (décision du 2026-11-27). Celle des séances préparées, annulées ou non planifiées aussi (décision du porteur du 2026-11-30, Q4, ticket 058a ; texte du porteur du 2026-11-30).</p>`);

ecran('suppression-seance', 1, "Suppression d'une séance", 'EX-18', 'historique', confirmer('Supprimer cette séance ?', 'seance',
  `<p>L'appel de <b>Poussins mercredi</b> du <span class="mono">19/11/2026</span> et ses <span class="mono">22</span> présences seront effacés définitivement.</p><p class="l-sous">La date réapparaîtra comme appel manquant.</p>`, 'Supprimer définitivement', 'historique'));

ecran('restauration', 1, "Restauration d'une sauvegarde", 'EX-20', 'parametres', `
${titre('Restaurer ?', 'donnees')}
${carte(`<div class="l-titre">Sauvegarde du 22/10/2026</div><div class="l-sous mono">65 membres · 3 groupes · 112 séances</div><p>Toutes les données actuelles de l'appareil seront <b>remplacées</b> par celles de ce fichier.</p><p>L'appel en cours (Poussins mercredi) sera aussi remplacé.</p>`, 'bandeau')}
<div class="duo">${go('donnees', 'Annuler', 'btn-s tiers')}${go('accueil', 'Remplacer mes données', 'btn-p deuxtiers fond-marge')}</div>
${section('Si le fichier est invalide')}
${carte(`<div class="l-titre">Ce fichier n'est pas une sauvegarde Ki&La</div><p class="l-sous">Rien n'a été modifié. Choisissez un autre fichier.</p>`)}
${go('restauration', 'Choisir un fichier…', 'btn-s')}
${section('Pendant la vérification')}
<p class="l-sous">Vérification du fichier…</p>
<p class="note">Décisions du porteur du 2026-11-27 (tickets 014b et 014e) : « Choisir un fichier… » de l'écran Sauvegarde ouvre cet écran, qui lance le sélecteur ; sélecteur annulé = retour à Sauvegarde. La confirmation nomme l'appel en cours remplacé, s'il y en a un. Pendant la vérification : « Vérification du fichier… ». Messages d'un refus, chacun suivi de « Rien n'a été modifié. Choisissez un autre fichier. » et du bouton « Choisir un fichier… » : « Ce fichier n'est pas une sauvegarde Ki&La » ; « Cette sauvegarde est abîmée ou a été modifiée » ; « Cette sauvegarde vient d'une version plus récente de l'appli : mettez l'appli à jour » ; « La restauration n'a pas abouti ». Après une réussite : l'accueil, sans message.</p>
<p class="note">Décisions automatiques, à relire (ticket 014e) : sans date dans le fichier, le titre est « Sauvegarde » ; appel en cours dont le groupe a été supprimé : « L'appel en cours sera aussi remplacé. » ; un échec du sélecteur s'affiche comme « La restauration n'a pas abouti » ; pendant la restauration, l'écran ne peut pas être quitté (retour caché, boutons désactivés, retour du système bloqué).</p>`);

ecran('purge', 1, 'Purge des anciennes saisons', 'EX-24, ABS-05', 'parametres', `${confirmer('Purger 2023-2024 ?', 'conservation',
  `<p>Seront effacés <b>définitivement</b> : la saison 2023-2024, ses 3 groupes, 2 créneaux, 31 séances et 412 présences.</p><p class="l-sous">12 membres qui ne figurent plus dans aucune saison conservée seront aussi effacés.</p>`, 'Purger', 'conservation')}
<p class="note">Réponse du porteur du 2026-11-27 (ticket 015b) : confirmation chiffrée, « Seront effacés définitivement : la saison 2023-2024, ses 3 groupes, 2 créneaux, 31 séances et 412 présences. », puis « 12 membres qui ne figurent plus dans aucune saison conservée seront aussi effacés. » ; « L'appel en cours sera aussi effacé. » s'il appartient à une saison purgée, sans le nom du groupe (contrôle EX-14 non élargi).</p>
<p class="note">Décisions automatiques, à relire (ticket 015b) : comptes nuls omis ; plusieurs saisons : « Purger 2 saisons ? », « les saisons 2022-2023 et 2023-2024, leurs … » ; aucun membre : « Aucun membre ne sera effacé. » ; après la purge, retour à Sauvegarde (remplacé au jalon 5b : retour à Conservation) ; en cas d'échec : « La purge n'a pas abouti. Rien n'a été effacé. » ; purge refusée, sans rien effacer, si la liste a changé depuis la confirmation (jour ou base) ; pendant la purge, « Garder », « Purger » et le retour sont sans effet. Réponse du porteur du 2026-11-27 (ticket 020) : possessif accordé à chaque compte de 1, sans chiffre (« son groupe, son créneau, sa séance et ses 3 présences ») ; plusieurs saisons : « leur » au compte de 1, « leurs » devant une suite au pluriel (« leurs 5 groupes et leur présence »).</p>`);

ecran('tout-effacer', 1, 'Tout effacer (double confirmation)', 'EX-23, ABS-05', 'parametres', `
${titre('Tout effacer ?', 'parametres')}
${carte(`<p>Toutes les données de cet appareil seront effacées <b>définitivement</b> : membres, contacts d'urgence, groupes, créneaux, séances, présences et réglages.</p><p class="l-sous">Sans sauvegarde, elles ne pourront pas être retrouvées.</p><p>Vos anciennes données, laissées par l'ancienne version de l'appli, seront aussi effacées ; une sauvegarde de Ki&La ne les contient pas.</p>`, 'bandeau')}
<label>Pour confirmer, tapez EFFACER</label><div class="champ mono vide">EFFACER</div>
<div class="duo">${go('parametres', 'Garder', 'btn-s tiers')}${go('bienvenue', 'Tout effacer', 'btn-p deuxtiers fond-marge')}</div>
<p class="note">Double confirmation : le bouton, puis le mot à taper.</p>
<p class="note">Réponses du porteur du 2026-11-27 (ticket 015f) : avertissement tel quel ; « EFFACER » accepté sans tenir compte des majuscules ni des espaces autour, clavier en majuscules sans correction automatique ; première confirmation = « Tout effacer… » de Sauvegarde (bouton retiré au jalon 5b, voir la note ci-dessous), seconde = le mot puis le bouton rouge, sans boîte en plus ; tout est effacé sur la base ouverte, puis les copies du cache sont vidées ; ensuite Bienvenue, qui recrée la saison comme à une installation neuve (conservation revenue à 3 saisons) ; pendant l'effacement, boutons désactivés et retour bloqué ; en cas d'échec : « L'effacement n'a pas abouti. Rien n'a été effacé. »</p>
<p class="note">Décisions automatiques, à relire (ticket 015f) : la ligne « Tout effacer » de Paramètres ouvre directement cet écran ; « Tout effacer » reste désactivé tant que le mot ne correspond pas, et pendant un export, une restauration ou une purge ; Entrée au clavier n'efface rien ; « Garder » et le retour ramènent à l'écran précédent ; un échec du vidage des copies est écrit au journal sans empêcher Bienvenue ; le champ montre « EFFACER » en gris tant qu'il est vide, comme la maquette.</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 084) : le bouton « Tout effacer… » de Sauvegarde est retiré ; cet écran s'ouvre depuis la ligne « Tout effacer » de Paramètres, comme avant, et garde sa confirmation (le mot à taper, puis le bouton rouge, EX-23) ; « Garder » et le retour ramènent à Paramètres.</p>
<p class="note">Jalon 6 (EX-23 précisée le 2026-12-04, ticket 105b) : la phrase « Vos anciennes données, laissées par l'ancienne version de l'appli, seront aussi effacées ; une sauvegarde de Ki&La ne les contient pas. », placée après « Sans sauvegarde… » (changée après contradiction le 2026-12-04), n'apparaît que si des fichiers de l'ancienne version ou de la reprise existent encore sur l'appareil (ancienne base, copie de secours, réglages de l'ancienne version, anciennes données mises de côté) ; elle ne nomme aucun fichier. Sinon, l'écran reste tel qu'au-dessus de cette phrase.</p>
<p class="note">Ticket 111i (décisions du porteur du 2026-12-04) : la phrase est en texte normal ; la présence de ces fichiers est testée à l'ouverture de l'écran, et la phrase s'affiche aussi si ce test échoue ; le bouton n'attend pas ce test. Les fichiers de l'ancienne version sont effacés d'abord, puis les données de Ki&La ; si leur effacement échoue, les données de Ki&La ne sont pas touchées et le message est « L'effacement n'a pas abouti. Réessayez. » (il remplace « Rien n'a été effacé. », qui ne serait plus sûr). Décision automatique, à relire : même message si les données de Ki&La échouent après eux et que de tels fichiers existaient.</p>`);

// Pages légales (EX-40, EX-41, EX-43) : date de version, texte long à titres de section, lien vers la
// version en ligne qui ouvre le navigateur du système (décision datée du porteur du 2026-12-03, ABS-01).
const pageLegale = (id, nom, exigences, adresse, sections, note) => ecran(id, 1, nom, exigences, 'parametres', `
${titre(nom, 'parametres')}
<div class="l-sous sous-titre">Version du 04/12/2026</div>
${carte(sections.map(([t, p]) => `${section(t)}<p>${p}</p>`).join(''))}
<a class="lien-ext" data-go="${id}" role="link" aria-label="Lire la version en ligne, s'ouvre dans le navigateur">Lire la version en ligne<span class="l-sous">S'ouvre dans le navigateur ↗</span><span class="l-sous mono">${adresse}</span></a>
<p class="note">${note}</p>`);
pageLegale('confidentialite', 'Confidentialité', 'EX-40', 'exemple.invalid/confidentialite', [['En bref', "<b>Aucune donnée collectée.</b> Tout ce que vous saisissez reste sur cet appareil. L'appli n'envoie rien sur Internet."], ['Vos membres', 'Texte définitif au ticket 094.']],
  "Gabarit commun aux trois pages légales : titre, date de version, texte long à titres de section, lien « Lire la version en ligne » en bas (48 dp au moins, lu « s'ouvre dans le navigateur »), adresse en clair et en petit dessous pour la noter hors ligne (adresse fictive ; dans l'appli, lue dans <code>site.ts</code>) ; la date et le texte viennent du 094.");
// Échec de l'ouverture du navigateur (aucun navigateur sur le téléphone) : message sous le lien (ticket 093, après contradiction).
ecrans.at(-1).corps += `<p class="aide rouge">Impossible d'ouvrir le navigateur. Notez l'adresse ci-dessus pour l'ouvrir ailleurs.</p><p class="note">Message affiché sous le lien, seulement si le navigateur ne s'ouvre pas (téléphone sans navigateur) ; il disparaît en quittant la page. Rien n'est envoyé par l'appli.</p>`;
pageLegale('conditions', "Conditions d'utilisation", 'EX-41', 'exemple.invalid/conditions', [['Vos données', "Vos données ne vivent que sur cet appareil. La sauvegarde est le seul moyen de les retrouver."], ['Utilisation', 'Texte définitif au ticket 094.']],
  'Même gabarit que la confidentialité ; écran à part (jalon 6, ticket 093).');
pageLegale('mentions', 'Mentions légales', 'EX-43', 'exemple.invalid/mentions', [['Éditeur', 'Éditeur Exemple, entreprise individuelle<br>1 rue de l\'Exemple, 00000 Exempleville'], ['Contact', 'contact@exemple.invalid<br>00 00 00 00 00'], ['Directeur de la publication', 'Personne Exemple'], ['Hébergement', "L'appli n'héberge aucune donnée : tout reste sur l'appareil."]],
  'Valeurs fictives : les vraies sont fournies par le porteur au ticket 094, jamais dans le dépôt avant. La version en ligne nomme en plus son hébergeur.');

ecran('licences', 1, 'Licences tierces', 'EX-42', 'parametres', `
${titre('Licences', 'parametres')}
${section('Appli')}
${carte(`${ligne('IBM Plex Sans, IBM Plex Mono', 'SIL Open Font License 1.1')}${ligne('React Native', '0.88.1 · MIT')}${ligne('Expo', '58.0.26 · MIT')}${ligne('…', 'Registre du bundle, des modules natifs liés et des polices')}`)}
${section('Bibliothèques Android')}
${carte(`${ligne('androidx.core:core', '1.16.0 · Apache License 2.0')}${ligne('org.jetbrains.kotlin:kotlin-stdlib', '2.1.20 · Apache License 2.0')}${ligne('…', 'Liste générée depuis les bibliothèques Gradle du binaire (ticket 097)')}`)}
<p class="note">Un appui ouvre le texte complet de la licence, et sa NOTICE s'il y en a une. Chaque ligne montre la version et la licence (EX-42, ticket 097) ; sans version connue (polices), la licence seule. Listes et versions indicatives : elles sont générées au build. Pas de version en ligne ni de date de version : la liste suit le binaire (jalon 6, ticket 093).</p>`);

ecran('etats-vides', 1, 'États vides (une carte par liste)', 'P1, NF-06', null, `
${titre('États vides')}
<p class="note">Catalogue : chaque carte remplace le contenu de la liste concernée quand elle est vide.</p>
${section('Saisons')}${carte(`<p>Aucune saison. Créez-en une pour y ranger vos groupes et vos appels.</p>${go('saison-edition', 'Nouvelle saison')}`)}
${section('Groupes')}${carte(`<p>Aucun groupe dans cette saison.</p>${go('groupe-nouveau', 'Créer un groupe')}`)}
${section('Groupe sans membre')}${carte(`<p>Personne n'est encore inscrit à ce groupe.</p>${go('inscription', 'Ajouter des membres')}`)}
${section('Membres')}${carte(`<p>Aucun membre pour l'instant.</p><div class="duo">${go('import', 'Importer (CSV)', 'btn-s tiers')}${go('membre-nouveau', 'Nouveau membre', 'btn-p deuxtiers')}</div>`)}
<p class="note">Liste des membres vide : même rangée de deux boutons que la liste (décision du porteur du 2026-11-28, ticket 035).</p>
${section('Créneaux')}${carte(`<p>Aucun créneau. Déclarez quand vos groupes se réunissent pour que l'appli propose l'appel au bon moment.</p>${go('creneau', 'Nouveau créneau')}`)}
${section('Historique')}${carte(`<p>Aucun appel enregistré. Votre premier appel apparaîtra ici.</p>${go('appel', "Faire l'appel")}`)}
${section('Recherche sans résultat')}${carte(`<p>Aucun membre ne correspond à « xyz ».</p><p class="l-sous">Vérifiez l'orthographe, ou cherchez par le prénom.</p>`)}
${section("Appel d'un groupe vide")}${carte(`<p>Ce groupe n'a aucun membre à appeler.</p>${go('inscription', 'Ajouter des membres', 'btn-s')}`)}
<p class="note">Décisions du porteur du 2026-11-27 : l'appel d'un groupe vide garde aussi « Ajouter un membre » (EX-12) sous la carte ; « + » est l'icône du bouton, le libellé est « Ajouter un contact ».</p>
${section("Membre sans contact d'urgence")}${carte(`<p>Aucun contact d'urgence pour Léo Garcia.</p>${go('contact', '+ Ajouter un contact', 'btn-s')}`)}`);

// 17 — Annuler une séance (lot 2, F-13) : laissée en lien depuis l'accueil, page d'attente
// ========== Lot 2 : F-04 à F-14 ==========
const barre = (p, r, e, a) => `<div class="barre"><i class="s-present" style="width:${p}%"></i><i class="s-late" style="width:${r}%"></i><i class="s-excused" style="width:${e}%"></i><i class="s-absent" style="width:${a}%"></i></div>`;
const taux = (t) => `<span class="mono taux">${t}</span>`;
const frise = () => {
  const jours = [['Mer. 19', 'fait', 'Poussins'], ['Jeu. 20', 'fait', 'Adultes'], ['Lun. 24', 'manquant', 'Benjamins'], ['Mer. 26', 'maintenant', 'Poussins'], ['Jeu. 27', 'preparee', 'Adultes'], ['Lun. 01', 'avenir', 'Benjamins'], ['Mer. 03', 'annulee', 'Poussins']];
  const lib = { manquant: 'Appel manquant', fait: 'Fait', maintenant: 'En cours', preparee: 'Préparée', avenir: 'À venir', annulee: 'Annulée' };
  return `<div class="frise">${jours.map(([d, k, g]) => `<div class="pastel f-${k}" data-go="${k === 'manquant' || k === 'maintenant' ? 'appel' : k === 'avenir' || k === 'preparee' ? 'preparation' : k === 'fait' ? 'seance' : 'seance-annulee'}"><div class="mono">${d}</div><div class="l-titre">${g}</div><div class="etat">${lib[k]}</div></div>`).join('')}</div>`;
};

// F-12, F-04 — Accueil complet
ecran('accueil-complet', 2, 'Accueil complet (frise et alertes)', 'EX-35, EX-25, EX-09, EX-17', 'accueil', `
${enteteAccueil()}
${carteSeance('En cours', 'Poussins mercredi', HORAIRE, 'apres')}
${section('Séances')}
${frise()}
<p class="note">Frise : 28 jours en arrière, 7 en avant, défilement horizontal ; centrée sur aujourd'hui.</p>
<p class="note">Jalon 4 (décisions du porteur du 2026-12-01, tickets 062 et 062b) : pastilles dans l'ordre des dates ; un appui long sur une pastille « À venir » ou « Préparée » ouvre <a class="lien" data-go="annuler">Que s'est-il passé ?</a> pour cette séance, avec une action nommée « Annuler la séance » pour le lecteur d'écran (NF-06).</p>
<p class="note">Jalon 5b (décisions du porteur du 2026-12-03, tickets 079 à 081) : carte de la séance en première section, puis la frise sous le titre « Séances », affiché seulement quand la frise affiche quelque chose, puis appels manquants, alertes et bandeau de sauvegarde ; en-tête et carte comme l'<a class="lien" data-go="accueil">Accueil</a>, variantes dans <a class="lien" data-go="accueil-carte">États de la carte</a>. Libellé de la pastille du moment selon la même logique que le titre de la carte (« En cours » ici) : décision automatique du ticket 081, dessinée ici pour être vue, à relire.</p>
${section('Appels manquants')}
${carte(`<div class="rang"><div data-go="appel"><div class="l-titre"><span class="rouge">●</span> Benjamins lundi</div><div class="l-sous">Lundi 24 nov. · 18:00</div></div><button class="btn-mini" data-go="annuler">Annuler</button></div>`)}
${section("Alertes d'assiduité")}
${carte(`<div class="rang" data-go="alerte"><div><div class="l-titre">Hugo Moreau</div><div class="l-sous">Poussins mercredi</div></div><span class="rouge mono">4 absences</span></div><div class="rang" data-go="alerte"><div><div class="l-titre">Rose André</div><div class="l-sous">Benjamins lundi</div></div><span class="rouge mono">3 absences</span></div>`)}
${carte(`<div class="l-titre">Pas de sauvegarde depuis 34 jours</div><div class="l-sous">Vos données ne vivent que sur cet appareil.</div>${go('donnees', 'Sauvegarder maintenant', 'btn-s')}`, 'bandeau')}`);

// EX-09 — États de la carte de la séance (décisions du porteur du 2026-12-03)
const HORAIRE_LUNDI = '18:00 – 19:30 · Dojo municipal · 18 membres';
ecran('accueil-carte', 2, 'Accueil : états de la carte de la séance', 'EX-09, EX-36, EX-38', 'accueil', `
${titre('États de la carte')}
<p class="note">Catalogue : la carte de la séance de l'accueil selon le moment (décisions du porteur du 2026-12-03, tickets 079 et 081). Un appui sur la carte ne fait rien ; il y a toujours au moins un bouton.</p>
<p class="note">Avant le début, le jour même (il est 13:30). « Préparer » ouvre la préparation (EX-36), et la rouvre si la séance est déjà préparée (décision à relire).</p>
${carteSeance("Plus tard aujourd'hui", 'Poussins mercredi', HORAIRE, 'avant')}
<p class="note">Pendant la séance (il est 14:10).</p>
${carteSeance('En cours', 'Poussins mercredi', HORAIRE, 'apres')}
<p class="note">Après la fin, sans appel, le jour même (il est 16:00).</p>
${carteSeance('Terminée', 'Poussins mercredi', HORAIRE, 'apres')}
<p class="note">Après la fin, sans appel, un autre jour : le titre porte sa date (format à relire).</p>
${carteSeance('Terminée · Lundi 24 nov.', 'Benjamins lundi', HORAIRE_LUNDI, 'apres')}
<p class="note">Appel enregistré : « Voir la séance » ouvre le <a class="lien" data-go="seance">détail de l'historique</a> ; bouton secondaire, et plus de ligne « Appel enregistré » dans la carte puisque c'est son titre (décisions à relire).</p>
${carteSeance('Appel enregistré', 'Poussins mercredi', HORAIRE, 'enregistree')}
<p class="note">Un autre jour, avant le début : dessiné pour être complet, mais jamais affiché aujourd'hui, car l'appli ne propose jamais une séance d'un jour à venir (EX-09) ; ne s'affiche que si EX-09 change (décision à relire).</p>
${carteSeance('À venir', 'Adultes jeudi', '20:00 – 21:30 · Dojo municipal · 25 membres', 'avant')}
<p class="note">Aucune séance à proposer : titre « Maintenant » gardé, texte gardé, bouton secondaire « Nouvel appel » qui ouvre le <a class="lien" data-go="appel-libre">Nouvel appel</a> (décision du porteur du 2026-12-03).</p>
${section('Maintenant')}${carte(`<p class="l-sous">Aucune séance à proposer.</p>${go('appel-libre', 'Nouvel appel', 'btn-s')}`)}
<p class="note">Appel en cours : la carte <a class="lien" data-go="accueil-brouillon">Appel en cours</a> prend la place de la carte de la séance, en première section.</p>`);

// F-04 — Traiter une alerte
ecran('alerte', 2, "Alerte d'assiduité", 'EX-25, EX-26', 'accueil', `
${titre('Hugo Moreau', 'accueil-complet')}
<div class="l-sous sous-titre">Poussins mercredi · 4 absences non excusées de suite</div>
${carte(`<div class="l-sous">Dernières séances</div><div class="cases">${['absent', 'absent', 'absent', 'absent', 'present', 'excused'].map((k) => `<span class="cas s-${k}">${ico[k]}</span>`).join('')}</div><p class="l-sous">De la plus récente à la plus ancienne.</p>`)}
${go('urgence', "Voir ses contacts d'urgence", 'btn-s')}
${go('accueil-complet', 'Marquer comme traitée')}
<p class="note">L'alerte réapparaît si la série s'allonge (EX-26).</p>`);

// F-05 — Statistiques
ecran('stats', 2, 'Statistiques', 'EX-27, RM-01', 'stats', `
${titre('Statistiques')}
<div class="filtres"><span class="filtre on">Saison</span><span class="filtre">Ce mois</span><span class="filtre" data-go="periode">Dates…</span></div>
<div class="deux">${carte(`<div class="l-sous">Taux de présence</div><div class="chiffre mono">87 %</div>`)}${carte(`<div class="l-sous">Séances</div><div class="chiffre mono">112</div>`)}</div>
${section('Par groupe')}
${carte(`<div data-go="stats-groupe" class="sg"><div class="rang"><span class="l-titre">Poussins mercredi</span>${taux('91 %')}</div>${barre(84, 7, 4, 5)}</div><div data-go="stats-groupe" class="sg"><div class="rang"><span class="l-titre">Benjamins lundi</span>${taux('82 %')}</div>${barre(74, 8, 5, 13)}</div><div data-go="stats-groupe" class="sg"><div class="rang"><span class="l-titre">Adultes jeudi</span>${taux('—')}</div><p class="l-sous">Aucune séance sur la période.</p></div>`)}
<div class="legende">${['present', 'late', 'excused', 'absent'].map((k) => `<span><i class="carre s-${k}"></i>${st[k].libelle}</span>`).join('')}</div>
<div class="duo">${go('export-csv', 'Exporter (CSV)', 'btn-s tiers')}${go('rapport', 'Rapport PDF', 'btn-s deuxtiers')}</div>
<p class="note">« — » et non 0 % sans séance (RM-01).</p>`);

ecran('periode', 2, 'Choix d\'une période', 'EX-27', 'stats', `
${titre('Période', 'stats')}
<div class="deux"><div><label>Du</label><div class="champ mono">01/09/2026</div></div><div><label>Au</label><div class="champ mono">26/11/2026</div></div></div>
${go('stats', 'Appliquer')}`);

// F-05, F-14 — Groupe : membres et podium
ecran('stats-groupe', 2, 'Statistiques d\'un groupe (podium)', 'EX-27, EX-37', 'stats', `
${titre('Poussins mercredi', 'stats')}
<div class="l-sous sous-titre">Saison 2026-2027 · 13 séances</div>
${section('Podium')}
${carte(`<div class="podium"><div class="marche m2"><div class="mono">2</div>Emma D.<br><span class="mono">96 %</span></div><div class="marche m1"><div class="mono">1</div>Léa M.<br>Zoé B.<br><span class="mono">100 %</span></div><div class="marche m3"><div class="mono">3</div>Jules L.<br><span class="mono">92 %</span></div></div><p class="l-sous">Ex æquo au même rang.</p>`)}
<p class="note">Autres cas (décisions du porteur du 2026-12-02, ticket 070) : un nom court par ligne, 3 au plus, puis « + N » (Q7) ; toujours 3 marches, une marche vide sans texte (Q8) ; « Ex æquo au même rang. » seulement s'il y a des ex æquo (Q10) ; section absente si personne n'est classé (Q9). Hauteurs : contenu le plus haut, 80 au moins, plus 40, 16 et 0 (la marche 1 reste la plus haute). Le lecteur d'écran lit le podium d'un bloc, rangs 1, 2, 3, noms complets.</p>
${carte(`<div class="podium"><div class="marche" style="height:${96 + 64}px"><div class="mono">2</div>Hugo M.<br><span class="mono">64 %</span></div><div class="marche" style="height:${120 + 64}px"><div class="mono">1</div>Alice A.<br>Bruno B.<br>Chloé C.<br>+ 2<br><span class="mono">100 %</span></div><div class="marche m3" style="height:${80 + 64}px"></div></div><p class="l-sous">Ex æquo au même rang.</p>`)}
<p class="note">Sans ex æquo : pas de mention, par exemple « Ce mois » avec Zoé B. 1re et Hugo M. 2e.</p>
${section('Par membre')}
${carte([['Zoé Blanc', '100 %'], ['Emma Durand', '96 %'], ['Jules Lefebvre', '92 %'], ['Léa Michel', '100 %'], ['Hugo Moreau', '64 %']].map(([n, t]) => `<div class="rang" data-go="stats-membre"><span>${n}</span>${taux(t)}</div>`).join(''))}
<p class="l-sous">Triés par nom ; 22 membres.</p>`);

ecran('stats-membre', 2, "Statistiques d'un membre", 'EX-27', 'stats', `
${titre('Hugo Moreau', 'stats-groupe')}
<div class="l-sous sous-titre">Poussins mercredi · saison 2026-2027</div>
${carte(`<div class="chiffre mono">64 %</div>${barre(50, 8, 8, 34)}<p class="l-sous mono">6 présent · 1 retard · 1 excusé · 4 absent</p>`)}
${section('Séance par séance')}
${carte(`<div class="cases">${['present', 'present', 'late', 'present', 'excused', 'present', 'present', 'present', 'absent', 'absent', 'absent', 'absent'].map((k) => `<span class="cas s-${k}">${ico[k]}</span>`).join('')}<span class="cas vide"></span></div><p class="l-sous">Case vide : séance hors inscription.</p>`)}`);

// F-06 — Relance
ecran('relance', 2, 'Réglage de la relance', 'EX-28, EX-29', 'parametres', `
${titre('Relance', 'parametres')}
${carte(`<div class="rang"><div><div class="l-titre">Me relancer si l'appel n'est pas fait</div><div class="l-sous">Notification sur cet appareil, jamais envoyée ailleurs</div></div><span class="interrupteur on"></span></div><div class="rang"><span>Après</span><span class="champ mini mono">30 min ▾</span><span>le début du créneau</span></div>`)}
${carte(`<div class="l-titre">Notifications refusées dans les réglages du téléphone</div><p class="l-sous">La relance est activée ici mais ne peut pas s'afficher.</p>${go('relance', 'Ouvrir les réglages du téléphone', 'btn-s')}`, 'bandeau')}
<p class="note">L'interrupteur montre l'état effectif : préférence et permission du système (EX-29).</p>`);

ecran('permission', 2, 'Demande de permission de notification', 'EX-29', 'parametres', `
${titre('Autoriser les notifications ?', 'relance')}
${carte(`<p>Pour vous relancer quand un appel n'est pas fait, l'appli doit afficher des notifications.</p><p class="l-sous">Elles nomment le groupe, jamais un membre. Rien n'est envoyé hors de l'appareil.</p>`)}
${go('relance', 'Continuer')}${go('relance', 'Pas maintenant', 'btn-s')}
<p class="note">Affiché à l'activation de la relance, juste avant la demande du système.</p>`);

ecran('notification', 2, 'Relance sur l\'écran verrouillé', 'EX-28, ABS-04', null, `
<div class="verrou"><div class="mono heure">14:30</div>${carte(`<div class="l-sous">Ki&La · maintenant</div><div class="l-titre">Appel non fait : Poussins mercredi</div><div class="l-sous">Le créneau a commencé à 14:00.</div>`)}</div>
<p class="note">Le groupe seul, jamais un nom de membre. Un appui ouvre l'appel.</p>`);

ecran('assiduite', 2, "Réglage des alertes d'assiduité", 'EX-25', 'parametres', `
${titre("Alertes d'assiduité", 'parametres')}
${carte(`<div class="rang"><span>Alerter après</span><span class="champ mini mono">3 ▾</span><span>absences de suite</span></div><p class="l-sous">Seules les absences non excusées comptent.</p>`)}`);

// F-07 — Import CSV
ecran('import', 2, 'Import CSV : choisir le fichier', 'EX-30', 'parametres', `
${titre('Importer des membres', 'membres')}
${carte(`<p>Préparez un tableau (Excel, LibreOffice…) avec une ligne par membre, enregistré au format <b>CSV</b>.</p><table class="exemple mono"><tr><th>nom</th><th>prenom</th><th>date_naissance</th><th>telephone</th><th>groupe</th></tr><tr><td>Colin</td><td>Yanis</td><td>02/05/2016</td><td>0600000003</td><td>Poussins mercredi</td></tr></table><p class="l-sous">Seuls nom et prénom sont obligatoires. Les autres colonnes sont ignorées.</p>`)}
${go('import-apercu', 'Choisir le fichier…')}`);

ecran('import-apercu', 2, 'Import CSV : aperçu', 'EX-30', 'parametres', `
${titre('Aperçu', 'import')}
<div class="carte compteur mono"><span>24 lignes</span><span>21 à importer</span><span class="rouge">1 invalide</span><span>2 doublons</span></div>
${section('Doublons')}
${carte(`<div class="rang"><div><div class="l-titre">Léo Garcia</div><div class="l-sous mono">14/03/2017 · déjà dans l'appli</div></div><span class="filtre on">Ignorer</span></div><div class="rang"><div><div class="l-titre">Zoé Blanc</div><div class="l-sous mono">déjà dans l'appli</div></div><span class="filtre on">Ignorer</span></div><p class="l-sous">Un doublon ignoré déjà dans l'appli sera inscrit au groupe du fichier, et désarchivé s'il était archivé. Sans groupe trouvé, il reste tel quel.</p>`)}
${section('Doublon archivé')}
${carte(`<div class="rang"><div><div class="l-titre">Inès Petit</div><div class="l-sous mono">09/11/2015 · déjà dans l'appli (archivé)</div></div><span class="filtre on">Ignorer</span></div>`)}
${section('Ligne invalide')}
${carte(`<div class="rang"><div><div class="l-titre">Ligne 17</div><div class="l-sous">Prénom manquant</div></div></div>`)}
${section('Groupe introuvable')}
${carte(`<div class="rang"><div><div class="l-titre">Ligne 12</div><div class="l-sous">« Poussin mercredi » : importé sans groupe</div></div></div>`)}
${go('import-resultat', 'Importer 21 membres')}
${section('Aucun membre à importer, doublons inscrits')}
${go('import-resultat', 'Inscrire 2 membres à leur groupe')}
<p class="note">Bouton actif si N &gt; 0 membres à importer, ou si M &gt; 0 doublons de l'appli restent sur « Ignorer » avec un groupe trouvé : « Importer N membres » si N &gt; 0, sinon « Inscrire M membres à leur groupe » ; désactivé seulement si N = 0 et M = 0 (décision du porteur du 2026-11-28, ticket 035).</p>
<p class="note">Rien n'est écrit avant ce bouton. Doublon ignoré inscrit au groupe du fichier et désarchivé, sans réécrire nom, date ni contact ; sans groupe trouvé, rien ne change : décisions du porteur du 2026-11-28 (tickets 032, 034).</p>`);

ecran('import-resultat', 2, 'Import CSV : résultat', 'EX-30', 'parametres', `
${titre('21 membres importés', 'membres')}
${carte(`<p>21 membres ajoutés, dont 18 inscrits à leur groupe. 2 doublons ignorés, dont 2 inscrits au groupe du fichier et 1 désarchivé. 1 ligne invalide.</p>`)}
${go('membres', 'Voir les membres')}
<p class="note">Une phrase n'apparaît que si son compteur est non nul ; une partie dont le compte est nul disparaît. Titre « Aucun membre importé » quand aucun membre n'est ajouté (décision du porteur du 2026-11-28, ticket 035).</p>`);

ecran('import-erreur', 2, 'Import CSV : fichier illisible', 'EX-30', 'parametres', `
${titre('Fichier non reconnu', 'import')}
${carte(`<p>Ce fichier ne contient pas de colonnes « nom » et « prenom ». Rien n'a été importé.</p>`, 'bandeau')}
${go('import', 'Choisir un autre fichier')}
${section('Autres causes, même écran')}
${carte(`<p>Ce fichier n'est pas un CSV. Dans Excel : Fichier › Enregistrer sous › CSV (séparateur : point-virgule). Rien n'a été importé.</p>`, 'bandeau')}
${carte(`<p>Ce fichier dépasse 1 Mo ou 2 000 lignes. Découpez-le en plusieurs fichiers. Rien n'a été importé.</p>`, 'bandeau')}
${carte(`<p>Ce fichier n'a pas pu être lu (guillemet non fermé ?). Rien n'a été importé.</p>`, 'bandeau')}
${carte(`<p>Ce fichier est enregistré dans un ancien format Mac. Dans Excel : Enregistrer sous › CSV UTF-8. Rien n'a été importé.</p>`, 'bandeau')}
<p class="note">Un texte par cause (décision du porteur du 2026-11-28, ticket 035). Ancien format Mac (MacRoman) repéré et refusé : décision du porteur du 2026-11-28 (ticket 031).</p>`);

// F-08, F-09 — Exports
ecran('export-csv', 2, 'Export CSV des présences', 'EX-31', 'stats', `
${titre('Exporter les présences', 'stats')}
<label>Groupe</label><div class="champ">Tous les groupes ▾</div>
<div class="deux"><div><label>Du</label><div class="champ mono">01/09/2026</div></div><div><label>Au</label><div class="champ mono">26/11/2026</div></div></div>
${carte(`<p>Le fichier contient les noms des membres et leurs présences, <b>en clair</b>. Partagez-le seulement avec qui doit le recevoir.</p>`, 'bandeau')}
${go('export-csv', 'Exporter (2 418 lignes)')}
${section('Pendant l\'export')}
<button class="btn-p" disabled style="opacity:.45">Export en cours…</button>
${section('Échec')}
<p class="rouge">Le fichier n'a pas pu être exporté. Réessayez.</p>
${section('Plafond (50 000 lignes)')}
${carte(`<p>Le fichier contient les noms des membres et leurs présences, <b>en clair</b>. Partagez-le seulement avec qui doit le recevoir.</p>`, 'bandeau')}
<p class="rouge">Trop de lignes : réduisez la période ou choisissez un groupe</p>
<button class="btn-p" disabled style="opacity:.45">Exporter (63 240 lignes)</button>
${section('Groupe archivé, date erronée')}
<label>Groupe</label><div class="champ">Minimes 2025 · Archivé ▾</div>
<label>Au</label><div class="champ mono">31/08/2026</div><p class="rouge">La fin doit tomber le jour du début ou après.</p>
<p class="note">Fichier partagé : <span class="mono">kila-presences-2026-09-01-au-2026-11-26.csv</span> (début et fin de la période, ticket 037).</p>
<p class="note">Bandeau SEC-09 jamais réduit, présent dans tous les états. Plafond de 50 000 lignes : export refusé, bouton désactivé, compteur affiché ; textes des états : décisions du porteur du 2026-11-28 (ticket 037).</p>`);

// Grille du rapport (039b) : teinte claire du fond du statut, lettre en texte foncé
// (décision du porteur du 2026-11-28). Mélange indicatif à 25 % du fond sur blanc.
const clair = (hex) => '#' + [1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.25).toString(16).padStart(2, '0')).join('');
const caseGrille = (k) => k ? `<td style="background:${clair(st[k].fond)};color:${c.texte}">${{ present: 'P', late: 'R', excused: 'E', absent: 'A' }[k]}</td>` : '<td></td>';
const grilleApercu = `<table class="grille-pdf"><thead><tr><th></th>${['02/09', '04/09', '09/09', '11/09', '16/09'].map((d) => `<th class="mono">${d}</th>`).join('')}</tr></thead><tbody>${[
  ['Bernard Adam', ['present', 'present', 'late', 'present', 'absent']],
  ['Petit Alice', ['present', 'excused', 'present', 'present', 'present']],
  ['Robert Arthur', [null, null, 'present', 'absent', 'present']],
].map(([n, ks]) => `<tr><th>${n}</th>${ks.map(caseGrille).join('')}</tr>`).join('')}</tbody></table>`;

ecran('rapport', 2, 'Rapport PDF', 'EX-32', 'stats', `
${titre('Rapport PDF', 'stats')}
<label>Période</label><div class="champ">Saison 2026-2027 ▾</div>
<label>Groupes</label><div class="champ">Tous les groupes ▾</div>
${carte(`<div class="feuille"><div class="l-titre">Ki&La · Rapport de présence</div><div class="l-sous mono">01/09/2026 – 26/11/2026</div><div class="barre"><i class="s-present" style="width:80%"></i><i class="s-late" style="width:7%"></i><i class="s-excused" style="width:5%"></i><i class="s-absent" style="width:8%"></i></div><div class="l-sous">Synthèse, puis une page par groupe et sa grille…</div><div class="l-sous">Benjamins · Archivé</div><div class="l-sous">P : présent · R : retard · E : excusé · A : absent. « — » : aucune séance comptée.</div></div>`)}
${carte(`<div class="l-titre">Benjamins · séances du 02/09/2026 au 16/09/2026</div>${grilleApercu}<div class="l-sous">P : présent · R : retard · E : excusé · A : absent. Case vide : hors inscription ou sans statut.</div>`)}
${carte(`<p>Le fichier contient les noms des membres et leurs présences, <b>en clair</b>. Partagez-le seulement avec qui doit le recevoir.</p>`, 'bandeau')}
${go('rapport', 'Créer et partager le PDF')}
<p class="note">Format A4 : synthèse et taux par membre en portrait, puis la grille séance par séance de chaque groupe en paysage, par blocs d'environ 25 séances (décision du porteur du 2026-11-28, tickets 039 et 039b).</p>
<p class="note">Grille séance par séance (aperçu d'un bloc en paysage) : case en teinte claire du fond du statut, lettre en texte foncé, jamais la couleur seule (décision du porteur du 2026-11-28, ticket 039b) ; la teinte exacte est calculée au 039b.</p>
<p class="note">Sous chaque tableau des membres, la légende des lettres P, R, E, A ; « Archivé » en texte secondaire après un groupe ou un membre archivé ; « Aucun membre sur la période. » pour un groupe sans membre ; « Aucune présence comptée sur la période. » quand les séances n'ont aucune présence comptée (décisions du porteur du 2026-11-28, ticket 039).</p>
<p class="note">À l'écran, l'aperçu est une seule carte avec les vraies données : titre, période choisie, barre de la synthèse et « Synthèse, puis une page par groupe et sa grille… ». La ligne « Benjamins · Archivé », la légende et la carte de grille illustrent le contenu du PDF et ne sont pas affichées à l'écran. « Dates… » fait apparaître les champs Du et Au (JJ/MM/AAAA) sous la période, avec les erreurs dessous, comme l'export CSV (décisions du porteur du 2026-11-28, ticket 041).</p>`);

// F-10, F-11 — Créneau ponctuel et plusieurs groupes
ecran('creneau-ponctuel', 2, 'Créneau ponctuel (plusieurs groupes)', 'EX-33, EX-34', 'parametres', `
${titre('Nouveau créneau', 'creneaux')}
<div class="bascule"><span data-go="creneau">Chaque semaine</span><span class="on">À des dates précises</span></div>
<label>Dates</label><div class="filtres"><span class="filtre on mono">27/12</span><span class="filtre on mono">28/12</span><span class="filtre on mono">29/12</span><span class="filtre">+ date</span></div>
<div class="deux"><div><label>Début</label><div class="champ mono">10:00</div></div><div><label>Durée (minutes)</label><div class="champ mono">180</div></div></div>
<label>Groupes</label><div class="filtres"><span class="filtre on">Poussins mercredi</span><span class="filtre on">Benjamins lundi</span><span class="filtre">Adultes jeudi</span></div>
<label>Lieu <span class="facultatif">facultatif</span></label><div class="champ">Gymnase Jean-Moulin</div>
<label>Nom <span class="facultatif">facultatif</span></label><div class="champ">Stage de Noël</div>
${go('creneaux', 'Enregistrer le créneau')}
<p class="note">Récurrent ou ponctuel : un seul formulaire ; plusieurs groupes possibles dans les deux cas. Un ponctuel réclame un appel pour chacune de ses dates passées (EX-33).</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, Q6, ticket 050) : Lieu dans les deux types ; type fixé à la création. Dates saisies en JJ/MM/AAAA puis ajoutées en pastilles (« + date »), un appui retire une date ; dates dans la saison, passées acceptées ; au plus 60 (Q14, en attente du porteur).</p>
<p class="note">Jalon 5b (décision du porteur du 2026-12-03, tickets 079 et 090) : durée saisie en minutes, champ « Durée (minutes) », texte indicatif « 90 », pavé numérique, de 1 à 1440 ; les listes gardent « 1 h 30 ».</p>`);

ecran('appel-multi', 2, 'Appel de plusieurs groupes', 'EX-34', 'appel', `
${titre('Stage de Noël', 'accueil-complet')}
<div class="l-sous sous-titre">Sam. 27/12/2026 · 10:00 · Gymnase Jean-Moulin · 2 groupes</div>
${section('Benjamins lundi')}
${carte(membres.slice(3, 6).map((p, i) => `<div class="rang"><span class="nom">${p.prenom} ${p.nom}</span>${pastille(i === 1 ? 'absent' : 'present')}</div>`).join(''))}
${section('Poussins mercredi')}
${carte(membres.slice(0, 3).map((p) => `<div class="rang"><span class="nom">${p.prenom} ${p.nom}</span>${pastille('present')}</div>`).join(''))}
<button class="btn-s" data-go="ajout-multi">+ Ajouter un membre</button>
${go('historique', "Enregistrer l'appel")}
<p class="note">Chaque présence compte pour le groupe du membre (RM-03).</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, tickets 051 et 052) : titre = nom du créneau dès qu'il en a un, quel que soit le nombre de groupes, sinon les groupes joints par ordre alphabétique ; recherche sur toutes les sections ; un membre inscrit aux deux groupes n'apparaît qu'une fois, dans le premier groupe par ordre alphabétique (Q13, en attente du porteur).</p>
<p class="note">Jalon 4 (décisions du porteur du 2026-11-30, ticket 052c) : sections par ordre alphabétique des groupes ; sous-titre avec le lieu ; « N groupes » à partir de deux ; éléments de l'appel d'un groupe gardés (compteur, « Brouillon enregistré », recherche au-delà de 20 membres, commentaire, bandeau d'erreur).</p>`);

ecran('ajout-multi', 2, "Ajout d'un membre dans un appel à plusieurs groupes", 'EX-12, EX-34', 'appel', `
${titre('Nouveau membre', 'appel-multi')}
<label>Prénom</label><div class="champ">Yanis</div>
<label>Nom</label><div class="champ">Colin</div>
<label>Date de naissance <span class="facultatif">facultative</span></label><div class="champ vide">JJ/MM/AAAA</div>
<label>Groupe</label><div class="filtres"><span class="filtre">Benjamins lundi</span><span class="filtre on">Poussins mercredi</span></div>
<p class="aide">Il sera inscrit à « Poussins mercredi » à partir du 27/12/2026.</p>
${go('appel-multi', "Ajouter et revenir à l'appel")}
<p class="note">Choix du groupe seulement quand l'appel a plusieurs groupes (décision du porteur du 2026-11-30, Q8, ticket 052) : aucun choisi d'avance, « Ajouter » désactivé tant qu'aucun groupe n'est choisi ; montré ici après le choix. Pastilles dans l'ordre des sections, par ordre alphabétique (décision du porteur du 2026-11-30, ticket 052d). Un seul groupe : écran « Ajout d'un membre pendant l'appel » inchangé.</p>`);

// F-13 — Préparer, annuler, rétablir
ecran('preparation', 2, "Préparation d'un appel", 'EX-36', 'appel', `
${titre('Adultes jeudi', 'accueil-complet')}
<div class="l-sous sous-titre">Jeu. 27/11/2026 · 20:00 · <b>préparation</b></div>
${carte(`<p class="l-sous">La séance n'a pas commencé : notez les excusés à l'avance. Elle ne compte nulle part avant d'être enregistrée le jour venu.</p>`)}
${carte(membres.slice(0, 5).map((p, i) => `<div class="rang"><span class="nom">${p.prenom} ${p.nom}</span>${pastille(i === 2 ? 'excused' : 'preparedPresent')}</div>`).join(''))}
${go('accueil-complet', 'Enregistrer la préparation')}
${go('annuler', 'Annuler la séance', 'btn-s')}
<p class="note">Deux statuts seulement : Attendu ↔ Excusé. La relance part quand même.</p>
<p class="note">Jalon 4 (décision du porteur du 2026-11-30, Q3, ticket 055) : avant l'heure de début, même le jour même, ouvrir l'appel le prépare (au plus 7 jours avant) ; l'appel ne s'enregistre qu'à partir de l'heure de début. Préparation écrite seulement à l'appui sur « Enregistrer la préparation », sans brouillon (Q12, en attente du porteur).</p>
<p class="note">Jalon 4 (décision du porteur du 2026-12-01, ticket 062) : « Annuler la séance », bouton secondaire sous « Enregistrer la préparation », ouvre « Que s'est-il passé ? » pour cette séance (jusqu'à 7 jours avant, et le jour même avant l'heure). Après une annulation ou une séance marquée non planifiée : retour à l'accueil ; « Garder la séance » revient à la préparation, statuts non enregistrés gardés.</p>`);

ecran('annuler', 2, 'Annuler une séance', 'EX-38', 'accueil', `
${titre("Que s'est-il passé ?", 'accueil-complet')}
<div class="l-sous sous-titre">Poussins mercredi · Mer. 26/11/2026 · 14:00</div>
${go('accueil-complet', 'La séance a été annulée', 'btn-s choix')}
${go('accueil-complet', 'Aucune séance prévue ce jour-là', 'btn-s choix')}
<p class="l-sous">Vacances, salle fermée…</p>
${go('accueil-complet', 'Garder la séance')}
<p class="note">Annulée et non planifiée : pas de relance, rien dans les statistiques, distinguées dans l'historique. Possible tant qu'aucun appel n'est enregistré, même pour une séance passée, depuis la carte de la séance et depuis un appel manquant (décision du porteur du 2026-11-30, Q5) ; aucun motif (Q7). Après une annulation, la carte de la séance montre la séance suivante (Q11, en attente du porteur). Jour abrégé « Mer. » comme les autres écrans (décision du porteur du 2026-12-01, ticket 056).</p>
<p class="note">Séance d'un jour à venir (au plus 7 jours avant, décisions du porteur du 2026-12-01) : ouvert aussi depuis « Annuler la séance » de la <a class="lien" data-go="preparation">préparation</a> (ticket 062) et par un appui long sur une pastille « À venir » ou « Préparée » de la <a class="lien" data-go="accueil-complet">frise</a> (ticket 062b). Ensuite, la pastille passe à « Annulée » ou « Non planifiée » et se rétablit depuis la frise.</p>`);

ecran('seance-annulee', 2, "Séance annulée : rétablir", 'EX-38', 'historique', `
${titre('Poussins mercredi', 'historique')}
<div class="l-sous sous-titre">Mer. 03/12/2026 · <span class="gris">Annulée</span></div>
${carte(`<p>Cette séance est marquée annulée. Elle ne réclame pas d'appel et ne compte pas dans les statistiques.</p>`)}
${go('accueil-complet', 'Rétablir la séance', 'btn-s')}
<p class="note">Une préparation déjà posée revient intacte.</p>
<p class="note">Séance non planifiée : même écran, « Non planifiée » et « Cette séance est marquée non planifiée. » ; ouvert depuis l'historique et la frise (décision du porteur du 2026-11-30, tickets 057 et 060).</p>`);

ecran('vides-lot2', 2, 'États vides du lot 2', 'EX-25, EX-27', null, `
${titre('États vides')}
${section("Alertes d'assiduité")}${carte(`<p>Aucune alerte : personne n'a manqué ${'3'} séances de suite.</p>`)}
${section('Statistiques')}${carte(`<p>Pas encore de statistiques : elles apparaissent après le premier appel enregistré.</p>${go('appel', "Faire l'appel")}`)}
${section('Frise')}${carte(`<p>Aucun créneau déclaré : la frise se remplira dès votre premier créneau.</p>${go('creneau', 'Nouveau créneau')}`)}
${section('Export sur une période sans séance')}${carte(`<p>Aucune présence sur cette période : rien à exporter.</p>`)}
${section('Rapport sur une période sans séance')}${carte(`<p>Aucune séance enregistrée sur cette période : rien à mettre dans le rapport.</p>`)}`);

// ---------- Page ----------
const ecransJson = JSON.stringify(ecrans.map(({ id, lot, titre: t, exigences }) => ({ id, lot, titre: t, exigences })));
const membresJson = JSON.stringify(membres);
const statutsJson = JSON.stringify(st);

const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ki&La — maquettes (lot 1)</title>
<style>
:root{--encre:${c.encre};--marge:${c.marge};--papier:${c.papier};--quad:${c.quadrillage};--blanc:${c.blanc};--texte:${c.texte};--texte2:${c.texteSecondaire};}
*{box-sizing:border-box}body{margin:0;font-family:"IBM Plex Sans",system-ui,sans-serif;background:#e9ecf2;color:var(--texte);display:flex;gap:24px;padding:24px;align-items:flex-start}
.mono{font-family:"IBM Plex Mono",ui-monospace,monospace;font-weight:500}
nav.menu{width:250px;flex:none;font-size:14px;position:sticky;top:24px}
nav.menu h2{font-size:15px;margin:0 0 8px}nav.menu a{display:block;padding:5px 8px;border-radius:6px;color:var(--texte);text-decoration:none;cursor:pointer}
nav.menu a.on{background:var(--encre);color:#fff}nav.menu a .v{float:right}nav.menu .lot{margin:12px 0 4px;color:var(--texte2);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.boutons button{margin:4px 4px 0 0;font:inherit;font-size:13px;padding:5px 8px;border:1px solid #bbb;border-radius:6px;background:#fff;cursor:pointer}
.appareil{flex:none;width:390px;height:844px;border-radius:36px;border:10px solid #1b2233;overflow:hidden;position:relative;background:var(--papier);box-shadow:0 10px 30px #0003}
.appareil.tablette{width:834px;height:1112px;border-radius:24px}
/* Bascules de revue (ticket 105b) : 320 dp de large (cadre de 10 px compris) ; texte agrandi à 130 % par zoom (approximation pessimiste : le zoom agrandit aussi marges et boutons). */
.appareil.etroit{width:340px}.appareil.grand .colonne{zoom:1.3}.boutons button[aria-pressed="true"]{background:var(--encre);color:#fff;border-color:var(--encre)}
.fond{position:absolute;inset:0;background-image:linear-gradient(var(--quad) ${m.traitCarreau}px,transparent ${m.traitCarreau}px),linear-gradient(90deg,var(--quad) ${m.traitCarreau}px,transparent ${m.traitCarreau}px);background-size:${m.carreau}px ${m.carreau}px;opacity:.6}
.fond::after{content:"";position:absolute;top:0;bottom:0;left:${m.margeX}px;width:${m.margeLargeur}px;background:var(--marge);opacity:${m.margeOpacite}}
.ecran{position:absolute;inset:0 0 76px 0;overflow-y:auto;padding:16px ${m.retraitDroit}px 24px ${m.retraitContenu}px}
.colonne{max-width:${j.largeurContenuMax}px;margin:0 auto}
.entete{display:flex;align-items:center;gap:8px;margin:8px 0 4px}h1{font-size:30px;font-weight:700;letter-spacing:-.02em;margin:0}
.retour{font-size:30px;border:none;background:none;color:var(--encre);cursor:pointer;min-width:${j.zoneAppuiMin}px;min-height:${j.zoneAppuiMin}px;margin-left:-12px}
.sous-titre{margin-bottom:12px}
.section{font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin:20px 0 8px;display:inline-block;border-bottom:2.5px solid var(--marge);padding-bottom:2px}
.carte{background:var(--blanc);border:1px solid var(--quad);border-radius:${j.rayons.carte}px;box-shadow:0 2px 0 rgba(31,58,147,.06);padding:14px;margin:10px 0}
.carte.bandeau{border:1.5px solid var(--marge)}
.l-titre{font-weight:600;font-size:16px}.l-titre.gros{font-size:22px;font-weight:700;letter-spacing:-.01em}.l-sous{color:var(--texte2);font-size:14px}
.aide{color:var(--texte2);font-size:14px}.note{font-size:12.5px;color:var(--texte2);font-style:italic;border-left:3px solid var(--quad);padding-left:8px}
.ligne,.rang,.contact{display:flex;justify-content:space-between;align-items:center;min-height:${j.zoneAppuiMin}px;padding:8px 0;border-bottom:1px solid var(--quad);cursor:pointer;gap:8px}
.ligne:last-child,.rang:last-child,.contact:last-child{border-bottom:none}.chev{color:var(--texte2);font-size:20px}
.btn-p,.btn-s,.btn-mini,.btn-appel{font:inherit;border-radius:${j.rayons.bouton}px;cursor:pointer;min-height:${j.zoneAppuiMin}px}
.btn-p{display:block;width:100%;height:54px;background:var(--encre);color:#fff;border:none;font-weight:600;font-size:17px;margin:12px 0}
.btn-p.fond-marge{background:var(--marge)}
.btn-s{display:block;width:100%;background:#fff;border:1.5px solid var(--quad);color:var(--texte2);font-weight:600;font-size:15px;padding:10px;margin:8px 0}
.btn-s.danger{color:var(--marge)}
.btn-mini{background:#fff;border:1.5px solid var(--quad);color:var(--encre);font-weight:600;padding:0 12px}
.btn-appel{background:var(--encre);color:#fff;border:none;font-weight:600;padding:0 14px}
.duo{display:flex;gap:10px}.duo .tiers{flex:1}.duo .deuxtiers{flex:2}.duo button{margin:12px 0 0}
.badge{background:var(--encre);color:#fff;border-radius:10px;padding:3px 10px;font-size:13px;font-weight:600}
.lien{color:var(--encre);font-weight:600;text-decoration:underline;cursor:pointer}.lien-ext{display:flex;flex-direction:column;justify-content:center;min-height:48px;margin:12px 0;color:var(--encre);font-weight:600;text-decoration:underline;cursor:pointer}.lien-ext .l-sous{text-decoration:none;font-weight:400}.rouge{color:var(--marge);font-weight:600}.gris{color:var(--texte2);font-weight:600}
.entete.accueil{justify-content:space-between;align-items:flex-start}.btn-urgence{flex:none;font:inherit;font-weight:600;font-size:15px;height:${j.zoneAppuiMin}px;padding:0 14px;background:#fff;border:1.5px solid var(--marge);color:var(--marge);border-radius:${j.rayons.bouton}px;cursor:pointer}
label{display:block;font-size:14px;color:var(--texte2);margin:12px 0 4px}.facultatif{font-style:italic}
.champ{display:block;width:100%;background:#fff;border:1.5px solid var(--quad);border-radius:${j.rayons.champ}px;padding:11px 12px;font:inherit;font-size:16px;min-height:${j.zoneAppuiMin}px;margin:6px 0}
.champ.vide{color:var(--texte2)}.champ.actif{border-color:var(--encre)}.champ.multi{min-height:70px;color:var(--texte2)}.champ.mini{width:auto;display:inline-block;margin:0 6px}
.deux{display:flex;gap:10px}.deux>div{flex:1}
.jours{display:flex;gap:6px}.jour{flex:1;text-align:center;border:1.5px solid var(--quad);border-radius:10px;padding:10px 0;background:#fff;font-weight:600}.jour.on{background:var(--encre);color:#fff;border-color:var(--encre)}
.etape{display:flex;gap:12px;align-items:center;padding:10px 0}.etape.faite .l-titre{color:var(--texte2)}.num,.coche{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;border:2px solid var(--quad)}.coche{background:#2e7d4f;border-color:#2e7d4f;color:#fff}
.filtres{display:flex;gap:8px;margin:8px 0}.filtre{border:1.5px solid var(--quad);border-radius:20px;padding:6px 12px;background:#fff;font-size:14px}.filtre.on{border-color:var(--encre);color:var(--encre);font-weight:600}
.pastille{min-width:84px;text-align:center;border-radius:${j.rayons.pastille}px;padding:8px 10px;font-weight:600;font-size:14px;white-space:nowrap}
${Object.entries(st).map(([k, v]) => `.s-${k}{background:${v.fond};color:${v.texte};${v.bordure ? `border:1.5px solid ${v.bordure};` : ''}}`).join('')}
.case{width:30px;height:30px;border-radius:8px;border:2px solid var(--quad);display:flex;align-items:center;justify-content:center;font-weight:700}.case.on{background:var(--encre);border-color:var(--encre);color:#fff}.barre{display:flex;height:12px;border-radius:4px;overflow:hidden;margin:6px 0 12px}.barre i{display:block;height:100%}
.taux{font-size:18px;color:var(--encre)}.chiffre{font-size:26px;color:var(--encre)}.legende{display:flex;gap:12px;font-size:13px;color:var(--texte2);flex-wrap:wrap}
.sg{cursor:pointer}.cases{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.cas{width:22px;height:22px;border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:12px}.cas.vide{background:var(--quad)}
.frise{display:flex;gap:8px;overflow-x:auto;padding:6px 0}.pastel{flex:none;width:92px;background:#fff;border:1px solid var(--quad);border-radius:12px;padding:8px;font-size:12px;cursor:pointer}.pastel .etat{font-weight:600;margin-top:4px}
.f-manquant{border:1.5px solid var(--marge)}.f-manquant .etat{color:var(--marge)}.f-fait .etat{color:var(--encre)}.f-maintenant{border:2px solid var(--encre)}.f-maintenant .etat{color:var(--encre)}.f-preparee .etat,.f-avenir .etat,.f-annulee .etat{color:var(--texte2)}
.podium{display:flex;align-items:flex-end;gap:6px;text-align:center;font-size:13px}.marche{flex:1;background:var(--quad);border-radius:8px 8px 0 0;padding:6px 2px}.marche .mono{font-size:20px;color:var(--encre)}.m1{height:120px}.m2{height:96px}.m3{height:80px}
.interrupteur{width:50px;height:30px;border-radius:15px;background:var(--quad);position:relative;flex:none}.interrupteur.on{background:var(--encre)}.interrupteur.on::after{content:"";position:absolute;right:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff}
.verrou{background:#1b2233;margin:-16px -20px 0 -44px;padding:60px 20px;min-height:500px}.verrou .heure{color:#fff;font-size:56px;text-align:center;margin-bottom:24px}
.exemple{font-size:11px;border-collapse:collapse;width:100%;margin:8px 0}.exemple th,.exemple td{border:1px solid var(--quad);padding:3px}
.bascule{display:flex;border:1.5px solid var(--quad);border-radius:12px;overflow:hidden;margin:8px 0}.bascule span{flex:1;text-align:center;padding:10px;background:#fff}.bascule .on{background:var(--encre);color:#fff;font-weight:600}
.feuille{border:1px solid var(--quad);padding:12px;aspect-ratio:1/1.41;max-height:240px}.grille-pdf{border-collapse:collapse;font-size:11px;margin:6px 0;width:100%}.grille-pdf th,.grille-pdf td{border:1px solid var(--quad);padding:2px 4px;text-align:center}.grille-pdf tbody th{text-align:left;font-weight:400}.btn-s.choix{color:var(--texte);text-align:left}
.carre{display:inline-block;width:10px;height:10px;margin-right:5px;border-radius:2px}
.compteur{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px}
.brouillon{font-size:13px;color:var(--texte2);margin:4px 0 8px}
.nom{font-size:18px;font-weight:600}
.onglets{position:absolute;left:0;right:0;bottom:0;height:76px;background:#fff;border-top:1px solid var(--quad);display:flex;justify-content:space-around;align-items:center}
.onglet{font-size:12px;font-weight:600;color:var(--texte2);text-align:center;cursor:pointer;min-width:${j.zoneAppuiMin}px;padding-top:6px}.onglet.on{color:var(--encre)}.onglet .i{font-size:20px;display:block}
.onglet.central .rond{width:58px;height:58px;border-radius:50%;background:var(--encre);color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;margin:-28px auto 2px;box-shadow:0 6px 14px rgba(31,58,147,.35)}
.toast{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);background:var(--texte);color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;display:none}
aside.relecture{width:300px;flex:none;position:sticky;top:24px;font-size:14px}
aside.relecture h2{font-size:15px;margin:0}aside.relecture .ex{color:#555;font-size:13px;margin:4px 0 10px}
aside.relecture label{color:#333}aside.relecture textarea{width:100%;height:120px;font:inherit;padding:8px;border-radius:8px;border:1px solid #bbb}
.verdicts button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer;margin:0 4px 6px 0}.verdicts button.on{background:var(--encre);color:#fff;border-color:var(--encre)}
</style></head><body>
<nav class="menu"><h2>Ki&La — maquettes</h2><div id="menu"></div>
<div class="boutons"><button id="bascule">Voir en tablette</button><button id="etroit" aria-pressed="false">320 dp</button><button id="grand" aria-pressed="false">Texte agrandi (130 %)</button><button id="exporter">Exporter les notes (JSON)</button><button id="copier">Copier les notes</button></div>
<p style="font-size:12px;color:#555">Données fictives. Polices IBM Plex si installées, sinon police du système. Notes gardées dans ce navigateur.</p></nav>
<div class="appareil" id="appareil"><div class="fond"></div>
${ecrans.map((e) => `<section class="ecran" id="e-${e.id}" hidden><div class="colonne">${e.corps}</div></section>`).join('\n')}
<div class="onglets" id="onglets">
<div class="onglet" data-tab="accueil" data-go="accueil"><span class="i">⌂</span>Accueil</div>
<div class="onglet" data-tab="stats" data-go="stats"><span class="i">▥</span>Stats</div>
<div class="onglet central" data-tab="appel" data-go="appel"><div class="rond">✓</div>Nouvel appel</div>
<div class="onglet" data-tab="historique" data-go="historique"><span class="i">☰</span>Historique</div>
<div class="onglet" data-tab="parametres" data-go="parametres"><span class="i">⚙</span>Paramètres</div>
</div><div class="toast" id="toast"></div></div>
<aside class="relecture"><h2 id="r-titre"></h2><div class="ex" id="r-ex"></div>
<div class="verdicts" id="verdicts"><button data-v="ok">✓ Validé</button><button data-v="revoir">À revoir</button><button data-v="refuse">Refusé</button></div>
<label for="r-com">Commentaire</label><textarea id="r-com" placeholder="Ce qui ne va pas, ce qui manque…"></textarea></aside>
<script>
const MODIFIES=${JSON.stringify(MODIFIES)}, JALON_5B=${JSON.stringify(JALON_5B)}, JALON_6=${JSON.stringify(JALON_6)};
const ECRANS=${ecransJson}, MEMBRES=${membresJson}, ST=${statutsJson};
const ONGLET=${JSON.stringify(Object.fromEntries(ecrans.map((e) => [e.id, e.onglet])))};
const CLE='kila-maquettes-notes-v1';
const notes=JSON.parse(localStorage.getItem(CLE)||'{}');
const sauver=()=>localStorage.setItem(CLE,JSON.stringify(notes));
let courant='accueil';
function menu(){document.getElementById('menu').innerHTML=[1,2].map(l=>'<div class="lot">Lot '+l+'</div>'+ECRANS.filter(e=>e.lot===l).map(e=>{const v=(notes[e.id]||{}).verdict;return '<a data-go="'+e.id+'" class="'+(e.id===courant?'on':'')+'">'+e.titre+(JALON_6.includes(e.id)?' <i>(jalon 6)</i>':JALON_5B.includes(e.id)?' <i>(jalon 5b)</i>':MODIFIES.includes(e.id)?' <i>(modifié lot 2)</i>':'')+'<span class="v">'+(v==='ok'?'✓':v==='revoir'?'!':v==='refuse'?'✕':'')+'</span></a>'}).join('')).join('')}
function aller(id){if(!document.getElementById('e-'+id))return;courant=id;document.querySelectorAll('.ecran').forEach(s=>s.hidden=s.id!=='e-'+id);
document.querySelectorAll('.onglet').forEach(o=>o.classList.toggle('on',o.dataset.tab===ONGLET[id]));document.getElementById('onglets').style.display=ONGLET[id]?'flex':'none';
const e=ECRANS.find(x=>x.id===id);document.getElementById('r-titre').textContent=e.titre;document.getElementById('r-ex').textContent='Couvre : '+e.exigences+' · lot '+e.lot;
const n=notes[id]||{};document.getElementById('r-com').value=n.commentaire||'';document.querySelectorAll('#verdicts button').forEach(b=>b.classList.toggle('on',b.dataset.v===n.verdict));
if(id==='appel')demarrerAppel();menu();location.hash=id}
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-go]');if(t){ev.preventDefault();aller(t.dataset.go)}});
document.querySelectorAll('#verdicts button').forEach(b=>b.onclick=()=>{notes[courant]={...(notes[courant]||{}),verdict:b.dataset.v};sauver();aller(courant)});
document.getElementById('r-com').oninput=ev=>{notes[courant]={...(notes[courant]||{}),commentaire:ev.target.value};sauver()};
const exportNotes=()=>JSON.stringify({date:new Date().toISOString().slice(0,10),lot:1,notes:ECRANS.map(e=>({ecran:e.id,titre:e.titre,...(notes[e.id]||{})})).filter(n=>n.verdict||n.commentaire)},null,2);
document.getElementById('exporter').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportNotes()],{type:'application/json'}));a.download='notes-maquettes.json';a.click()};
document.getElementById('copier').onclick=()=>navigator.clipboard.writeText(exportNotes()).then(()=>toast('Notes copiées'));
document.getElementById('bascule').onclick=ev=>{const a=document.getElementById('appareil');a.classList.toggle('tablette');ev.target.textContent=a.classList.contains('tablette')?'Voir en téléphone':'Voir en tablette'};
for(const [id,cls] of [['etroit','etroit'],['grand','grand']])document.getElementById(id).onclick=ev=>{const on=document.getElementById('appareil').classList.toggle(cls);ev.target.setAttribute('aria-pressed',String(on))};
function toast(t){const e=document.getElementById('toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',1800)}
// Appel interactif : Présent → Absent → Retard → Excusé → Présent (EX-10)
const CYCLE=['present','absent','late','excused'],ICO={present:'✓',absent:'✕',late:'◷',excused:'≈'};
let statuts,debut,minuteur;
function demarrerAppel(){statuts=MEMBRES.map(()=> 'present');debut=null;clearInterval(minuteur);document.getElementById('chrono').textContent='Chrono : démarre au premier appui';document.getElementById('filtre').value='';rendreAppel()}
function rendreAppel(){const f=document.getElementById('filtre').value.toLowerCase();
document.getElementById('liste-appel').innerHTML='<div class="carte">'+MEMBRES.map((p,i)=>(p.prenom+' '+p.nom).toLowerCase().includes(f)?'<div class="rang" data-i="'+i+'"><span class="nom">'+p.prenom+' '+p.nom+'</span><span class="pastille s-'+statuts[i]+'">'+ICO[statuts[i]]+' '+ST[statuts[i]].libelle+'</span></div>':'').join('')+'</div>';
const n=k=>statuts.filter(s=>s===k).length;
document.getElementById('compteur').innerHTML=CYCLE.map(k=>'<span><i class="carre s-'+k+'"></i>'+n(k)+' '+ST[k].libelle.toLowerCase()+(n(k)>1&&k!=='late'?'s':'')+'</span>').join('')}
document.getElementById('liste-appel').addEventListener('click',ev=>{const r=ev.target.closest('.rang');if(!r)return;
if(!debut){debut=Date.now();minuteur=setInterval(()=>document.getElementById('chrono').textContent='Chrono : '+((Date.now()-debut)/1000).toFixed(1).replace('.',',')+' s',100)}
const i=+r.dataset.i;statuts[i]=CYCLE[(CYCLE.indexOf(statuts[i])+1)%4];rendreAppel()});
document.getElementById('filtre').oninput=rendreAppel;
document.getElementById('enregistrer').onclick=()=>{clearInterval(minuteur);const s=debut?((Date.now()-debut)/1000).toFixed(1).replace('.',','):'0';toast('Appel enregistré · '+s+' s');setTimeout(()=>aller('historique'),1200)};
aller(location.hash.slice(1)||'accueil');
</script></body></html>`;

mkdirSync(new URL('design/maquettes/', racine), { recursive: true });
writeFileSync(new URL('design/maquettes/index.html', racine), html);
console.log(`design/maquettes/index.html : ${ecrans.length} écrans (${ecrans.filter((e) => e.lot === 1).length} au lot 1).`);
