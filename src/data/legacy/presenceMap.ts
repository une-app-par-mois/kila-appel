// Correspondance des lignes de l'ancienne version vers les tables de Ki&La (ticket 109, EX-44,
// EX-45, ADR-010 point 6). Fonction pure, sans base : presenceConvert.ts écrit et vérifie. Mêmes
// règles qu'à la saisie (validateurs de Ki&La, SEC-06, RM-04), après le nettoyage minimal de
// presenceClean.ts. ABS-03 : aucune colonne ajoutée ; lieu et nom de séance, couleur, « actif »,
// horodatages et identifiant des présences sont abandonnés (Q2 a). ABS-04 : seuls des comptes et
// une raison étiquetée sortent d'ici.
import type { SqlValue } from '@/data/db';
import { SETTING_KEYS } from '@/data/settingsRepo';
import { SLOT_DATES_MAX } from '@/domain/slotRules';
import {
  ROLL_CALL_GROUPS_MAX,
  validateComment,
  validateContact,
  validateGroupName,
  validateMember,
  validateSeason,
} from '@/domain/validation';
import {
  birthDate,
  type Corrections,
  checkReferences,
  ensure,
  optionalDate,
  optionalLabel,
  optionalStamp,
  phone,
  type RefusalReason,
  Refused,
  requiredDate,
  requiredStamp,
  requiredTime,
  stripInvisible,
  translate,
  validated,
} from './presenceClean';
import type { PresenceSettings } from './presenceSettings';
import type { PresenceRows } from './presenceTypes';

export type { Corrections, RefusalReason } from './presenceClean';

/** Colonnes écrites, table par table, dans l'ordre des dépendances (insertion). */
export const KILA_COLUMNS = {
  seasons: ['id', 'name', 'start_date', 'end_date', 'is_active'],
  members: ['id', 'last_name', 'first_name', 'birth_date', 'archived_at'],
  emergency_contacts: ['id', 'member_id', 'label', 'phone', 'position'],
  groups: ['id', 'season_id', 'name', 'archived_at'],
  enrollments: ['id', 'member_id', 'group_id', 'start_date', 'end_date'],
  slots: [
    'id',
    'season_id',
    'weekday',
    'start_time',
    'duration_min',
    'place',
    'name',
    'schedule_from',
  ],
  slot_dates: ['slot_id', 'date'],
  slot_groups: ['slot_id', 'group_id'],
  sessions: ['id', 'season_id', 'slot_id', 'date', 'start_time', 'state', 'comment', 'group_count'],
  session_groups: ['session_id', 'group_id'],
  attendances: ['session_id', 'member_id', 'status'],
  alert_acks: ['member_id', 'streak_length', 'acked_at'],
  settings: ['key', 'value'],
} as const;

export type KilaTable = keyof typeof KILA_COLUMNS;
export type KilaRows = Record<KilaTable, Record<string, SqlValue>[]>;

export type PresenceMapped =
  | { ok: true; rows: KilaRows; corrections: Corrections; settingsUnreadable: boolean }
  | { ok: false; reason: RefusalReason };

const SESSION_STATES = {
  validee: 'recorded',
  preparee: 'prepared',
  annulee: 'cancelled',
  non_planifiee: 'unscheduled',
} as const;

const ATTENDANCE_STATUSES = {
  present: 'present',
  absent: 'absent',
  retard: 'late',
  excuse: 'excused',
} as const;

const count = <T>(list: readonly T[], keep: (row: T) => boolean) => list.filter(keep).length;
const inRange = (n: number, low: number, high: number) =>
  Number.isInteger(n) && n >= low && n <= high;

