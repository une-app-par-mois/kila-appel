// Ticket 109, EX-44, Q3 a : refus de la reprise des anciennes données, avec une raison étiquetée
// et aucune valeur (ABS-04). Données fictives (`samplePresence`), modifiées en mémoire.
import { char } from '@/__fixtures__/codePoints';
import { samplePresence } from '@/__fixtures__/presenceDb';
import { mapPresence } from './presenceMap';
import type { PresenceSettings } from './presenceSettings';
import type { PresenceRows } from './presenceTypes';

const SETTINGS: PresenceSettings = {
  alertThreshold: 3,
  retentionSeasons: 3,
  reminderEnabled: true,
  reminderDelayMin: 30,
  corrections: 0,
  unreadable: false,
};

/** Une valeur changée : table, rang de la ligne, champ, nouvelle valeur. */
type Change = readonly [keyof PresenceRows, number, string, string | number | null];
type Case = readonly [string, Change | ((rows: PresenceRows) => void)];

const apply = (rows: PresenceRows, change: Case[1]) => {
  if (typeof change === 'function') return change(rows);
  const [table, index, field, value] = change;
  const row = rows[table][index] as Record<string, unknown> | undefined;
  if (row === undefined || !(field in row)) throw new Error('changement mal écrit');
  row[field] = value;
};

/** Résultat d'un jeu modifié ; un refus ne porte que sa raison, aucune valeur. */
const outcome = (change: Case[1]) => {
  const rows = samplePresence();
  apply(rows, change);
  const result = mapPresence(rows, SETTINGS, { today: '2026-06-15' });
  if (result.ok) return 'accepté';
  expect(Object.keys(result)).toEqual(['ok', 'reason']);
  return result.reason;
};

const LONG = 'A'.repeat(101);
/** `count` dates distinctes pour le créneau ponctuel du jeu fictif. */
const slotDates = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    slotId: 2,
    date: `2025-${10 + Math.floor(i / 28)}-${String((i % 28) + 1).padStart(2, '0')}`,
  }));

/** 51 groupes de la saison 1, tous rattachés au créneau 1 ou à la séance 1 (F-11 : 50 au plus). */
const manyGroups = (r: PresenceRows, link: 'slotGroups' | 'sessionGroups') => {
  const [group] = r.groups;
  if (!group) throw new Error('groupe absent');
  for (let id = 10; id < 61; id += 1) {
    r.groups.push({ ...group, id });
    if (link === 'slotGroups') r.slotGroups.push({ slotId: 1, groupId: id });
    else r.sessionGroups.push({ sessionId: 1, groupId: id });
  }
};

