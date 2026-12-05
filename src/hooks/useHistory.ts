// Historique pour les écrans (EX-16 à EX-18, CONV-10) : lignes filtrées (séances annulées ou non
// planifiées comprises, ticket 057), groupes du filtre, détail d'une séance (ou séance fermée à
// rétablir), correction et suppression. Même contrat que les autres hooks de données.
import { useCallback, useMemo } from 'react';
import type { Db } from '@/data/db';
import { DataError } from '@/data/errors';
import { groupsRepo, type HistoryGroup } from '@/data/groupsRepo';
import { seasonsRepo } from '@/data/seasonsRepo';
import {
  type ClosedHistorySession,
  type ClosedSessionView,
  type Correction,
  type HistorySession,
  type SessionDetail,
  sessionsRepo,
} from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import { type HistoryPeriod, newestFirst, periodStart } from '@/domain/history';
import { type LocalNow, slotDates } from '@/domain/occurrences';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { loadMissingRollCalls, type MissingRollCall } from '@/hooks/useRollCall';

/** Ligne de l'Historique : appel manquant (EX-17), séance enregistrée (EX-16) ou fermée (EX-38). */
export type HistoryRow =
  | ({ kind: 'missing' } & MissingRollCall)
  | ({ kind: 'session' } & HistorySession)
  | ({ kind: 'closed' } & ClosedHistorySession);

export type HistoryChoice = { groupId: number | null; period: HistoryPeriod };

export type History = {
  /** Filtre de cette lecture : seules ses lignes s'affichent (jamais celles d'un autre filtre). */
  key: string;
  rows: HistoryRow[];
  /** Groupes proposés pour chaque période : un groupe absent de la nouvelle période est retiré aussitôt. */
  groups: Record<HistoryPeriod, HistoryGroup[]>;
  /** Au moins un appel enregistré ou manquant, ou une séance fermée, sans filtre (état vide, P1). */
  anything: boolean;
};

const keyOf = ({ groupId, period }: HistoryChoice) => `${groupId ?? ''}|${period}`;

/**
 * EX-16, EX-17 (décisions du 2026-11-27) : « 30 derniers jours » sur toutes les saisons (changement
 * de saison, aucune saison active), « Saison active » sur l'active, « Toutes les saisons » sur
 * toutes. Appels manquants mêlés par date, soumis aux filtres, de la saison active seulement,
 * séance de « Maintenant » comprise. Séances annulées ou non planifiées jusqu'à aujourd'hui, mêmes
 * filtres, toutes périodes (ticket 057). Une séance commune est sous le filtre de chacun de ses
 * groupes (F-11, report du lot J4-2).
 */
export const useHistory = (now: LocalNow, choice: HistoryChoice) => {
  const db = useDatabase();
  const { date, time } = now;
  const { groupId, period } = choice;
  const load = useMemo(
    () =>
      db
        ? async (): Promise<History> => {
            const repo = sessionsRepo(db, date);
            const groups = groupsRepo(db);
            const season = await seasonsRepo(db).getActive();
            const last30 = periodStart(date);
            const missing = await loadMissingRollCalls(db, { date, time }, { keepShown: true });
            const recentClosed = await repo.closedHistory({
              seasonId: null,
              groupId: null,
              from: last30,
            });
            const recentGroups = [
              ...new Set([
                ...missing.filter((m) => m.date >= last30).flatMap((m) => m.groupIds),
                ...recentClosed.flatMap((x) => x.groupIds),
              ]),
            ];
            const seasonId = period === 'season' ? (season?.id ?? null) : null;
            const from = period === 'last30Days' ? last30 : null;
            const none = period === 'season' && !season;
            const filter = { seasonId, groupId, from };
            const sessions = none ? [] : await repo.history(filter);
            // Filtre par défaut (« 30 derniers jours », tous les groupes) : lecture déjà faite.
            const closed = none
              ? []
              : period === 'last30Days' && groupId === null
                ? recentClosed
                : await repo.closedHistory(filter);
            const shownMissing = missing.filter(
              (m) =>
                (groupId === null || m.groupIds.includes(groupId)) &&
                (from === null || m.date >= from),
            );
            return {
              key: keyOf({ groupId, period }),
              rows: newestFirst<HistoryRow>([
                ...shownMissing.map((m) => ({ kind: 'missing' as const, ...m })),
                ...sessions.map((x) => ({ kind: 'session' as const, ...x })),
                ...closed.map((x) => ({ kind: 'closed' as const, ...x })),
              ]),
              groups: {
                last30Days: await groups.listForHistory({
                  seasonId: null,
                  from: last30,
                  include: recentGroups,
                }),
                season: season
                  ? await groups.listForHistory({ seasonId: season.id, from: null })
                  : [],
                allSeasons: await groups.listForHistory({ seasonId: null, from: null }),
              },
              anything:
                missing.length > 0 ||
                recentClosed.length > 0 ||
                (await repo.hasRecorded()) ||
                (await repo.hasClosed()),
            };
          }
        : null,
    [db, date, time, groupId, period],
  );
  // L'heure avance : la liste reste affichée pendant la relecture. Un autre filtre, non : ses
  // lignes seules s'affichent, même si sa lecture échoue (`rows` nul).
  const { value, loaded, loadFailed } = useLoaded(load, 'HISTORY_LOAD_FAILED', {}, true);
  const rows = value?.key === keyOf(choice) ? value.rows : null;
  return { history: value, rows, loaded, loadFailed };
};

