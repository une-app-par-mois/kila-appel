// Erreurs des dépôts : un code, jamais une donnée (ABS-04), comme InputError pour les saisies.
export type DataErrorCode =
  | 'NOT_FOUND'
  | 'SESSIONS_OUTSIDE_SEASON'
  | 'SLOT_DATES_OUTSIDE_SEASON'
  | 'ENROLLMENTS_OUTSIDE_SEASON'
  // Ticket 067 : l'appel en cours sortirait des nouvelles dates de sa saison.
  | 'DRAFT_OUTSIDE_SEASON'
  | 'ALREADY_ENROLLED'
  | 'ALREADY_RECORDED'
  | 'NOT_ENROLLED'
  | 'NOT_A_SLOT_SESSION'
  | 'DRAFT_IN_PROGRESS'
  // F-13 (ticket 054a) : état de la séance ; SESSION_NOT_STARTED sert à l'enregistrement (054c).
  | 'SESSION_CANCELLED'
  | 'SESSION_UNSCHEDULED'
  | 'SESSION_NOT_PREPARABLE'
  | 'SESSION_NOT_STARTED'
  | 'DB_NOT_READY'
  | 'RESTORE_FAILED'
  | 'ACTIVE_SEASON'
  | 'RETENTION_INVALID'
  | 'ALERT_THRESHOLD_INVALID'
  | 'REMINDER_DELAY_INVALID'
  | 'NOT_PURGEABLE';

export class DataError extends Error {
  constructor(readonly code: DataErrorCode) {
    super(`Données : ${code}`);
    this.name = 'DataError';
  }
}

/** Une modification qui ne touche aucune ligne vise un élément introuvable. */
export const expectChanged = ({ changes }: { changes: number }): void => {
  if (changes === 0) throw new DataError('NOT_FOUND');
};

/** Une ligne lue doit exister. */
export const expectFound = <T>(row: T | undefined): T => {
  if (row === undefined) throw new DataError('NOT_FOUND');
  return row;
};
