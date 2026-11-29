// Statistiques pour les écrans (F-05, EX-27, CONV-10) : période résolue avec la saison active et
// le jour de l'appareil (useLocalNow), puis une requête d'agrégats par écran (NF-08). Rechargées
// après toute modification (dataChanged, par useLoaded).
import { useCallback, useMemo } from 'react';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { type Season, seasonsRepo } from '@/data/seasonsRepo';
import {
  type GroupStats,
  type GroupStatsRow,
  type MemberStats,
  type StatsOverview,
  statsRepo,
} from '@/data/statsRepo';
import {
  asSeason,
  choiceError,
  type PeriodChoice,
  resolvePeriod,
  type StatsPeriod,
} from '@/domain/statsPeriod';
import { dataVersion, useDataVersion } from '@/hooks/dataChanged';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { useLocalNow } from '@/hooks/useLocalNow';

/** Choix → période lue, avec la saison active (`null` sans saison) et le jour de la lecture. */
type Resolve = (choice: PeriodChoice | null, season: Season | null, today: string) => StatsPeriod;

/**
 * Rapport PDF, dates retapées : égales à la saison du jour, lues « Saison » (041), comparées à la
 * lecture et non à une saison gardée par l'écran (046, décision du porteur du 2026-11-28).
 */
const resolveAsSeason: Resolve = (choice, season, today) =>
  resolvePeriod(choice && asSeason(choice, season, today), season, today);

/** Contexte commun : saison active (`null` sans saison) et période réellement lue. */
export type StatsContext = { season: Season | null; period: StatsPeriod };

/**
 * Lecture estampillée (046) : choix, résolution et lecture demandés (`readStats` porte le groupe ou
 * le membre), jour et compte des modifications au début de la lecture.
 */
type Stamped<T> = {
  wanted: PeriodChoice | null;
  resolve: Resolve;
  readStats: unknown;
  date: string;
  version: number;
  stats: StatsContext & T;
};

/**
 * Lecture commune : `readStats` reçoit la période résolue. `choice` nul = période par défaut (saison
 * active ; sans saison, « Ce mois », file du porteur du 2026-11-27).
 */
const useStatsLoad = <T>(
  choice: PeriodChoice | null,
  /** Stable entre deux rendus (useCallback) : la lecture ne repart que si elle change. */
  readStats: (db: Db, period: StatsPeriod) => Promise<T>,
  failureCode: string,
  details: Record<string, number>,
  /** Garde la période et les chiffres précédents pendant une relecture (useLoaded). */
  keepPrevious = false,
  /** Stable (définie hors du composant) ; l'onglet et ses détails gardent `resolvePeriod`. */
  resolve: Resolve = resolvePeriod,
) => {
  const db = useDatabase();
  const { date } = useLocalNow();
  const version = useDataVersion();
  const kind = choice?.kind ?? null;
  const from = choice?.kind === 'custom' ? choice.from : null;
  const to = choice?.kind === 'custom' ? choice.to : null;
  // Choix aplati : un nouvel objet au même contenu ne relance pas la lecture.
  const wanted = useMemo((): PeriodChoice | null => {
    if (kind === 'custom') return { kind, from: from ?? '', to: to ?? '' };
    return kind === null ? null : { kind };
  }, [kind, from, to]);
  // Dates libres invalides : une saisie à corriger, pas un échec de lecture (rien n'est lu).
  const inputError = choiceError(wanted);
  const load = useMemo(
    () =>
      db && inputError === null
        ? async (): Promise<Stamped<T>> => {
            const read = dataVersion();
            const season = await seasonsRepo(db).getActive();
            const period = resolve(wanted, season, date);
            return {
              wanted,
              resolve,
              readStats,
              date,
              version: read,
              stats: { season, period, ...(await readStats(db, period)) },
            };
          }
        : null,
    [db, date, wanted, inputError, readStats, resolve],
  );
  const { value, loaded, loadFailed } = useLoaded(load, failureCode, details, keepPrevious);
  // `current` : lue pour le choix, la résolution (dates retapées ou reçues), la lecture (groupe,
  // membre) et le jour actuels. `fresh` : en plus, après la dernière modification ; une valeur
  // gardée pendant une relecture ne l'est pas (046).
  const current =
    value !== null &&
    value.wanted === wanted &&
    value.resolve === resolve &&
    value.readStats === readStats &&
    value.date === date;
  const fresh = current && value.version === version;
  return { stats: value?.stats ?? null, loaded, loadFailed, inputError, current, fresh };
};

