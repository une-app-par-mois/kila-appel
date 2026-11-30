// État d'une séance de créneau pour les écrans (F-13, ticket 054a ; écrans aux 055 à 057). Même
// contrat que useSlots : une action qui échoue est relayée à l'écran, sans notification ; après
// chaque écriture réussie, tout écran ouvert recharge et les relances se recalculent
// (notifyDataChanged, EX-28). L'heure passée au dépôt est celle du moment de l'action (CONV-11).
import { useCallback, useMemo, useRef } from 'react';
import { DataError } from '@/data/errors';
import { type SessionStateView, sessionStatesRepo } from '@/data/sessionStatesRepo';
import type { MemberStatus } from '@/domain/validation';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { useLocalNow } from '@/hooks/useLocalNow';

type Repo = ReturnType<typeof sessionStatesRepo>;

/** Séance d'un créneau à une date : son état, ses statuts préparés, et ses actions. */
export const useSessionState = (slotId: number, date: string) => {
  const db = useDatabase();
  const now = useLocalNow();
  // La lecture ne dépend pas de l'heure : elle ne se relance pas à chaque minute.
  const nowRef = useRef(now);
  nowRef.current = now;
  const load = useMemo(
    () => (db ? () => sessionStatesRepo(db, nowRef.current).get(slotId, date) : null),
    [db, slotId, date],
  );
  const {
    value: session,
    loaded,
    loadFailed,
  } = useLoaded<SessionStateView>(load, 'SESSION_STATE_LOAD_FAILED', { slotId });

  const change = useCallback(
    async (action: (r: Repo) => Promise<void>): Promise<void> => {
      if (!db) throw new DataError('DB_NOT_READY');
      await action(sessionStatesRepo(db, nowRef.current));
      notifyDataChanged();
    },
    [db],
  );
  /** EX-36 : préparation entière, écrite à l'appui sur « Enregistrer la préparation » (Q12). */
  const prepare = useCallback(
    (statuses: MemberStatus[]) => change((r) => r.prepare(slotId, date, statuses)),
    [change, slotId, date],
  );
  const cancel = useCallback(() => change((r) => r.cancel(slotId, date)), [change, slotId, date]);
  const unschedule = useCallback(
    () => change((r) => r.unschedule(slotId, date)),
    [change, slotId, date],
  );
  const restore = useCallback(() => change((r) => r.restore(slotId, date)), [change, slotId, date]);
  return {
    session,
    /** Lu au moins une fois : un état nul veut alors dire « aucune séance en base ». */
    loaded,
    loadFailed,
    prepare,
    cancel,
    unschedule,
    restore,
  };
};