const seasons = (r: PresenceRows, tally: Corrections) => {
  ensure(
    r.seasons.every((s) => s.active === 0 || s.active === 1),
    'rule',
  );
  // EX-01 : une seule saison active ; aucune est admis (110 et 111 le traitent).
  ensure(count(r.seasons, (s) => s.active === 1) <= 1, 'rule');
  return r.seasons.map((s) => {
    const season = validated(() =>
      validateSeason({
        name: stripInvisible(s.label, tally),
        startDate: s.startDate,
        endDate: s.endDate,
      }),
    );
    return {
      id: s.id,
      name: season.name,
      start_date: season.startDate,
      end_date: season.endDate,
      is_active: s.active,
    };
  });
};

const members = (r: PresenceRows, tally: Corrections, today: string) =>
  r.members.map((m) => {
    const member = validated(() =>
      validateMember(
        {
          lastName: stripInvisible(m.lastName, tally),
          firstName: stripInvisible(m.firstName, tally),
          birthDate: null,
        },
        today,
      ),
    );
    return {
      id: m.id,
      last_name: member.lastName,
      first_name: member.firstName,
      // EX-03 : pas après aujourd'hui ; une date future compte comme date invalide vidée.
      birth_date: birthDate(m.birthDate, tally, today),
      archived_at: optionalStamp(m.archivedAt),
    };
  });

const contacts = (r: PresenceRows, tally: Corrections) =>
  r.emergencyContacts.map((c) => {
    const number = phone(c.phone, tally);
    const contact = validated(() =>
      validateContact({ label: stripInvisible(c.name, tally), phone: number }),
    );
    return {
      id: c.id,
      member_id: c.memberId,
      label: contact.label,
      phone: contact.phone,
      position: c.rank,
    };
  });

const groups = (r: PresenceRows, tally: Corrections) =>
  r.groups.map((g) => ({
    id: g.id,
    season_id: g.seasonId,
    name: validated(() => validateGroupName(stripInvisible(g.name, tally))),
    archived_at: optionalStamp(g.archivedAt),
  }));

const enrollments = (r: PresenceRows, tally: Corrections) =>
  r.enrollments.map((e) => {
    const start = requiredDate(e.startDate);
    let end = optionalDate(e.endDate);
    // EX-04 : une fin avant le début est ramenée au début.
    if (end !== null && end < start) {
      end = start;
      tally.fin += 1;
    }
    return {
      id: e.id,
      member_id: e.memberId,
      group_id: e.groupId,
      start_date: start,
      end_date: end,
    };
  });

const slots = (r: PresenceRows, tally: Corrections) =>
  r.slots.map((s) => {
    ensure(s.weekday === null || inRange(s.weekday, 1, 7), 'rule');
    ensure(inRange(s.durationMin, 1, 1440), 'rule');
    // « actif » toujours vrai dans l'ancienne version ; Ki&La n'a pas de créneau inactif (revue).
    ensure(s.active === 1, 'rule');
    const dates = count(r.slotDates, (d) => d.slotId === s.id);
    // F-10 : seul un créneau ponctuel (jour NULL) a des dates, de 1 à SLOT_DATES_MAX.
    ensure(s.weekday === null ? inRange(dates, 1, SLOT_DATES_MAX) : dates === 0, 'rule');
    // F-11 : ROLL_CALL_GROUPS_MAX groupes au plus (revue de sécurité : `rule`, pas `verification`).
    ensure(count(r.slotGroups, (sg) => sg.slotId === s.id) <= ROLL_CALL_GROUPS_MAX, 'rule');
    return {
      id: s.id,
      season_id: s.seasonId,
      // 1 = lundi … 7 = dimanche dans les deux applis : copie directe.
      weekday: s.weekday,
      start_time: requiredTime(s.startTime),
      duration_min: s.durationMin,
      place: optionalLabel(s.place, tally),
      name: optionalLabel(s.name, tally),
      // EX-08 : l'horaire vaut depuis la date locale de création du créneau.
      schedule_from: requiredStamp(s.createdAt),
    };
  });

