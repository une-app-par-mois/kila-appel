// Jeux fictifs des cas limites de l'ancienne version (ticket 112, EX-44, EX-22). Sur le jeu du 108
// (`samplePresence` : séance sans groupe, créneau supprimé, ponctuel à plusieurs dates, membre et
// groupe archivés, alerte traitée, contact « À préciser ») : séances des quatre états, séance
// enregistrée sans groupe, et les trois corrections de Q3 a (invisible, date, fin). Le nom de
// 101 caractères est un jeu à part, qui doit refuser la reprise. Noms inventés (SEC-13).
import { samplePresence } from '@/__fixtures__/presenceDb';
import type { PresenceRows } from '@/data/legacy/presenceTypes';

const AT = '2025-09-01T08:00:00.000Z';

/** Corrections attendues sur `edgeCasesPresence` : une de chaque sorte. */
export const EDGE_CORRECTIONS = { date: 1, fin: 1, invisible: 1 } as const;

const session = (
  id: number,
  slotId: number | null,
  date: string,
  status: string,
): PresenceRows['sessions'][number] => ({
  id,
  seasonId: 1,
  slotId,
  date,
  startTime: '17:30',
  place: null,
  comment: null,
  status,
  createdAt: AT,
  updatedAt: AT,
  name: null,
});

export const edgeCasesPresence = (): PresenceRows => {
  const rows = samplePresence();
  return {
    ...rows,
    members: [
      ...rows.members,
      // Q3 a : caractère invisible retiré (U+200B), date de naissance invalide vidée.
      {
        id: 4,
        lastName: 'Rêverie',
        firstName: 'Ma​lo',
        birthDate: '2014-02-30',
        createdAt: AT,
        archivedAt: null,
      },
    ],
    // Q3 a : fin d'inscription avant son début, ramenée au début.
    enrollments: [
      ...rows.enrollments,
      { id: 4, memberId: 4, groupId: 1, startDate: '2025-10-01', endDate: '2025-09-15' },
    ],
    slotDates: [...rows.slotDates, { slotId: 2, date: '2025-10-27' }],
    sessions: [
      ...rows.sessions,
      // Séance enregistrée sans groupe ni créneau (EX-39) : group_count reste NULL.
      session(4, null, '2025-11-15', 'validee'),
      session(5, 1, '2026-06-17', 'preparee'),
      session(6, 1, '2025-12-24', 'non_planifiee'),
    ],
    sessionGroups: [
      ...rows.sessionGroups,
      { sessionId: 5, groupId: 1 },
      { sessionId: 6, groupId: 1 },
    ],
    attendances: [
      ...rows.attendances,
      { id: 5, sessionId: 4, memberId: 2, status: 'present', recordedAt: AT },
      { id: 6, sessionId: 5, memberId: 1, status: 'excuse', recordedAt: AT },
      { id: 7, sessionId: 3, memberId: 2, status: 'excuse', recordedAt: AT },
    ],
  };
};

/** Nom de famille de 101 caractères, visiblement inventé : un de plus que SEC-06. */
export const NAME_101 = 'Nom-inventé-trop-long-'.repeat(5).slice(0, 101);

/** Jeu du 108 dont le premier membre porte un nom de 101 caractères : la reprise est refusée. */
export const tooLongNamePresence = (): PresenceRows => {
  const rows = samplePresence();
  return {
    ...rows,
    members: rows.members.map((m) => (m.id === 1 ? { ...m, lastName: NAME_101 } : m)),
  };
};
