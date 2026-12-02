// Statuts et commentaire de l'appel en mode `call` (EX-10, EX-14), sortis de l'écran d'appel au
// ticket 055b. Statuts de départ, une fois par appel (EX-36, décision du porteur du 2026-11-30) :
// ceux de la séance préparée (Attendu → Présent, Excusé gardé), puis le brouillon de cet appel par-
// dessus, membre par membre, puis Présent pour les autres (inscrits depuis). Écritures du brouillon
// en file (052b1) : une réussite rend ses groupes ; un échec ne change rien. « Enregistrer » attend
// la file ; rien n'est écrit après un enregistrement réussi.
import { useEffect, useRef, useState } from 'react';
import { labels } from '@/config/libelles';
import { sameCall } from '@/data/draftsRepo';
import type { AttendanceStatus } from '@/domain/validation';
import type { useDraft } from '@/hooks/useRollCall';
import type { RollCallTarget } from '@/hooks/useRollCallTarget';
import { errorMessage } from '@/ui/errorMessage';

/**
 * EX-14 (055b) : texte d'un refus du brouillon. Brouillon de cet appel qui ne peut plus être repris
 * (065, Q16) : `notRecordable` ; autre code connu : son message ; erreur inconnue : `writeFailed`.
 * Jamais le texte de l'erreur (ABS-04).
 */
const refusalText = (error: unknown, ownDraft: boolean): string => {
  if (ownDraft && (error as { code?: unknown } | null)?.code === 'DRAFT_IN_PROGRESS')
    return labels.draft.notRecordable;
  const text = errorMessage(error);
  return text === labels.errors.unknown ? labels.draft.writeFailed : text;
};

type Group = { id: number; name: string };
type Statuses = Record<number, AttendanceStatus>;
/**
 * Écritures du brouillon (EX-14), reçues de l'écran d'appel : il lit déjà le brouillon, une seule
 * lecture par écran. Ce hook est autorisé à les faire (staticChecks EX-14, porteur, 2026-12-01).
 * Avec la dernière lecture (`draft`, `readId`, `loadFailed`) : texte d'un refus de la même
 * séance (065).
 */
type DraftWriter = Pick<
  ReturnType<typeof useDraft>,
  'setStatus' | 'setComment' | 'draft' | 'readId' | 'loadFailed'
>;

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
  // 065 : dernière lecture du brouillon, et lecture après laquelle une écriture de cet appel a réussi.
  const lastRead = useRef(draft);
  lastRead.current = draft;
  const wroteAfter = useRef<{ key: string | null; readId: number } | null>(null);
  /**
   * EX-14 (065) : le brouillon qui refuse l'écriture (DRAFT_IN_PROGRESS) est celui de cet appel.
   * Lu : celui de cet appel à la dernière lecture (sameCall ; relu sans pouvoir être repris, il
   * bloque l'écran, useRollCallTarget). Aucun lu : une écriture de cet appel a réussi depuis la
   * dernière lecture (un abandon relit le brouillon) ; sinon, celui d'une autre séance. Lecture
   * en échec : brouillon inconnu, texte générique.
   */
  const ownDraftRefused = () => {
    const { draft: read, readId, loadFailed } = lastRead.current;
    if (loadFailed) return false;
    if (read) return draftTarget !== null && sameCall(read, draftTarget);
    const wrote = wroteAfter.current;
    return wrote !== null && wrote.key === targetKey && wrote.readId === readId;
  };
  const writeDraft = (write: () => Promise<Group[] | null>) => {
    // Lecture connue à la mise en file : une relecture pendant l'écriture ne la rend pas sienne.
    const seen = lastRead.current.readId;
    const run = writes.current.then(() => (recordedDone.current ? null : write()));
    writes.current = run.catch(() => undefined);
    run.then(
      (written) => {
        if (written) {
          draftWritten(written);
          wroteAfter.current = { key: targetKey, readId: seen };
        }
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
        const own = ownDraftRefused();
        // Refus qui ne vient pas de cet appel : l'écriture réussie retenue ne vaut plus.
        if (!own) wroteAfter.current = null;
        refusal.current = refusalText(e, own);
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