const sessions = (r: PresenceRows) =>
  r.sessions.map((s) => {
    const state = translate(SESSION_STATES, s.status);
    const groupRows = count(r.sessionGroups, (sg) => sg.sessionId === s.id);
    ensure(groupRows <= ROLL_CALL_GROUPS_MAX, 'rule');
    // SEC-10 (059) : une séance de créneau est de la saison du créneau.
    const slot = r.slots.find((sl) => sl.id === s.slotId);
    ensure(slot === undefined || slot.seasonId === s.seasonId, 'rule');
    return {
      id: s.id,
      season_id: s.seasonId,
      slot_id: s.slotId,
      date: requiredDate(s.date),
      start_time: requiredTime(s.startTime),
      state,
      // Les commentaires de séance gardent leurs caractères : Ki&La les admet (EX-13).
      comment: validated(() => validateComment(s.comment)),
      // RM-03 (043, 043d) : figé sur une séance enregistrée, NULL sans groupe ou non enregistrée.
      group_count: state === 'recorded' && groupRows > 0 ? groupRows : null,
    };
  });

const attendances = (r: PresenceRows, states: ReadonlyMap<number, string>) =>
  r.attendances.map((a) => {
    const status = translate(ATTENDANCE_STATUSES, a.status);
    // EX-36, EX-38 : une séance non enregistrée ne porte que Présent ou Excusé.
    const marked = status === 'absent' || status === 'late';
    ensure(!marked || states.get(a.sessionId) === 'recorded', 'rule');
    return { session_id: a.sessionId, member_id: a.memberId, status };
  });

const settingRows = (settings: PresenceSettings) => [
  { key: SETTING_KEYS.alertThreshold, value: String(settings.alertThreshold) },
  { key: SETTING_KEYS.retentionSeasons, value: String(settings.retentionSeasons) },
  { key: SETTING_KEYS.reminderEnabled, value: settings.reminderEnabled ? '1' : '0' },
  { key: SETTING_KEYS.reminderDelayMin, value: String(settings.reminderDelayMin) },
];

const build = (r: PresenceRows, settings: PresenceSettings, today: string) => {
  checkReferences(r);
  const tally: Corrections = { date: 0, fin: 0, invisible: 0 };
  const sessionRows = sessions(r);
  const states = new Map(sessionRows.map((s) => [s.id, s.state]));
  const rows: KilaRows = {
    seasons: seasons(r, tally),
    members: members(r, tally, today),
    emergency_contacts: contacts(r, tally),
    groups: groups(r, tally),
    enrollments: enrollments(r, tally),
    slots: slots(r, tally),
    slot_dates: r.slotDates.map((d) => ({ slot_id: d.slotId, date: requiredDate(d.date) })),
    slot_groups: r.slotGroups.map((sg) => ({ slot_id: sg.slotId, group_id: sg.groupId })),
    sessions: sessionRows,
    session_groups: r.sessionGroups.map((sg) => ({
      session_id: sg.sessionId,
      group_id: sg.groupId,
    })),
    attendances: attendances(r, states),
    alert_acks: r.alertAcks.map((a) => {
      // EX-26 : la série traitée est gardée telle quelle (RM-02), entier de 1 ou plus.
      ensure(inRange(a.streak, 1, Number.MAX_SAFE_INTEGER), 'rule');
      return { member_id: a.memberId, streak_length: a.streak, acked_at: requiredStamp(a.ackedAt) };
    }),
    settings: settingRows(settings),
  };
  return { rows, corrections: tally };
};

/**
 * Lignes de Ki&La tirées des lignes lues (108) et des réglages (108b). `today` (AAAA-MM-JJ) borne
 * les dates de naissance (EX-03). Rend les lignes et les corrections comptées, ou une raison.
 */
export const mapPresence = (
  rows: PresenceRows,
  settings: PresenceSettings,
  { today }: { today: string },
): PresenceMapped => {
  try {
    const built = build(rows, settings, today);
    return { ok: true, ...built, settingsUnreadable: settings.unreadable };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, reason: error.reason };
    throw error;
  }
};
