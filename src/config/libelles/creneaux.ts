// Libellés des créneaux, hebdomadaires (EX-07) ou ponctuels (EX-33, ticket 050), CONV-03.
import { exportScreens } from './exports';
import { joinFr, plural } from './outils';

const pad = (n: number) => String(n).padStart(2, '0');
/** « 2026-12-27 » → « 27/12 ». */
const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * EX-33 (ticket 050, D11) : dates triées d'un ponctuel, en court. Un seul mois : « 27, 28 et
 * 29/12 » ; plusieurs : « 30/12, 31/12 et 02/01 » ; plus de 4 : « 12 dates, du 27/12 au 15/03 ».
 */
const shortDates = (dates: readonly string[]): string => {
  const [first, last] = [dates[0], dates.at(-1)];
  if (first === undefined || last === undefined) return 'Aucune date';
  if (dates.length > 4) return `${dates.length} dates, du ${dayMonth(first)} au ${dayMonth(last)}`;
  if (dates.every((d) => d.slice(0, 7) === first.slice(0, 7)))
    return `${joinFr(dates.map((d) => d.slice(8, 10)))}/${first.slice(5, 7)}`;
  return joinFr(dates.map(dayMonth));
};

export const creneaux = {
  slots: {
    title: 'Créneaux',
    create: 'Nouveau créneau',
    empty:
      'Aucun créneau. Déclarez quand vos groupes se réunissent pour que l’appli propose l’appel au bon moment.',
    noActiveSeason:
      'Aucune saison active. Activez ou créez une saison pour y déclarer vos créneaux.',
    toSeasons: 'Voir les saisons',
    noGroup:
      'Aucun groupe dans cette saison : créez d’abord le groupe qui se réunit sur ce créneau.',
    toGroups: 'Voir les groupes',
    /** « Mercredi 14:00 – 15:30 ». */
    row: (day: string, start: string, end: string) => `${day} ${start} – ${end}`,
    /** Créneau de 24 h : la durée, une heure de fin égale au début ne dirait rien. */
    rowFullDay: (day: string, start: string, duration: string) => `${day} ${start} · ${duration}`,
    /** « Poussins mercredi · Gymnase Jean-Moulin ». */
    details: (parts: string[]) => parts.join(' · '),
    /** EX-34 (ticket 050, D13) : « Poussins mercredi et Benjamins lundi ». */
    groups: (names: string[]) => joinFr(names),
    shortDates,
    count: (n: number) => (n === 0 ? 'Aucun créneau' : plural(n, 'créneau', 'créneaux')),
  },
  weekdays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  weekdaysShort: ['L', 'M', 'Me', 'J', 'V', 'S', 'D'],
  /** « 1 h 30 », « 2 h », « 45 min ». */
  duration: (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${pad(m)}`;
  },
  slotForm: {
    createTitle: 'Nouveau créneau',
    /** « Mercredi 14:00 ». */
    editTitle: (day: string, start: string) => `${day} ${start}`,
    /** Q6 (ticket 050) : bascule en tête du formulaire de création. */
    kindWeekly: 'Chaque semaine',
    kindOneOff: 'À des dates précises',
    weekday: 'Jour',
    dates: 'Dates',
    addDate: '+ date',
    addDateAccessibility: 'Ajouter une date',
    /** Champ de la date à ajouter, lu par le lecteur d'écran (étiquette masquée). */
    dateField: 'Date à ajouter',
    datePlaceholder: 'JJ/MM/AAAA',
    /** « Retirer le 27/12/2026 » (lecteur d'écran, pastille d'une date). */
    removeDate: (date: string) => `Retirer le ${date}`,
    /** EX-33 (ticket 050, D7, D9) : la date fautive est nommée. */
    dateOutsideSeason: (date: string) => `Le ${date} est en dehors de la saison.`,
    start: 'Début',
    timePlaceholder: 'HH:MM',
    duration: 'Durée',
    durationPlaceholder: '1 h 30',
    groups: 'Groupes',
    /** Groupe archivé déjà lié (décision du porteur du 2026-11-30) : même libellé que l'export. */
    archivedGroup: exportScreens.attendanceExport.archivedGroup,
    place: 'Lieu',
    name: 'Nom',
    optional: 'facultatif',
    namePlaceholder: 'Par exemple « Technique »',
    /** SEC-06 (ticket 044c, décision du porteur du 2026-11-28) : lieu avec un caractère invisible. */
    placeInvalidChar:
      'Le lieu contient un caractère invisible : effacez le champ et retapez le lieu.',
    create: 'Enregistrer le créneau',
    delete: 'Supprimer le créneau',
  },
  slotDeletion: {
    title: 'Supprimer ce créneau ?',
    message: (withDraft: boolean) =>
      withDraft
        ? 'Le créneau sera supprimé. L’appel en cours (non enregistré) sur ce créneau sera effacé.'
        : 'Le créneau sera supprimé.',
    note: 'Les séances déjà enregistrées sont conservées.',
    confirm: 'Supprimer',
  },
} as const;
