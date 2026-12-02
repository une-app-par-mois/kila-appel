// Quel appel ouvre l'écran (EX-09, EX-17, EX-39) : `?creneau=&date=` (séance d'un créneau) ou
// `?groupe=&date=` (appel sans créneau, à l'heure d'ouverture : décision du porteur du 2026-11-27).
// Ce qui ne peut pas s'enregistrer est refusé dès l'ouverture, pas après l'appel. Un brouillon
// (EX-14) de cet appel est repris ; celui d'un autre appel bloque (décision du 2026-11-27).
// Groupes appelés (RM-03, ticket 052b1) : fixés une fois par appel, quand tout est chargé.
// Préparation (EX-36, Q3, ticket 055) : une séance de créneau qui n'a pas commencé, au plus 7 jours
// avant, s'ouvre en préparation ; le mode est figé à l'ouverture (une lecture de l'horloge, CONV-11).
// Reprise (055b) : les statuts d'une séance préparée sont lus après son état, figés à l'ouverture.
import { useCallback, useEffect, useRef, useState } from 'react';
import { joinFr } from '@/config/libelles/outils';
import { type RollCallDraft, sameCall } from '@/data/draftsRepo';
import { log } from '@/data/log';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { sortGroups } from '@/domain/attendance';
import { isIsoDate, toIsoDate, toLocalTime } from '@/domain/formats';
import { dayNumber, isoFromDay, isSlotDate } from '@/domain/occurrences';
import type { SessionState } from '@/domain/reminders';
import { canPrepare } from '@/domain/sessionStates';
import { type AttendanceStatus, ROLL_CALL_GROUPS_MAX } from '@/domain/validation';
import { useDatabase } from '@/hooks/useDatabase';
import { useGroups } from '@/hooks/useGroups';
import { useDraft, useRollCall } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlot } from '@/hooks/useSlots';

type Group = { id: number; name: string };
/** `prepare` : préparation (EX-36) ; `call` : appel. */
export type RollCallMode = 'prepare' | 'call';
const copy = (list: Group[]) => list.map(({ id, name }) => ({ id, name }));

export type RollCallTarget = {
  slotId: number | null;
  /**
   * Groupe de « Ajouter un membre » (EX-12) d'un appel à un groupe : le premier appelé actif et lié
   * dans l'ordre des sections (`sortGroups`), sinon le premier actif. À plusieurs groupes, le
   * nouveau membre choisit parmi `groups` (Q8, ticket 052d).
   */
  group: Group;
  /** Nom du créneau (titre de l'écran, EX-34), `null` sans nom ou sans créneau. */
  slotName: string | null;
  /**
   * Groupes appelés. Une seule source, le brouillon en base : s'il existe pour cet appel, ses
   * groupes (un groupe archivé y reste, un groupe supprimé en sort), lus ou rendus par la dernière
   * écriture (`draftWritten`) tant que le brouillon n'a pas été relu. Sans brouillon : les groupes
   * figés à l'ouverture (actifs du créneau par nom puis identifiant, ou le groupe choisi) encore
   * actifs et liés. Un groupe lié au créneau pendant l'appel n'y entre jamais.
   */
  groups: Group[];
  date: string;
  startTime: string;
  place: string | null;
  /** Ouverture de l'appel (HH:MM) : celle du brouillon repris, sinon de l'écran. */
  startedAt: string;
  /** Brouillon de cet appel, à reprendre ; `null` s'il n'y en a pas. */
  draft: RollCallDraft | null;
  /** Mode figé à l'ouverture (EX-36, Q3) ; jamais `prepare` sans créneau ni avec un brouillon. */
  mode: RollCallMode;
  /**
   * EX-36 (055b) : statuts d'une séance préparée, membres encore inscrits seulement (lus avec
   * l'état, figés à l'ouverture) ; vide sans préparation ou sans créneau.
   */
  prepared: Record<number, AttendanceStatus>;
};

