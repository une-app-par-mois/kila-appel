// Textes de la barre d'onglets et de l'accueil (ticket 012, EX-09, EX-17), rappels de sauvegarde
// (ticket 014d, EX-21), « Que s'est-il passé ? » (ticket 056, EX-38).

export const accueil = {
  /**
   * Barre d'onglets (maquette) : seulement les écrans existants (décision du 2026-11-27). Un libellé
   * changé doit être mesuré de nouveau sur la police : largeurs `word` de `TABS` (`ui/TabBar.tsx`),
   * et mots de `appTests/narrowTexts.test.tsx` (ticket 076).
   */
  tabs: {
    label: 'Navigation',
    home: 'Accueil',
    stats: 'Stats',
    newRollCall: 'Nouvel appel',
    history: 'Historique',
    settings: 'Paramètres',
  },
  /** Bienvenue (maquette, P1, ticket 012b) : un seul bouton, sur la première étape qui reste. */
  welcome: {
    title: 'Bienvenue',
    intro: 'Quatre étapes avant votre premier appel.',
    season: 'Créer la saison',
    seasonCreated: (name: string) => `Saison ${name}, créée automatiquement`,
    noSeason: 'Aucune saison',
    noActiveSeason: 'Aucune saison active',
    chooseSeason: 'Choisir la saison active',
    createSeason: 'Créer la saison',
    group: 'Créer un groupe',
    groupHint: 'Par exemple « Poussins mercredi »',
    createGroup: 'Créer un groupe',
    members: 'Ajouter les membres',
    addMembers: 'Ajouter des membres',
    slots: 'Déclarer les créneaux',
    addSlots: 'Déclarer les créneaux',
    done: 'Fait',
  },
  home: {
    months: [
      'janv.',
      'févr.',
      'mars',
      'avr.',
      'mai',
      'juin',
      'juil.',
      'août',
      'sept.',
      'oct.',
      'nov.',
      'déc.',
    ],
    /** Titre : « Mercredi 26 nov. ». */
    title: (weekday: string, day: number, month: string) => `${weekday} ${day} ${month}`,
    /** Bouton de l'en-tête (ticket 080) ; lu `labels.emergency.entry` par le lecteur d'écran. */
    emergency: 'Urgence',
    /** Titre de la carte sans séance à proposer (maquette « États de la carte »). */
    now: 'Maintenant',
    /** Titre de la carte selon le moment de la séance (EX-09, ticket 081, `sessionMoment`). */
    moments: {
      later: 'Plus tard aujourd’hui',
      live: 'En cours',
      ended: 'Terminée',
      recorded: 'Appel enregistré',
    },
    /** « Terminée · Lundi 24 nov. » : une séance finie un autre jour (décision du 079). */
    endedOn: (day: string) => `Terminée · ${day}`,
    /** « 17:30 – 19:00 · Gymnase · 22 membres ». */
    session: (start: string, end: string, place: string | null, members: number) =>
      [`${start} – ${end}`, place, members === 1 ? '1 membre' : `${members} membres`]
        .filter(Boolean)
        .join(' · '),
    start: 'Faire l’appel',
    /** Avant le début (EX-36) : ouvre la préparation, et la rouvre si elle est déjà faite. */
    prepare: 'Préparer',
    /** EX-38 (ticket 056) : ouvre « Que s'est-il passé ? ». */
    cancel: 'Annuler',
    /** Séance enregistrée (EX-18, ticket 081b) : ouvre son détail de l'historique. */
    viewSession: 'Voir la séance',
    /** Lecteur d'écran, appel manquant : « Annuler, Benjamins lundi, lundi 24 nov. · 18:00 ». */
    cancelRow: (name: string, weekday: string, day: number, month: string, time: string) =>
      `Annuler, ${name}, ${weekday.toLowerCase()} ${day} ${month} · ${time}`,
    missing: 'Appels manquants',
    /** « Lundi 24 nov. · 18:00 ». */
    missingRow: (weekday: string, day: number, month: string, time: string) =>
      `${weekday} ${day} ${month} · ${time}`,
    /** Au-delà des 5 plus récents (décision du 2026-11-27). */
    more: (n: number) => (n === 1 ? 'et 1 autre' : `et ${n} autres`),
    /** Bandeau (maquette Accueil) : au moins 30 jours, toujours au pluriel. */
    backupBanner: (days: number) => `Pas de sauvegarde depuis ${days} jours`,
    backupBannerText: 'Vos données ne vivent que sur cet appareil.',
    backupNow: 'Sauvegarder maintenant',
  },
  /** Frise des séances (maquette Accueil complet, F-12, EX-35, ticket 060). */
  strip: {
    /** Titre de section, seulement quand la frise affiche quelque chose (ticket 080). */
    title: 'Séances',
    /** « Mer. 26 », « Lun. 01 » (décision du porteur du 2026-12-01 ; chiffres de la maquette). */
    day: (weekday: string, day: number) => `${weekday} ${String(day).padStart(2, '0')}`,
    /**
     * NF-06 : état toujours écrit ; Annulée et Non planifiée comme l'historique. La séance du moment
     * dit son moment comme la carte (081c) ; « Plus tard », court, tient dans la pastille (076).
     */
    states: {
      done: 'Fait',
      missing: 'Appel manquant',
      live: 'En cours',
      later: 'Plus tard',
      ended: 'Terminée',
      prepared: 'Préparée',
      /** Préparée et séance du moment : même mot (décision du porteur du 2026-12-03, 081c). */
      preparedNow: 'Préparée',
      upcoming: 'À venir',
      cancelled: 'Annulée',
      unscheduled: 'Non planifiée',
    },
    monthsLong: [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre',
    ],
    /** Lecteur d'écran : « Mercredi 26 novembre, 14:00, Poussins, Appel manquant ». */
    pill: (
      weekday: string,
      day: number,
      month: string,
      time: string,
      group: string,
      state: string,
    ) => `${weekday} ${day} ${month}, ${time}, ${group}, ${state}`,
    /** Action du lecteur d'écran (appui long à l'écran) sur À venir et Préparée (EX-38, 062b). */
    cancel: 'Annuler la séance',
    /** État vide (maquette « États vides du lot 2 », Frise). */
    empty: 'Aucun créneau déclaré : la frise se remplira dès votre premier créneau.',
  },
  /** « Que s'est-il passé ? » (maquette Annuler une séance, EX-38, ticket 056). */
  cancelSession: {
    title: 'Que s’est-il passé ?',
    /** « Poussins mercredi · Mer. 26/11/2026 · 14:00 ». */
    subtitle: (groups: string, weekday: string, date: string, time: string) =>
      `${groups} · ${weekday} ${date} · ${time}`,
    cancelled: 'La séance a été annulée',
    unscheduled: 'Aucune séance prévue ce jour-là',
    unscheduledHint: 'Vacances, salle fermée…',
    keep: 'Garder la séance',
    recorded: 'L’appel de cette séance est déjà enregistré : elle ne peut plus être annulée.',
  },
  /** Invitation à sauvegarder (maquette), une seule fois, après le premier appel enregistré. */
  backupInvite: {
    title: 'Premier appel enregistré',
    cardTitle: 'Pensez à sauvegarder',
    text:
      'Vos données ne vivent que sur cet appareil. Si vous le perdez ou le changez, seule une ' +
      'sauvegarde permet de les retrouver.',
    saveNow: 'Sauvegarder maintenant',
    later: 'Plus tard',
  },
} as const;
