// Clavier (ticket 087) : le champ en cours de saisie n'est jamais caché, et la page défile jusqu'en
// bas clavier ouvert (NF-05, NF-06). Le layout racine monte `KeyboardProvider` ; `Screen` défile
// avec `KeyboardAwareScrollView` (appui gardé du premier coup, défilement clavier ouvert,
// 16 pt au-dessus du clavier). Le défilement réel se vérifie sur l'émulateur : Jest n'a pas de
// clavier.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import RootLayout from '@/app/_layout';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { resetDatabaseForTests } from '@/hooks/useDatabase';
import { resetStartupCleanupForTests } from '@/hooks/useStartupCleanup';
import { Screen } from '@/ui/Screen';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
// Simulation publiée par le paquet ; le fournisseur et la vue qui défile deviennent repérables.
jest.mock('react-native-keyboard-controller', () => {
  const { ScrollView, View } = require('react-native');
  return {
    ...require('react-native-keyboard-controller/jest'),
    KeyboardProvider: (props: { children: unknown }) => (
      <View testID="keyboard-provider">{props.children}</View>
    ),
    KeyboardAwareScrollView: (props: object) => <ScrollView {...props} keyboardAware />,
  };
});

let mockFile = '';
jest.mock('@/data/expoDb', () => ({
  openExpoDb: async () => require('@/data/nodeDb').openNodeDb(mockFile),
  deleteAppDatabase: async () => undefined,
}));
jest.mock('@/data/expoFiles', () => ({
  expoStorage: () => ({ clear: async () => undefined }),
  expoPicker: () => ({ clearPicked: async () => undefined }),
}));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

describe('Clavier (ticket 087)', () => {
  it('NF-05 NF-06 Screen défile avec KeyboardAwareScrollView : handled, clavier ouvert, 16 pt', async () => {
    await render(<Screen title="Nouveau membre" />);
    const scroll = screen.getByTestId('screen-scroll');
    expect(scroll.props.keyboardAware).toBe(true);
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(scroll.props.keyboardDismissMode).toBe('none');
    expect(scroll.props.bottomOffset).toBe(16);
  });

  describe('layout racine', () => {
    let dir: string;
    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'kila-clavier-'));
      mockFile = join(dir, 'kila.db');
      resetDatabaseForTests();
      resetStartupCleanupForTests();
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    const open = () => renderRouter({ _layout: RootLayout, ...tabRoutes }, { initialUrl: '/' });

    it('NF-05 NF-06 KeyboardProvider entoure toute la pile', async () => {
      await open();
      const welcome = await screen.findByRole('header', { name: labels.welcome.title });
      expect(screen.getByTestId('keyboard-provider')).toContainElement(welcome);
    });

    it('NF-05 NF-06 KeyboardProvider entoure aussi l’écran de récupération (EX-22)', async () => {
      writeFileSync(mockFile, 'Fichier texte fictif, pas une base de données. '.repeat(40));
      await open();
      const recovery = await screen.findByRole('header', { name: labels.recovery.title });
      expect(screen.getByTestId('keyboard-provider')).toContainElement(recovery);
    });
  });
});
