// Textes des écrans de la reprise des données de l'ancienne version au démarrage (ticket 111h,
// EX-22, EX-44 ; maquettes « Reprise : en cours » et « Reprise : impossible » du 105b, mot pour
// mot). Aucun code ni nom de fichier (ABS-04). Ticket 111d (EX-44) : message « Vos données ont
// été reprises » (maquette « Reprise : réussie » du 105b, mot pour mot). Ticket 111n (EX-22, EX-44) :
// écran « Reprendre ? » et ligne des Paramètres (maquettes `reprendre-anciennes` et Paramètres).
import { type CorrectionCounts, correctionParts, countParts } from './donnees';

export const reprise = {
  legacyUpgrade: {
    runningTitle: 'Reprise des anciennes données',
    running:
      'Ki&La reprend les données de l’ancienne version de l’appli : saisons, membres, contacts d’urgence, groupes, créneaux, séances et présences.',
    runningNext:
      'Cela ne prend que quelques instants. Vos anciennes données restent intactes pendant la reprise.',
    runningStatus: 'Reprise des anciennes données en cours…',
    failedTitle: 'Vos anciennes données n’ont pas pu être reprises',
    /** Toute cause d'échec, sauf la place manquante. */
    failed:
      'Ki&La n’a pas pu reprendre les données de l’ancienne version de l’appli. Rien n’a été modifié ni effacé.',
    failedChoice:
      'Vous pouvez réessayer, restaurer une sauvegarde (de Ki&La ou de l’ancienne version), ou commencer sans les anciennes données.',
    /** Cause `too_large` : « Réessayer » masqué (décision du porteur du 2026-12-04). */
    tooLargeChoice:
      'Vous pouvez restaurer une sauvegarde (de Ki&La ou de l’ancienne version), ou commencer sans les anciennes données.',
    /** Cause `space` : remplace la première carte. */
    space:
      'Il n’y a pas assez de place sur l’appareil pour reprendre vos anciennes données. Libérez de la place, puis réessayez.',
    spaceUnchanged: 'Rien n’a été modifié ni effacé.',
    retry: 'Réessayer',
    startWithout: 'Commencer sans les anciennes données',
    /** Ticket 111j : choix de la restauration, entre « Réessayer » et « Commencer sans ». */
    restore: 'Restaurer une sauvegarde',
    /** Carte de confirmation sans données dans Ki&La (maquette, mot pour mot). */
    restoreInto: 'Les données de ce fichier seront mises dans Ki&La.',
    /** Carte de confirmation, toujours (décision du porteur du 2026-12-04). */
    legacyKept: 'Vos anciennes données restent sur l’appareil.',
    /** Bouton de la confirmation sans données dans Ki&La, en Encre ; sinon « Remplacer mes données ». */
    restoreConfirm: 'Restaurer',
    /** Sous les boutons. */
    help: 'Vos anciennes données restent sur l’appareil. Vous pourrez réessayer de les reprendre depuis Paramètres.',
  },
  /** Ticket 111d : une seule fois après une reprise `done` ou `resumed` (maquette `reprise-reussie`). */
  upgradeDone: {
    title: 'Vos données ont été reprises',
    cardTitle: 'Données de l’ancienne version',
    /** Comptes d'EX-20 pour TalkBack, lus d'un bloc, sans le point médian (« 1 membre, 3 groupes… »). */
    countsSpoken: (members: number, groups: number, sessions: number) =>
      countParts(members, groups, sessions).join(', '),
    /** Seules les sortes qui ont eu lieu ; null sans correction. */
    corrections: (corrections: CorrectionCounts) => {
      const done = correctionParts(corrections);
      return done.length === 0 ? null : `Corrections faites : ${done.join(', ')}.`;
    },
    remindTitle: 'Pensez à sauvegarder',
    remind:
      'Vos données ne vivent que sur cet appareil. Faites une sauvegarde dans Ki&La pour pouvoir les retrouver.',
    save: 'Faire une sauvegarde',
    continue: 'Continuer',
  },
  /** Ticket 111n : « Reprendre les anciennes données » (maquette `reprendre-anciennes`). */
  resumeLegacy: {
    /** Ligne des Paramètres, sous « Sauvegarde et restauration ». */
    row: 'Reprendre les anciennes données',
    rowSubtitle: 'Données de l’ancienne version, gardées sur l’appareil',
    title: 'Reprendre ?',
    verifying: 'Vérification des anciennes données…',
    cardTitle: 'Données de l’ancienne version',
    /** Suite de « Toutes les données actuelles de l'appareil seront remplacées ». */
    replaceAfter: ' par celles de l’ancienne version.',
    /** Toujours, en texte secondaire, après la phrase de l'appel en cours. */
    saveFirst: 'Faites d’abord une sauvegarde pour garder les appels faits depuis.',
    /** Carte unique de tout refus ou échec, avec le seul bouton « Annuler ». */
    failed: 'Les anciennes données n’ont pas pu être reprises',
    nothingChanged: 'Rien n’a été modifié.',
  },
} as const;
