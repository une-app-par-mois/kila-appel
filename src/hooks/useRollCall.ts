// Appel pour les écrans (EX-09, EX-15, CONV-10) : liste de l'appel, séance proposée,
// enregistrement. Même contrat que les autres hooks de données.
import { useCallback, useMemo, useRef } from 'react';
import type { Db } from '@/data/db';
import { type DraftTarget, draftsRepo, type RollCallDraft } from '@/data/draftsRepo';
import { enrollmentsRepo } from '@/data/enrollmentsRepo';
import { DataError } from '@/data/errors';
import { groupsRepo } from '@/data/groupsRepo';
import { log } from '@/data/log';
import { seasonsRepo } from '@/data/seasonsRepo';
import { recordedSessionId } from '@/data/sessionLookup';
import { type RollCall, sessionsRepo } from '@/data/sessionsRepo';
import { type Slot, slotsRepo } from '@/data/slotsRepo';
import { byName } from '@/data/statsSql';
import { toIsoDate, toLocalTime } from '@/domain/formats';
import {
  type LocalNow,
  proposedSession,
  type SessionMoment,
  sessionMoment,
} from '@/domain/occurrences';
import { slotSessionName } from '@/domain/sessionNames';
import type { AttendanceStatus } from '@/domain/validation';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

// Appels manquants sortis dans leur fichier (066b) ; importeurs inchangés.
export {
  loadMissingRollCalls,
  type MissingRollCall,
  useMissingRollCalls,
} from '@/hooks/useMissingRollCalls';

/**
 * Séance proposée : créneau, son nom (celui du créneau, sinon ses groupes actifs joints, Q17, 066b),
 * son premier groupe actif, tous ses groupes actifs (ceux qu'appellera l'écran sans brouillon,
 * ticket 052b1), date, heure ; `recorded` si son appel est fait.
 */
export type ProposedSession = {
  slot: Slot;
  name: string;
  group: { id: number; name: string };
  groups: { id: number; name: string }[];
  date: string;
  startTime: string;
  recorded: boolean;
};

/**
 * Séance lue, et son moment (EX-09, ticket 081) calculé avec l'heure qui l'a lue (`today` : son jour) ;
 * `recordedId` : identifiant de la séance enregistrée, pour « Voir la séance » (ticket 081b).
 */
type Proposal = {
  session: ProposedSession;
  moment: SessionMoment;
  today: string;
  recordedId: number | null;
};

/** Membre de la liste de l'appel et groupes appelés auxquels il est inscrit à la date. */
export type RosterMember = {
  memberId: number;
  firstName: string;
  lastName: string;
  groupIds: number[];
};

/** Membres des groupes appelés en une lecture (NF-01), une fois, groupes dans l'ordre demandé. */
const loadRoster = async (db: Db, groupIds: number[], date: string) => {
  const rows = new Map<number, RosterMember>();
  const read = await enrollmentsRepo(db).listByGroups(groupIds, date);
  for (const { memberId, firstName, lastName, groupId } of read) {
    const row = rows.get(memberId);
    if (!row) rows.set(memberId, { memberId, firstName, lastName, groupIds: [groupId] });
    else if (!row.groupIds.includes(groupId)) row.groupIds.push(groupId);
  }
  const rank = (id: number) => groupIds.indexOf(id);
  for (const row of rows.values()) row.groupIds.sort((a, b) => rank(a) - rank(b));
  return [...rows.values()].sort(byName);
};

const idsOf = (key: string | null) => (key ? key.split(',').map(Number) : []);

/**
 * EX-09, RM-03 (052b1) : membres des groupes appelés à la date, relus quand la liste change (clé
 * texte). Pendant la relecture du même appel (`callKey`), la liste lue reste si elle couvre tous
 * les groupes demandés, réduite aux groupes encore appelés ; sinon (groupe qui entre, autre appel,
 * aucun groupe, échec) : `null`, en chargement.
 */
