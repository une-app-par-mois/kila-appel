// Ticket 111d, EX-44 (zone sensible) : message « Vos données ont été reprises » (maquette
// `reprise-reussie` du 105b), une seule fois après une reprise `done` ou `resumed`, jamais pour
// `empty`. Comptes d'EX-20 accordés et lus d'un bloc ; « Faire une sauvegarde » ouvre Sauvegarde,
// « Continuer » l'accueil ; aucun réglage écrit (ABS-03). Vraie base node:sqlite ; données fictives.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { BackHandler, Text } from 'react-native';
import { seed } from '@/__fixtures__/seed';
import RootLayout from '@/app/_layout';
import UpgradeNotice from '@/app/reprise';
import { labels } from '@/config/libelles';
import { KILA_COLUMNS, type KilaTable } from '@/data/legacy/presenceMap';
import type { UpgradeResult, UpgradeSummary } from '@/data/legacy/presenceUpgrade';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { resetDatabaseForTests } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';
import { offerUpgradeNotice, resetUpgradeNoticeForTests } from '@/hooks/useUpgradeNotice';

const mockLog = jest.requireMock('@/data/log').log as jest.Mock;

let mockFile = '';
// Nettoyage du démarrage (vidage du cache) : retardé par un test.
let mockCleanup = async (): Promise<void> => undefined;
jest.mock('@/data/expoDb', () => ({
  openExpoDb: async () => require('@/data/nodeDb').openNodeDb(mockFile),
  deleteAppDatabase: async () => undefined,
}));
jest.mock('@/data/expoFiles', () => ({
  expoStorage: () => ({ clear: () => mockCleanup() }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
}));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const legacy = jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
  'expoUpgradePresence' | 'expoLegacyPresent',
  (...args: never[]) => Promise<unknown>
>;

const t = labels.upgradeDone;
const Pile = () => <Text>pile fictive</Text>;
const Backup = () => <Text>sauvegarde fictive</Text>;
const mount = async () => {
  await renderRouter(
    { _layout: RootLayout, index: Pile, reprise: UpgradeNotice, donnees: Backup },
    { initialUrl: '/' },
  );
  await act(async () => undefined);
};
const ZERO = { date: 0, fin: 0, invisible: 0 };
const summary = (corrections = ZERO): UpgradeSummary => ({
  counts: Object.fromEntries(Object.keys(KILA_COLUMNS).map((k) => [k, 1])) as Record<
    KilaTable,
    number
  >,
  corrections,
  settings: { corrections: 0, unreadable: false },
});
const upgradeWith = (result: UpgradeResult) =>
  jest.spyOn(legacy, 'expoUpgradePresence').mockResolvedValue(result);
const names = () =>
  screen.getAllByRole('button').map((b) => within(b).queryByText(/./)?.props.children);
const settingsRows = async () => {
  const db = openNodeDb(mockFile);
  const rows = await db.query('SELECT * FROM settings ORDER BY key');
  await db.close();
  return rows;
};

let dir: string;
let expected: { members: number; groups: number; sessions: number };

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'kila-reprise-msg-'));
  mockFile = join(dir, 'kila.db');
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  resetUpgradeNoticeForTests();
  mockCleanup = async () => undefined;
  mockLog.mockClear();
  jest.spyOn(legacy, 'expoLegacyPresent').mockResolvedValue(true);
  const db = await prepareDatabase(openNodeDb(mockFile));
  await seed(db);
  const n = async (sql: string) => (await db.query<{ n: number }>(sql))[0]?.n ?? 0;
  expected = {
    members: await n('SELECT count(*) AS n FROM members'),
    groups: await n('SELECT count(*) AS n FROM groups'),
    sessions: await n("SELECT count(*) AS n FROM sessions WHERE state = 'recorded'"),
  };
  await db.close();
});
afterEach(() => {
  jest.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe('EX-44 « Vos données ont été reprises » (ticket 111d)', () => {
  it('`done` : textes de la maquette, comptes d’EX-20, corrections, boutons dans l’ordre', async () => {
    upgradeWith({ status: 'done', summary: summary({ date: 2, fin: 1, invisible: 0 }) });
    await mount();
    expect(await screen.findByRole('header', { name: t.title })).toBeTruthy();
    const counts = labels.restore.counts(expected.members, expected.groups, expected.sessions);
    expect(expected.members).toBeGreaterThan(1);
    expect(screen.getByText(counts)).toBeTruthy();
    for (const text of [
      t.cardTitle,
      'Corrections faites : 2 dates invalides vidées, 1 fin d’inscription ramenée à son début.',
      labels.restore.legacy.notKept,
      t.remindTitle,
      t.remind,
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(names()).toEqual([t.save, t.continue]);
    expect(screen.queryByText('pile fictive')).toBeNull();
  });

  it('comptes lus d’un bloc par TalkBack, sans le point médian', async () => {
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    const counts = await screen.findByLabelText(
      t.countsSpoken(expected.members, expected.groups, expected.sessions),
    );
    expect(counts.props.accessible).toBe(true);
    expect(t.countsSpoken(1, 3, 112)).toBe('1 membre, 3 groupes, 112 séances');
  });

  it('comptes accordés au singulier et au pluriel', () => {
    expect(labels.restore.counts(1, 1, 1)).toBe('1 membre · 1 groupe · 1 séance');
    expect(labels.restore.counts(1, 3, 112)).toBe('1 membre · 3 groupes · 112 séances');
    expect(labels.restore.counts(0, 0, 0)).toBe('0 membre · 0 groupe · 0 séance');
  });

  it('sans correction : pas de phrase des corrections', async () => {
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await screen.findByRole('header', { name: t.title });
    expect(screen.queryByText(/Corrections faites/)).toBeNull();
    expect(screen.getByText(labels.restore.legacy.notKept)).toBeTruthy();
  });

  it('`resumed` : le message aussi', async () => {
    upgradeWith({ status: 'resumed', summary: summary({ date: 0, fin: 0, invisible: 3 }) });
    await mount();
    expect(await screen.findByRole('header', { name: t.title })).toBeTruthy();
    expect(screen.getByText('Corrections faites : 3 caractères invisibles retirés.')).toBeTruthy();
  });

  it.each<UpgradeResult>([
    { status: 'empty', summary: summary() },
    { status: 'none' },
    { status: 'kept' },
  ])('$status : aucun message, l’accueil', async (result) => {
    upgradeWith(result);
    await mount();
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    await act(async () => undefined);
    expect(screen.queryByText(t.title)).toBeNull();
  });

  it('`resumed` vide (tout à zéro hors réglages) : aucun message, comme `empty`', async () => {
    const counts = { ...summary().counts };
    for (const key of Object.keys(counts) as KilaTable[]) counts[key] = 0;
    upgradeWith({
      status: 'resumed',
      summary: { ...summary(), counts: { ...counts, settings: 4 } },
    });
    await mount();
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    await act(async () => undefined);
    expect(screen.queryByText(t.title)).toBeNull();
  });

  it('une seule fois : la même reprise proposée deux fois rend faux la seconde', () => {
    const upgrade = { status: 'done', summary: summary() } as const;
    expect(offerUpgradeNotice(upgrade)).toBe(true);
    expect(offerUpgradeNotice(upgrade)).toBe(false);
    expect(offerUpgradeNotice({ status: 'resumed', summary: summary() })).toBe(false);
  });

  /** Nettoyage du démarrage retenu : un vidage par dossier du cache, relâchés ensemble. */
  const holdCleanup = () => {
    const waiting: (() => void)[] = [];
    mockCleanup = () => new Promise<void>((resolve) => waiting.push(resolve));
    return async () => {
      expect(waiting.length).toBeGreaterThan(0);
      await act(async () => {
        for (const release of waiting) release();
      });
    };
  };

  it('nettoyage du démarrage retardé : aucun message avant sa fin', async () => {
    const release = holdCleanup();
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await act(async () => undefined);
    expect(screen.getByTestId('startup')).toBeTruthy();
    expect(screen.queryByText(t.title)).toBeNull();
    await release();
    expect(await screen.findByRole('header', { name: t.title })).toBeTruthy();
    expect(screen).toHavePathname('/reprise');
  });

  it('ouverture en échec : un code au journal, l’accueil reste', async () => {
    const release = holdCleanup();
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await act(async () => undefined);
    // Le routeur est lié au premier rendu : l'espion se pose après lui.
    jest.spyOn(router, 'push').mockImplementationOnce(() => {
      throw new Error('navigation fictive');
    });
    await release();
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    expect(mockLog).toHaveBeenCalledWith('UPGRADE_NOTICE_PUSH_FAILED');
    expect(screen.queryByText(t.title)).toBeNull();
  });

  it('« Continuer » : l’accueil, et le message ne revient plus', async () => {
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await fireEvent.press(await screen.findByRole('button', { name: t.continue }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    await act(async () => router.push('/reprise'));
    await act(async () => undefined);
    expect(screen.queryByText(t.title)).toBeNull();
    expect(screen.getByText('pile fictive')).toBeTruthy();
  });

  it('« Faire une sauvegarde » : l’écran Sauvegarde, puis plus de message', async () => {
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await fireEvent.press(await screen.findByRole('button', { name: t.save }));
    expect(await screen.findByText('sauvegarde fictive')).toBeTruthy();
    expect(screen).toHavePathname('/donnees');
    await act(async () => router.push('/reprise'));
    await act(async () => undefined);
    expect(screen.queryByText(t.title)).toBeNull();
  });

  it('retour Android : comme « Continuer »', async () => {
    const handlers = new Set<() => boolean | null | undefined>();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      const listener = handler as () => boolean;
      handlers.add(listener);
      return { remove: () => handlers.delete(listener) };
    });
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await screen.findByRole('header', { name: t.title });
    await act(async () => {
      // Comme Android : du dernier inscrit au premier, jusqu'au premier qui traite le retour.
      for (const handler of [...handlers].reverse()) if (handler()) break;
    });
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    expect(screen.queryByText(t.title)).toBeNull();
    // Consommé : rouvert, le message ne revient plus.
    await act(async () => router.push('/reprise'));
    await act(async () => undefined);
    expect(screen.queryByText(t.title)).toBeNull();
    expect(screen.getByText('pile fictive')).toBeTruthy();
  });

  it('ABS-03 : aucun réglage écrit pour retenir l’affichage', async () => {
    const before = await settingsRows();
    upgradeWith({ status: 'done', summary: summary() });
    await mount();
    await fireEvent.press(await screen.findByRole('button', { name: t.continue }));
    await screen.findByText('pile fictive');
    expect(await settingsRows()).toEqual(before);
  });
});
