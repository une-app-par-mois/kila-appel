// Ticket 109, EX-44, EX-45 : correspondance des lignes de l'ancienne version vers les tables de
// Ki&La, normalisations silencieuses et corrections minimales comptées (Q3 a). Les refus sont dans
// presenceMapRules.test.ts. Données fictives (`samplePresence`), modifiées en mémoire.
import { char } from '@/__fixtures__/codePoints';
import { samplePresence } from '@/__fixtures__/presenceDb';
import { mapPresence } from './presenceMap';
import type { PresenceSettings } from './presenceSettings';
import type { PresenceRows } from './presenceTypes';

/** Ligne `i` de la liste, ou une erreur si elle manque. */
const at = <T>(list: readonly T[], i: number): T => {
  const item = list[i];
  if (item === undefined) throw new Error(`ligne ${i} absente`);
  return item;
};

const TODAY = '2026-06-15';
const SETTINGS: PresenceSettings = {
  alertThreshold: 4,
  retentionSeasons: 2,
  reminderEnabled: true,
  reminderDelayMin: 45,
  corrections: 0,
  unreadable: false,
};

const mapOk = (rows: PresenceRows, settings = SETTINGS) => {
  const result = mapPresence(rows, settings, { today: TODAY });
  if (!result.ok) throw new Error(`refus inattendu : ${result.reason}`);
  return result;
};

const NONE = { date: 0, fin: 0, invisible: 0 };

describe('EX-44 mapPresence : correspondance', () => {
  it('EX-44 garde les identifiants et les comptes de chaque table', () => {
    const { rows } = mapOk(samplePresence());
    expect(rows.seasons).toEqual([
      { id: 1, name: '2025-2026', start_date: '2025-09-01', end_date: '2026-07-31', is_active: 1 },
    ]);
    expect(rows.members.map((m) => m.id)).toEqual([1, 2, 3]);
    expect(rows.emergency_contacts).toEqual([
      { id: 1, member_id: 1, label: 'À préciser', phone: '0600000000', position: 0 },
      { id: 2, member_id: 1, label: 'Parent fictif', phone: '0600000001', position: 1 },
    ]);
    expect(rows.enrollments).toEqual([
      { id: 1, member_id: 1, group_id: 1, start_date: '2025-09-01', end_date: null },
      { id: 2, member_id: 2, group_id: 1, start_date: '2025-09-01', end_date: null },
      { id: 3, member_id: 3, group_id: 2, start_date: '2025-09-01', end_date: '2026-01-10' },
    ]);
    expect(rows.slot_groups).toHaveLength(3);
    expect(rows.slot_dates).toEqual([
      { slot_id: 2, date: '2025-10-25' },
      { slot_id: 2, date: '2025-10-26' },
    ]);
    expect(rows.session_groups).toHaveLength(3);
  });

  it('EX-44 traduit les états de séance et les statuts de présence', () => {
    const source = samplePresence();
    at(source.sessions, 1).status = 'preparee';
    source.sessions.push({
      ...at(source.sessions, 0),
      id: 4,
      slotId: null,
      status: 'non_planifiee',
    });
    source.attendances = source.attendances.filter((a) => a.sessionId !== 2);
    const { rows } = mapOk(source);
    expect(rows.sessions.map((s) => s.state)).toEqual([
      'recorded',
      'prepared',
      'cancelled',
      'unscheduled',
    ]);
    expect(rows.attendances).toEqual([
      { session_id: 1, member_id: 1, status: 'present' },
      { session_id: 1, member_id: 2, status: 'late' },
      { session_id: 1, member_id: 3, status: 'excused' },
    ]);
  });

  it('RM-03 group_count : groupes de la séance enregistrée, NULL sans groupe ou non enregistrée', () => {
    const source = samplePresence();
    source.sessionGroups.push({ sessionId: 3, groupId: 1 });
    source.sessions.push({ ...at(source.sessions, 1), id: 4, date: '2025-09-07' });
    const { rows } = mapOk(source);
    expect(rows.sessions.map((s) => [s.id, s.group_count])).toEqual([
      [1, 2],
      [2, 1],
      [3, null],
      [4, null],
    ]);
  });

  it('EX-44 abandonne lieu, nom de séance, couleur, actif, horodatages et id des présences', () => {
    const { rows } = mapOk(samplePresence());
    expect(rows.sessions[0]).toEqual({
      id: 1,
      season_id: 1,
      slot_id: 1,
      date: '2025-09-03',
      start_time: '17:30',
      state: 'recorded',
      comment: 'Séance d’essai',
      group_count: 2,
    });
    expect(Object.keys(at(rows.groups, 0))).toEqual(['id', 'season_id', 'name', 'archived_at']);
    expect(Object.keys(at(rows.slots, 0))).toEqual([
      'id',
      'season_id',
      'weekday',
      'start_time',
      'duration_min',
      'place',
      'name',
      'schedule_from',
    ]);
    expect(Object.keys(at(rows.attendances, 0))).toEqual(['session_id', 'member_id', 'status']);
  });

  it('EX-44 copie le jour de la semaine tel quel (1 = lundi … 7 = dimanche des deux côtés)', () => {
    for (const weekday of [1, 3, 7]) {
      const source = samplePresence();
      at(source.slots, 0).weekday = weekday;
      expect(at(mapOk(source).rows.slots, 0).weekday).toBe(weekday);
    }
    expect(at(mapOk(samplePresence()).rows.slots, 1).weekday).toBeNull();
  });

  it('EX-44 horodatages ramenés à leur date locale, archivages et alertes traitées', () => {
    const { rows } = mapOk(samplePresence());
    expect(rows.slots.map((s) => s.schedule_from)).toEqual(['2025-09-01', '2025-09-01']);
    expect(rows.members.map((m) => m.archived_at)).toEqual([null, null, '2026-01-10']);
    expect(rows.groups.map((g) => g.archived_at)).toEqual([null, '2026-02-01']);
    expect(rows.alert_acks).toEqual([{ member_id: 2, streak_length: 3, acked_at: '2025-11-02' }]);
  });

  it('EX-44 format SQLite « AAAA-MM-JJ HH:MM:SS », sans fuseau : lu en UTC', () => {
    // Fuseau des tests : Europe/Paris. Lu en heure locale, ce serait le 2 novembre.
    const source = samplePresence();
    at(source.slots, 0).createdAt = '2025-11-02 23:30:00';
    at(source.alertAcks, 0).ackedAt = '2025-11-02 23:30:00.250';
    const { rows } = mapOk(source);
    expect(at(rows.slots, 0).schedule_from).toBe('2025-11-03');
    expect(at(rows.alert_acks, 0).acked_at).toBe('2025-11-03');
  });

  it('EX-44 les 4 réglages par leurs clés de Ki&La', () => {
    const { rows } = mapOk(samplePresence());
    expect(rows.settings).toEqual([
      { key: 'alert_threshold', value: '4' },
      { key: 'retention_seasons', value: '2' },
      { key: 'reminder_enabled', value: '1' },
      { key: 'reminder_delay_min', value: '45' },
    ]);
    const off = mapOk(samplePresence(), { ...SETTINGS, reminderEnabled: false });
    expect(off.rows.settings[2]).toEqual({ key: 'reminder_enabled', value: '0' });
  });

  it('EX-44 réglages illisibles : défauts du 108b, avec un indicateur', () => {
    const result = mapOk(samplePresence(), { ...SETTINGS, unreadable: true, corrections: 0 });
    expect(result.settingsUnreadable).toBe(true);
    expect(mapOk(samplePresence()).settingsUnreadable).toBe(false);
  });
});

