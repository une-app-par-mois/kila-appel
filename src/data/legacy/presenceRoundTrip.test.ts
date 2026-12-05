/**
 * @jest-environment node
 */
// Ticket 112, EX-44, EX-20, EX-23, EX-22 (zone sensible) : sur de vrais fichiers (node:fs et
// node:sqlite), chaque jeu fictif suit tout le cycle de Ki&La : reprise (110a), sauvegarde, Tout
// effacer (111e et 111i : fichiers de l'ancienne version, puis la base), restauration ; mêmes
// lignes qu'après la reprise, table par table. Chaque jeu illisible rend l'état d'échec, l'ancienne
// base intacte (SHA-256). Données fictives seulement (SEC-13).
import { readdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { dumpKila, legacyDir, nodeLegacyFiles, TODAY } from '@/__fixtures__/legacyFiles';
import {
  buildPresenceDb,
  largePresence,
  NO_ROWS,
  samplePresence,
  sha256,
  truncateFile,
  writeRandomBytes,
} from '@/__fixtures__/presenceDb';
import {
  EDGE_CORRECTIONS,
  edgeCasesPresence,
  NAME_101,
  tooLongNamePresence,
} from '@/__fixtures__/presenceEdgeCases';
import { smallPresence } from '@/__fixtures__/presenceSmall';
import { exportBackup, restoreBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import { eraseAll } from '@/data/eraseAll';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { SETTING_KEYS } from '@/data/settingsRepo';
import { eraseLegacy } from './legacyErase';
import { KILA_COLUMNS, type KilaTable } from './presenceMap';
import type { PresenceRows } from './presenceTypes';
import { upgradePresence } from './presenceUpgrade';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

let env: ReturnType<typeof legacyDir>;
let out: ReturnType<typeof tempDir>;
beforeEach(() => {
  out = tempDir();
});
afterEach(() => {
  env.remove();
  out.remove();
});

const upgrade = () =>
  upgradePresence({
    files: nodeLegacyFiles(),
    openDb: async (path) => openNodeDb(path),
    dir: env.dir,
    settingsPath: env.settingsPath,
    today: TODAY,
  });

/** Table de l'ancienne version d'où vient chaque table de Ki&La (EX-44 : mêmes comptes). */
const SOURCE: Record<Exclude<KilaTable, 'settings'>, keyof PresenceRows> = {
  seasons: 'seasons',
  members: 'members',
  emergency_contacts: 'emergencyContacts',
  groups: 'groups',
  enrollments: 'enrollments',
  slots: 'slots',
  slot_dates: 'slotDates',
  slot_groups: 'slotGroups',
  sessions: 'sessions',
  session_groups: 'sessionGroups',
  attendances: 'attendances',
  alert_acks: 'alertAcks',
};

/**
 * Réglages attendus après la restauration : ceux de la sauvegarde, c'est-à-dire ceux de la reprise
 * plus la date de la sauvegarde ; les marques internes de la copie de secours n'y sont jamais.
 */
const settingsAfterRestore = (settings: unknown[]) => {
  const internal = new Set<string>([
    SETTING_KEYS.safetyErasePending,
    SETTING_KEYS.safetyShelterPending,
  ]);
  const kept = (settings as { key: string; value: string }[]).filter((s) => !internal.has(s.key));
  return [...kept, { key: SETTING_KEYS.lastBackupAt, value: TODAY }].sort((a, b) =>
    a.key.localeCompare(b.key),
  );
};

/** Fichiers laissés par l'ancienne version ou la reprise : tout sauf la base de Ki&La. */
const legacyLeftovers = () => [
  ...env.list().filter((name) => name !== 'kila.db'),
  ...readdirSync(dirname(env.settingsPath)),
];

/** Reprise, sauvegarde, Tout effacer, restauration ; rend la reprise et le contenu final. */
const roundTrip = async (rows: PresenceRows) => {
  env = legacyDir(rows);
  const result = await upgrade();
  const afterUpgrade = await dumpKila(env.at('kila.db'));
  const db = await prepareDatabase(openNodeDb(env.at('kila.db')));
  try {
    const backupPath = out.path('sauvegarde.db');
    await exportBackup(db, backupPath, TODAY);
    // Tout effacer (111i) : les fichiers de l'ancienne version d'abord, puis la base.
    await eraseLegacy(nodeLegacyFiles(), env.dir, env.settingsPath);
    await eraseAll(db);
    // EX-23 : plus aucun fichier hérité, et la base de Ki&La est vide.
    expect(legacyLeftovers()).toEqual([]);
    for (const table of Object.keys(KILA_COLUMNS)) {
      expect(await db.query(`SELECT 1 FROM ${table} LIMIT 1`)).toEqual([]);
    }
    const verified = await verifyBackup(backupPath, out.path('copie.db'), {
      files: nodeFiles,
      open: openNode,
      today: TODAY,
    });
    if (!verified.ok) throw new Error(`sauvegarde refusée : ${verified.reason}`);
    await restoreBackup(db, verified.backup);
  } finally {
    await db.close();
  }
  return { result, afterUpgrade, restored: await dumpKila(env.at('kila.db')) };
};

describe('EX-44 EX-20 EX-23 aller-retour complet de la reprise (ticket 112)', () => {
  it.each([
    ['vide', () => NO_ROWS as unknown as PresenceRows, 'empty'],
    ['petit club', smallPresence, 'done'],
    ['cas limites', edgeCasesPresence, 'done'],
  ] as const)(
    'EX-44 jeu %s : reprise, sauvegarde, Tout effacer, restauration : mêmes lignes',
    async (_name, make, status) => {
      const rows = make();
      const { result, afterUpgrade, restored } = await roundTrip(rows);
      expect(result.status).toBe(status);
      // EX-44 : pour chaque table, autant de lignes reprises que dans l'ancienne base.
      for (const [table, source] of Object.entries(SOURCE)) {
        expect([table, afterUpgrade[table]?.length]).toEqual([table, rows[source].length]);
      }
      const { settings, ...tables } = afterUpgrade;
      const { settings: restoredSettings, ...restoredTables } = restored;
      expect(restoredTables).toEqual(tables);
      expect(restoredSettings).toEqual(settingsAfterRestore(settings ?? []));
    },
  );

  it('EX-44 cas limites : une correction de chaque sorte, comptée sans nom', async () => {
    const { result } = await roundTrip(edgeCasesPresence());
    expect(result).toMatchObject({ status: 'done', summary: { corrections: EDGE_CORRECTIONS } });
  });

  it('EX-44 cas limites : séance enregistrée sans groupe, non planifiée et préparée gardées', async () => {
    const { restored } = await roundTrip(edgeCasesPresence());
    expect(restored.sessions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 4, state: 'recorded', group_count: null, slot_id: null }),
        expect.objectContaining({ id: 5, state: 'prepared', group_count: null }),
        expect.objectContaining({ id: 6, state: 'unscheduled' }),
      ]),
    );
  });
});

