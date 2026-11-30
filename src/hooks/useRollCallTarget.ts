// Quel appel ouvre l'écran (EX-09, EX-17, EX-39) : `?creneau=&date=` (séance d'un créneau) ou
// `?groupe=&date=` (appel sans créneau, à l'heure d'ouverture : décision du porteur du 2026-11-27).
// Ce qui ne peut pas s'enregistrer est refusé dès l'ouverture, pas après l'appel. Un brouillon
// (EX-14) de cet appel est repris ; celui d'un autre appel bloque (décision du 2026-11-27).
// Groupes appelés (RM-03, ticket 052b1) : fixés une fois par appel, quand tout est chargé.
import { useCallback, useEffect, useRef, useState } from 'react';
import { type RollCallDraft, sameCall } from '@/data/draftsRepo';
import { isIsoDate, toIsoDate, toLocalTime } from '@/domain/formats';
import { isSlotDate } from '@/domain/occurrences';
import { ROLL_CALL_GROUPS_MAX } from '@/domain/validation';
import { useGroups } from '@/hooks/useGroups';
import { useDraft, useRollCall } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlot } from '@/hooks/useSlots';

type Group = { id: number; name: string };

export type RollCallTarget = {
  slotId: number | null;
  /** Groupe affiché (titre, ajout d'un membre) : premier appelé actif et lié, sinon actif. */
  group: Group;
  /**
   * Groupes appelés, figés à l'ouverture (groupes actifs du créneau par nom puis identifiant, ou le
   * groupe choisi) ; tant qu'aucun brouillon n'existe, ceux encore actifs et liés. Dès qu'un
   * brouillon de cet appel existe (repris, ou demandé par l'écran : `lockToDraft` à l'envoi de la
   * première écriture), ses groupes, archivés ou retirés compris, jusqu'à la sortie de l'écran,
   * enregistrement compris ; `releaseLock` les libère si l'écriture est refusée sans brouillon lu.
   * Un groupe lié au créneau pendant l'appel n'y entre jamais.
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
  | 'DRAFT_IN_PROGRESS';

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
  const { isRecorded } = useRollCall();
  const { draft, loaded: draftLoaded, loadFailed: draftFailed } = useDraft();
  const [recorded, setRecorded] = useState<boolean | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);

  // Groupes appelés (RM-03, ticket 052b1), figés une fois par appel (créneau ou groupe, date).
  type Fixed = { key: string; groups: Group[]; locked: boolean };
  const [fixed, setFixed] = useState<Fixed | null>(null);
  const callKey = `${slotId}|${groupId}|${date}`;
  const frozen = fixed?.key === callKey ? fixed.groups : null;
  const locked = frozen !== null && fixed?.locked === true;
  const active = (gid: number) => groups?.some((g) => g.id === gid) ?? false;
  const linked = (gid: number) => !slot || slot.groups.some((g) => g.id === gid);
  const call =
    slotId > 0
      ? slot && { slotId: slot.id, groupIds: [], date }
      : { slotId: null, groupIds: [groupId], date };
  const ownDraft = draft && call && sameCall(draft, call) ? draft : null;
  // Brouillon de cet appel : ses groupes, archivés ou retirés depuis compris, puis verrouillés.
  // Sans brouillon : les groupes figés à l'ouverture encore actifs et liés (un groupe lié ensuite
  // n'entre pas, un groupe archivé sort) ; avant le figeage, ceux du créneau ou le groupe choisi.
  const opening = slot ? slot.groups : (groups?.filter((g) => g.id === groupId) ?? []);
  const called =
    locked && frozen
      ? frozen
      : ownDraft
        ? ownDraft.groups
        : (frozen ?? opening).filter((g) => active(g.id) && linked(g.id));
  // Groupe affiché : le premier groupe appelé actif et lié, à défaut actif ; sinon introuvable.
  const group =
    called.find((g) => active(g.id) && linked(g.id)) ?? called.find((g) => active(g.id));

  let problem: TargetProblem | undefined;
  let pending = false;
  if (!date || (slotId === 0 && groupId === 0)) problem = 'NOT_FOUND';
  else if (slotId > 0) {
    if (slotLoaded && slot === null) problem = 'NOT_FOUND';
    // L'enregistrement exige la saison active : refusé ici plutôt qu'après l'appel.
    else if (slot && seasons !== null && slot.seasonId !== season?.id) problem = 'NOT_FOUND';
    else if (slot && !isSlotDate(slot, date, today)) problem = 'NOT_A_SLOT_SESSION';
    else if (slot && groups !== null && !group) problem = 'NOT_FOUND';
    // Plus de groupes que l'appel n'en écrit : refusé dès l'ouverture (052b2 : code propre).
    else if (groups !== null && called.length > ROLL_CALL_GROUPS_MAX) problem = 'NOT_FOUND';
    else if (recorded) problem = 'ALREADY_RECORDED';
    else pending = !slot || seasons === null || groups === null || recorded === null;
  } else if (seasons !== null && season === null) problem = 'NOT_FOUND';
  else if (groups !== null && !group) problem = 'NOT_FOUND';
  else if (date > today) problem = 'DATE_IN_FUTURE';
  else if (season && (date < season.startDate || date > season.endDate))
    problem = 'DATE_OUTSIDE_SEASON';
  else pending = groups === null;
  if (!problem && draft && call && !ownDraft) problem = 'DRAFT_IN_PROGRESS';
  if (!problem && !draftLoaded) pending = true;

  // RM-05 : vérifié une fois par séance (créneau, date) ; après l'enregistrement, les rechargements
  // ne le refont pas, sinon « déjà enregistrée » remplacerait « Appel enregistré ».
  const checkId = slot && date && isSlotDate(slot, date, today) ? slot.id : null;
  const checked = useRef<string | null>(null);
  useEffect(() => {
    const key = `${checkId}|${date}`;
    if (checkId === null || checked.current === key) return;
    checked.current = key;
    setRecorded(null);
    isRecorded(checkId, date).then(setRecorded, () => setCheckFailed(true));
  }, [checkId, date, isRecorded]);

  // État dérivé pendant le rendu (clé de l'appel) : verrouillé sur le brouillon repris, sinon figé
  // dès que l'appel peut se faire.
  const copy = (list: Group[]) => list.map(({ id, name }) => ({ id, name }));
  if (ownDraft && !locked) setFixed({ key: callKey, groups: copy(ownDraft.groups), locked: true });
  else if (!problem && !pending && group && frozen === null)
    setFixed({ key: callKey, groups: copy(called), locked: false });
  /** Écriture qui crée le brouillon avec ces groupes, envoyée : ils sont verrouillés aussitôt. */
  const lockToDraft = useCallback(
    (ids: readonly number[]) =>
      setFixed((f) =>
        f && f.key === callKey && !f.locked
          ? { key: f.key, groups: f.groups.filter((g) => ids.includes(g.id)), locked: true }
          : f,
      ),
    [callKey],
  );
  /**
   * Écriture refusée (NOT_FOUND) sans brouillon lu (abandonné, ou effacé avec un de ses groupes) :
   * le verrou est levé, les groupes redeviennent ceux encore actifs et liés, comme un nouvel appel.
   */
  const hasDraft = ownDraft !== null;
  const releaseLock = useCallback(
    () =>
      setFixed((f) =>
        f && f.key === callKey && f.locked && !hasDraft ? { ...f, locked: false } : f,
      ),
    [callKey, hasDraft],
  );

  const startedAt = ownDraft ? ownDraft.startedAt : openedAt;
  const target: RollCallTarget | null =
    !problem && !pending && group && frozen
      ? {
          slotId: slot ? slot.id : null,
          group: { id: group.id, name: group.name },
          groups: copy(called),
          date,
          startTime: slot ? slot.startTime : startedAt,
          place: slot ? slot.place : null,
          startedAt,
          draft: ownDraft,
        }
      : null;
  return {
    target,
    /** Nom du groupe dès qu'il est connu (titre de l'écran, même en cas de refus). */
    groupName: group?.name ?? null,
    problem,
    /** Le brouillon d'un autre appel, quand il bloque celui-ci (« Reprendre l'appel »). */
    blockingDraft: problem === 'DRAFT_IN_PROGRESS' ? draft : null,
    loadFailed: slotFailed || seasonsFailed || groupsFailed || checkFailed || draftFailed,
    lockToDraft,
    releaseLock,
  };
};