describe('EX-44 mapPresence : normalisations silencieuses', () => {
  it('EX-44 espaces autour, commentaire vide, téléphone mis sur 10 chiffres, sans correction', () => {
    const source = samplePresence();
    at(source.members, 0).lastName = '  Fictif ';
    at(source.groups, 0).name = ' Poussins ';
    at(source.seasons, 0).label = '2025-2026 ';
    at(source.slots, 0).place = '  Gymnase A  ';
    at(source.slots, 0).name = '   ';
    at(source.sessions, 0).comment = '   ';
    at(source.emergencyContacts, 0).phone = '06 00.00 00 00';
    at(source.emergencyContacts, 1).phone = '+33600000001';
    const { rows, corrections } = mapOk(source);
    expect(at(rows.members, 0).last_name).toBe('Fictif');
    expect(at(rows.groups, 0).name).toBe('Poussins');
    expect(at(rows.seasons, 0).name).toBe('2025-2026');
    expect(at(rows.slots, 0).place).toBe('Gymnase A');
    expect(at(rows.slots, 0).name).toBeNull();
    expect(at(rows.sessions, 0).comment).toBeNull();
    expect(rows.emergency_contacts.map((c) => c.phone)).toEqual(['0600000000', '0600000001']);
    expect(corrections).toEqual(NONE);
  });

  it('EX-44 le jeu fictif passe sans correction', () => {
    expect(mapOk(samplePresence()).corrections).toEqual(NONE);
  });
});

