// Frise de l'accueil (F-12, EX-35, ticket 060) : relue à chaque minute (useLocalNow) et après
// chaque écriture (notifyDataChanged, via useLoaded) ; les pastilles restent affichées pendant la
// relecture. Échec : journal STRIP_LOAD_FAILED, sans donnée (ABS-04).
import { useMemo } from 'react';
import { loadStrip } from '@/data/stripRepo';
import type { LocalNow } from '@/domain/occurrences';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

export const useStrip = (now: LocalNow) => {
  const db = useDatabase();
  const { date, time } = now;
  const load = useMemo(() => (db ? () => loadStrip(db, { date, time }) : null), [db, date, time]);
  const { value, loadFailed } = useLoaded(load, 'STRIP_LOAD_FAILED', {}, true);
  return { strip: value, loadFailed };
};
