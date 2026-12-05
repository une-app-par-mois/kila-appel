// État d'une séance de créneau pour les écrans (F-13, ticket 054a ; écrans aux 055 à 057). Même
// contrat que useSlots : une action qui échoue est relayée à l'écran, sans notification ; après
// chaque écriture réussie, tout écran ouvert recharge et les relances se recalculent
// (notifyDataChanged, EX-28). L'heure passée au dépôt est lue au moment de l'action (CONV-11),
// jamais celle du dernier rendu : la fenêtre de préparation se joue à la minute (EX-36).
import { useCallback, useMemo } from 'react';
import { DataError } from '@/data/errors';
import { type SessionStateView, sessionStatesRepo } from '@/data/sessionStatesRepo';
import { toIsoDate, toLocalTime } from '@/domain/formats';
import type { LocalNow } from '@/domain/occurrences';
import type { MemberStatus } from '@/domain/validation';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

type Repo = ReturnType<typeof sessionStatesRepo>;

/** Date et heure locales de l'appareil, lues à l'appel (comme l'appel en cours, useRollCall). */
const localNow = (): LocalNow => {
  const now = new Date();
  return { date: toIsoDate(now), time: toLocalTime(now) };
};

const never = () => false;
const always = () => true;

/** Séance d'un créneau à une date : son état, ses statuts préparés, et ses actions. */
export const useSessionState = (slotId: number, date: string) => {
  const db = useDatabase();
  // La lecture ne dépend pas de l'heure : elle ne se relance pas à chaque minute.
  const load = useMemo(
    () => (db ? () => sessionStatesRepo(db, localNow()).get(slotId, date) : null),
    [db, slotId, date],
  );
  const {
    value: session,
    loaded,
    loadFailed,
  } = useLoaded<SessionStateView>(load, 'SESSION_STATE_LOAD_FAILED', { slotId });

  /**
   * Écrit, prévient les écrans, puis efface la copie de secours si le résultat de l'écriture le
   * demande (`erases`, ABS-05, 111o) : sans l'attendre, jamais sur une écriture en échec.
   */
  const change = useCallback(
    async <T>(action: (r: Repo) => Promise<T>, erases: (result: T) => boolean): Promise<void> => {
      if (!db) throw new DataError('DB_NOT_READY');
      const result = await action(sessionStatesRepo(db, localNow()));
      notifyDataChanged();
      if (erases(result)) void afterErasingChange(db);
    },
    [db],
  );
  /**
   * EX-36 : préparation entière, écrite à l'appui sur « Enregistrer la préparation » (Q12) ;
   * efface la copie si elle en remplace une autre.
   */
  const prepare = useCallback(
    (statuses: MemberStatus[]) =>
      change(
        (r) => r.prepare(slotId, date, statuses),
        ({ replaced }) => replaced,
      ),
    [change, slotId, date],
  );
  // Annuler ou non planifier garde les statuts : rien n'est effacé (111o).
  const cancel = useCallback(
    () => change((r) => r.cancel(slotId, date), never),
    [change, slotId, date],
  );
  const unschedule = useCallback(
    () => change((r) => r.unschedule(slotId, date), never),
    [change, slotId, date],
  );
  // EX-38 : rétablir peut effacer des présences : la copie l'est toujours (111o).
  const restore = useCallback(
    () => change((r) => r.restore(slotId, date), always),
    [change, slotId, date],
  );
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