export const useRoster = (groupIds: readonly number[] | null, date: string, callKey = date) => {
  const db = useDatabase();
  const key = groupIds === null ? null : groupIds.join(',');
  const load = useMemo(() => {
    const ids = idsOf(key);
    return db && ids.length > 0
      ? async () => ({ callKey, ids, rows: await loadRoster(db, ids, date) })
      : null;
  }, [db, key, date, callKey]);
  const { value, loaded, loadFailed } = useLoaded(
    load,
    'ROSTER_LOAD_FAILED',
    { groupId: groupIds?.[0] ?? 0, groupCount: groupIds?.length ?? 0 },
    true,
  );
  const roster = useMemo(() => {
    const ids = idsOf(key);
    const covered = value?.callKey === callKey && ids.every((id) => value.ids.includes(id));
    if (!value || loadFailed || ids.length === 0 || !covered) return null;
    return value.rows.filter((r) => r.groupIds.some((g) => ids.includes(g)));
  }, [value, loadFailed, callKey, key]);
  return { roster, loaded: loaded && roster !== null, loadFailed };
};

/** EX-09 : séance du créneau en cours, sinon la plus proche (ticket 005) ; `null` s'il n'y en a pas. */
export const useProposedSession = (now: LocalNow) => {
  const db = useDatabase();
  const { date, time } = now;
  const load = useMemo(
    () =>
      db
        ? async (): Promise<Proposal | null> => {
            const season = await seasonsRepo(db).getActive();
            if (!season) return null;
            // Un créneau sans groupe actif n'est pas proposé : l'enregistrement le refuserait.
            const active = new Set((await groupsRepo(db).listBySeason(season.id)).map((g) => g.id));
            const slots = (await slotsRepo(db).listBySeason(season.id)).filter((s) =>
              s.groups.some((g) => active.has(g.id)),
            );
            // EX-38 (Q11) : une séance annulée ou non planifiée n'est pas proposée.
            const sessions = await sessionsRepo(db, date).reminderSessions(season.id);
            const found = proposedSession(slots, season, sessions, { date, time });
            const slot = slots.find((s) => s.id === found?.slotId);
            const groups = slot?.groups.filter((g) => active.has(g.id)) ?? [];
            const group = groups[0];
            if (!found || !slot || !group) return null;
            // RM-05 : l'accueil dit que l'appel est fait plutôt que d'ouvrir un appel refusé. Annulée
            // et non planifiée sont écartées avant (proposedSession, Q11) ; l'écran les refuse aussi
            // (054b4). Une séance préparée s'ouvre pour être reprise (EX-36, 054b).
            const recorded = sessions.some(
              (s) => s.slotId === slot.id && s.date === found.date && s.state === 'recorded',
            );
            const { date: day, startTime } = found;
            const name = slotSessionName(slot.name, groups);
            const session = { slot, name, group, groups, date: day, startTime, recorded };
            const moment = sessionMoment(found, slot.durationMin, { date, time }, recorded);
            // Ticket 081b : lue seulement pour une séance enregistrée, hors du chemin des relances ;
            // un échec garde la séance (bouton désactivé), journalisé sans nom (ABS-04).
            const recordedId = recorded
              ? await recordedSessionId(db, slot.id, day).catch(() => {
                  log('RECORDED_SESSION_LOOKUP_FAILED', { slotId: slot.id });
                  return null;
                })
              : null;
            return { session, moment, today: date, recordedId };
          }
        : null,
    [db, date, time],
  );
  // L'heure change chaque minute : l'accueil garde la séance affichée pendant la relecture.
  const { value, loaded, loadFailed } = useLoaded(load, 'PROPOSED_SESSION_FAILED', {}, true);
  return {
    session: value?.session ?? null,
    moment: value?.moment ?? null,
    today: value?.today ?? null,
    recordedId: value?.recordedId ?? null,
    loaded,
    loadFailed,
  };
};

/** EX-15 : enregistrer un appel ; état d'une séance de créneau, lu à l'ouverture (RM-05). */
export const useRollCall = () => {
  const db = useDatabase();
  // Le jour est lu à chaque appel : l'écran peut rester ouvert après minuit.
  const repo = useCallback(() => (db ? sessionsRepo(db, toIsoDate(new Date())) : null), [db]);
  const record = useCallback(
    async (call: RollCall): Promise<number> => {
      if (!db) throw new DataError('DB_NOT_READY');
      // F-13 Q3 (054c) : une seule lecture de l'horloge, à l'appui, pour la date et l'heure.
      const now = new Date();
      const repo = sessionsRepo(db, toIsoDate(now));
      const { id, resumedPrepared } = await repo.recordCall(call, toLocalTime(now));
      notifyDataChanged();
      // ABS-05 (111o) : une séance préparée devenue l'appel efface la copie de secours.
      if (resumedPrepared) void afterErasingChange(db);
      return id;
    },
    [db],
  );
  const sessionState = useCallback(
    async (slotId: number, date: string) => {
      const sessions = repo();
      if (!sessions) throw new DataError('DB_NOT_READY');
      return sessions.sessionState(slotId, date);
    },
    [repo],
  );
  const isGroupRecorded = useCallback(
    async (groupId: number, date: string): Promise<boolean> => {
      const sessions = repo();
      if (!sessions) throw new DataError('DB_NOT_READY');
      return sessions.isGroupRecorded(groupId, date);
    },
    [repo],
  );
  return { record, sessionState, isGroupRecorded };
};

