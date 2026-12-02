// Appels manquants (EX-17) de l'accueil et de l'historique, sortis de `useRollCall.ts` (066b) qui
// les réexporte. Même contrat que les autres hooks de données.
import { useMemo } from 'react';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { seasonsRepo } from '@/data/seasonsRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import {
  type LocalNow,
  missingRollCalls,
  type Occurrence,
  proposedSession,
} from '@/domain/occurrences';
import { slotSessionName } from '@/domain/sessionNames';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

/**
 * Appel manquant (EX-17) et ses groupes actifs par nom (051), `groupId` le premier ; `sessionName`
 * est le nom de la séance : celui du créneau, sinon ses groupes actifs joints (Q17, 066b).
 */
export type MissingRollCall = Occurrence & {
  groupId: number;
  groupIds: number[];
  sessionName: string;
};

/**
 * EX-17 : séances finies sans appel de la saison active, récentes d'abord, créneaux sans groupe
 * actif exclus (EX-09) ; l'accueil retire celle sous « Maintenant » (012), l'Historique la garde.
 */
export const loadMissingRollCalls = async (
  db: Db,
  { date, time }: LocalNow,
  { keepShown = false } = {},
): Promise<MissingRollCall[]> => {
  const season = await seasonsRepo(db).getActive();
  if (!season) return [];
  const active = new Set((await groupsRepo(db).listBySeason(season.id)).map((g) => g.id));
  const slots = await slotsRepo(db).listBySeason(season.id);
  const groupsOf = new Map(
    slots.flatMap((s) => {
      const groups = s.groups.filter((x) => active.has(x.id));
      return groups.length > 0 ? [[s.id, groups] as const] : [];
    }),
  );
  // EX-36, EX-38 : séances avec leur état ; la même liste pour la carte « Maintenant ».
  const sessions = await sessionsRepo(db, date).reminderSessions(season.id);
  const usable = slots.filter((s) => groupsOf.has(s.id));
  const shown = keepShown ? null : proposedSession(usable, season, sessions, { date, time });
  const nameOf = new Map(usable.map((s) => [s.id, s.name]));
  return missingRollCalls(usable, season, sessions, { date, time })
    .filter((o) => !(o.slotId === shown?.slotId && o.date === shown.date))
    .reverse()
    .map((o) => {
      const groups = groupsOf.get(o.slotId) ?? [];
      return {
        ...o,
        groupId: groups[0]?.id ?? 0,
        groupIds: groups.map((g) => g.id),
        // Nom de la séance : celui du créneau, sinon ses groupes actifs dans l'ordre de l'appel
        // (Q17, 066b ; ordre : 052c).
        sessionName: slotSessionName(nameOf.get(o.slotId) ?? null, groups),
      };
    });
};

/** EX-17 : appels manquants de l'accueil. */
export const useMissingRollCalls = (now: LocalNow) => {
  const db = useDatabase();
  const { date, time } = now;
  const load = useMemo(
    () => (db ? () => loadMissingRollCalls(db, { date, time }) : null),
    [db, date, time],
  );
  const { value, loaded, loadFailed } = useLoaded(load, 'MISSING_CALLS_FAILED', {}, true);
  return { missing: value ?? [], loaded, loadFailed };
};
