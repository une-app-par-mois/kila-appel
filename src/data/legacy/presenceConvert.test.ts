/**
 * @jest-environment node
 */
// Ticket 109, EX-44, EX-45 : base de l'ancienne version fictive convertie dans une base Ki&La vide,
// en une transaction, puis vérifiée (comptes, clés étrangères, intégrité, contrôles de la
// sauvegarde). ABS-04 : aucune valeur dans le résultat ni dans le journal. node:sqlite (ADR-008).
import { char } from '@/__fixtures__/codePoints';
import { samplePresence } from '@/__fixtures__/presenceDb';
import { checkRows } from '@/data/backupRows';
import type { Db } from '@/data/db';
import { LATEST_VERSION, MIGRATIONS, migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { convertPresence, NOT_EMPTY_TARGET } from './presenceConvert';
import type { PresenceSettings } from './presenceSettings';

/** Ligne `i` de la liste, ou une erreur si elle manque. */
const at = <T>(list: readonly T[], i: number): T => {
  const item = list[i];
  if (item === undefined) throw new Error(`ligne ${i} absente`);
  return item;
};

const TODAY = '2026-06-15';
const SETTINGS: PresenceSettings = {
  alertThreshold: 5,
  retentionSeasons: 2,
  reminderEnabled: true,
  reminderDelayMin: 45,
  corrections: 1,
  unreadable: false,
};
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug'] as const;
let consoles: jest.SpyInstance[];
let db: Db;

beforeEach(async () => {
  consoles = CONSOLE.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
  db = openNodeDb();
  await migrate(db);
});
afterEach(async () => {
  for (const spy of consoles) spy.mockRestore();
  await db.close();
});

/** Tout ce qui est passé à console.*, en un seul texte. */
const logged = () => JSON.stringify(consoles.flatMap((spy) => spy.mock.calls));
const countOf = async (table: string) =>
  (await db.query<{ n: number }>(`SELECT count(*) AS n FROM ${table}`))[0]?.n;

describe('EX-44 convertPresence', () => {
  it('EX-44 convertit le jeu fictif : mêmes comptes, clés, intégrité et contrôles verts', async () => {
    const result = await convertPresence(db, samplePresence(), SETTINGS, { today: TODAY });
    expect(result).toEqual({
      ok: true,
      counts: {
        seasons: 1,
        members: 3,
        emergency_contacts: 2,
        groups: 2,
        enrollments: 3,
        slots: 2,
        slot_dates: 2,
        slot_groups: 3,
        sessions: 3,
        session_groups: 3,
        attendances: 4,
        alert_acks: 1,
        settings: 4,
      },
      corrections: { date: 0, fin: 0, invisible: 0 },
      settings: { corrections: 1, unreadable: false },
    });
    expect(await db.query('PRAGMA foreign_key_check')).toEqual([]);
    expect(await db.query('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);
    expect(await checkRows(db, TODAY)).toBeNull();
    expect(await countOf('roll_call_drafts')).toBe(0);
  });

  it('EX-44 écrit les lignes traduites et les 4 réglages', async () => {
    await convertPresence(db, samplePresence(), SETTINGS, { today: TODAY });
    expect(await db.query('SELECT id, state, group_count FROM sessions ORDER BY id')).toEqual([
      { id: 1, state: 'recorded', group_count: 2 },
      { id: 2, state: 'recorded', group_count: 1 },
      { id: 3, state: 'cancelled', group_count: null },
    ]);
    expect(await db.query('SELECT key, value FROM settings ORDER BY key')).toEqual([
      { key: 'alert_threshold', value: '5' },
      { key: 'reminder_delay_min', value: '45' },
      { key: 'reminder_enabled', value: '1' },
      { key: 'retention_seasons', value: '2' },
    ]);
    expect(
      await db.query('SELECT member_id, status FROM attendances WHERE session_id = 1'),
    ).toEqual([
      { member_id: 1, status: 'present' },
      { member_id: 2, status: 'late' },
      { member_id: 3, status: 'excused' },
    ]);
  });

  it('EX-44 trois corrections comptées, aucune valeur dans le résultat ni le journal', async () => {
    const rows = samplePresence();
    at(rows.members, 0).firstName = `Ali${char(0x200b)}x`;
    at(rows.members, 0).birthDate = '1850-03-02';
    at(rows.enrollments, 2).endDate = '2025-08-01';
    const result = await convertPresence(db, rows, SETTINGS, { today: TODAY });
    expect(result.ok && result.corrections).toEqual({ date: 1, fin: 1, invisible: 1 });
    expect(await db.query('SELECT first_name, birth_date FROM members WHERE id = 1')).toEqual([
      { first_name: 'Alix', birth_date: null },
    ]);
    const text = JSON.stringify(result) + logged();
    for (const value of ['Alix', 'Fictif', '1850', '2025-08-01', '0600000001', 'Poussins']) {
      expect(text).not.toContain(value);
    }
  });

  it('ABS-04 le journal ne reçoit que des comptes', async () => {
    await convertPresence(db, samplePresence(), SETTINGS, { today: TODAY });
    const calls = consoles.flatMap((spy) => spy.mock.calls);
    expect(calls).toHaveLength(1);
    const [prefix, code, details] = calls[0] as [string, string, Record<string, unknown>];
    expect([prefix, code]).toEqual(['[kila]', 'LEGACY_CONVERTED']);
    expect(Object.values(details).every((v) => typeof v === 'number')).toBe(true);
    expect(details).toMatchObject({
      membersCount: 3,
      attendancesCount: 4,
      invisibleCorrectionCount: 0,
    });
  });

  it('EX-44 réglages illisibles : indicateur rendu', async () => {
    const result = await convertPresence(
      db,
      samplePresence(),
      { ...SETTINGS, corrections: 0, unreadable: true },
      { today: TODAY },
    );
    expect(result.ok && result.settings).toEqual({ corrections: 0, unreadable: true });
  });

  it('EX-01 une saison inactive est écrite inactive (0), l’active à 1', async () => {
    const rows = samplePresence();
    rows.seasons.push({ ...at(rows.seasons, 0), id: 2, label: '2024-2025', active: 0 });
    at(rows.seasons, 1).startDate = '2024-09-01';
    at(rows.seasons, 1).endDate = '2025-07-31';
    await convertPresence(db, rows, SETTINGS, { today: TODAY });
    expect(await db.query('SELECT id, is_active FROM seasons ORDER BY id')).toEqual([
      { id: 1, is_active: 1 },
      { id: 2, is_active: 0 },
    ]);
  });

  it('SEC-11 active les clés étrangères de la connexion', async () => {
    await db.execute('PRAGMA foreign_keys = OFF');
    await convertPresence(db, samplePresence(), SETTINGS, { today: TODAY });
    expect(await db.query('PRAGMA foreign_keys')).toEqual([{ foreign_keys: 1 }]);
  });
});

describe('EX-44 convertPresence : base cible exigée vide, à la dernière version', () => {
  it('EX-44 base qui contient déjà une ligne : erreur de l’appelant, rien n’est écrit', async () => {
    await db.execute("INSERT INTO settings (key, value) VALUES ('alert_threshold', '3')");
    await expect(convertPresence(db, samplePresence(), SETTINGS, { today: TODAY })).rejects.toThrow(
      NOT_EMPTY_TARGET,
    );
    expect(await countOf('members')).toBe(0);
    expect(await countOf('settings')).toBe(1);
  });

  it('EX-44 base à une version antérieure : erreur de l’appelant', async () => {
    const old = openNodeDb();
    await migrate(old, MIGRATIONS.slice(0, LATEST_VERSION - 1));
    await expect(
      convertPresence(old, samplePresence(), SETTINGS, { today: TODAY }),
    ).rejects.toThrow(NOT_EMPTY_TARGET);
    expect((await old.query<{ n: number }>('SELECT count(*) AS n FROM members'))[0]?.n).toBe(0);
    await old.close();
  });

  it('EX-44 base sans schéma : erreur de l’appelant', async () => {
    const blank = openNodeDb();
    await expect(
      convertPresence(blank, samplePresence(), SETTINGS, { today: TODAY }),
    ).rejects.toThrow(NOT_EMPTY_TARGET);
    await blank.close();
  });
});
