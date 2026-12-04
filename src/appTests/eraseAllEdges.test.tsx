// Tout effacer, cas limites (ticket 015f, EX-23 ; revues de code et de sécurité) : double appui
// et accueil déjà monté. Vraie base node:sqlite et jeu fictif ; copies du cache imitées (le vidage
// est vérifié dans `eraseAll.test.tsx`). Horloge figée au vendredi 27/11/2026. Rangée « Garder » /
// « Tout effacer » en grande taille de texte (ticket 091a, NF-06) : fenêtre simulée. Ticket 111i
// (EX-23, ABS-05) : fichiers de l'ancienne version, expo-file-system imité sur node:fs (ADR-008),
// dossier des bases fictif.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { tempDir } from '@/__fixtures__/backupFiles';
import { legacyDir } from '@/__fixtures__/legacyFiles';
import { seed } from '@/__fixtures__/seed';
import EraseAll from '@/app/tout-effacer';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoFiles', () => ({
  ...jest.requireActual('@/data/expoFiles'),
  expoBackupDeps: { files: { clear: async () => {} } },
  expoStorage: () => ({ clear: async () => {} }),
  expoPicker: () => ({ clearPicked: async () => {} }),
}));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
let mockDir: unknown = null;
jest.mock('expo-file-system', () => require('@/__fixtures__/expoModules').fakeFileSystem());
jest.mock('expo-sqlite', () =>
  Object.defineProperty({}, 'defaultDatabaseDirectory', { get: () => mockDir }),
);
type Method = (this: { uri: string }) => unknown;
const fs = jest.requireMock('expo-file-system') as {
  File: { prototype: { delete: Method; exists: boolean } };
};
/** Fenêtre simulée (091a) ; sinon celle de Jest. */
let mockWindow: object | null = null;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => {
  const actual = jest.requireActual('react-native/Libraries/Utilities/useWindowDimensions');
  return { __esModule: true, default: () => mockWindow ?? actual.default() };
});

