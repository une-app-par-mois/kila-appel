/**
 * @jest-environment node
 */
// Ticket 109, EX-44 : horodatages de l'ancienne version ramenés à la date locale de l'appareil,
// sous deux fuseaux. Le fuseau se fixe au démarrage du processus (jest.config.js le pose à
// Europe/Paris) : changer `process.env.TZ` dans un test n'a pas d'effet. Le second fuseau tourne
// donc dans un Jest enfant, lancé sur ce seul fichier avec son propre `TZ`. Données fictives.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { samplePresence } from '@/__fixtures__/presenceDb';
import { mapPresence } from './presenceMap';

/** Ligne `i` de la liste, ou une erreur si elle manque. */
const at = <T>(list: readonly T[], i: number): T => {
  const item = list[i];
  if (item === undefined) throw new Error(`ligne ${i} absente`);
  return item;
};

const ROOT = join(__dirname, '..', '..', '..');
const CHILD = 'KILA_ZONE_CHILD';

const ZONES: readonly [string, string][] = [
  ['Europe/Paris', '2025-11-03'],
  ['America/New_York', '2025-11-02'],
];

const currentZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const mapped = () => {
  const rows = samplePresence();
  at(rows.slots, 0).createdAt = '2025-11-02T23:30:00.000Z';
  at(rows.alertAcks, 0).ackedAt = '2025-11-02T23:30:00Z';
  at(rows.members, 2).archivedAt = '2025-11-02T23:30:00.000Z';
  const settings = {
    alertThreshold: 3,
    retentionSeasons: 3,
    reminderEnabled: false,
    reminderDelayMin: 30,
    corrections: 0,
    unreadable: false,
  };
  const result = mapPresence(rows, settings, { today: '2026-06-15' });
  if (!result.ok) throw new Error(`refus inattendu : ${result.reason}`);
  return result.rows;
};

/**
 * Configuration du Jest enfant : celle du dépôt réduite à ce que ce fichier charge, sans le fuseau
 * que jest.config.js force (un fichier hors de src/ ne se charge pas depuis un test, ABS-01).
 */
const CHILD_CONFIG = {
  rootDir: ROOT,
  preset: 'jest-expo',
  roots: ['<rootDir>/src'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};

/** Jest enfant sur ce fichier, sous `zone`. */
const runChild = (zone: string) => {
  const child = spawnSync(
    process.execPath,
    [
      join(ROOT, 'node_modules', 'jest', 'bin', 'jest.js'),
      '--ci',
      '--coverage=false',
      '--config',
      JSON.stringify(CHILD_CONFIG),
      '--runTestsByPath',
      join(__dirname, 'presenceMapZone.test.ts'),
    ],
    { env: { ...process.env, TZ: zone, [CHILD]: zone }, encoding: 'utf8' },
  );
  return child.status;
};

describe('EX-44 date locale sous deux fuseaux (TZ)', () => {
  const only = process.env[CHILD];
  it.each(ZONES.filter(([zone]) => only === undefined || only === zone))(
    'EX-44 %s : %s',
    (zone, expected) => {
      if (currentZone() !== zone) {
        // Dans l'enfant, le fuseau doit être le bon : jamais de petit-enfant.
        expect(only).toBeUndefined();
        expect(runChild(zone)).toBe(0);
        return;
      }
      const rows = mapped();
      expect(at(rows.slots, 0).schedule_from).toBe(expected);
      expect(at(rows.alert_acks, 0).acked_at).toBe(expected);
      expect(at(rows.members, 2).archived_at).toBe(expected);
      // Les dates des inscriptions restent telles quelles (ce que l'ancienne version affichait).
      expect(at(rows.enrollments, 0).start_date).toBe('2025-09-01');
    },
    60_000,
  );
});