const readOverview = async (db: Db, period: StatsPeriod): Promise<{ overview: StatsOverview }> => ({
  overview: await statsRepo(db).overview(period),
});

/**
 * EX-27 : écran « Statistiques » (synthèse et ligne par groupe). La vue précédente reste pendant un
 * changement de période ; elle reste aussi quand des dates invalides sautent la lecture.
 */
export const useStats = (choice: PeriodChoice | null) =>
  useStatsLoad(choice, readOverview, 'STATS_LOAD_FAILED', {}, true);

/** EX-27 : écran « Statistiques d'un groupe » ; `group` nul si le groupe n'existe pas (ou plus). */
export const useGroupStats = (groupId: number, choice: PeriodChoice | null) => {
  const readStats = useCallback(
    async (db: Db, period: StatsPeriod): Promise<{ group: GroupStats | null }> => ({
      group: await statsRepo(db).group(groupId, period),
    }),
    [groupId],
  );
  return useStatsLoad(choice, readStats, 'GROUP_STATS_LOAD_FAILED', { groupId });
};

/** EX-27 : écran « Statistiques d'un membre » dans un groupe ; `member` nul s'il est introuvable. */
export const useMemberStats = (memberId: number, groupId: number, choice: PeriodChoice | null) => {
  const readStats = useCallback(
    async (db: Db, period: StatsPeriod): Promise<{ member: MemberStats | null }> => ({
      member: await statsRepo(db).member(memberId, groupId, period),
    }),
    [memberId, groupId],
  );
  return useStatsLoad(choice, readStats, 'MEMBER_STATS_LOAD_FAILED', { memberId, groupId });
};

/** Synthèse de la période et groupe choisi : `group` nul pour tous les groupes ou s'il est supprimé. */
export type ReportStats = {
  overview: StatsOverview;
  groupId: number | null;
  group: GroupStatsRow | null;
};

const NO_ATTENDANCE = { present: 0, late: 0, excused: 0, absent: 0 };

/**
 * EX-32 : écran « Rapport PDF ». Le groupe choisi absent de la période reste choisi tant qu'il
 * existe, à 0 séance (jamais de rapport élargi en silence, comme l'export CSV) ; `groupId` rappelle
 * le groupe demandé, pour reconnaître une lecture périmée. `typed` : dates retapées à l'écran,
 * lues « Saison » si elles sont égales à la saison du jour ; les dates reçues de l'onglet restent
 * libres (décision du porteur du 2026-11-28).
 */
export const useReportStats = (
  choice: PeriodChoice | null,
  groupId: number | null,
  typed = false,
) => {
  const readStats = useCallback(
    async (db: Db, period: StatsPeriod): Promise<ReportStats> => {
      const overview = await statsRepo(db).overview(period);
      const row = overview.groups.find((g) => g.groupId === groupId) ?? null;
      if (groupId === null || row !== null) return { overview, groupId, group: row };
      const kept = await groupsRepo(db).get(groupId);
      const active = await seasonsRepo(db).getActive();
      // « Archivé » comme dans la synthèse : archivé, ou d'une autre saison que l'active.
      const group = kept && {
        groupId,
        name: kept.name,
        archived: kept.archivedAt !== null || kept.seasonId !== active?.id,
        sessions: 0,
        counts: NO_ATTENDANCE,
      };
      return { overview, groupId, group };
    },
    [groupId],
  );
  const resolve = typed ? resolveAsSeason : resolvePeriod;
  return useStatsLoad(choice, readStats, 'REPORT_STATS_LOAD_FAILED', {}, true, resolve);
};
