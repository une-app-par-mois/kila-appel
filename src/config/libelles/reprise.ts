// Textes des écrans de la reprise des données de l'ancienne version au démarrage (ticket 111h,
// EX-22, EX-44 ; maquettes « Reprise : en cours » et « Reprise : impossible » du 105b, mot pour
// mot). Aucun code ni nom de fichier (ABS-04).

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
    /** Sous les boutons. */
    help: 'Vos anciennes données restent sur l’appareil. Vous pourrez réessayer de les reprendre depuis Paramètres.',
  },
} as const;
