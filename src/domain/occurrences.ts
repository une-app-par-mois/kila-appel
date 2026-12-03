// Séances calculées à la volée (ADR-004) : un créneau, hebdomadaire ou ponctuel (F-10), et une
// période donnent des dates ; aucune séance n'est créée d'avance (EX-08). Une séance en base porte
// son état (F-13) : enregistrée, annulée ou non planifiée, elle ne réclame plus d'appel ; préparée,
// elle reste due (EX-36, EX-38). Domaine pur : l'heure est passée en paramètre (CONV-11), en date
// et heure locales. Le calcul porte sur des dates de calendrier, jamais sur des horodatages : un
// changement d'heure ne décale aucune séance.

import { isIsoDate } from '@/domain/formats';

export type IsoDate = string; // AAAA-MM-JJ (RM-04)
export type Time = string; // HH:MM

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = lundi … 7 = dimanche
export const WEEKDAYS: readonly Weekday[] = Object.freeze([1, 2, 3, 4, 5, 6, 7] as const);
/** Jour (lu en base ou saisie validée) vers `Weekday` (054b5) ; undefined sinon : réaction à
 * l'appelant. */
export const toWeekday = (value: number | null): Weekday | undefined =>
  WEEKDAYS.find((d) => d === value);
export type WeeklySlot = {
  id: number;
  weekday: Weekday;
  startTime: Time;
  durationMin: number;
  scheduleFrom: IsoDate; // date d'effet de l'horaire actuel (EX-07, EX-08)
};
/**
 * F-10 : créneau du calcul, à deux cas. Hebdomadaire : un jour de semaine, pas de dates.
 * Ponctuel : `weekday` nul, séances à ses `dates` (EX-33). `scheduleFrom` ne vaut que pour
 * l'hebdomadaire. Des dates sur un hebdomadaire (sauvegarde fabriquée) sont ignorées.
 */
type SlotBase = Omit<WeeklySlot, 'weekday'>;
export type SlotSchedule =
  | (SlotBase & { weekday: Weekday; dates?: never })
  | (SlotBase & { weekday: null; dates: readonly IsoDate[] });
export type Season = { startDate: IsoDate; endDate: IsoDate };
export type LocalNow = { date: IsoDate; time: Time };
export type Occurrence = { slotId: number; date: IsoDate; startTime: Time };
export type SessionState = 'recorded' | 'prepared' | 'cancelled' | 'unscheduled';
/** Séance en base avec son état ; `slotId` null : appel sans créneau (EX-39), ignoré ici. */
export type SlotSession = { slotId: number | null; date: IsoDate; state: SessionState };

const DAY_MS = 86_400_000;
export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const INVALID_NOW = 'Date ou heure invalide (RM-04)';

/** `now` vient de l'appelant : vérifié (RM-04). Les créneaux viennent de la base, déjà vérifiés. */
export const checkNow = (now: LocalNow): void => {
  if (!isIsoDate(now.date) || !TIME.test(now.time)) throw new Error(INVALID_NOW);
};
export const DAY_MIN = 1440;

/** Numéro de jour depuis le 1970-01-01 (calendrier, sans fuseau). */
export const dayNumber = (date: IsoDate): number =>
  Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) /
  DAY_MS;
export const isoFromDay = (day: number): IsoDate =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);
// Le 1970-01-01 était un jeudi (4).
const weekdayOf = (day: number): number => ((((day + 3) % 7) + 7) % 7) + 1;

/** Jour de la semaine d'une date, 1 = lundi … 7 = dimanche (en-tête de l'appel). */
export const weekdayOfDate = (date: IsoDate): number => weekdayOf(dayNumber(date));

/**
 * EX-17 : `date` est un jour du créneau, jamais future (décision du 2026-11-27) : pour un
 * hebdomadaire, son jour depuis sa date d'effet ; pour un ponctuel, une de ses dates (EX-33).
 */
export const isSlotDate = (
  slot: { weekday: number | null; scheduleFrom: IsoDate; dates?: readonly IsoDate[] },
  date: IsoDate,
  today: IsoDate,
): boolean =>
  date <= today &&
  (slot.weekday === null
    ? (slot.dates ?? []).includes(date)
    : date >= slot.scheduleFrom && weekdayOfDate(date) === slot.weekday);
export const minutes = (time: Time): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
// Dates ISO : l'ordre alphabétique est l'ordre chronologique.
const later = (a: IsoDate, b: IsoDate): IsoDate => (b.localeCompare(a) > 0 ? b : a);
const earlier = (a: IsoDate, b: IsoDate): IsoDate => (b.localeCompare(a) < 0 ? b : a);

/**
 * EX-08 : dates du créneau entre `from` et `to` inclus, dans la saison, triées. Hebdomadaire :
 * jamais avant la date d'effet de son horaire. Ponctuel (EX-33) : ses dates, sans doublon.
 */
export const slotDates = (
  slot: SlotSchedule,
  season: Season,
  from: IsoDate,
  to: IsoDate,
): IsoDate[] => {
  const low = later(from, season.startDate);
  const high = earlier(to, season.endDate);
  if (slot.weekday === null)
    return [...new Set(slot.dates)].filter((d) => d >= low && d <= high).sort();
  const first = dayNumber(later(low, slot.scheduleFrom));
  const last = dayNumber(high);
  const dates: IsoDate[] = [];
  const offset = (slot.weekday - weekdayOf(first) + 7) % 7;
  for (let day = first + offset; day <= last; day += 7) dates.push(isoFromDay(day));
  return dates;
};

