// Jeu fictif « petit club » de l'ancienne version (ticket 112, EX-44) : une saison, 3 groupes,
// 20 membres, créneaux récurrents dont un commun à deux groupes, séances des quatre états,
// présences des quatre statuts, un changement de groupe en cours de saison (RM-03), contacts
// d'urgence. Aucune valeur à corriger : les corrections sont dans presenceEdgeCases.ts. Noms
// visiblement inventés (SEC-13), construits par code, aucun fichier binaire versionné.
import type { PresenceRows } from '@/data/legacy/presenceTypes';

/** Jour AAAA-MM-JJ décalé de `days` jours (calcul en UTC, sans heure d'été). */
export const addDays = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** Noms inventés, assemblés : 20 noms × 25 prénoms donnent 500 personnes distinctes. */
export const LAST_NAMES = [
  'Fictif',
  'Imaginaire',
  'Inventé',
  'Chimère',
  'Songe',
  'Mirage',
  'Fantaisie',
  'Légende',
  'Fable',
  'Utopie',
  'Rêverie',
  'Illusion',
  'Mythe',
  'Conte',
  'Brume',
  'Nuage',
  'Écho',
  'Reflet',
  'Lutin',
  'Farfadet',
] as const;
export const FIRST_NAMES = [
  'Alix',
  'Basile',
  'Céleste',
  'Dorian',
  'Elsa',
  'Félix',
  'Gaïa',
  'Hector',
  'Iris',
  'Jade',
  'Kilian',
  'Lila',
  'Malo',
  'Nina',
  'Oscar',
  'Prune',
  'Quentin',
  'Rose',
  'Sacha',
  'Théa',
  'Ugo',
  'Vega',
  'Wassim',
  'Yuna',
  'Zélie',
] as const;

/** Membre fictif numéro `n` (à partir de 1) : un nom et un prénom inventés, distincts jusqu'à 500. */
export const fictionalName = (n: number) => ({
  lastName: LAST_NAMES[(n - 1) % LAST_NAMES.length] ?? 'Fictif',
  firstName: FIRST_NAMES[Math.floor((n - 1) / LAST_NAMES.length) % FIRST_NAMES.length] ?? 'Alix',
});

/** Statuts de l'ancienne version, tirés en boucle (assez d'absences pour un taux sous 100 %). */
const CYCLE = ['present', 'present', 'retard', 'present', 'excuse', 'absent', 'present', 'absent'];
export const cycledStatus = (seed: number): string => CYCLE[seed % CYCLE.length] ?? 'present';

const START = '2025-09-01'; // un lundi
const AT = '2025-09-01T08:00:00.000Z';
const WEEKS = 12;
/** Membre 19 : Poussins jusqu'au 05/01/2026, puis Benjamins (RM-03). */
const MOVED = { memberId: 19, on: '2026-01-05' };

/** Créneaux : jour (1 = lundi), heure, groupes ; le 4 est commun aux Poussins et aux Benjamins. */
const SLOTS = [
  { id: 1, weekday: 3, startTime: '17:30', groups: [1], name: null },
  { id: 2, weekday: 1, startTime: '18:00', groups: [2], name: null },
  { id: 3, weekday: 5, startTime: '18:30', groups: [3], name: null },
  { id: 4, weekday: 6, startTime: '10:00', groups: [1, 2], name: 'Entraînement commun' },
] as const;

/** État d'une séance selon sa semaine : une annulée, une non planifiée, une préparée. */
const stateOf = (week: number) =>
  week === 4 ? 'annulee' : week === 10 ? 'non_planifiee' : week === 11 ? 'preparee' : 'validee';

const groupOf = (memberId: number) => ((memberId - 1) % 3) + 1;

export const smallPresence = (): PresenceRows => {
  const members = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    ...fictionalName(i + 1),
    birthDate: i % 2 === 0 ? `201${i % 10}-03-0${(i % 9) + 1}` : null,
    createdAt: AT,
    archivedAt: null,
  }));
  const enrollments = members.map((m) => ({
    id: m.id,
    memberId: m.id,
    groupId: groupOf(m.id),
    startDate: START,
    endDate: m.id === MOVED.memberId ? MOVED.on : null,
  }));
  enrollments.push({
    id: 21,
    memberId: MOVED.memberId,
    groupId: 2,
    startDate: MOVED.on,
    endDate: null,
  });
  const enrolledAt = (memberId: number, groupId: number, date: string) =>
    enrollments.some(
      (e) =>
        e.memberId === memberId &&
        e.groupId === groupId &&
        e.startDate <= date &&
        (e.endDate === null || e.endDate > date),
    );

  const sessions: PresenceRows['sessions'] = [];
  const sessionGroups: PresenceRows['sessionGroups'] = [];
  const attendances: PresenceRows['attendances'] = [];
  for (const slot of SLOTS) {
    for (let week = 0; week < WEEKS; week += 1) {
      const id = sessions.length + 1;
      const date = addDays(START, slot.weekday - 1 + 7 * week);
      const status = stateOf(week);
      sessions.push({
        id,
        seasonId: 1,
        slotId: slot.id,
        date,
        startTime: slot.startTime,
        place: 'Gymnase fictif',
        comment: week === 0 ? 'Première séance' : null,
        status,
        createdAt: AT,
        updatedAt: AT,
        name: slot.name,
      });
      for (const groupId of slot.groups) sessionGroups.push({ sessionId: id, groupId });
      const present = members.filter((m) => slot.groups.some((g) => enrolledAt(m.id, g, date)));
      for (const m of present) {
        // Séance non enregistrée : Présent ou Excusé seulement (EX-36), hors des taux.
        const seed = m.id * 7 + week * 3 + slot.id;
        const value = status === 'validee' ? cycledStatus(seed) : seed % 2 ? 'excuse' : 'present';
        if (status === 'non_planifiee') continue;
        attendances.push({
          id: attendances.length + 1,
          sessionId: id,
          memberId: m.id,
          status: value,
          recordedAt: AT,
        });
      }
    }
  }
  // Cas de secours de RM-03 : membre des Benjamins à une séance des seuls Poussins.
  attendances.push({
    id: attendances.length + 1,
    sessionId: 1,
    memberId: 20,
    status: 'present',
    recordedAt: AT,
  });

  return {
    seasons: [
      {
        id: 1,
        label: '2025-2026',
        startDate: START,
        endDate: '2026-07-31',
        active: 1,
        createdAt: AT,
      },
    ],
    members,
    groups: ['Poussins', 'Benjamins', 'Minimes'].map((name, i) => ({
      id: i + 1,
      seasonId: 1,
      name,
      color: null,
      createdAt: AT,
      archivedAt: null,
    })),
    enrollments,
    slots: SLOTS.map((s) => ({
      id: s.id,
      seasonId: 1,
      weekday: s.weekday,
      startTime: s.startTime,
      durationMin: 90,
      place: 'Gymnase fictif',
      active: 1,
      createdAt: AT,
      name: s.name,
    })),
    slotGroups: SLOTS.flatMap((s) => s.groups.map((groupId) => ({ slotId: s.id, groupId }))),
    slotDates: [],
    sessions,
    sessionGroups,
    attendances,
    alertAcks: [{ memberId: 6, streak: 2, ackedAt: '2025-11-20T18:00:00.000Z' }],
    emergencyContacts: members.slice(0, 10).map((m) => ({
      id: m.id,
      memberId: m.id,
      name: m.id === 1 ? 'À préciser' : `Parent ${m.lastName}`,
      phone: `06000000${String(m.id).padStart(2, '0')}`,
      rank: 0,
    })),
  };
};
