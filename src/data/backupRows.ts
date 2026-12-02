// Règles de l'appli rejouées sur chaque ligne d'une sauvegarde (EX-20, SEC-10 ; « toute entrée est
// validée », ABS-03). Les contraintes de la base ne suffisent pas : un fichier peut les contourner
// (ignore_check_constraints), et certaines règles n'y sont pas (téléphone, commentaire, réglages).
// Seules passent les lignes que l'appli aurait écrites : sortie des validateurs égale à la valeur.
// Utilisé sur la copie ouverte seule (schéma `main`) et sur la copie attachée, dans la transaction
// de restauration (schéma `kila_backup`). Les tables du brouillon y sont lues pour être validées,
// jamais pour une statistique (EX-14, liste de staticChecks).
import type { Db, SqlValue } from '@/data/db';
import { isValidSetting } from '@/data/settingsRepo';
import { isIsoDate } from '@/domain/formats';
import { isSessionState } from '@/domain/reminders';
import { SLOT_DATES_MAX } from '@/domain/slotRules';
import {
  isAttendanceStatus,
  isHiddenText,
  isId,
  isTime,
  ROLL_CALL_GROUPS_MAX,
  validateComment,
  validateContact,
  validateGroupName,
  validateMember,
  validateSeason,
} from '@/domain/validation';

/** Nom de la copie attachée à la connexion de l'appli (export et restauration). */
export const BACKUP_ALIAS = 'kila_backup';

type Row = Record<string, SqlValue>;
// Une colonne absente (undefined) est refusée comme une valeur du mauvais type.
type Cell = SqlValue | undefined;

class InvalidRow extends Error {}

const text = (value: Cell): string => {
  if (typeof value !== 'string') throw new InvalidRow();
  return value;
};
const optionalText = (value: Cell): string | null => (value === null ? null : text(value));
const ensure = (ok: boolean) => {
  if (!ok) throw new InvalidRow();
};
const date = (value: Cell) => ensure(isIsoDate(text(value)));
const optionalDate = (value: Cell) => ensure(value === null || isIsoDate(text(value)));
const time = (value: Cell) => ensure(isTime(text(value)));
// L'appel en cours écrit `AAAA-MM-JJTHH:MM` ; les secondes sont tolérées.
const STAMP = /^(.{10})T(\d\d:\d\d)(:[0-5]\d)?$/;
const stamp = (value: Cell) => {
  const match = STAMP.exec(text(value));
  ensure(isIsoDate(match?.[1] ?? '') && isTime(match?.[2] ?? ''));
};
/** Valeur que l'appli écrirait : la sortie du validateur, égale à la valeur stockée. */
const same = (written: string | null, stored: Cell) => ensure(written === stored);
/**
 * Lieu ou nom de créneau (EX-07) : texte nettoyé non vide, sans invisible et avec un caractère
 * visible (SEC-06, tickets 044d, 044h : `isHiddenText`, règle commune), ou NULL.
 */
const optionalLabel = (value: Cell) =>
  ensure(value === null || (text(value).trim() === value && !isHiddenText(value)));
/** Commentaire (EX-13) : nettoyé et borné ; vide ou fait d'espaces, l'appli écrit NULL. */
const comment = (value: Cell) => same(validateComment(optionalText(value)), value);
const status = (value: Cell) => ensure(isAttendanceStatus(text(value)));

// Colonnes `id` et `*_id` qui admettent NULL : séance et brouillon sans créneau (EX-39).
const NULLABLE_IDS = ['slot_id'];
/** isId sur chaque colonne `id` et `*_id` lue. */
const ids = (row: Row) => {
  for (const [column, value] of Object.entries(row)) {
    if (column !== 'id' && !column.endsWith('_id')) continue;
    if (value === null) ensure(NULLABLE_IDS.includes(column));
    else ensure(typeof value === 'number' && isId(value));
  }
};
const none = () => undefined;

type Schema = 'main' | typeof BACKUP_ALIAS;
/** `columns` : liste fixe, ou fonction du schéma lu quand une sous-requête lit une autre table. */
type Rule = {
  table: string;
  columns: string | ((schema: Schema) => string);
  check: (row: Row, today: string) => void;
};

