// Textes des écrans d'export (maquettes « Statistiques », « Export CSV des présences », « États
// vides » ; ticket 037, EX-31, SEC-09) et de l'écran « Rapport PDF » (ticket 041, EX-32). Les
// textes du fichier CSV restent dans `stats.csv` (ticket 036), ceux du PDF dans `rapport.ts`.
import { NBSP } from '@/domain/attendanceRate';

/** « 2 418 » : milliers séparés par une espace insécable, comme dans « 87 % ». */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

/**
 * SEC-09 : avertissement des deux exports (CSV et PDF), au caractère près, jamais réduit
 * (décision du porteur du 2026-11-28). « en clair » est en gras ; le texte se lit d'un bloc.
 */
const warning = {
  warningBefore: 'Le fichier contient les noms des membres et leurs présences, ',
  warningStrong: 'en clair',
  warningAfter: '. Partagez-le seulement avec qui doit le recevoir.',
} as const;

export const exportScreens = {
  attendanceExport: {
    /** Bouton de l'onglet Statistiques (un tiers de la rangée de la maquette). */
    open: 'Exporter (CSV)',
    title: 'Exporter les présences',
    group: 'Groupe',
    allGroups: 'Tous les groupes',
    /** Groupe archivé dans la liste (décision du porteur du 2026-11-28). */
    archivedGroup: (name: string) => `${name} · Archivé`,
    from: 'Du',
    to: 'Au',
    placeholder: 'JJ/MM/AAAA',
    ...warning,
    /** « Exporter (2 418 lignes) ». */
    export: (n: number) => `Exporter (${thousands(n)} ${n > 1 ? 'lignes' : 'ligne'})`,
    /** Pendant l'écriture et la feuille de partage (maquette, décision du 2026-11-28). */
    exporting: 'Export en cours…',
    failed: 'Le fichier n’a pas pu être exporté. Réessayez.',
    /** Maquette « États vides » : aucune présence sur la période. */
    empty: 'Aucune présence sur cette période : rien à exporter.',
    /** Plus de 50 000 lignes (décision du porteur du 2026-11-28). */
    tooMany: 'Trop de lignes : réduisez la période ou choisissez un groupe',
  },
  reportScreen: {
    /** Bouton de l'onglet Statistiques (deux tiers de la rangée de la maquette). */
    open: 'Rapport PDF',
    title: 'Rapport PDF',
    period: 'Période',
    /** « Période » avant la première lecture : ni « Saison » ni un nom de saison. */
    periodPending: '…',
    groups: 'Groupes',
    /** Phrase de l'aperçu de la feuille (maquette « Rapport PDF »). */
    contents: 'Synthèse, puis une page par groupe et sa grille…',
    ...warning,
    create: 'Créer et partager le PDF',
    /** Pendant le rendu et la feuille de partage, lu par le lecteur d'écran (NF-06). */
    creating: 'Création du PDF…',
    /** Maquette « États vides » : aucune séance sur la période (ou dans le groupe choisi). */
    empty: 'Aucune séance enregistrée sur cette période : rien à mettre dans le rapport.',
    failed: 'Le rapport n’a pas pu être créé. Réessayez.',
    /** Refus du 040b au-delà du plafond (décision du porteur du 2026-11-28). */
    tooLarge: 'Rapport trop long : réduisez la période ou choisissez un groupe',
  },
} as const;
