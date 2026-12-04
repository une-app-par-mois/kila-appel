/**
 * @jest-environment node
 */
// Ticket 109, EX-44, SEC-06, RM-04 : chaque refus annule toute la transaction ; la base cible
// reste vide. La vérification finale (comptes, clés étrangères, intégrité, checkRows) refuse ce
// que la correspondance laisse passer ; une autre erreur (disque plein) remonte à l'appelant après
// l'annulation. ABS-04 : aucune valeur dans le résultat ni le journal.
import { samplePresence } from '@/__fixtures__/presenceDb';
import type { Db, SqlValue } from '@/data/db';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { convertPresence, NOT_EMPTY_TARGET } from './presenceConvert';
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
  alertThreshold: 3,
  retentionSeasons: 3,
  reminderEnabled: true,
  reminderDelayMin: 30,
  corrections: 0,
  unreadable: false,
};
const TABLES = [
  'seasons',
  'members',
  'emergency_contacts',
  'groups',
  'enrollments',
  'slots',
  'slot_dates',
  'slot_groups',
  'sessions',
  'session_groups',
  'attendances',
  'alert_acks',
  'settings',
  'roll_call_drafts',
];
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

const totalRows = async () => {
  let total = 0;
  for (const table of TABLES) {
    total += (await db.query<{ n: number }>(`SELECT count(*) AS n FROM ${table}`))[0]?.n ?? 0;
  }
  return total;
};
const logged = () => JSON.stringify(consoles.flatMap((spy) => spy.mock.calls));

/** Conversion d'un jeu modifié : refus attendu, base vide, aucune valeur rendue ni journalisée. */
const refused = async (change: (rows: PresenceRows) => void, target: Db = db) => {
  const rows = samplePresence();
  change(rows);
  const result = await convertPresence(target, rows, SETTINGS, { today: TODAY });
  expect(await totalRows()).toBe(0);
  expect(consoles.flatMap((spy) => spy.mock.calls)).toHaveLength(1);
  expect(logged()).not.toMatch(/Fictif|Alix|Poussins|0600/);
  if (result.ok) return 'accepté';
  expect(Object.keys(result)).toEqual(['ok', 'reason']);
  return result.reason;
};
const unchanged = () => undefined;

/** Base dont la transaction passe par des fausses lectures ou écritures (revue de sécurité). */
type Fake = (sql: string) => Record<string, SqlValue>[] | undefined;
const faking = (query: Fake, execute: (sql: string) => void = unchanged): Db => ({
  ...db,
  transaction: (fn) =>
    db.transaction((tx) =>
      fn({
        ...tx,
        query: async (sql, p) => (query(sql) ?? (await tx.query(sql, p))) as never,
        execute: async (sql, p) => {
          execute(sql);
          return tx.execute(sql, p);
        },
      }),
    ),
});
const sqliteError = (message: string, errcode?: number) =>
  Object.assign(new Error(message), errcode === undefined ? {} : { errcode });

