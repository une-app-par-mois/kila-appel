// Frise de l'accueil (F-12, EX-35, ticket 060) : séances de 28 jours en arrière à 7 jours en avant,
// dans la saison active, chacune avec un état. Domaine pur : l'heure est passée en paramètre
// (CONV-11), en dates de calendrier (un changement d'heure ne décale rien). Sources : occurrences des
// créneaux qui ont un groupe actif (comme la carte « Maintenant » et les appels manquants) et séances
// en base de la période ; pour un créneau et une date, la séance en base l'emporte.
import {
  checkNow,
  DAY_MIN,
  dayNumber,
  type IsoDate,
  isoFromDay,
  type LocalNow,
  minutes,
  missingRollCalls,
  nowMinutes,
  proposedSession,
  type Season,
  type SessionMoment,
  type SessionState,
  type SlotSchedule,
  sessionMoment,
  slotDates,
  type Time,
} from '@/domain/occurrences';

/** Note de la maquette « Accueil complet » : 28 jours en arrière. */
export const STRIP_PAST_DAYS = 28;
/** 7 jours en avant : le dernier jour préparable (EX-36, PREPARE_HORIZON_DAYS de sessionStates). */
export const STRIP_AHEAD_DAYS = 7;

export type StripState =
  | 'done'
  | 'missing'
  | 'live'
  | 'later'
  | 'ended'
  | 'prepared'
  | 'preparedNow'
  | 'upcoming'
  | 'cancelled'
  | 'unscheduled';

/** Créneau utilisable (au moins un groupe actif) et son nom affiché (le sien, sinon groupes actifs). */
export type StripSlot = SlotSchedule & { label: string };

/**
 * Séance en base de la période. `slotId` null : appel sans créneau (EX-39) ou créneau supprimé.
 * `label` : nom de la séance (`sessionName`, 066a) : nom du créneau, sinon groupes joints (tous pour
 * une enregistrée, ceux de `closedName` sinon) ; `null` sans nom de créneau ni groupe restant.
 */
export type StripSession = {
  id: number;
  slotId: number | null;
  date: IsoDate;
  startTime: Time;
  state: SessionState;
  label: string | null;
};

/** Pastille : `key` unique (`s<id>` pour une séance en base, sinon `o<créneau>|<date>`). */
export type StripItem = {
  key: string;
  sessionId: number | null;
  slotId: number | null;
  date: IsoDate;
  startTime: Time;
  state: StripState;
  label: string | null;
};

const later = (a: IsoDate, b: IsoDate) => (b > a ? b : a);
const earlier = (a: IsoDate, b: IsoDate) => (b < a ? b : a);
const slotKey = (slotId: number | null, date: IsoDate) => `${slotId}|${date}`;

/** F-12 : période de la frise, coupée à la saison ; `null` si elle n'y a aucun jour. */
export const stripRange = (
  season: Season,
  today: IsoDate,
): { from: IsoDate; to: IsoDate } | null => {
  const day = dayNumber(today);
  const from = later(isoFromDay(day - STRIP_PAST_DAYS), season.startDate);
  const to = earlier(isoFromDay(day + STRIP_AHEAD_DAYS), season.endDate);
  return from <= to ? { from, to } : null;
};

/** Séance en base sans occurrence de créneau utilisable : son état seul. */
const storedState = (state: SessionState): StripState | null =>
  state === 'recorded' ? 'done' : state === 'prepared' ? null : state;

/** État de la séance du moment, mot de la carte (081c) ; un nouveau moment doit être traité ici. */
const MOMENT_STATE: Record<SessionMoment, StripState> = {
  recorded: 'done',
  live: 'live',
  later: 'later',
  ended: 'ended',
};

/**
 * F-12, EX-35 : pastilles de la frise, par date puis heure. Priorité des états d'une occurrence :
 * Fait, puis Annulée ou Non planifiée, puis Préparée (avant l'heure, EX-36 ; proposée : Préparée du
 * moment, `preparedNow`, décision du porteur du 2026-12-03), puis
 * le moment de la séance proposée (EX-09) ou en cours, comme le titre de la carte (`sessionMoment`,
 * 081c : Plus tard, En cours, Terminée), puis Appel manquant (EX-17), puis À venir. Une séance en base
 * sans occurrence : enregistrée → Fait (EX-39), fermée → son état, préparée → cachée (elle ne
 * réclame rien que l'accueil montre ailleurs).
 */
