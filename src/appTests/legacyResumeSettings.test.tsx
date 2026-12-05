// Ticket 111n, EX-22, EX-44 (zone sensible) : ligne « Reprendre les anciennes données » des
// Paramètres (maquette Paramètres du jalon 6). Elle n'apparaît que si une ancienne base est à
// reprendre (`expoResumeSource`), relue à chaque retour sur l'onglet et après une modification.
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { notifyDataChanged } from '@/hooks/dataChanged';

jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => null }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const real = jest.requireActual('@/data/legacy/expoLegacyRestore');
let mockSource: () => Promise<unknown> = real.expoResumeSource;
jest.mock('@/data/legacy/expoLegacyRestore', () => ({
  ...jest.requireActual('@/data/legacy/expoLegacyRestore'),
  expoResumeSource: () => mockSource(),
}));

const Resume = () => <Text>reprendre fictif</Text>;
const routes = { _layout: RootStack, ...tabRoutes, 'reprendre-anciennes': Resume };
const TITLE = 'Reprendre les anciennes données';
const SUBTITLE = 'Données de l’ancienne version, gardées sur l’appareil';
const rowNames = () =>
  screen.getAllByRole('button').map((b) => b.props.accessibilityLabel as string | undefined);

afterEach(() => {
  mockSource = real.expoResumeSource;
});

describe('EX-22 ligne « Reprendre les anciennes données » (ticket 111n)', () => {
  it('sans ancienne base (simulation par défaut des tests) : pas de ligne', async () => {
    await renderRouter(routes, { initialUrl: '/parametres' });
    expect(await screen.findByText(labels.settings.backup)).toBeTruthy();
    await act(async () => undefined);
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('ancienne base à reprendre : ligne et sous-titre sous « Sauvegarde et restauration »', async () => {
    mockSource = async () => 'presence-illisible.db';
    const router = await renderRouter(routes, { initialUrl: '/parametres' });
    expect(await screen.findByText(TITLE)).toBeTruthy();
    expect(screen.getByText(SUBTITLE)).toBeTruthy();
    const names = rowNames();
    const backup = names.findIndex((n) => n?.startsWith(labels.settings.backup));
    expect(names[backup + 1]?.startsWith(TITLE)).toBe(true);
    await fireEvent.press(screen.getByText(TITLE));
    await waitFor(() => expect(router.getPathname()).toBe('/reprendre-anciennes'));
  });

  it('pas de ligne pendant la lecture', async () => {
    mockSource = () => new Promise(() => undefined);
    await renderRouter(routes, { initialUrl: '/parametres' });
    await screen.findByText(labels.settings.backup);
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('pas de ligne ni de message si la lecture échoue', async () => {
    mockSource = async () => {
      throw new Error('lecture');
    };
    await renderRouter(routes, { initialUrl: '/parametres' });
    await screen.findByText(labels.settings.backup);
    await act(async () => undefined);
    expect(screen.queryByText(TITLE)).toBeNull();
    expect(screen.queryByText(labels.common.loadFailed)).toBeNull();
  });

  it('relue à chaque retour sur l’onglet', async () => {
    mockSource = async () => null;
    await renderRouter(routes, { initialUrl: '/parametres' });
    await screen.findByText(labels.settings.backup);
    await act(async () => undefined);
    expect(screen.queryByText(TITLE)).toBeNull();
    mockSource = async () => 'presence.db';
    await act(() => appRouter.push('/'));
    await act(() => appRouter.push('/parametres'));
    expect(await screen.findByText(TITLE)).toBeTruthy();
  });

  it('relue après une modification des données (Tout effacer, reprise réussie)', async () => {
    mockSource = async () => 'presence.db';
    await renderRouter(routes, { initialUrl: '/parametres' });
    expect(await screen.findByText(TITLE)).toBeTruthy();
    mockSource = async () => null;
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
  });

  it('pas de clignement : la ligne reste affichée pendant la relecture au retour sur l’onglet', async () => {
    mockSource = async () => 'presence.db';
    await renderRouter(routes, { initialUrl: '/parametres' });
    expect(await screen.findByText(TITLE)).toBeTruthy();
    mockSource = () => new Promise(() => undefined);
    await act(() => appRouter.push('/'));
    await act(() => appRouter.push('/parametres'));
    expect(screen.getByText(TITLE)).toBeTruthy();
  });

  it('lecture en échec après une ligne affichée : la ligne disparaît', async () => {
    mockSource = async () => 'presence.db';
    await renderRouter(routes, { initialUrl: '/parametres' });
    expect(await screen.findByText(TITLE)).toBeTruthy();
    mockSource = async () => {
      throw new Error('lecture');
    };
    await act(async () => notifyDataChanged());
    await waitFor(() => expect(screen.queryByText(TITLE)).toBeNull());
  });
});