type SlotSession = Pick<SessionDetail, 'seasonId' | 'slotId' | 'date'>;

/**
 * Séance encore due : créneau qui existe encore avec un groupe actif, saison active, date du
 * créneau dans la saison (mêmes contrôles que l'écriture des états, 054a).
 */
const isDue = async (db: Db, s: SlotSession): Promise<boolean> => {
  if (s.slotId === null) return false;
  const season = await seasonsRepo(db).getActive();
  if (season?.id !== s.seasonId) return false;
  const slot = await slotsRepo(db).get(s.slotId);
  const active = new Set((await groupsRepo(db).listBySeason(season.id)).map((g) => g.id));
  if (!slot?.groups.some((g) => active.has(g.id))) return false;
  return slotDates(slot, season, s.date, s.date)[0] === s.date;
};

/**
 * EX-18 : la date redeviendrait un appel manquant si la séance était supprimée : séance encore
 * due, aujourd'hui ou avant. Un créneau du jour pas encore fini compte : la date reviendra à sa fin
 * (revue du 013).
 */
const wouldReappear = async (db: Db, s: SessionDetail, today: string): Promise<boolean> =>
  s.date <= today && (await isDue(db, s));

type Detail =
  | { session: SessionDetail; reappears: boolean; closed: null; restorable: false }
  | { session: null; reappears: false; closed: ClosedSessionView; restorable: boolean };

/**
 * EX-18 : détail d'une séance enregistrée ; EX-38 (ticket 057) : séance annulée ou non planifiée,
 * `restorable` si elle est encore due (sinon « Rétablir » est masqué). `session` et `closed` nuls
 * si elle n'existe pas (ou plus).
 */
export const useSessionDetail = (id: number, now: LocalNow) => {
  const db = useDatabase();
  const { date } = now;
  const load = useMemo(
    () =>
      db
        ? async (): Promise<Detail | null> => {
            const repo = sessionsRepo(db, date);
            const session = await repo.get(id);
            if (session) {
              const reappears = await wouldReappear(db, session, date);
              return { session, reappears, closed: null, restorable: false };
            }
            const closed = await repo.getClosed(id);
            if (!closed) return null;
            return { session: null, reappears: false, closed, restorable: await isDue(db, closed) };
          }
        : null,
    [db, id, date],
  );
  const { value, loaded, loadFailed } = useLoaded(load, 'SESSION_LOAD_FAILED', { id }, true);
  const repo = useCallback(() => {
    if (!db) throw new DataError('DB_NOT_READY');
    return sessionsRepo(db, date);
  }, [db, date]);
  // ABS-05 (111o) : la copie de secours est effacée après l'écriture et le rechargement des écrans,
  // sans l'attendre : toujours après une suppression, après une correction si un statut change.
  const correct = useCallback(
    async (correction: Correction) => {
      const { statusChanged } = await repo().correct(id, correction);
      notifyDataChanged();
      if (statusChanged && db) void afterErasingChange(db);
    },
    [repo, id, db],
  );
  const remove = useCallback(async () => {
    await repo().remove(id);
    notifyDataChanged();
    if (db) void afterErasingChange(db);
  }, [repo, id, db]);
  return {
    session: value?.session ?? null,
    reappears: value?.reappears ?? false,
    closed: value?.closed ?? null,
    restorable: value?.restorable ?? false,
    loaded,
    loadFailed,
    correct,
    remove,
  };
};