export const stripItems = ({
  slots,
  season,
  sessions,
  now,
}: {
  slots: StripSlot[];
  season: Season;
  sessions: StripSession[];
  now: LocalNow;
}): StripItem[] => {
  checkNow(now);
  const range = stripRange(season, now.date);
  if (!range) return [];
  const inRange = sessions.filter((s) => s.date >= range.from && s.date <= range.to);
  // Mêmes règles et mêmes entrées que la carte et la liste des appels manquants de l'accueil.
  const proposed = proposedSession(slots, season, inRange, now);
  const missing = new Set(
    missingRollCalls(slots, season, inRange, now).map((o) => slotKey(o.slotId, o.date)),
  );
  const stored = new Map(
    inRange.filter((s) => s.slotId !== null).map((s) => [slotKey(s.slotId, s.date), s]),
  );
  const t = nowMinutes(now);
  const used = new Set<number>();
  const items: StripItem[] = slots.flatMap((slot) =>
    slotDates(slot, season, range.from, range.to).map((date) => {
      const found = stored.get(slotKey(slot.id, date));
      if (found) used.add(found.id);
      const start = dayNumber(date) * DAY_MIN + minutes(slot.startTime);
      const base = { sessionId: found?.id ?? null, slotId: slot.id, date };
      const fixed = found ? storedState(found.state) : null;
      if (found && fixed)
        return {
          ...base,
          key: `s${found.id}`,
          startTime: found.startTime,
          state: fixed,
          label: found.label,
        };
      const isProposed = proposed?.slotId === slot.id && proposed.date === date;
      const moment = sessionMoment(
        { date, startTime: slot.startTime },
        slot.durationMin,
        now,
        false,
      );
      // EX-36 : une séance préparée qui n'a pas commencé reste « Préparée » ; proposée, elle est
      // la séance du moment (bordure, sans appui long : décision du porteur du 2026-12-03).
      const state: StripState =
        found?.state === 'prepared' && start > t
          ? isProposed
            ? 'preparedNow'
            : 'prepared'
          : isProposed || moment === 'live'
            ? MOMENT_STATE[moment]
            : missing.has(slotKey(slot.id, date))
              ? 'missing'
              : 'upcoming';
      const key = found ? `s${found.id}` : `o${slotKey(slot.id, date)}`;
      return { ...base, key, startTime: slot.startTime, state, label: slot.label };
    }),
  );
  for (const s of inRange) {
    const state = storedState(s.state);
    if (used.has(s.id) || !state) continue;
    items.push({
      key: `s${s.id}`,
      sessionId: s.id,
      slotId: s.slotId,
      date: s.date,
      startTime: s.startTime,
      state,
      label: s.label,
    });
  }
  return items.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) ||
      a.key.localeCompare(b.key),
  );
};

/** Pastille à centrer : la première d'aujourd'hui, sinon la suivante, sinon la dernière (-1 : aucune). */
export const focusIndex = (items: readonly { date: IsoDate }[], today: IsoDate): number => {
  const next = items.findIndex((i) => i.date >= today);
  return next >= 0 ? next : items.length - 1;
};

/**
 * Pastille à centrer, ou `null` : seulement sur une liste calculée pour `today` (pas celle de la
 * veille pendant la relecture) et pas encore centrée ce jour-là (`centeredOn`).
 */
export const centerTarget = (
  strip: { date: IsoDate; items: readonly { date: IsoDate }[] },
  today: IsoDate,
  centeredOn: IsoDate | null,
): number | null => {
  if (strip.date !== today || centeredOn === today || strip.items.length === 0) return null;
  return focusIndex(strip.items, today);
};

/** Décalage qui centre la pastille `index`, borné entre 0 et la fin du contenu (iOS). */
export const stripOffset = (
  index: number,
  width: number,
  gap: number,
  viewport: number,
  content: number,
): number => {
  const x = index * (width + gap) - (viewport - width) / 2;
  return Math.max(0, Math.min(x, content - viewport));
};