const CASES: Record<string, readonly Case[]> = {
  too_long: [
    ['nom de 101 caractères', ['members', 0, 'lastName', LONG]],
    ['prénom de 101 caractères', ['members', 0, 'firstName', LONG]],
    ['commentaire de 501 caractères', ['sessions', 0, 'comment', 'x'.repeat(501)]],
  ],
  required: [
    ['nom vide', ['members', 0, 'lastName', '   ']],
    ['prénom fait d’invisibles', ['members', 0, 'firstName', `${char(0x200b)}${char(0x200b)}`]],
    ['nom de groupe vide', ['groups', 0, 'name', `${char(0x00a0)}`]],
    ['nom de saison vide', ['seasons', 0, 'label', '']],
    ['nom de contact vide', ['emergencyContacts', 0, 'name', ` ${char(0x2060)} `]],
    ['nom sans caractère visible', ['members', 0, 'lastName', `${char(0x0301)}`]],
  ],
  date: [
    ['début de saison invalide', ['seasons', 0, 'startDate', '2025-02-30']],
    ['fin de saison avant son début', ['seasons', 0, 'endDate', '2025-08-01']],
    ['début d’inscription en 1850', ['enrollments', 0, 'startDate', '1850-09-01']],
    ['date de séance invalide', ['sessions', 0, 'date', '03/09/2025']],
    ['heure de séance invalide', ['sessions', 0, 'startTime', '24:00']],
    ['heure de créneau invalide', ['slots', 0, 'startTime', '9h']],
    ['date d’un créneau ponctuel', ['slotDates', 0, 'date', '2025-10-32']],
    ['création de créneau illisible', ['slots', 0, 'createdAt', '']],
    ['alerte traitée illisible', ['alertAcks', 0, 'ackedAt', 'hier']],
  ],
  reference: [
    ['groupe d’une saison absente', ['groups', 0, 'seasonId', 9]],
    ['inscription d’un membre absent', ['enrollments', 0, 'memberId', 99]],
    ['inscription à un groupe absent', ['enrollments', 0, 'groupId', 99]],
    ['créneau d’une saison absente', ['slots', 0, 'seasonId', 9]],
    ['groupe de créneau absent', ['slotGroups', 0, 'groupId', 99]],
    ['date d’un créneau absent', ['slotDates', 0, 'slotId', 99]],
    ['séance d’une saison absente', ['sessions', 0, 'seasonId', 9]],
    ['séance d’un créneau absent', ['sessions', 0, 'slotId', 99]],
    ['groupe de séance absent', ['sessionGroups', 0, 'groupId', 99]],
    ['séance d’un groupe de séance absente', ['sessionGroups', 0, 'sessionId', 99]],
    ['présence d’un membre absent', ['attendances', 0, 'memberId', 99]],
    ['présence d’une séance absente', ['attendances', 0, 'sessionId', 99]],
    ['alerte d’un membre absent', ['alertAcks', 0, 'memberId', 99]],
    ['contact d’un membre absent', ['emergencyContacts', 0, 'memberId', 99]],
  ],
  phone: [
    ['numéro britannique', ['emergencyContacts', 1, 'phone', '+44 20 7946 0000']],
    ['numéro trop court', ['emergencyContacts', 1, 'phone', '06000000']],
    ['texte', ['emergencyContacts', 1, 'phone', 'inconnu']],
  ],
  rule: [
    ['absent sur une séance annulée', ['attendances', 3, 'sessionId', 3]],
    [
      'retard sur une séance préparée',
      (r) => {
        apply(r, ['sessions', 1, 'status', 'preparee']);
        apply(r, ['attendances', 3, 'status', 'retard']);
      },
    ],
    [
      'créneau ponctuel sans date',
      (r) => {
        r.slotDates = [];
      },
    ],
    [
      '61 dates pour un créneau ponctuel',
      (r) => {
        r.slotDates = slotDates(61);
      },
    ],
    ['créneau hebdomadaire avec des dates', ['slotDates', 0, 'slotId', 1]],
    ['jour de la semaine 0', ['slots', 0, 'weekday', 0]],
    ['jour de la semaine 8', ['slots', 0, 'weekday', 8]],
    ['durée nulle', ['slots', 0, 'durationMin', 0]],
    ['série à 0', ['alertAcks', 0, 'streak', 0]],
    [
      'deux saisons actives',
      (r) => {
        const [season] = r.seasons;
        if (season) r.seasons.push({ ...season, id: 2, label: '2026-2027' });
      },
    ],
    ['saison active à 2', ['seasons', 0, 'active', 2]],
    ['lieu sans caractère visible', ['slots', 0, 'place', `${char(0x0301)}`]],
    ['créneau inactif', ['slots', 0, 'active', 0]],
    ['51 groupes sur un créneau', (r) => manyGroups(r, 'slotGroups')],
    ['51 groupes sur une séance', (r) => manyGroups(r, 'sessionGroups')],
    ['identifiant de membre à 0', ['members', 2, 'id', 0]],
    ['identifiant de saison négatif', ['seasons', 0, 'id', -1]],
    [
      'séance d’une autre saison que son créneau',
      (r) => {
        const [season] = r.seasons;
        if (season) r.seasons.push({ ...season, id: 2, label: '2024-2025', active: 0 });
        apply(r, ['sessions', 0, 'seasonId', 2]);
      },
    ],
  ],
  verification: [
    ['état de séance inconnu', ['sessions', 0, 'status', 'terminee']],
    ['état « constructor »', ['sessions', 0, 'status', 'constructor']],
    ['statut de présence inconnu', ['attendances', 0, 'status', 'malade']],
  ],
};

describe('EX-44 mapPresence : refus étiquetés (Q3 a)', () => {
  for (const [reason, cases] of Object.entries(CASES)) {
    it.each(cases)(`EX-44 ${reason} : %s`, (_, change) => {
      expect(outcome(change)).toBe(reason);
    });
  }

  it('SEC-06 100 caractères et 500 de commentaire : acceptés, rien n’est tronqué', () => {
    expect(
      outcome((r) => {
        apply(r, ['members', 0, 'lastName', 'A'.repeat(100)]);
        apply(r, ['sessions', 0, 'comment', 'x'.repeat(500)]);
      }),
    ).toBe('accepté');
  });

  it('F-10 60 dates pour un créneau ponctuel : accepté', () => {
    expect(
      outcome((r) => {
        r.slotDates = slotDates(60);
      }),
    ).toBe('accepté');
  });

  it('EX-44 aucune saison active : accepté (110 et 111 le traitent)', () => {
    expect(outcome(['seasons', 0, 'active', 0])).toBe('accepté');
  });
});