describe('EX-44 convertPresence : annulation complète sur chaque refus', () => {
  it.each<[string, keyof PresenceRows, number, string, SqlValue, string]>([
    ['nom de 101 caractères', 'members', 0, 'lastName', 'A'.repeat(101), 'too_long'],
    ['nom vide', 'members', 1, 'firstName', ' ', 'required'],
    ['date de séance invalide', 'sessions', 2, 'date', '2025-02-29', 'date'],
    ['clé étrangère rompue', 'attendances', 3, 'memberId', 42, 'reference'],
    ['téléphone étranger', 'emergencyContacts', 0, 'phone', '+32470000000', 'phone'],
    ['série à 0', 'alertAcks', 0, 'streak', 0, 'rule'],
    ['statut inconnu', 'attendances', 0, 'status', 'inconnu', 'verification'],
  ])('EX-44 %s : refus, base vide', async (_, table, i, field, value, reason) => {
    const change = (r: PresenceRows) => {
      (at<unknown>(r[table], i) as Record<string, unknown>)[field] = value;
    };
    expect(await refused(change)).toBe(reason);
    expect(logged()).toContain(`LEGACY_CONVERT_REJECTED_${reason.toUpperCase()}`);
  });

  it('SEC-10 groupe d’une autre saison sur un créneau : vérification finale, base vide', async () => {
    expect(
      await refused((r) => {
        r.seasons.push({ ...at(r.seasons, 0), id: 2, label: '2024-2025', active: 0 });
        r.groups.push({ ...at(r.groups, 0), id: 3, seasonId: 2, name: 'Anciens' });
        r.slotGroups.push({ slotId: 1, groupId: 3 });
      }),
    ).toBe('verification');
  });

  it('EX-44 insertion refusée par la base (doublon de clé) : vérification, base vide', async () => {
    expect(await refused((r) => void r.slotGroups.push({ slotId: 1, groupId: 1 }))).toBe(
      'verification',
    );
  });

  it('EX-44 réglage hors des valeurs de Ki&La : vérification, base vide', async () => {
    const result = await convertPresence(
      db,
      samplePresence(),
      { ...SETTINGS, alertThreshold: 99 },
      { today: TODAY },
    );
    expect(result).toEqual({ ok: false, reason: 'verification' });
    expect(await totalRows()).toBe(0);
  });

  it('EX-44 un nouvel essai après un refus réussit sur la même base', async () => {
    await refused((r) => {
      at(r.members, 0).lastName = 'A'.repeat(101);
    });
    const result = await convertPresence(db, samplePresence(), SETTINGS, { today: TODAY });
    expect(result.ok).toBe(true);
  });
});

describe('EX-44 convertPresence : vérifications défensives (revue de sécurité)', () => {
  it.each<[string, Fake]>([
    [
      'compte différent',
      (s) => (s === 'SELECT count(*) AS n FROM members' ? [{ n: 2 }] : undefined),
    ],
    [
      'clé étrangère rompue',
      (s) => (s === 'PRAGMA foreign_key_check' ? [{ table: 'x' }] : undefined),
    ],
    [
      'intégrité en échec',
      (s) => (s === 'PRAGMA integrity_check' ? [{ integrity_check: 'abîmé' }] : undefined),
    ],
  ])('EX-44 %s : vérification, base vide', async (_, fake) => {
    expect(await refused(unchanged, faking(fake))).toBe('verification');
  });

  it('EX-44 base vide contrôlée dans la transaction', async () => {
    const target = faking((s) =>
      s.startsWith('SELECT 1 AS used FROM') ? [{ used: 1 }] : undefined,
    );
    await expect(
      convertPresence(target, samplePresence(), SETTINGS, { today: TODAY }),
    ).rejects.toThrow(NOT_EMPTY_TARGET);
    expect(await totalRows()).toBe(0);
  });
});

describe('EX-44 convertPresence : autre erreur, remontée après annulation', () => {
  it.each<[string, Error, string]>([
    ['disque plein (node:sqlite)', sqliteError('database or disk is full', 13), 'SQLITE_FULL'],
    [
      'disque plein (expo-sqlite)',
      sqliteError('Error code 13: database or disk is full'),
      'SQLITE_FULL',
    ],
    ['erreur d’entrée-sortie étendue', sqliteError('disk I/O error', 266), 'SQLITE_IOERR'],
  ])('EX-22 %s : base vide, erreur remontée, code seul au journal', async (_, error, code) => {
    const target = faking(
      () => undefined,
      (sql) => {
        if (sql.startsWith('INSERT INTO attendances')) throw error;
      },
    );
    await expect(
      convertPresence(target, samplePresence(), SETTINGS, { today: TODAY }),
    ).rejects.toBe(error);
    expect(await totalRows()).toBe(0);
    expect(logged()).toContain(`LEGACY_CONVERT_FAILED_${code}`);
    expect(logged()).not.toMatch(/disk|full|I\/O/);
  });

  it('EX-44 erreur du programme (TypeError) : remontée, journal sans code SQLite', async () => {
    const error = new TypeError('valeur inattendue');
    const target = faking((s) => {
      if (s === 'PRAGMA integrity_check') throw error;
      return undefined;
    });
    await expect(
      convertPresence(target, samplePresence(), SETTINGS, { today: TODAY }),
    ).rejects.toBe(error);
    expect(await totalRows()).toBe(0);
    expect(logged()).toContain('LEGACY_CONVERT_FAILED');
    expect(logged()).not.toContain('inattendue');
  });
});