const Stub = () => null;
const routes = {
  _layout: RootStack,
  ...tabRoutes,
  'tout-effacer': EraseAll,
  'groupes/nouveau': Stub,
  'saisons/index': Stub,
  urgence: Stub,
};
const t = labels.eraseAll;
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('EX-23 Tout effacer : cas limites', () => {
  let db: Db;
  let empty: ReturnType<typeof tempDir>;
  beforeEach(async () => {
    empty = tempDir();
    mockDir = empty.path('SQLite');
    mkdirSync(mockDir as string);
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    mockDb = db;
    log.mockClear();
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockWindow = null;
    mockDb = null;
    await db.close();
    empty.remove();
    jest.restoreAllMocks();
  });

  it('EX-23 double appui avant que l’écran ne se redessine : un seul effacement, Bienvenue', async () => {
    const router = await renderRouter(routes, { initialUrl: '/parametres' });
    await fireEvent.press(await screen.findByRole('button', { name: t.section }));
    await fireEvent.changeText(await screen.findByLabelText(t.field), 'EFFACER');
    const red = button('Tout effacer');
    await act(async () => {
      fireEvent.press(red);
      fireEvent.press(red);
    });
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(log).not.toHaveBeenCalledWith('ERASE_ALL_REFUSED');
    expect(log).not.toHaveBeenCalledWith('ERASE_ALL_FAILED');
    expect(screen.queryByText(t.failed)).toBeNull();
  });

  it('EX-23 l’accueil déjà monté ne montre jamais l’ancien état après l’effacement', async () => {
    // Lectures lentes après l'effacement (comme sur un téléphone) : l'accueil ne doit pas montrer
    // l'ancien écran « mise en route faite » le temps de relire (revue de code du 015f).
    let slow = false;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const query = db.query.bind(db);
    jest
      .spyOn(db, 'query')
      .mockImplementation((sql, params) =>
        slow ? gate.then(() => query(sql, params)) : query(sql, params),
      );
    const transaction = db.transaction.bind(db);
    jest.spyOn(db, 'transaction').mockImplementation(async (work) => {
      const result = await transaction(work);
      slow = true;
      return result;
    });
    const router = await renderRouter(routes, { initialUrl: '/' });
    // Marque de l'accueil chargé : une section tirée des données. « Urgence » ne convient plus, il
    // est aussi dans l'en-tête de chargement (ticket 080).
    expect(await screen.findByText(labels.alerts.section)).toBeTruthy();
    await act(async () => {
      appRouter.push('/tout-effacer');
    });
    await fireEvent.changeText(await screen.findByLabelText(t.field), 'EFFACER');
    await fireEvent.press(button('Tout effacer'));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(screen.queryByText(labels.alerts.section)).toBeNull();
    release();
    expect(await screen.findByText(labels.welcome.seasonCreated('2026-2027'))).toBeTruthy();
  });

  it('091a NF-06 411 dp, texte 2,0 : « Garder » ne tient plus dans son tiers, deux moitiés', async () => {
    mockWindow = { width: 411, height: 914, scale: 1, fontScale: 2 };
    await renderRouter(routes, { initialUrl: '/tout-effacer' });
    const row = await screen.findByTestId('erase-all-actions');
    const buttons = within(row).getAllByRole('button');
    expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row');
    expect(buttons.map((b) => within(b).getByText(/.+/).props.children)).toEqual([
      t.cancel,
      t.confirm,
    ]);
    expect(buttons.map((b) => StyleSheet.flatten(b.props.style).flex)).toEqual([1, 1]);
  });

  const eraseFrom = async (url: string) => {
    const router = await renderRouter(routes, { initialUrl: url });
    await fireEvent.changeText(await screen.findByLabelText(t.field), 'EFFACER');
    await fireEvent.press(button('Tout effacer'));
    return router;
  };
  const members = async () => (await db.query('SELECT id FROM members')).length;

  it('EX-23 111i fichiers hérités : phrase de la maquette, tout effacé sauf kila.db, Bienvenue', async () => {
    const env = legacyDir();
    mockDir = env.dir;
    writeFileSync(env.at('kila.db'), 'kila fictive');
    writeFileSync(env.at('presence-secours.db-wal'), 'fictif');
    const kila = env.sha('kila.db');
    try {
      await renderRouter(routes, { initialUrl: '/tout-effacer' });
      expect(await screen.findByText(t.legacyNote)).toBeTruthy();
      await fireEvent.changeText(screen.getByLabelText(t.field), 'EFFACER');
      await fireEvent.press(button('Tout effacer'));
      await waitFor(() => expect(env.list()).toEqual(['kila.db']));
      expect(env.sha('kila.db')).toBe(kila);
      expect(existsSync(env.settingsPath)).toBe(false);
      expect(await members()).toBe(0);
      expect(log).toHaveBeenCalledWith('LEGACY_ERASE_DONE');
    } finally {
      env.remove();
    }
  });

  it('EX-23 111i sans fichier hérité : pas de phrase, effacement comme avant', async () => {
    // Le test de présence finit par le `.crc` des réglages : la phrase est alors décidée.
    const seen: string[] = [];
    const exists = jest.spyOn(fs.File.prototype, 'exists', 'get');
    exists.mockImplementation(function (this: { uri: string }) {
      seen.push(this.uri);
      return false;
    });
    await renderRouter(routes, { initialUrl: '/tout-effacer' });
    await waitFor(() => expect(seen.some((uri) => uri.endsWith('.crc'))).toBe(true));
    await act(async () => undefined);
    expect(screen.queryByText(t.legacyNote)).toBeNull();
    exists.mockRestore();
    await fireEvent.changeText(screen.getByLabelText(t.field), 'EFFACER');
    await fireEvent.press(button('Tout effacer'));
    await waitFor(() => expect(log).toHaveBeenCalledWith('LEGACY_ERASE_DONE'));
    expect(await members()).toBe(0);
  });

  it('EX-23 111i dossier des bases inconnu : phrase affichée, « Réessayez », base intacte', async () => {
    mockDir = null;
    const router = await eraseFrom('/tout-effacer');
    expect(await screen.findByText(t.legacyFailed)).toBeTruthy();
    expect(screen.getByText(t.legacyNote)).toBeTruthy();
    expect(screen.queryByText(t.failed)).toBeNull();
    expect(router.getPathname()).toBe('/tout-effacer');
    expect(await members()).toBe(2);
  });

  it('EX-23 111i échec d’un fichier hérité : arrêt avant la base, ancienne base intacte, codes seuls', async () => {
    const env = legacyDir();
    mockDir = env.dir;
    writeFileSync(env.at('reprise-a-terminer'), 'témoin fictif');
    const base = env.sha('presence.db');
    const real = fs.File.prototype.delete;
    jest.spyOn(fs.File.prototype, 'delete').mockImplementation(function (this: { uri: string }) {
      if (this.uri.endsWith('/reprise-a-terminer')) throw new Error(`EACCES ${env.dir} Dupont`);
      return real.call(this);
    });
    try {
      await eraseFrom('/tout-effacer');
      expect(await screen.findByText(t.legacyFailed)).toBeTruthy();
      expect(env.sha('presence.db')).toBe(base);
      expect(await members()).toBe(2);
      for (const call of log.mock.calls) {
        expect(call[0]).toMatch(/^[A-Z_]+$/);
        expect(JSON.stringify(call.slice(1))).not.toMatch(/\/|Dupont/);
      }
      expect(log).toHaveBeenCalledWith('LEGACY_ERASE_FAILED', { stepId: 2 });
      // Le bouton reste utilisable : un nouvel essai aboutit.
      jest.restoreAllMocks();
      await fireEvent.press(button('Tout effacer'));
      await waitFor(() => expect(env.list()).toEqual([]));
    } finally {
      env.remove();
    }
  });
});