/** Une règle par table : les colonnes lues (identifiants compris) et ce que chaque ligne respecte. */
const RULES: Rule[] = [
  {
    table: 'seasons',
    columns: 'id, name, start_date, end_date',
    check: (r) => {
      const season = validateSeason({
        name: text(r.name),
        startDate: text(r.start_date),
        endDate: text(r.end_date),
      });
      same(season.name, r.name);
    },
  },
  {
    // EX-03 : date de naissance bornée au jour de la vérification, passé par l'appelant.
    table: 'members',
    columns: 'id, last_name, first_name, birth_date, archived_at',
    check: (r, today) => {
      const member = validateMember(
        {
          lastName: text(r.last_name),
          firstName: text(r.first_name),
          birthDate: optionalText(r.birth_date),
        },
        today,
      );
      same(member.lastName, r.last_name);
      same(member.firstName, r.first_name);
      optionalDate(r.archived_at);
    },
  },
  {
    // Ticket 008 : nom nettoyé, téléphone normalisé sur 10 chiffres.
    table: 'emergency_contacts',
    columns: 'id, member_id, label, phone',
    check: (r) => {
      const contact = validateContact({ label: optionalText(r.label) ?? '', phone: text(r.phone) });
      same(contact.label, r.label);
      same(contact.phone, r.phone);
    },
  },
  {
    // SEC-06, SEC-10 (ticket 044) : même règle qu'à la saisie, sauvegarde refusée en entier.
    table: 'groups',
    columns: 'id, season_id, name, archived_at',
    check: (r) => {
      same(validateGroupName(text(r.name)), r.name);
      optionalDate(r.archived_at);
    },
  },
  {
    table: 'enrollments',
    columns: 'id, member_id, group_id, start_date, end_date',
    check: (r) => {
      date(r.start_date);
      optionalDate(r.end_date);
    },
  },
  {
    // EX-08 : le déclencheur de schedule_from ne protège que les modifications (ticket 005).
    // SEC-10 (ticket 059) : jour 1 à 7, ou NULL pour un ponctuel (F-10) qui seul a des dates, 1 à
    // SLOT_DATES_MAX (EX-33, Q14) ; groupes de la saison du créneau (revue de sécurité du 051, M1),
    // ROLL_CALL_GROUPS_MAX au plus (borne commune décidée par le porteur le 2026-11-30).
    table: 'slots',
    columns: (schema) =>
      `id, season_id, weekday, start_time, place, name, schedule_from,
       (SELECT count(*) FROM ${schema}.slot_dates d WHERE d.slot_id = slots.id) AS date_rows,
       (SELECT count(*) FROM ${schema}.slot_groups sg WHERE sg.slot_id = slots.id) AS group_rows,
       (SELECT count(*) FROM ${schema}.slot_groups sg LEFT JOIN ${schema}.groups g ON g.id = sg.group_id
        WHERE sg.slot_id = slots.id AND g.season_id IS NOT slots.season_id) AS foreign_groups`,
    check: (r) => {
      time(r.start_time);
      optionalLabel(r.place);
      optionalLabel(r.name);
      date(r.schedule_from);
      const dates = Number(r.date_rows);
      ensure(
        r.weekday === null
          ? dates >= 1 && dates <= SLOT_DATES_MAX
          : Number.isInteger(r.weekday) &&
              Number(r.weekday) >= 1 &&
              Number(r.weekday) <= 7 &&
              dates === 0,
      );
      ensure(Number(r.group_rows) <= ROLL_CALL_GROUPS_MAX && Number(r.foreign_groups) === 0);
    },
  },
  { table: 'slot_dates', columns: 'slot_id, date', check: (r) => date(r.date) },
  { table: 'slot_groups', columns: 'slot_id, group_id', check: none },
  {
    // RM-03, SEC-10 (tickets 043, 043d) : nombre de groupes figé, entier sûr de 1 ou plus, jamais
    // inférieur aux groupes de la séance (un groupe supprimé le laisse supérieur). NULL (inconnu) :
    // refusé sur une séance enregistrée qui a des groupes, la seule dont l'appli fige le nombre
    // (`sessionsRepo.record`). État connu seulement, en plus du CHECK du schéma (revue du 043d).
    // SEC-10 (ticket 059, décisions du porteur du 2026-11-30) : une séance non enregistrée n'a pas
    // de nombre figé (054a F3) et ne porte que Présent ou Excusé (EX-36, EX-38) ; une séance de
    // créneau est de la saison du créneau ; ROLL_CALL_GROUPS_MAX groupes au plus (F-11).
    table: 'sessions',
    columns: (schema) =>
      // Au-delà des entiers sûrs, lu 0 (refusé) : le pilote SQLite ne le lirait pas en nombre exact.
      `id, season_id, slot_id, date, start_time, state, comment,
       CASE WHEN group_count > ${Number.MAX_SAFE_INTEGER} THEN 0 ELSE group_count END AS group_count,
       (SELECT count(*) FROM ${schema}.session_groups sg WHERE sg.session_id = sessions.id) AS group_rows,
       (SELECT count(*) FROM ${schema}.attendances a
        WHERE a.session_id = sessions.id AND a.status NOT IN ('present', 'excused')) AS marked,
       (SELECT sl.season_id FROM ${schema}.slots sl WHERE sl.id = sessions.slot_id) AS slot_season`,
    check: (r) => {
      date(r.date);
      time(r.start_time);
      comment(r.comment);
      ensure(isSessionState(text(r.state)));
      const n = r.group_count;
      const groupRows = Number(r.group_rows);
      ensure(
        r.state === 'recorded'
          ? n === null
            ? groupRows === 0
            : typeof n === 'number' && isId(n) && Number.isSafeInteger(n) && n >= groupRows
          : n === null && Number(r.marked) === 0,
      );
      ensure(groupRows <= ROLL_CALL_GROUPS_MAX);
      ensure(r.slot_id === null || r.slot_season === r.season_id);
    },
  },
  { table: 'session_groups', columns: 'session_id, group_id', check: none },
  {
    table: 'attendances',
    columns: 'session_id, member_id, status',
    check: (r) => status(r.status),
  },
  {
    table: 'roll_call_drafts',
    columns: 'id, season_id, slot_id, date, comment, started_at, updated_at',
    check: (r) => {
      date(r.date);
      comment(r.comment);
      time(r.started_at);
      stamp(r.updated_at);
    },
  },
  { table: 'roll_call_draft_groups', columns: 'draft_id, group_id', check: none },
  {
    table: 'roll_call_draft_statuses',
    columns: 'draft_id, member_id, status',
    check: (r) => status(r.status),
  },
  {
    // EX-26 : longueur traitée, entier de 1 ou plus, comme l'écrit l'appli.
    table: 'alert_acks',
    columns: 'member_id, streak_length, acked_at',
    check: (r) => {
      ensure(typeof r.streak_length === 'number' && isId(r.streak_length));
      date(r.acked_at);
    },
  },
  {
    // ADR-002, ABS-08 : seulement les réglages connus, avec une valeur valide.
    table: 'settings',
    columns: 'key, value',
    check: (r) => ensure(isValidSetting(text(r.key), text(r.value))),
  },
];

/**
 * Vérifie chaque ligne de la base `schema` (`main` : la copie ouverte seule ; BACKUP_ALIAS : la
 * copie attachée). `today` (AAAA-MM-JJ) : jour de la vérification. Une ligne refusée donne
 * INVALID_DATA, sans dire laquelle (ABS-04). Ce module n'exporte que BACKUP_ALIAS et checkRows,
 * qui ne renvoie que INVALID_DATA ou null (EX-14 : aucune donnée du brouillon n'en sort).
 */
export const checkRows = async (
  db: Db,
  today: string,
  schema: Schema = 'main',
): Promise<'INVALID_DATA' | null> => {
  for (const rule of RULES) {
    const columns = typeof rule.columns === 'string' ? rule.columns : rule.columns(schema);
    const rows = await db.query<Row>(`SELECT ${columns} FROM ${schema}.${rule.table}`);
    try {
      for (const row of rows) {
        ids(row);
        rule.check(row, today);
      }
    } catch {
      return 'INVALID_DATA';
    }
  }
  return null;
};
