/**
 * @jest-environment node
 */
// Ticket 111m, EX-22, ABS-04, ABS-05 (zone sensible) : refus de « Reprendre les anciennes
// données ». Sans attente au début (verrou, reprise, nouvel essai, marque de blocage, promotion
// interrompue, aucune source) ; repris sous le verrou si l'état change pendant la confirmation
// (constat 1 de la revue de sécurité). Rien n'est touché : `kila.db` et la source restent
// intactes. Vrais fichiers fictifs sur node:fs.
import { copyFileSync, rmSync, writeFileSync } from 'node:fs';
import { openNode } from '@/__fixtures__/backupFiles';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { dump } from '@/__fixtures__/restoreFiles';
import { seed } from '@/__fixtures__/seed';
import type { Db } from '@/data/db';
import { expoStorage } from '@/data/expoFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { fileLock } from '@/hooks/fileLock';
import { type LegacyResumeState, resumeLegacy } from '@/hooks/legacyResume';
import { exclusive, resetUpgradeForTests, runUpgrade, setUpgrader } from '@/hooks/startupUpgrade';
import { resetStartupCleanupForTests, retrySafetyEraseAtStartup } from '@/hooks/useStartupCleanup';

let mockDir: unknown = null;
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
jest.mock('expo-sqlite', () =>
  Object.defineProperty(
    require('@/__fixtures__/expoModules').fakeSqlite(() => undefined),
    'defaultDatabaseDirectory',
    { get: () => mockDir },
  ),
);
jest.unmock('@/data/legacy/expoLegacyFiles');
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const ASIDE = 'presence-illisible.db';
const SAFETY = 'presence-secours.db';
const FAILED = { kind: 'show', state: { step: 'failed' } };
let legacy: ReturnType<typeof legacyDir>;
let db: Db;
const deps = () => ({ files: expoStorage('restauration'), open: openNode });
/** Écran qui confirme, après `meanwhile` (état changé pendant la confirmation). */
const ui = (meanwhile: () => unknown = () => undefined) => {
  const shown: LegacyResumeState[] = [];
  const decide = async () => {
    await meanwhile();
    return true;
  };
  return { shown, show: (s: LegacyResumeState) => shown.push(s), decide };
};
/** Promotion interrompue : marque « promotion en cours » (111r), annexe de la copie sans sa base. */
const interrupted = () => {
  writeFileSync(legacy.at('promotion-en-cours'), ASIDE);
  writeFileSync(legacy.at(`${SAFETY}-wal`), 'annexe fictive');
};
const move = (from: string, to: string) => {
  copyFileSync(legacy.at(from), legacy.at(to));
  rmSync(legacy.at(from), { recursive: true });
};

beforeEach(async () => {
  legacy = legacyDir();
  mockDir = legacy.dir;
  move('presence.db', ASIDE);
  db = await prepareDatabase(openNodeDb(legacy.at('kila.db')));
  await seed(db);
  resetUpgradeForTests();
  resetStartupCleanupForTests();
});
afterEach(async () => {
  fileLock.release('export');
  expect(fileLock.holder()).toBeNull();
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).not.toContain(legacy.dir);
  expect(logged).not.toMatch(/presence|kila\.db|restauration\.db|Fictif|Alix/);
  log.mockClear();
  await db.close();
  legacy.remove();
});

/** `run` refusé avec `code` : issue d'échec, `kila.db` inchangée, ancienne base intacte. */
const refused = async (
  code: string,
  run: () => Promise<unknown>,
  source = ASIDE,
  settings?: string[],
) => {
  const data = await dump(db);
  // Réglage posé par le test lui-même pendant la confirmation.
  if (settings !== undefined) data.settings = settings;
  const before = legacy.sha(ASIDE);
  await expect(run()).resolves.toEqual(FAILED);
  expect(await dump(db)).toEqual(data);
  expect(legacy.sha(source)).toBe(before);
  expect(log.mock.calls).toContainEqual([`LEGACY_RESUME_REFUSED_${code}`]);
};

describe('EX-22 refus sans attente (ticket 111m)', () => {
  it.each([
    ['verrou des fichiers pris', 'BUSY', async () => void fileLock.acquire('export')],
    [
      'reprise du démarrage en cours',
      'UPGRADE',
      async () => {
        setUpgrader(() => new Promise(() => undefined));
        void runUpgrade();
      },
    ],
    [
      'nouvel essai de l’effacement en cours',
      'RETRY',
      async () => {
        void exclusive(() => new Promise(() => undefined));
        void retrySafetyEraseAtStartup(db);
      },
    ],
    ['marque de blocage posée', 'SHELTER', () => settingsRepo(db).setSafetyShelterPending()],
    ['promotion interrompue', 'PROMOTION', async () => interrupted()],
    // M25 : une lecture en échec compte comme une promotion interrompue (par prudence).
    [
      'promotion illisible',
      'PROMOTION',
      async () => {
        mockDir = undefined;
      },
    ],
  ])('%s : rien n’est montré ni touché, code de refus', async (_case, code, arrange) => {
    await arrange();
    const steps = ui();
    await refused(code, () => resumeLegacy(deps(), db, steps));
    expect(steps.shown).toEqual([]);
  });

  it('aucune ancienne base : refus, code `LEGACY_RESUME_REFUSED_NONE`', async () => {
    rmSync(legacy.at(ASIDE), { recursive: true });
    await expect(resumeLegacy(deps(), db, ui())).resolves.toEqual(FAILED);
    expect(log.mock.calls).toContainEqual(['LEGACY_RESUME_REFUSED_NONE']);
  });
});

describe('EX-22 gardes repris sous le verrou (constat 1 de la revue de sécurité, 111m)', () => {
  it('marque de blocage posée pendant la confirmation : `SHELTER`', () =>
    refused(
      'SHELTER',
      () =>
        resumeLegacy(
          deps(),
          db,
          ui(() => settingsRepo(db).setSafetyShelterPending()),
        ),
      ASIDE,
      ['{"key":"legacy_safety_shelter_pending","value":"1"}'],
    ));

  it('source changée pendant la confirmation : `NONE`, la base déplacée reste intacte', () =>
    refused(
      'NONE',
      () =>
        resumeLegacy(
          deps(),
          db,
          ui(() => move(ASIDE, 'presence.db')),
        ),
      'presence.db',
    ));

  it('promotion interrompue apparue pendant la confirmation : `PROMOTION`', () =>
    refused('PROMOTION', () => resumeLegacy(deps(), db, ui(interrupted))));
});
