// Statuts et commentaire de l'appel en mode `call` (EX-10, EX-14), sortis de l'écran d'appel au
// ticket 055b. Statuts de départ, une fois par appel (EX-36, décision du porteur du 2026-11-30) :
// ceux de la séance préparée (Attendu → Présent, Excusé gardé), puis le brouillon de cet appel par-
// dessus, membre par membre, puis Présent pour les autres (inscrits depuis). Écritures du brouillon en file (052b1) : une réussite rend ses
// groupes ; un échec ne change rien. « Enregistrer » attend la file ; rien n'est écrit après un
// enregistrement réussi.
import { useEffect, useRef, useState } from 'react';
import { labels } from '@/config/libelles';
import type { AttendanceStatus } from '@/domain/validation';
import type { RollCallTarget } from '@/hooks/useRollCallTarget';

/**
 * EX-14 (055b) : texte d'un refus du brouillon. Code connu : son message (DRAFT_IN_PROGRESS garde
 * son texte actuel, Q16) ; erreur inconnue : `writeFailed`. Jamais le texte de l'erreur (ABS-04).
 */
const refusalText = (code: unknown): string =>
  typeof code === 'string' && code !== 'unknown' && Object.hasOwn(labels.errors, code)
    ? labels.errors[code as keyof typeof labels.errors]
    : labels.draft.writeFailed;

type Group = { id: number; name: string };
type Statuses = Record<number, AttendanceStatus>;
type DraftCall = { slotId: number | null; groupIds: number[]; date: string; startedAt: string };
/** Écritures du brouillon de l'écran d'appel (seul autorisé à les faire, staticChecks EX-14). */
type DraftWriter = {
  setStatus: (
    call: DraftCall,
    memberId: number,
    status: AttendanceStatus,
  ) => Promise<Group[] | null>;
  setComment: (call: DraftCall, comment: string) => Promise<Group[] | null>;
};

type Options = {
  draft: DraftWriter;
  target: RollCallTarget | null;
  /** Clé de l'appel (créneau et date, ou groupe choisi) : le brouillon est repris une fois par clé. */
  targetKey: string | null;
  /** Groupes appelés, envoyés avec chaque écriture du brouillon. */
  calledIds: number[] | null;
  /** Groupes rendus par une écriture réussie du brouillon (useRollCallTarget). */
  draftWritten: (groups: Group[]) => void;
};

export const useRollCallStatuses = (options: Options) => {
  const { draft, target, targetKey, calledIds, draftWritten } = options;
  const [statuses, setStatuses] = useState<Statuses>({});
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();

  // EX-36, EX-14 : préparation, puis brouillon de cet appel par-dessus, une seule fois par appel.
  const resumed = useRef<string | null>(null);
  const ownDraft = target?.draft ?? null;
  const prepared = target?.prepared ?? {};
  useEffect(() => {
    if (targetKey === null || resumed.current === targetKey) return;
    resumed.current = targetKey;
    setStatuses({ ...prepared, ...ownDraft?.statuses });
    if (ownDraft) setComment(ownDraft.comment ?? '');
  }, [targetKey, ownDraft, prepared]);

  const draftTarget = target && {
    slotId: target.slotId,
    groupIds: calledIds ?? [],
    date: target.date,
    startedAt: target.startedAt,
  };
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const recordedDone = useRef(false);
  // Dernier refus du brouillon affiché : effacé à la prochaine écriture réussie.
  const refusal = useRef<string | undefined>(undefined);
  const writeDraft = (write: () => Promise<Group[] | null>) => {
    const run = writes.current.then(() => (recordedDone.current ? null : write()));
    writes.current = run.catch(() => undefined);
    run.then(
      (written) => {
        if (written) draftWritten(written);
        const shown = refusal.current;
        refusal.current = undefined;
        setFormError((f) => (f === shown ? undefined : f));
      },
      (e) => {
        const code = (e as { code?: unknown } | null)?.code;
        if (code === 'COMMENT_TOO_LONG') {
          setCommentError(labels.errors.COMMENT_TOO_LONG);
          return;
        }
        refusal.current = refusalText(code);
        setFormError(refusal.current);
      },
    );
  };

  /** Un appui sur une ligne : statut gardé à l'écran et écrit dans le brouillon. */
  const setStatus = (memberId: number, next: AttendanceStatus) => {
    setStatuses((s) => ({ ...s, [memberId]: next }));
    if (draftTarget) writeDraft(() => draft.setStatus(draftTarget, memberId, next));
  };

  const changeComment = (value: string) => {
    setComment(value);
    setCommentError(undefined);
    if (draftTarget) writeDraft(() => draft.setComment(draftTarget, value));
  };

  /**
   * Préparation dont la séance a commencé (055) : les statuts affichés passent à l'appel ; ceux qui
   * diffèrent de la préparation enregistrée, Présent compris, vont au brouillon (055b), pour qu'une
   * réouverture (préparation puis brouillon par-dessus) rende les mêmes.
   */
  const start = (shown: Statuses) => {
    setStatuses(shown);
    for (const [id, status] of Object.entries(shown))
      if (draftTarget && status !== (prepared[Number(id)] ?? 'present'))
        writeDraft(() => draft.setStatus(draftTarget, Number(id), status));
  };

  return {
    statusOf: (memberId: number) => statuses[memberId] ?? 'present',
    setStatus,
    comment,
    changeComment,
    commentError,
    setCommentError,
    formError,
    setFormError,
    start,
    /** Attend les écritures du brouillon en cours (avant l'enregistrement). */
    flush: () => writes.current,
    /** Appel enregistré : plus aucune écriture du brouillon. */
    markRecorded: () => {
      recordedDone.current = true;
    },
  };
};
