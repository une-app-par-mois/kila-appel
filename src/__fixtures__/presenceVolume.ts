// Jeu fictif de volume de l'ancienne version (ticket 112, NF-08 : 500 membres et 3 saisons). Comme
// `volumeSeed` (ticket 023) : 10 groupes par saison, 50 membres par groupe, chaque membre dans un
// groupe de chaque saison, un créneau hebdomadaire par groupe et 40 séances par groupe et par
// saison (une sur 13 annulée, sans présence). Aucune valeur à corriger. Noms inventés (SEC-13).
import { addDays, cycledStatus, fictionalName } from '@/__fixtures__/presenceSmall';
import type { PresenceRows } from '@/data/legacy/presenceTypes';

export const VOLUME = { seasons: 3, groupsPerSeason: 10, members: 500, weeks: 40 } as const;

/** Saisons 2023-2024 à 2025-2026 ; la dernière est active. */
const SEASONS = [2023, 2024, 2025].map((year, i) => ({
  id: i + 1,
  label: `${year}-${year + 1}`,
  startDate: `${year}-09-01`,
  endDate: `${year + 1}-07-31`,
  active: i === 2 ? 1 : 0,
  createdAt: `${year}-09-01T08:00:00.000Z`,
}));

export const volumePresence = (): PresenceRows => {
  const groups: PresenceRows['groups'] = [];
  const enrollments: PresenceRows['enrollments'] = [];
  const slots: PresenceRows['slots'] = [];
  const slotGroups: PresenceRows['slotGroups'] = [];
  const sessions: PresenceRows['sessions'] = [];
  const sessionGroups: PresenceRows['sessionGroups'] = [];
  const attendances: PresenceRows['attendances'] = [];
  const memberIds = Array.from({ length: VOLUME.members }, (_, i) => i + 1);

  for (const season of SEASONS) {
    const past = season.active === 0;
    for (let k = 0; k < VOLUME.groupsPerSeason; k += 1) {
      const groupId = groups.length + 1;
      groups.push({
        id: groupId,
        seasonId: season.id,
        name: `Équipe ${k + 1}`,
        color: null,
        createdAt: season.createdAt,
        archivedAt: null,
      });
      const inGroup = memberIds.filter((m) => m % VOLUME.groupsPerSeason === k);
      for (const memberId of inGroup) {
        enrollments.push({
          id: enrollments.length + 1,
          memberId,
          groupId,
          startDate: season.startDate,
          endDate: past ? season.endDate : null,
        });
      }
      const weekday = (k % 6) + 1;
      slots.push({
        id: groupId,
        seasonId: season.id,
        weekday,
        startTime: '17:30',
        durationMin: 90,
        place: null,
        active: 1,
        createdAt: season.createdAt,
        name: null,
      });
      slotGroups.push({ slotId: groupId, groupId });
      for (let week = 0; week < VOLUME.weeks; week += 1) {
        const id = sessions.length + 1;
        const status = id % 13 === 0 ? 'annulee' : 'validee';
        sessions.push({
          id,
          seasonId: season.id,
          slotId: groupId,
          // Le 1er septembre tombe un autre jour chaque année : décalage du jour, borné à 6.
          date: addDays(season.startDate, weekday - 1 + 7 * week),
          startTime: '17:30',
          place: null,
          comment: null,
          status,
          createdAt: season.createdAt,
          updatedAt: season.createdAt,
          name: null,
        });
        sessionGroups.push({ sessionId: id, groupId });
        if (status !== 'validee') continue;
        for (const memberId of inGroup) {
          attendances.push({
            id: attendances.length + 1,
            sessionId: id,
            memberId,
            status: cycledStatus(memberId * 5 + week),
            recordedAt: season.createdAt,
          });
        }
      }
    }
  }

  return {
    seasons: SEASONS,
    members: memberIds.map((id) => ({
      id,
      ...fictionalName(id),
      birthDate: null,
      createdAt: SEASONS[0]?.createdAt ?? '2023-09-01T08:00:00.000Z',
      archivedAt: null,
    })),
    groups,
    enrollments,
    slots,
    slotGroups,
    slotDates: [],
    sessions,
    sessionGroups,
    attendances,
    alertAcks: memberIds
      .slice(0, 10)
      .map((memberId) => ({ memberId, streak: 3, ackedAt: '2026-03-01T12:00:00.000Z' })),
    emergencyContacts: memberIds.map((memberId) => ({
      id: memberId,
      memberId,
      name: 'Parent fictif',
      phone: `06${String(memberId).padStart(8, '0')}`,
      rank: 0,
    })),
  };
};
