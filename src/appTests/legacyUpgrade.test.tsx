// Ticket 111h, EX-22, EX-44 (zone sensible) : écrans « Reprise en cours » et « Reprise impossible »
// du layout racine (maquettes du 105b). Rien d'autre n'est ouvert pendant ces écrans, ni
// `kila.db` avant la fin ; aucun code ni nom de fichier à l'écran. Vraie base node:sqlite dans un
// dossier temporaire ; données fictives.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { BackHandler, Text } from 'react-native';
import { seed } from '@/__fixtures__/seed';
import RootLayout from '@/app/_layout';
import { labels } from '@/config/libelles';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import type { UpgradeCause } from '@/data/legacy/presenceUpgradeFiles';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { resetDatabaseForTests } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';

let mockFile = '';
const mockOpened = jest.fn();
jest.mock('@/data/expoDb', () => ({
  openExpoDb: async () => {
    mockOpened();
    return require('@/data/nodeDb').openNodeDb(mockFile);
  },
  deleteAppDatabase: async () => undefined,
}));
jest.mock('@/data/expoFiles', () => ({
  expoStorage: () => ({ clear: async () => undefined }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
}));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Imitation de jest.setup.js : seule la reprise est remplacée ; ici, aussi la présence et la mise
// de côté (l'adaptateur a ses propres tests).
const legacy = jest.requireMock('@/data/legacy/expoLegacyFiles') as Record<
  'expoUpgradePresence' | 'expoLegacyPresent' | 'expoSetAsideLegacy',
  (...args: never[]) => Promise<unknown>
>;

const t = labels.legacyUpgrade;
const Pile = () => <Text>pile fictive</Text>;
const mount = () => renderRouter({ _layout: RootLayout, index: Pile }, { initialUrl: '/' });
const gate = () => {
  let release: (result: UpgradeResult) => void = () => undefined;
  const wait = new Promise<UpgradeResult>((resolve) => (release = resolve));
  return { wait, release: (result: UpgradeResult) => release(result) };
};
const button = (name: string) => screen.queryByRole('button', { name });
let upgrade: jest.SpyInstance;
let present: jest.SpyInstance;
let setAside: jest.SpyInstance;
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kila-reprise-'));
  mockFile = join(dir, 'kila.db');
  mockOpened.mockClear();
  resetDatabaseForTests();
  resetStartupCleanupForTests();
  upgrade = jest.spyOn(legacy, 'expoUpgradePresence');
  present = jest.spyOn(legacy, 'expoLegacyPresent').mockResolvedValue(true);
  setAside = jest.spyOn(legacy, 'expoSetAsideLegacy').mockResolvedValue('done');
});
afterEach(() => {
  jest.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

/** Aucun écran de la pile ni de récupération, aucun nom de fichier ni code. */
const nothingElse = () => {
  expect(screen.queryByText('pile fictive')).toBeNull();
  expect(screen.queryByText(labels.recovery.title)).toBeNull();
  expect(screen.queryByText(/\.db|presence|kila-|LEGACY|invalid|too_large|space/)).toBeNull();
};
const failWith = async (cause: UpgradeCause) => {
  upgrade.mockResolvedValueOnce({ status: 'failed', cause });
  await mount();
  await act(async () => undefined);
};

describe('EX-44 « Reprise en cours » (ticket 111h)', () => {
  it('sans ancienne base : la vue neutre reste pendant la reprise', async () => {
    present.mockResolvedValue(false);
    const run = gate();
    upgrade.mockImplementationOnce(() => run.wait);
    await mount();
    await act(async () => undefined);
    expect(screen.getByTestId('startup')).toBeTruthy();
    expect(screen.queryByText(t.runningTitle)).toBeNull();
    await act(async () => run.release({ status: 'none' }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
  });

  it('ancienne base : textes de la maquette, aucun bouton, kila.db pas ouverte, retour sans effet', async () => {
    const handlers: (() => boolean | null | undefined)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      handlers.push(handler as () => boolean);
      return { remove: jest.fn() };
    });
    const run = gate();
    upgrade.mockImplementationOnce(() => run.wait);
    await mount();
    await act(async () => undefined);
    expect(screen.getByRole('header', { name: t.runningTitle })).toBeTruthy();
    for (const text of [t.running, t.runningNext, t.runningStatus]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryAllByRole('button')).toEqual([]);
    nothingElse();
    expect(mockOpened).not.toHaveBeenCalled();
    expect(handlers.map((handler) => handler())).toContain(true);
    await act(async () => run.release({ status: 'none' }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    expect(mockOpened).toHaveBeenCalledTimes(1);
  });
});

describe('EX-22 « Reprise impossible » (ticket 111h)', () => {
  it('cause générale : message unique, « Réessayer », « Restaurer », « Commencer sans », aide', async () => {
    await failWith('invalid');
    expect(screen.getByRole('header', { name: t.failedTitle })).toBeTruthy();
    for (const text of [t.failed, t.failedChoice, t.help])
      expect(screen.getByText(text)).toBeTruthy();
    const names = screen
      .getAllByRole('button')
      .map((b) => within(b).queryByText(/./)?.props.children);
    // Ticket 111j : « Restaurer une sauvegarde » entre les deux (maquette `reprise-impossible`).
    expect(names).toEqual([t.retry, t.restore, t.startWithout]);
    nothingElse();
    expect(mockOpened).not.toHaveBeenCalled();
  });

  it('`too_large` : « Réessayer » masqué, deuxième phrase propre', async () => {
    await failWith('too_large');
    expect(button(t.retry)).toBeNull();
    expect(screen.getByText(t.tooLargeChoice)).toBeTruthy();
    expect(screen.queryByText(t.failedChoice)).toBeNull();
    expect(screen.getByText(t.failed)).toBeTruthy();
    expect(button(t.startWithout)).toBeTruthy();
  });

  it('`space` : la carte de la place manquante remplace la première', async () => {
    await failWith('space');
    expect(screen.getByText(t.space)).toBeTruthy();
    expect(screen.getByText(t.spaceUnchanged)).toBeTruthy();
    expect(screen.queryByText(t.failed)).toBeNull();
    expect(screen.queryByText(t.failedChoice)).toBeNull();
    expect(button(t.retry)).toBeTruthy();
    expect(screen.getByText(t.help)).toBeTruthy();
  });

  it('« Réessayer » : « Reprise en cours », puis la pile après une reprise réussie', async () => {
    await failWith('invalid');
    const run = gate();
    upgrade.mockImplementationOnce(() => run.wait);
    await fireEvent.press(screen.getByRole('button', { name: t.retry }));
    expect(screen.getByText(t.runningStatus)).toBeTruthy();
    expect(mockOpened).not.toHaveBeenCalled();
    await act(async () => run.release({ status: 'none' }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
  });

  it('« Commencer sans » : mise de côté une fois, boutons et retour bloqués, puis une base neuve', async () => {
    // Écouteurs encore actifs ; ceux d'avant l'appui (navigation) ne comptent pas.
    const handlers = new Set<() => boolean | null | undefined>();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      const listener = handler as () => boolean;
      handlers.add(listener);
      return { remove: () => handlers.delete(listener) };
    });
    let finish: (value: string) => void = () => undefined;
    setAside.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await failWith('invalid');
    const before = new Set(handlers);
    await fireEvent.press(screen.getByRole('button', { name: t.startWithout }));
    await fireEvent.press(screen.getByRole('button', { name: t.startWithout }));
    expect(screen.getByRole('button', { name: t.retry })).toBeDisabled();
    expect(screen.getByRole('button', { name: t.startWithout })).toBeDisabled();
    expect(screen.getByRole('button', { name: t.restore })).toBeDisabled();
    const added = [...handlers].filter((handler) => !before.has(handler));
    expect(added.map((handler) => handler())).toEqual([true]);
    expect(mockOpened).not.toHaveBeenCalled();
    await act(async () => finish('done'));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    expect(setAside).toHaveBeenCalledTimes(1);
    expect(mockOpened).toHaveBeenCalledTimes(1);
  });

  it('échec avant la disparition du témoin : l’écran reste, boutons réactivés, rien d’ouvert', async () => {
    setAside.mockResolvedValueOnce('failedBeforeMarker');
    await failWith('invalid');
    await fireEvent.press(screen.getByRole('button', { name: t.startWithout }));
    await act(async () => undefined);
    expect(screen.getByRole('header', { name: t.failedTitle })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.startWithout })).toBeEnabled();
    expect(screen.getByRole('button', { name: t.retry })).toBeEnabled();
    expect(screen.getByRole('button', { name: t.restore })).toBeEnabled();
    nothingElse();
    expect(mockOpened).not.toHaveBeenCalled();
  });

  it('échec au renommage seulement (témoin disparu, cas `kept`) : kila.db s’ouvre', async () => {
    setAside.mockRejectedValueOnce(new Error('panne fictive'));
    await failWith('invalid');
    await fireEvent.press(screen.getByRole('button', { name: t.startWithout }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    expect(mockOpened).toHaveBeenCalledTimes(1);
  });

  it('« Commencer sans » avec une kila.db lisible : ouverte telle quelle, rien d’effacé', async () => {
    const existing = await prepareDatabase(openNodeDb(mockFile));
    await seed(existing);
    const [before] = await existing.query<{ n: number }>('SELECT COUNT(*) AS n FROM members');
    await existing.close();
    await failWith('invalid');
    await fireEvent.press(screen.getByRole('button', { name: t.startWithout }));
    expect(await screen.findByText('pile fictive')).toBeTruthy();
    const after = openNodeDb(mockFile);
    expect(await after.query('SELECT COUNT(*) AS n FROM members')).toEqual([before]);
    await after.close();
  });
});