type Timed = Occurrence & { start: number; end: number };

/** Occurrences des créneaux entre deux dates, avec début et fin en minutes absolues. */
const timedOccurrences = (slots: SlotSchedule[], season: Season, from: IsoDate, to: IsoDate) =>
  slots.flatMap((slot) =>
    slotDates(slot, season, from, to).map((date): Timed => {
      const start = dayNumber(date) * DAY_MIN + minutes(slot.startTime);
      return {
        slotId: slot.id,
        date,
        startTime: slot.startTime,
        start,
        end: start + slot.durationMin,
      };
    }),
  );

const byTime = (a: Occurrence, b: Occurrence) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.slotId - b.slotId;
const plain = ({ slotId, date, startTime }: Timed): Occurrence => ({ slotId, date, startTime });
export const nowMinutes = (now: LocalNow) => dayNumber(now.date) * DAY_MIN + minutes(now.time);
const key = (slotId: number | null, date: IsoDate) => `${slotId}|${date}`;

/** Moment d'une séance (EX-09, ticket 081) : titre de la carte de l'accueil. */
export type SessionMoment = 'recorded' | 'live' | 'later' | 'ended';

/**
 * EX-09 : enregistrée (RM-05) d'abord ; sinon en cours du début inclus à la fin exclue (début +
 * durée, minuit passé compris), plus tard (avant le début), ou terminée. Pas de moment « À venir »
 * (un autre jour) : `proposedSession` ne propose jamais une date future ; il reviendra si EX-09
 * change (maquette « États de la carte »).
 */
export const sessionMoment = (
  session: { date: IsoDate; startTime: Time },
  durationMin: number,
  now: LocalNow,
  recorded: boolean,
): SessionMoment => {
  checkNow(now);
  if (recorded) return 'recorded';
  const start = dayNumber(session.date) * DAY_MIN + minutes(session.startTime);
  const t = nowMinutes(now);
  if (t < start) return 'later';
  return t < start + durationMin ? 'live' : 'ended';
};
/** Séances de créneau dans un des états donnés, par clé créneau|date. */
const withState = (sessions: SlotSession[], states: readonly SessionState[]): Set<string> =>
  new Set(
    sessions
      .filter((s) => s.slotId !== null && states.includes(s.state))
      .map((s) => key(s.slotId, s.date)),
  );

/**
 * EX-09 : séance en cours ; sinon la plus proche de maintenant (fin passée ou début à venir plus
 * tard dans la journée, jamais un jour futur), celles du jour d'abord (qui commencent ou finissent
 * aujourd'hui). À égalité, une séance finie passe avant une séance à venir.
 */
const closest = (all: Timed[], now: LocalNow): Timed | undefined => {
  const t = nowMinutes(now);
  const today = dayNumber(now.date);
  const current = all
    .filter((o) => o.start <= t && t < o.end)
    .sort((a, b) => b.start - a.start || a.slotId - b.slotId)[0];
  if (current) return current;
  const distance = (o: Timed) => (t < o.start ? o.start - t : t - o.end);
  const isPast = (o: Timed) => (o.end <= t ? 0 : 1);
  // « Du jour » : commence ou finit aujourd'hui (une séance finie juste après minuit en fait partie).
  const sameDay = all.filter((o) => o.date === now.date || Math.floor(o.end / DAY_MIN) === today);
  return [...(sameDay.length > 0 ? sameDay : all)].sort(
    (a, b) => distance(a) - distance(b) || isPast(a) - isPast(b) || byTime(a, b),
  )[0];
};

/**
 * EX-09 : la séance de `closest`. Une séance annulée ou non planifiée n'est jamais proposée
 * (EX-38) ; une enregistrée, si. Q11 reformulée : à la place d'une annulée, une séance en cours
 * ou qui vient après elle peut être proposée, jamais une séance antérieure finie (alors rien).
 */
export const proposedSession = (
  slots: SlotSchedule[],
  season: Season,
  sessions: SlotSession[],
  now: LocalNow,
): Occurrence | null => {
  checkNow(now);
  const off = withState(sessions, ['cancelled', 'unscheduled']);
  // La semaine passée contient toujours une occurrence de chaque créneau hebdomadaire actif. Jamais
  // une date future : l'appel d'une séance à venir un autre jour ne s'enregistre pas (décision du
  // 2026-11-27).
  const all = timedOccurrences(slots, season, isoFromDay(dayNumber(now.date) - 7), now.date);
  const withOff = closest(all, now);
  const best = closest(
    all.filter((o) => !off.has(key(o.slotId, o.date))),
    now,
  );
  if (!best) return null;
  // Une séance en cours reste proposée même si une séance chevauchante plus tardive est annulée.
  const t = nowMinutes(now);
  const live = best.start <= t && t < best.end;
  if (!live && withOff && byTime(best, withOff) < 0) return null;
  return plain(best);
};

/**
 * EX-17 : séances finies (début + durée atteints) sans séance enregistrée (RM-05), annulée ou non
 * planifiée (EX-38) pour ce créneau. Une séance préparée reste due (EX-36).
 */
export const missingRollCalls = (
  slots: SlotSchedule[],
  season: Season,
  sessions: SlotSession[],
  now: LocalNow,
): Occurrence[] => {
  checkNow(now);
  const t = nowMinutes(now);
  const done = withState(sessions, ['recorded', 'cancelled', 'unscheduled']);
  return timedOccurrences(slots, season, season.startDate, now.date)
    .filter((o) => o.end <= t && !done.has(key(o.slotId, o.date)))
    .map(plain)
    .sort(byTime);
};
