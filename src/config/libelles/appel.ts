// Textes de l'appel (tickets 010b, EX-09 à EX-15).

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export const appel = {
  /** EX-10 : libellé de chaque statut, toujours affiché avec son icône. */
  statuses: { present: 'Présent', absent: 'Absent', late: 'Retard', excused: 'Excusé' },
  /** En-tête de l'appel : « Mer. 18/11/2026 ». */
  weekdaysAbbr: ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'],
  rollCall: {
    entry: 'Nouvel appel',
    noSession: 'Aucune séance à proposer.',
    /** « Sam. 27/12/2026 · 10:00 · Gymnase · 2 groupes » : le nombre à partir de deux (052c). */
    subtitle: (day: string, date: string, time: string, place: string | null, groups = 1) =>
      [`${day} ${date}`, time, place, groups > 1 ? `${groups} groupes` : null]
        .filter(Boolean)
        .join(' · '),
    /** Lecteur d'écran : nom et statut, puis ce que fait un appui. */
    row: (name: string, status: string) => `${name}, ${status}`,
    rowHint: 'Touchez pour passer au statut suivant',
    counter: {
      /**
       * RM-01 (décision du porteur du 2026-11-27) : « 19 présents dont 2 retards », retards compris
       * dans les présents, comme la ligne « 19/22 présents » de l'Historique ; sans retard,
       * « 19 présents ».
       */
      attending: (present: number, late: number) =>
        late === 0
          ? plural(present, 'présent', 'présents')
          : `${plural(present, 'présent', 'présents')} dont ${plural(late, 'retard', 'retards')}`,
      absent: (n: number) => plural(n, 'absent', 'absents'),
      excused: (n: number) => plural(n, 'excusé', 'excusés'),
    },
    search: 'Rechercher un membre',
    searchPlaceholder: 'Rechercher',
    noMember: 'Ce groupe n’a aucun membre à appeler.',
    comment: 'Commentaire de la séance',
    optional: 'facultatif',
    addMember: 'Ajouter un membre',
    save: 'Enregistrer l’appel',
    saved: 'Appel enregistré',
    /** Préparation d'un appel (maquette « Préparation d'un appel », EX-36, ticket 055). */
    prepare: {
      /** Fin du sous-titre, en gras : « Jeu. 27/11/2026 · 20:00 · préparation ». */
      mode: 'préparation',
      /** Sous-titre de l'appel suivi du séparateur, avant `mode`. */
      lead: (subtitle: string) => `${subtitle} · `,
      explanation:
        'La séance n’a pas commencé : notez les excusés à l’avance. Elle ne compte nulle part avant d’être enregistrée le jour venu.',
      /** Statut Présent affiché en préparation (pastille à contour, NF-06). */
      expected: 'Attendu',
      rowHint: 'Touchez pour basculer entre Attendu et Excusé',
      save: 'Enregistrer la préparation',
      /** Ouvre « Que s'est-il passé ? » pour cette séance (EX-38, ticket 062). */
      cancel: 'Annuler la séance',
      /** Séance commencée avant « Enregistrer la préparation » : l'appel prend le relais. */
      started: 'La séance a commencé : faites l’appel.',
    },
  },
  /** Brouillon d'appel (maquettes Accueil avec un appel interrompu, Abandon, EX-14, ticket 011). */
  draft: {
    title: 'Appel en cours',
    summary: (group: string, startedAt: string, absents: string) =>
      `${group} · commencé à ${startedAt} · ${absents}`,
    absents: (n: number) =>
      n === 0 ? 'aucun absent noté' : n === 1 ? '1 absent noté' : `${n} absents notés`,
    /** Groupe supprimé depuis : le brouillon peut seulement être abandonné. */
    removedGroup: 'groupe supprimé',
    unresumable:
      'Ce groupe n’est plus actif : cet appel ne peut plus être repris, seulement abandonné.',
    /** Même texte, brouillon de plusieurs groupes (ticket 052c). */
    unresumableMany:
      'Ces groupes ne sont plus actifs : cet appel ne peut plus être repris, seulement abandonné.',
    /** Même texte, brouillon dont il ne reste aucun groupe (066e, décision du porteur, Q16). */
    unresumableNoGroup: 'Cet appel ne peut plus être repris, seulement abandonné.',
    resume: 'Reprendre l’appel',
    abandon: 'Abandonner',
    abandonTitle: 'Abandonner l’appel en cours ?',
    abandonMessage: (group: string) =>
      `Les statuts déjà notés pour ${group} seront perdus. Aucune séance ne sera enregistrée.`,
    keep: 'Revenir',
    abandonConfirm: 'Abandonner',
    savedOnEachTap: 'Brouillon enregistré à chaque appui',
    writeFailed:
      'Le brouillon n’a pas pu être enregistré : l’appel continue, enregistrez-le avant de quitter.',
    inProgress: (group: string, date: string) =>
      `Un appel est en cours : ${group}, ${date}. Reprenez-le ou abandonnez-le depuis l’accueil.`,
    /** Même texte, brouillon qui ne peut plus être repris (066e, revue) : seul l'abandon reste. */
    inProgressUnresumable: (group: string, date: string) =>
      `Un appel est en cours : ${group}, ${date}. Abandonnez-le depuis l’accueil.`,
    /** EX-14 F-13 (065, Q16) : annuler, préparer ou rétablir pendant l'appel de cette séance. */
    sameSession: 'L’appel de cette séance est en cours : enregistrez-le ou abandonnez-le d’abord.',
    /** EX-14 (065, Q16) : brouillon de cet appel qui ne peut plus être repris. */
    notRecordable: 'Cet appel ne peut plus être enregistré, seulement abandonné depuis l’accueil.',
  },
  /** Appel sans créneau (maquette, EX-39, ticket 010c). */
  freeRollCall: {
    title: 'Nouvel appel',
    /** Ticket 085 (maquette appel-libre, décision du 2026-12-03) : un créneau ponctuel est créé. */
    help: 'Un appel fait maintenant, hors des créneaux prévus. Un créneau ponctuel est créé à cette date.',
    date: 'Date',
    /** EX-36 : le jour même, un début après maintenant empêcherait d'enregistrer l'appel. */
    startInFuture: 'Le début doit être passé : l’appel s’enregistre à partir de l’heure de début.',
    submit: 'Faire l’appel',
    noSeason: 'Aucune saison active : créez-en une dans Saisons.',
    noGroup: 'Aucun groupe dans la saison active.',
    /**
     * Un appel d'un des groupes choisis existe déjà ce jour-là : prévenir, laisser choisir
     * (décisions du 2026-11-27 et du 2026-12-03) ; `group` : un nom, ou plusieurs joints (`joinFr`).
     */
    duplicateTitle: 'Appel déjà fait ce jour-là',
    duplicateMessage: (group: string, date: string) =>
      `Un appel de ${group} est déjà enregistré le ${date}. En faire un autre ?`,
    duplicateConfirm: 'Faire un autre appel',
  },
} as const;
