// Statuts et commentaire de l'appel en mode `call` (EX-10, EX-14), sortis de l'écran d'appel au
// ticket 055b. Tous les inscrits démarrent à Présent ; un brouillon de cet appel est repris tel
// quel, une seule fois par appel. Écritures du brouillon en file (052b1) : une réussite rend ses
// groupes ; un échec ne change rien. « Enregistrer » attend la file ; rien n'est écrit après un
// enregistrement réussi.
import { useEffect, useRef, useState } from 'react';
import { labels } from '@/config/libelles';
import type { AttendanceStatus } from '@/domain/validation';
import type { RollCallTarget } from '@/hooks/useRollCallTarget';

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

  // EX-14 : un brouillon de cet appel est repris tel quel, une seule fois par appel.
  const resumed = useRef<string | null>(null);
  const ownDraft = target?.draft ?? null;
  useEffect(() => {
    if (targetKey === null || resumed.current === targetKey) return;
    resumed.current = targetKey;
    if (!ownDraft) return;
    setStatuses(ownDraft.statuses);
    setComment(ownDraft.comment ?? '');
  }, [targetKey, ownDraft]);

  const draftTarget = target && {
    slotId: target.slotId,
    groupIds: calledIds ?? [],
    date: target.date,
    startedAt: target.startedAt,
  };
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const recordedDone = useRef(false);
  const writeDraft = (write: () => Promise<Group[] | null>) => {
    const run = writes.current.then(() => (recordedDone.current ? null : write()));
    writes.current = run.catch(() => undefined);
    run.then(
      (written) => {
        if (written) draftWritten(written);
        setFormError((f) => (f === labels.draft.writeFailed ? undefined : f));
      },
      (e) => {
        if ((e as { code?: string } | null)?.code === 'COMMENT_TOO_LONG')
          setCommentError(labels.errors.COMMENT_TOO_LONG);
        else setFormError(labels.draft.writeFailed);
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

  /** Préparation dont la séance a commencé (055) : ses statuts passent à l'appel et au brouillon. */
  const start = (prepared: Statuses) => {
    setStatuses(prepared);
    for (const [id, status] of Object.entries(prepared))
      if (draftTarget) writeDraft(() => draft.setStatus(draftTarget, Number(id), status));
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
