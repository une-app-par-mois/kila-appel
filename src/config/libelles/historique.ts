// Textes de l'Historique et du détail d'une séance (ticket 013, EX-16 à EX-18) ; séances annulées
// ou non planifiées et « Rétablir la séance » (ticket 057, EX-38).

export const historique = {
  history: {
    title: 'Historique',
    groupFilter: 'Groupe',
    allGroups: 'Tous les groupes',
    /** Groupe d'une saison passée (« Toutes les saisons ») : sa saison le distingue. */
    groupOfSeason: (group: string, season: string) => `${group} · ${season}`,
    periodFilter: 'Période',
    /** Décision du porteur du 2026-11-27. */
    periods: {
      last30Days: '30 derniers jours',
      season: 'Saison active',
      allSeasons: 'Toutes les saisons',
    },
    /** Jour d'une ligne : « Lun. 24/11 ». */
    day: (weekday: string, date: string) => `${weekday} ${date}`,
    missingRow: (group: string) => `Appel manquant · ${group}`,
    /** « Lun. 24/11 · 18:00 ». */
    missingWhen: (day: string, time: string) => `${day} · ${time}`,
    /** « Mer. 19/11 · 19/22 présents » (RM-01 : Présent + Retard sur le total). */
    sessionWhen: (day: string, present: number, total: number) =>
      `${day} · ${present}/${total} ${present > 1 ? 'présents' : 'présent'}`,
    /** EX-38, NF-06 : état écrit, pas seulement gris (Texte secondaire 600). */
    closedStates: { cancelled: 'Annulée', unscheduled: 'Non planifiée' },
    /** « Annulée · Poussins mercredi » (maquette Historique), sans motif (Q7). */
    closedRow: (state: string, group: string) => `${state} · ${group}`,
    /** Groupe supprimé depuis la séance (EX-02). */
    removedGroup: 'Groupe supprimé',
    /** État vide (maquette « États vides », P1). */
    empty: 'Aucun appel enregistré. Votre premier appel apparaîtra ici.',
    start: 'Faire l’appel',
    noMatch: 'Aucun appel pour ces filtres.',
  },
  /** Détail d'une séance (maquettes Détail d'une séance, Suppression d'une séance, EX-18). */
  session: {
    /** « Mer. 19/11/2026 · 14:00 · enregistrée ». */
    subtitle: (day: string, date: string, time: string) => `${day} ${date} · ${time} · enregistrée`,
    help: 'Touchez un statut pour le corriger.',
    save: 'Enregistrer les corrections',
    delete: 'Supprimer la séance',
    deleteTitle: 'Supprimer cette séance ?',
    deleteMessage: (group: string | null, date: string, attendances: number) => {
      const call = group === null ? `L’appel du ${date}` : `L’appel de ${group} du ${date}`;
      if (attendances === 0) return `${call} sera effacé définitivement.`;
      const what = attendances === 1 ? 'sa présence' : `ses ${attendances} présences`;
      return `${call} et ${what} seront effacés définitivement.`;
    },
    /** Seulement si c'est vrai (décision du 2026-11-27). */
    reappears: 'La date réapparaîtra comme appel manquant.',
    keep: 'Garder',
    deleteConfirm: 'Supprimer définitivement',
  },
  /** Séance annulée ou non planifiée (maquette Séance annulée : rétablir, EX-38). */
  closedSession: {
    /** « Mer. 03/12/2026 · », suivi de l'état en Texte secondaire 600. */
    when: (day: string, date: string) => `${day} ${date} · `,
    messages: {
      cancelled:
        'Cette séance est marquée annulée. Elle ne réclame pas d’appel et ne compte pas dans les statistiques.',
      unscheduled:
        'Cette séance est marquée non planifiée. Elle ne réclame pas d’appel et ne compte pas dans les statistiques.',
    },
    restore: 'Rétablir la séance',
  },
} as const;
