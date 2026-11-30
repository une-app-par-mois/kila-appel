// F-13 : ce que permet chaque état de séance (EX-09, EX-36, EX-38). Domaine pur : l'heure est
// passée en paramètre (CONV-11). `state` est l'état de la séance en base, `null` si aucune séance
// n'existe pour ce créneau et cette date. Les écrans et l'écriture des états viennent aux tickets
// 051 et 054. Minutes de calendrier, jamais d'horodatage : un changement d'heure ne décale rien.
// Les quatre règles ont la même signature, voulue : l'écran les appelle sur la même séance.
// `canCancel` et `canRestore` ne dépendent que de l'état et ignorent l'occurrence.
import {
  checkNow,
  DAY_MIN,
  dayNumber,
  type LocalNow,
  minutes,
  nowMinutes,
  type Occurrence,
  type SessionState,
} from '@/domain/occurrences';

/** EX-36 : 7 jours glissants, en jours de calendrier : jusqu'à aujourd'hui + 7 inclus. */
const PREPARE_HORIZON_DAYS = 7;

const startMinutes = (o: Occurrence) => dayNumber(o.date) * DAY_MIN + minutes(o.startTime);
/** Aucune séance, ou une séance préparée : rien n'est encore enregistré ni annulé. */
const open = (state: SessionState | null) => state === null || state === 'prepared';

/**
 * EX-36 : préparable si rien n'est enregistré ni annulé, si la séance n'a pas commencé et si sa
 * date est au plus aujourd'hui + 7 jours ; le jour même aussi, avant l'heure de début (Q3).
 */
export const canPrepare = (o: Occurrence, state: SessionState | null, now: LocalNow): boolean => {
  checkNow(now);
  return (
    open(state) &&
    startMinutes(o) > nowMinutes(now) &&
    dayNumber(o.date) <= dayNumber(now.date) + PREPARE_HORIZON_DAYS
  );
};

/** EX-36 (Q3), EX-09 : enregistrable à partir de l'heure de début, donc jamais un jour futur. */
export const canRecord = (o: Occurrence, state: SessionState | null, now: LocalNow): boolean => {
  checkNow(now);
  return open(state) && startMinutes(o) <= nowMinutes(now);
};

/**
 * EX-38 (Q5) : annuler ou non planifier tant qu'aucun appel n'est enregistré, séance passée
 * comprise. Une séance annulée devient non planifiée seulement après « Rétablir ».
 */
export const canCancel = (_o: Occurrence, state: SessionState | null, now: LocalNow): boolean => {
  checkNow(now);
  return open(state);
};

/** EX-38 : une séance annulée ou non planifiée se rétablit. */
export const canRestore = (_o: Occurrence, state: SessionState | null, now: LocalNow): boolean => {
  checkNow(now);
  return state === 'cancelled' || state === 'unscheduled';
};