/** Raison pour laquelle l'appel ne peut pas se faire (clé de `labels.errors`). */
export type TargetProblem =
  | 'NOT_FOUND'
  | 'NOT_A_SLOT_SESSION'
  | 'DATE_IN_FUTURE'
  | 'DATE_OUTSIDE_SEASON'
  | 'ALREADY_RECORDED'
  | 'SESSION_CANCELLED'
  | 'SESSION_UNSCHEDULED'
  | 'SESSION_NOT_PREPARABLE'
  | 'DRAFT_IN_PROGRESS';

/** RM-05, EX-38 (054b4) : état de séance refusé à l'ouverture ; une séance préparée se reprend. */
const REFUSED: Partial<Record<SessionState, TargetProblem>> = {
  recorded: 'ALREADY_RECORDED',
  cancelled: 'SESSION_CANCELLED',
  unscheduled: 'SESSION_UNSCHEDULED',
};

/** EX-36 : jours de calendrier entre aujourd'hui et la dernière date préparable. */
const PREPARE_DAYS = 7;

type Prepared = Record<number, AttendanceStatus>;
const NONE: Prepared = {};

const id = (text: string | undefined) => (/^\d+$/.test(text ?? '') ? Number(text) : 0);

export const useRollCallTarget = (params: { creneau?: string; groupe?: string; date?: string }) => {
  const slotId = id(params.creneau);
  const groupId = id(params.groupe);
  const date = isIsoDate(params.date ?? '') ? (params.date ?? '') : '';
  const today = toIsoDate(new Date());
  // Ouverture de l'écran, lue une fois (CONV-11) : heure d'un appel sans créneau, et mode.
  const [opened] = useState(() => {
    const now = new Date();
    return { date: toIsoDate(now), time: toLocalTime(now) };
  });
  // EX-36 : une séance se prépare jusqu'au jour d'ouverture + 7 jours inclus (comme canPrepare).
  const horizon = isoFromDay(dayNumber(opened.date) + PREPARE_DAYS);
  const openedAt = opened.time;
  const { slot, loaded: slotLoaded, loadFailed: slotFailed } = useSlot(slotId);
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const season = seasons?.find((s) => s.isActive) ?? null;
  const seasonId = slotId > 0 ? (slot?.seasonId ?? null) : (season?.id ?? null);
  const { groups, loadFailed: groupsFailed } = useGroups(seasonId);
  const db = useDatabase();
  const { draft, readId, loaded: draftLoaded, loadFailed: draftFailed } = useDraft();
  const { sessionState } = useRollCall();
  // Lecture de la séance (RM-05, EX-36) rangée avec sa clé (créneau, date) : seule celle de la clé
  // courante compte, jamais celle de la séance précédente quand les paramètres changent (055b).
  // `state` : `undefined` tant qu'il n'est pas lu, `null` sans séance.
  const checkId = slot && date && isSlotDate(slot, date, date) ? slot.id : null;
  const checkKey = `${checkId}|${date}`;
  type Check = { key: string; state?: SessionState | null; prepared: Prepared; failed: boolean };
  const [check, setCheck] = useState<Check | null>(null);
  const current = check?.key === checkKey ? check : null;
  const state = current?.state;
  const prepared = current?.prepared ?? NONE;
  const checkFailed = current?.failed ?? false;

  // Groupes appelés (RM-03, ticket 052b1), figés une fois par appel (créneau ou groupe, date).
  const [fixed, setFixed] = useState<{ key: string; groups: Group[]; mode: RollCallMode } | null>(
    null,
  );
  // Groupes rendus par la dernière écriture du brouillon, valables jusqu'à la relecture suivante.
  type Written = { key: string; groups: Group[]; seen: number };
  const [written, setWritten] = useState<Written | null>(null);
  const callKey = `${slotId}|${groupId}|${date}`;
  const frozen = fixed?.key === callKey ? fixed.groups : null;
  const frozenMode = fixed?.key === callKey ? fixed.mode : null;
  const active = (gid: number) => groups?.some((g) => g.id === gid) ?? false;
  const linked = (gid: number) => !slot || slot.groups.some((g) => g.id === gid);
  const call =
    slotId > 0
      ? slot && { slotId: slot.id, groupIds: [], date }
      : { slotId: null, groupIds: [groupId], date };
  const ownDraft = draft && call && sameCall(draft, call) ? draft : null;
  // Brouillon de cet appel (rendu par l'écriture, ou lu) : ses groupes. Sans brouillon : les groupes
  // figés à l'ouverture encore actifs et liés (un groupe lié ensuite n'entre pas, un groupe archivé
  // sort) ; avant le figeage, ceux du créneau ou le groupe choisi.
  const opening = slot ? slot.groups : (groups?.filter((g) => g.id === groupId) ?? []);
  const fromWrite = written?.key === callKey && written.seen === readId ? written.groups : null;
  const called =
    fromWrite ??
    ownDraft?.groups ??
    (frozen ?? opening).filter((g) => active(g.id) && linked(g.id));
  // Groupe de l'ajout : le premier appelé actif et lié dans l'ordre des sections, à défaut actif ;
  // sinon introuvable.
  const ordered = sortGroups(called);
  const group =
    ordered.find((g) => active(g.id) && linked(g.id)) ?? ordered.find((g) => active(g.id));

  // Sans brouillon de cet appel (lu) : un brouillon commencé se reprend ou s'abandonne (054b4).
  const fresh = draftLoaded && !ownDraft;
  // EX-36, Q3 : séance de créneau pas commencée à l'ouverture, sans brouillon de cet appel (un
  // brouillon déjà écrit reste un appel). Connu une fois l'état de la séance lu.
  const preparable =
    !!slot &&
    fresh &&
    state !== undefined &&
    canPrepare({ slotId: slot.id, date, startTime: slot.startTime }, state, opened);
  const mode: RollCallMode = frozenMode ?? (preparable ? 'prepare' : 'call');
  const refused = state && (state === 'recorded' || fresh) ? REFUSED[state] : undefined;
  let problem: TargetProblem | undefined;
  let pending = false;
  if (!date || (slotId === 0 && groupId === 0)) problem = 'NOT_FOUND';
  else if (slotId > 0) {
    if (slotLoaded && slot === null) problem = 'NOT_FOUND';
    // L'enregistrement exige la saison active : refusé ici plutôt qu'après l'appel.
    else if (slot && seasons !== null && slot.seasonId !== season?.id) problem = 'NOT_FOUND';
    // Saisons lues avant tout autre refus : aucun refus ne s'affiche puis ne change. Ordre de
    // l'enregistrement (054b4), sauf les groupes (après les bornes de la saison) et SEC-10
    // (contrôlé pour une séance préparée seulement : lecture en échec). Avec le brouillon de cet
    // appel, seul « déjà enregistrée » le refuse (Q18).
    else if (slot && season && fresh && (date < season.startDate || date > season.endDate))
      problem = 'DATE_OUTSIDE_SEASON';
    // Un jour du créneau, futur compris (EX-36) ; au-delà de 7 jours, refusé après l'état.
    else if (slot && seasons !== null && !isSlotDate(slot, date, date))
      problem = 'NOT_A_SLOT_SESSION';
    else if (slot && seasons !== null && groups !== null && !group) problem = 'NOT_FOUND';
    else if (seasons !== null && refused) problem = refused;
    // Gardé comme les autres refus : rien ne s'affiche avant l'état, puis ne change.
    else if (slot && seasons !== null && state !== undefined && date > horizon)
      problem = 'SESSION_NOT_PREPARABLE';
    // Plus de groupes que l'appel n'en écrit : refusé dès l'ouverture (052b2 : code propre), une
    // fois l'état de la séance écarté.
    else if (state !== undefined && groups !== null && called.length > ROLL_CALL_GROUPS_MAX)
      problem = 'NOT_FOUND';
    else pending = !slot || seasons === null || groups === null || state === undefined;
  } else if (seasons !== null && season === null) problem = 'NOT_FOUND';
  else if (groups !== null && !group) problem = 'NOT_FOUND';
  else if (date > today) problem = 'DATE_IN_FUTURE';
  else if (season && (date < season.startDate || date > season.endDate))
    problem = 'DATE_OUTSIDE_SEASON';
  else pending = groups === null;
  // Le brouillon d'un autre appel ne bloque pas une préparation (ticket 055, en attente du
  // porteur) : attendu tant que l'état de la séance, donc le mode, n'est pas connu.
  if (!problem && draft && call && !ownDraft) {
    if (slotId > 0 && state === undefined && !frozenMode) pending = true;
    else if (mode === 'call') problem = 'DRAFT_IN_PROGRESS';
  }
  if (!problem && !draftLoaded) pending = true;

  // RM-05 : état lu une fois par séance (créneau, date) ; après l'enregistrement, les rechargements
  // ne le relisent pas, sinon « déjà enregistrée » remplacerait « Appel enregistré ». EX-36 (055b) :
  // statuts d'une séance préparée lus ensuite (`get` : membres encore inscrits ; ligne modifiée
  // hors de l'appli refusée, SEC-10), sous la même clé, jamais relus (ni après le brouillon).
  const checked = useRef<string | null>(null);
  useEffect(() => {
    if (checkId === null || db === null || checked.current === checkKey) return;
    checked.current = checkKey;
    const read = async (): Promise<Check> => {
      const found = await sessionState(checkId, date);
      if (found !== 'prepared')
        return { key: checkKey, state: found, prepared: NONE, failed: false };
      const view = await sessionStatesRepo(db, opened).get(checkId, date);
      const kept = view.state === 'prepared' ? view.statuses : [];
      const statuses = Object.fromEntries(kept.map((x) => [x.memberId, x.status]));
      return { key: checkKey, state: view.state, prepared: statuses, failed: false };
    };
    read().then(setCheck, () => {
      log('SESSION_STATE_FAILED', { slotId: checkId });
      setCheck({ key: checkKey, prepared: NONE, failed: true });
    });
  }, [checkId, checkKey, date, db, opened, sessionState]);

  // État dérivé pendant le rendu (clé de l'appel) : figé dès que l'appel peut se faire.
  if (!problem && !pending && group && frozen === null)
    setFixed({ key: callKey, groups: copy(called), mode });
  /** Écriture du brouillon réussie : ses groupes font foi jusqu'à la relecture du brouillon. */
  const lastRead = useRef(readId);
  useEffect(() => {
    lastRead.current = readId;
  }, [readId]);
  const draftWritten = useCallback(
    (list: Group[]) => setWritten({ key: callKey, groups: copy(list), seen: lastRead.current }),
    [callKey],
  );

  const startedAt = ownDraft ? ownDraft.startedAt : openedAt;
  const target: RollCallTarget | null =
    !problem && !pending && group && frozen
      ? {
          slotId: slot ? slot.id : null,
          group: { id: group.id, name: group.name },
          slotName: slot?.name || null,
          groups: copy(called),
          date,
          startTime: slot ? slot.startTime : startedAt,
          place: slot ? slot.place : null,
          startedAt,
          draft: ownDraft,
          mode,
          prepared,
        }
      : null;
  // Titre (EX-34, ticket 052c) : nom du créneau, sinon les groupes appelés joints, ceux des
  // sections. L'écran le recalcule sur les groupes affichés dès que l'appel est prêt.
  const titled = target ? target.groups : (frozen ?? called);
  const title =
    slot?.name || (titled.length > 0 ? joinFr(sortGroups(titled).map((g) => g.name)) : null);
  return {
    target,
    /** Titre de l'écran dès qu'il est connu, même en cas de refus (avant que l'appel soit prêt). */
    title,
    problem,
    /** Le brouillon d'un autre appel, quand il bloque celui-ci (« Reprendre l'appel »). */
    blockingDraft: problem === 'DRAFT_IN_PROGRESS' ? draft : null,
    loadFailed: slotFailed || seasonsFailed || groupsFailed || checkFailed || draftFailed,
    draftWritten,
  };
};