describe('EX-22 jeux illisibles : état d’échec, ancienne base intacte (ticket 112)', () => {
  it.each([
    ['octets aléatoires', samplePresence, (p: string) => writeRandomBytes(p, 112), 'invalid'],
    ['fichier tronqué', largePresence, truncateFile, 'invalid'],
    [
      'version 9',
      samplePresence,
      (p: string) => {
        rmSync(p, { recursive: true, force: true });
        buildPresenceDb(p, { rows: samplePresence(), version: 9 });
      },
      'invalid',
    ],
    ['nom de 101 caractères', tooLongNamePresence, () => undefined, 'too_large'],
  ] as const)('EX-22 %s : échec, rien n’est effacé', async (_name, make, damage, cause) => {
    env = legacyDir(make());
    damage(env.at('presence.db'));
    const before = { base: env.sha('presence.db'), settings: sha256(env.settingsPath) };
    await expect(upgrade()).resolves.toEqual({ status: 'failed', cause });
    expect(env.sha('presence.db')).toBe(before.base);
    expect(sha256(env.settingsPath)).toBe(before.settings);
    expect(env.list()).not.toContain('kila.db');
    expect(env.list().filter((n) => !n.startsWith('presence-secours'))).toEqual(['presence.db']);
  });

  it('SEC-06 le nom de 101 caractères dépasse d’un la limite des noms', () => {
    expect([...NAME_101]).toHaveLength(101);
  });
});
