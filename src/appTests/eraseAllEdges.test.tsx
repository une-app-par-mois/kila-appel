// Tout effacer, cas limites (ticket 015f, EX-23 ; revues de code et de sécurité) : double appui
// et accueil déjà monté. Vraie base node:sqlite et jeu fictif ; copies du cache imitées (le vidage
// est vérifié dans `eraseAll.test.tsx`). Horloge figée au vendredi 27/11/2026. Rangée « Garder » /
// « Tout effacer » en grande taille de texte (ticket 091a, NF-06) : fenêtre simulée.
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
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
  expoBackupDeps: { files: { clear: async () => {} } },
  expoStorage: () => ({ clear: async () => {} }),
  expoPicker: () => ({ clearPicked: async () => {} }),
}));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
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
  beforeEach(async () => {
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
});
