/**
 * @jest-environment node
 */
// Ticket 109, EX-44, SEC-06, RM-04 : chaque refus annule toute la transaction ; la base cible
// reste vide. La vérification finale (comptes, clés étrangères, intégrité, checkRows) refuse ce
// que la correspondance laisse passer. ABS-04 : aucune valeur dans le résultat ni le journal.
import { samplePresence } from '@/__fixtures__/presenceDb';
import type { Db } from '@/data/db';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { convertPresence } from './presenceConvert';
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

/** Conversion d'un jeu modifié : refus attendu, base vide, aucune valeur rendue ni journalisée. */
const refused = async (change: (rows: PresenceRows) => void) => {
  const rows = samplePresence();
  change(rows);
  const result = await convertPresence(db, rows, SETTINGS, { today: TODAY });
  expect(await totalRows()).toBe(0);
  const calls = consoles.flatMap((spy) => spy.mock.calls);
  expect(calls).toHaveLength(1);
  expect(JSON.stringify(calls)).not.toMatch(/Fictif|Alix|Poussins|0600/);
  if (result.ok) return 'accepté';
  expect(Object.keys(result)).toEqual(['ok', 'reason']);
  return result.reason;
};

describe('EX-44 convertPresence : annulation complète sur chaque refus', () => {
  it.each<[string, (r: PresenceRows) => void, string]>([
    [
      'nom de 101 caractères',
      (r) => {
        at(r.members, 0).lastName = 'A'.repeat(101);
      },
      'trop_long',
    ],
    [
      'nom vide',
      (r) => {
        at(r.members, 1).firstName = ' ';
      },
      'obligatoire',
    ],
    [
      'date de séance invalide',
      (r) => {
        at(r.sessions, 2).date = '2025-02-29';
      },
      'date',
    ],
    [
      'clé étrangère rompue',
      (r) => {
        at(r.attendances, 3).memberId = 42;
      },
      'reference',
    ],
    [
      'téléphone étranger',
      (r) => {
        at(r.emergencyContacts, 0).phone = '+32470000000';
      },
      'telephone',
    ],
    [
      'série à 0',
      (r) => {
        at(r.alertAcks, 0).streak = 0;
      },
      'regle',
    ],
    [
      'statut inconnu',
      (r) => {
        at(r.attendances, 0).status = 'inconnu';
      },
      'verification',
    ],
  ])('EX-44 %s : refus, base vide', async (_, change, reason) => {
    expect(await refused(change)).toBe(reason);
    expect(JSON.stringify(at(consoles, 0).mock.calls[0])).toContain(
      `LEGACY_CONVERT_REJECTED_${reason.toUpperCase()}`,
    );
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

  it('SEC-10 séance d’un créneau d’une autre saison : vérification finale, base vide', async () => {
    expect(
      await refused((r) => {
        r.seasons.push({ ...at(r.seasons, 0), id: 2, label: '2024-2025', active: 0 });
        at(r.sessions, 0).seasonId = 2;
      }),
    ).toBe('verification');
  });

  it('EX-44 insertion refusée par la base (doublon de clé) : vérification, base vide', async () => {
    expect(
      await refused((r) => {
        r.slotGroups.push({ slotId: 1, groupId: 1 });
      }),
    ).toBe('verification');
  });

  it('EX-44 réglage hors des valeurs de Ki&La : vérification, base vide', async () => {
    const rows = samplePresence();
    const result = await convertPresence(
      db,
      rows,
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