describe('EX-44 mapPresence : corrections minimales (Q3 a)', () => {
  it('EX-44 caractères invisibles retirés, comptés par caractère', () => {
    const source = samplePresence();
    at(source.members, 0).firstName = `Al${char(0x200b)}ix`;
    at(source.members, 1).lastName = `${char(0x202e)}Imagi\u0007naire`;
    at(source.groups, 0).name = `Pou${char(0xfeff)}ssins`;
    at(source.slots, 0).place = `Gymnase${char(0x200b)} A`;
    at(source.emergencyContacts, 0).phone = `0600${char(0x200e)}000000`;
    const { rows, corrections } = mapOk(source);
    expect(at(rows.members, 0).first_name).toBe('Alix');
    expect(at(rows.members, 1).last_name).toBe('Imaginaire');
    expect(at(rows.groups, 0).name).toBe('Poussins');
    expect(at(rows.slots, 0).place).toBe('Gymnase A');
    expect(at(rows.emergency_contacts, 0).phone).toBe('0600000000');
    expect(corrections).toEqual({ ...NONE, invisible: 6 });
  });

  it('EX-44 lettres jointes et émojis composés gardés (U+200C, U+200D, U+FE0F)', () => {
    const source = samplePresence();
    at(source.groups, 0).name = `Équipe ❤${char(0xfe0f)}`;
    const { rows, corrections } = mapOk(source);
    expect(at(rows.groups, 0).name).toBe(`Équipe ❤${char(0xfe0f)}`);
    expect(corrections).toEqual(NONE);
  });

  it('RM-04 date de naissance de 1850, inexistante ou future : vidée et comptée', () => {
    const source = samplePresence();
    at(source.members, 0).birthDate = '1850-05-01';
    at(source.members, 1).birthDate = '2014-02-30';
    at(source.members, 2).birthDate = '2026-06-16';
    const { rows, corrections } = mapOk(source);
    expect(rows.members.map((m) => m.birth_date)).toEqual([null, null, null]);
    expect(corrections).toEqual({ ...NONE, date: 3 });
  });

  it('RM-04 date de naissance du jour : gardée', () => {
    const source = samplePresence();
    at(source.members, 0).birthDate = TODAY;
    expect(at(mapOk(source).rows.members, 0).birth_date).toBe(TODAY);
  });

  // Décidé par le porteur le 2026-12-04 : ces dates ne sont plus vidées, la reprise est refusée.
  it.each<[string, 'enrollments' | 'members' | 'groups', number, string, string]>([
    ['fin d’inscription invalide', 'enrollments', 2, 'endDate', '2026-13-01'],
    ['archivage de membre illisible', 'members', 2, 'archivedAt', 'hier'],
    ['archivage de groupe illisible', 'groups', 1, 'archivedAt', '2026-02-30T10:00:00.000Z'],
  ])('RM-04 %s : reprise refusée (date), aucune correction', (_, table, i, field, value) => {
    const source = samplePresence();
    (at<unknown>(source[table], i) as Record<string, unknown>)[field] = value;
    expect(mapPresence(source, SETTINGS, { today: TODAY })).toEqual({ ok: false, reason: 'date' });
  });

  it('EX-04 fin d’inscription égale à son début : gardée, sans correction', () => {
    const source = samplePresence();
    at(source.enrollments, 2).endDate = '2025-09-01';
    const { rows, corrections } = mapOk(source);
    expect(at(rows.enrollments, 2).end_date).toBe('2025-09-01');
    expect(corrections).toEqual(NONE);
  });

  it('EX-44 blancs autour d’un nom ou dans un téléphone : retirés sans être comptés', () => {
    const source = samplePresence();
    at(source.members, 0).firstName = '\tAlix\n';
    at(source.groups, 0).name = '\r\nPoussins\t';
    at(source.emergencyContacts, 0).phone = '06\t00 00\n00 00';
    const { rows, corrections } = mapOk(source);
    expect(at(rows.members, 0).first_name).toBe('Alix');
    expect(at(rows.groups, 0).name).toBe('Poussins');
    expect(at(rows.emergency_contacts, 0).phone).toBe('0600000000');
    expect(corrections).toEqual(NONE);
  });

  it('EX-04 fin d’inscription avant son début : ramenée au début et comptée', () => {
    const source = samplePresence();
    at(source.enrollments, 2).endDate = '2025-08-31';
    const { rows, corrections } = mapOk(source);
    expect(at(rows.enrollments, 2).end_date).toBe('2025-09-01');
    expect(corrections).toEqual({ ...NONE, fin: 1 });
  });

  it('ABS-04 le résultat ne porte que des comptes, aucune valeur des textes corrigés', () => {
    const source = samplePresence();
    at(source.members, 0).firstName = `Al${char(0x200b)}ix`;
    at(source.members, 0).birthDate = '1850-05-01';
    const { corrections } = mapOk(source);
    expect(JSON.stringify(corrections)).not.toMatch(/Alix|1850/);
    expect(Object.values(corrections).every((n) => typeof n === 'number')).toBe(true);
  });
});