/** Adresse de l'écran d'appel d'un brouillon (reprise depuis l'accueil ou un autre appel). */
export const draftRoute = (draft: RollCallDraft) => ({
  pathname: '/appel' as const,
  params:
    draft.slotId !== null
      ? { creneau: draft.slotId, date: draft.date }
      : { groupe: draft.groups[0]?.id ?? 0, date: draft.date },
});

/** Instant local pour `updated_at` du brouillon (AAAA-MM-JJTHH:MM). */
const localNow = () => {
  const now = new Date();
  return `${toIsoDate(now)}T${toLocalTime(now)}`;
};

/**
 * EX-14 : brouillon d'appel. Les écritures de l'appel ne préviennent pas les autres écrans (un
 * appui ne recharge pas tout) : l'écran d'appel le fait en se fermant ; l'abandon tout de suite.
 */
export const useDraft = () => {
  const db = useDatabase();
  // `readId` change à chaque relecture, même si elle rend encore `null` (ticket 052b1).
  const reads = useRef(0);
  const load = useMemo(
    () =>
      db ? async () => ({ draft: await draftsRepo(db).get(), readId: ++reads.current }) : null,
    [db],
  );
  const { value, loaded, loadFailed } = useLoaded(load, 'DRAFT_LOAD_FAILED', {});
  const draft = value?.draft ?? null;
  const repo = useCallback(() => {
    if (!db) throw new DataError('DB_NOT_READY');
    return draftsRepo(db);
  }, [db]);
  const setStatus = useCallback(
    (target: DraftTarget, memberId: number, status: AttendanceStatus) =>
      repo().setStatus(target, memberId, status, localNow()),
    [repo],
  );
  const setComment = useCallback(
    (target: DraftTarget, comment: string) => repo().setComment(target, comment, localNow()),
    [repo],
  );
  const discard = useCallback(async () => {
    await repo().discard();
    notifyDataChanged();
  }, [repo]);
  return { draft, readId: value?.readId ?? 0, loaded, loadFailed, setStatus, setComment, discard };
};

/**
 * EX-14 (066d, plan du porteur du 2026-12-02) : de l'appel en cours, créneau, date et reprise
 * possible seuls, et l'état de la lecture ; ni écriture, ni statut, ni membre. Lu par annuler et
 * rétablir pour le texte d'un refus DRAFT_IN_PROGRESS.
 */
export const useDraftInProgress = () => {
  const { draft, loaded, loadFailed } = useDraft();
  return {
    inProgress: draft && { slotId: draft.slotId, date: draft.date, resumable: draft.resumable },
    loaded,
    loadFailed,
  };
};

/**
 * « Nouvel appel » (onglet central, 2026-11-27) : appel en cours (EX-14), sinon séance proposée
 * (EX-09), sinon appel sans créneau (EX-39) ; un appel en cours non repris mène à l'accueil.
 */
export const newRollCallRoute = (draft: RollCallDraft | null, session: ProposedSession | null) => {
  if (draft) return draft.resumable ? draftRoute(draft) : ('/' as const);
  if (session && !session.recorded)
    return {
      pathname: '/appel' as const,
      params: { creneau: session.slot.id, date: session.date },
    };
  return '/appel-libre' as const;
};

/** « Nouvel appel » (`null` tant qu'inconnu) ; de l'appel en cours, créneau et date seuls (057b). */
export const useRollCallStart = (now: LocalNow) => {
  const { draft, loaded: draftLoaded, loadFailed } = useDraft();
  const { session, loaded } = useProposedSession(now);
  return {
    route: draftLoaded && loaded ? newRollCallRoute(draft, session) : null,
    inProgress: draft && { slotId: draft.slotId, date: draft.date },
    inProgressKnown: draftLoaded || loadFailed, // brouillon lu, ou lecture en échec
  };
};

export const useNewRollCallRoute = (now: LocalNow) => useRollCallStart(now).route;
