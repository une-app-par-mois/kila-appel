// Quel appel ouvre l'écran (EX-09, EX-17, EX-39) : `?creneau=&date=` (séance d'un créneau) ou
// `?groupe=&date=` (appel sans créneau, à l'heure d'ouverture : décision du porteur du 2026-11-27).
// Ce qui ne peut pas s'enregistrer est refusé dès l'ouverture, pas après l'appel. Un brouillon
// (EX-14) de cet appel est repris ; celui d'un autre appel bloque (décision du 2026-11-27).
// Groupes appelés (RM-03, ticket 052b1) : fixés une fois par appel, quand tout est chargé.
import { useCallback, useEffect, useRef, useState } from 'react';
import { joinFr } from '@/config/libelles/outils';
import { type RollCallDraft, sameCall } from '@/data/draftsRepo';
import { log } from '@/data/log';
import { sortGroups } from '@/domain/attendance';
import { isIsoDate, toIsoDate, toLocalTime } from '@/domain/formats';
import { isSlotDate } from '@/domain/occurrences';
import type { SessionState } from '@/domain/reminders';
import { ROLL_CALL_GROUPS_MAX } from '@/domain/validation';
import { useGroups } from '@/hooks/useGroups';
import { useDraft, useRollCall } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlot } from '@/hooks/useSlots';

type Group = { id: number; name: string };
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
  | 'DRAFT_IN_PROGRESS';

/** RM-05, EX-38 (054b4) : état de séance refusé à l'ouverture ; une séance préparée se reprend. */
const REFUSED: Partial<Record<SessionState, TargetProblem>> = {
  recorded: 'ALREADY_RECORDED',
  cancelled: 'SESSION_CANCELLED',
  unscheduled: 'SESSION_UNSCHEDULED',
};

const id = (text: string | undefined) => (/^\d+$/.test(text ?? '') ? Number(text) : 0);

export const useRollCallTarget = (params: { creneau?: string; groupe?: string; date?: string }) => {
  const slotId = id(params.creneau);
  const groupId = id(params.groupe);
  const date = isIsoDate(params.date ?? '') ? (params.date ?? '') : '';
  const today = toIsoDate(new Date());
  // Heure d'un appel sans créneau : celle de l'ouverture de l'écran, figée ensuite.
  const [openedAt] = useState(() => toLocalTime(new Date()));
  const { slot, loaded: slotLoaded, loadFailed: slotFailed } = useSlot(slotId);
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const season = seasons?.find((s) => s.isActive) ?? null;
  const seasonId = slotId > 0 ? (slot?.seasonId ?? null) : (season?.id ?? null);
  const { groups, loadFailed: groupsFailed } = useGroups(seasonId);
  const { sessionState } = useRollCall();
  const { draft, readId, loaded: draftLoaded, loadFailed: draftFailed } = useDraft();
  // État de la séance (RM-05) : `undefined` tant qu'il n'est pas lu, `null` sans séance.
  const [state, setState] = useState<SessionState | null | undefined>(undefined);
  const [checkFailed, setCheckFailed] = useState(false);

  // Groupes appelés (RM-03, ticket 052b1), figés une fois par appel (créneau ou groupe, date).
  const [fixed, setFixed] = useState<{ key: string; groups: Group[] } | null>(null);
  // Groupes rendus par la dernière écriture du brouillon, valables jusqu'à la relecture suivante.
  type Written = { key: string; groups: Group[]; seen: number };
  const [written, setWritten] = useState<Written | null>(null);
  const callKey = `${slotId}|${groupId}|${date}`;
  const frozen = fixed?.key === callKey ? fixed.groups : null;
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
  const refused = state && (state === 'recorded' || fresh) ? REFUSED[state] : undefined;
  let problem: TargetProblem | undefined;
  let pending = false;
  if (!date || (slotId === 0 && groupId === 0)) problem = 'NOT_FOUND';
  else if (slotId > 0) {
    if (slotLoaded && slot === null) problem = 'NOT_FOUND';
    // L'enregistrement exige la saison active : refusé ici plutôt qu'après l'appel.
    else if (slot && seasons !== null && slot.seasonId !== season?.id) problem = 'NOT_FOUND';
    // Saisons lues avant tout autre refus : aucun refus ne s'affiche puis ne change. Ordre de
    // l'enregistrement (054b4), sauf les groupes (après les bornes de la saison) et SEC-10 (non
    // contrôlé ici). Avec le brouillon de cet appel, seul « déjà enregistrée » le refuse (Q18).
    else if (slot && season && fresh && (date < season.startDate || date > season.endDate))
      problem = 'DATE_OUTSIDE_SEASON';
    else if (slot && seasons !== null && !isSlotDate(slot, date, today))
      problem = 'NOT_A_SLOT_SESSION';
    else if (slot && seasons !== null && groups !== null && !group) problem = 'NOT_FOUND';
    else if (seasons !== null && refused) problem = refused;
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
  if (!problem && draft && call && !ownDraft) problem = 'DRAFT_IN_PROGRESS';
  if (!problem && !draftLoaded) pending = true;

  // RM-05 : état lu une fois par séance (créneau, date) ; après l'enregistrement, les rechargements
  // ne le relisent pas, sinon « déjà enregistrée » remplacerait « Appel enregistré ».
  const checkId = slot && date && isSlotDate(slot, date, today) ? slot.id : null;
  const checked = useRef<string | null>(null);
  useEffect(() => {
    const key = `${checkId}|${date}`;
    if (checkId === null || checked.current === key) return;
    checked.current = key;
    setState(undefined);
    setCheckFailed(false);
    sessionState(checkId, date).then(setState, () => {
      log('SESSION_STATE_FAILED', { slotId: checkId });
      setCheckFailed(true);
    });
  }, [checkId, date, sessionState]);

  // État dérivé pendant le rendu (clé de l'appel) : figé dès que l'appel peut se faire.
  if (!problem && !pending && group && frozen === null)
    setFixed({ key: callKey, groups: copy(called) });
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
