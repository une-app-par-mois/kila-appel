// Libellés communs : statuts, actions, Paramètres, licences, erreurs (CONV-03).
// Les libellés de statut et d'état de séance viennent des jetons de la charte.
import jetons from '../../../design/jetons.json';
import { plural } from './outils';

/** Maquette : la licence seule dans la liste, écrite en entier pour les polices. */
const licenceName = (e: { license: string }) =>
  e.license === 'OFL-1.1' ? 'SIL Open Font License 1.1' : e.license;

/** Maquette (ticket 093) : nom complet de la licence d'une bibliothèque Android (ticket 097). */
const NATIVE_LICENCE_NAMES: Record<string, string> = {
  'Apache-2.0': 'Apache License 2.0',
  MIT: 'MIT License',
  'BSD-3-Clause': 'BSD 3-Clause License',
  'Android-SDK-License': 'Android Software Development Kit License',
  'MPL-2.0': 'Mozilla Public License 2.0',
};
const nativeLicenceName = (e: { license: string }) => NATIVE_LICENCE_NAMES[e.license] ?? e.license;

export const commun = {
  appName: 'Ki&La',
  statuses: {
    present: jetons.statuts.present.libelle,
    absent: jetons.statuts.absent.libelle,
    late: jetons.statuts.late.libelle,
    excused: jetons.statuts.excused.libelle,
    preparedPresent: jetons.statuts.preparedPresent.libelle,
  },
  /** Libellé lu par le lecteur d'écran pour une ligne de liste à sous-titre. */
  rowAccessibility: (title: string, subtitle: string) => `${title}, ${subtitle}`,
  common: {
    back: 'Retour',
    save: 'Enregistrer',
    keep: 'Garder',
    cancel: 'Annuler',
    deleteForever: 'Supprimer définitivement',
    loadFailed: 'Les données n’ont pas pu être lues. Fermez puis rouvrez l’appli.',
  },
  settings: {
    title: 'Paramètres',
    organisation: 'Organisation',
    seasons: 'Saisons',
    activeSeason: (name: string) => `Active : ${name}`,
    noActiveSeason: 'Aucune saison active',
    groups: 'Groupes',
    about: 'À propos',
    /** Lignes d'« À propos », dans l'ordre de la maquette (ticket 093) ; titre de chaque page (095). */
    privacy: 'Confidentialité',
    terms: 'Conditions d’utilisation',
    notice: 'Mentions légales',
    licences: 'Licences',
    groupCount: (n: number) => (n === 0 ? 'Aucun groupe' : plural(n, 'groupe', 'groupes')),
    members: 'Membres',
    memberCount: (n: number) => (n === 0 ? 'Aucun membre' : plural(n, 'membre', 'membres')),
    slots: 'Créneaux',
    /** Section des réglages : relance (ticket 029) et alertes d'assiduité (ticket 022). */
    preferences: 'Réglages',
    data: 'Données',
    backup: 'Sauvegarde et restauration',
  },
  licences: {
    title: 'Licences',
    generated: 'Liste générée depuis les dépendances réellement embarquées',
    subtitle: licenceName,
    detailSubtitle: (e: { license: string; version: string }) =>
      e.version === '' ? licenceName(e) : `${licenceName(e)} · ${e.version}`,
    missingText: (license: string, author?: string) =>
      `Ce paquet ne fournit pas le texte de sa licence. Licence : ${license}${author ? ` · ${author}` : ''}.`,
    appSection: 'Appli',
    nativeSection: 'Bibliothèques Android',
    nativeGenerated: 'Liste générée depuis les bibliothèques Gradle du binaire',
    nativeSubtitle: nativeLicenceName,
    /** Titulaire lu dans le POM : les textes MIT et BSD affichés sont les modèles SPDX. */
    nativeDetailSubtitle: (e: { license: string; version: string; holder?: string }) =>
      [nativeLicenceName(e), e.version, e.holder].filter(Boolean).join(' · '),
    notice: 'NOTICE',
  },
  /** Pages légales (ticket 095, maquette du 093) : texte de src/config/legal/, lien en ligne. */
  legal: {
    version: (date: string) => `Version du ${date}`,
    bullet: (item: string) => `•  ${item}`,
    onlineLink: 'Lire la version en ligne',
    opensInBrowser: 'S’ouvre dans le navigateur ↗',
    linkAccessibility: 'Lire la version en ligne, s’ouvre dans le navigateur',
    openFailed:
      'Impossible d’ouvrir le navigateur. Notez l’adresse ci-dessus pour l’ouvrir ailleurs.',
  },
  /** Erreurs attendues, sans terme technique (CONV-15). */
  errors: {
    NAME_REQUIRED: 'Indiquez un nom.',
    NAME_TOO_LONG: '100 caractères au plus.',
    NAME_INVALID_CHAR:
      'Le nom contient un caractère invisible : effacez le champ et retapez le nom.',
    DATE_INVALID: 'Date à écrire sous la forme JJ/MM/AAAA.',
    DATE_IN_FUTURE: 'Cette date est dans le futur.',
    DATE_OUTSIDE_SEASON: 'Cette date est en dehors de la saison.',
    END_BEFORE_START: 'La fin doit tomber le jour du début ou après.',
    WEEKDAY_INVALID: 'Choisissez un jour.',
    TIME_INVALID: 'Heure à écrire sous la forme HH:MM.',
    DURATION_INVALID: 'Durée en minutes, de 1 à 1440.',
    GROUP_REQUIRED: 'Choisissez un groupe.',
    GROUP_DUPLICATE: 'Ce groupe est choisi deux fois.',
    // ROLL_CALL_GROUPS_MAX (domain/validation.ts), comparé par slotRules.test.ts.
    TOO_MANY_GROUPS: '50 groupes au plus.',
    DATES_REQUIRED: 'Ajoutez au moins une date.',
    DATE_DUPLICATE: 'Cette date est déjà ajoutée.',
    TOO_MANY_DATES: '60 dates au plus.',
    SLOT_KIND_CHANGED: 'Le type d’un créneau ne change pas après sa création.',
    STATUS_INVALID: 'Statut de présence inconnu.',
    COMMENT_TOO_LONG: '500 caractères au plus.',
    RETENTION_INVALID: 'Choisissez de garder 1, 2 ou 3 saisons.',
    ALERT_THRESHOLD_INVALID: 'Choisissez un seuil de 2 à 10 absences.',
    REMINDER_DELAY_INVALID: 'Choisissez un délai de 10, 15, 20, 30, 45 ou 60 min.',
    ALREADY_RECORDED: 'L’appel de cette séance est déjà enregistré.',
    SLOT_INVALID: 'Créneau introuvable.',
    NOT_A_SLOT_SESSION: 'Ce créneau n’a pas lieu à cette date et à cette heure.',
    DRAFT_IN_PROGRESS: 'Un autre appel est en cours.',
    SESSION_CANCELLED: 'Cette séance est annulée.',
    SESSION_UNSCHEDULED: 'Cette séance n’est pas planifiée.',
    SESSION_NOT_PREPARABLE:
      'Cette séance ne se prépare pas : elle a commencé ou a lieu dans plus de 7 jours.',
    SESSION_NOT_STARTED:
      'La séance n’a pas commencé : l’appel s’enregistre à partir de son heure de début.',
    NOT_ENROLLED: 'Un membre de la liste n’est pas inscrit au groupe à cette date.',
    PHONE_INVALID: 'Numéro à 10 chiffres commençant par 0, ou +33 suivi de 9 chiffres.',
    ALREADY_ENROLLED: 'Un des membres est déjà inscrit à ce groupe.',
    SESSIONS_OUTSIDE_SEASON: 'Des séances tombent hors de ces dates.',
    SLOT_DATES_OUTSIDE_SEASON:
      'Des créneaux ont des dates hors de ces dates de saison : retirez-les d’abord.',
    ENROLLMENTS_OUTSIDE_SEASON: 'Des inscriptions commencent hors de ces dates.',
    DRAFT_OUTSIDE_SEASON:
      'L’appel en cours tombe hors de ces dates : enregistrez-le ou abandonnez-le d’abord.',
    NOT_FOUND: 'Cet élément n’existe plus.',
    unknown: 'L’opération a échoué. Réessayez.',
  },
  sessionStates: {
    cancelled: jetons.etatsSeance.cancelled.libelle,
    unscheduled: jetons.etatsSeance.unscheduled.libelle,
  },
} as const;
