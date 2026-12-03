// Lecture ciblée de l'identifiant d'une séance enregistrée (EX-09, EX-18, ticket 081b) : le bouton
// « Voir la séance » de la carte de l'accueil ouvre son détail (`/seances/[id]`). À part de
// `sessionsRepo` (taille du fichier) et du chemin des relances (`reminderSessions`). Lecture seule,
// requête paramétrée (SEC-05).
import type { Db } from '@/data/db';
import { isIsoDate } from '@/domain/formats';
import { isId } from '@/domain/validation';

/** Séance enregistrée du créneau à cette date (RM-05 : une au plus) ; `null` sinon ou si invalide. */
export const recordedSessionId = async (
  db: Db,
  slotId: number,
  date: string,
): Promise<number | null> => {
  if (!isId(slotId) || !isIsoDate(date)) return null;
  const [row] = await db.query<{ id: number }>(
    "SELECT id FROM sessions WHERE slot_id = ? AND date = ? AND state = 'recorded'",
    [slotId, date],
  );
  return row?.id ?? null;
};
