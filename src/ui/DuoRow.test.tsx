// Rangée un tiers / deux tiers (ticket 091a, NF-05, NF-06), règle du porteur du 2026-12-03 (089) :
// un tiers et deux tiers comme la maquette ; deux moitiés quand le plus long mot d'un bouton ne
// tient plus dans sa part ; l'un sous l'autre, le bouton secondaire d'abord, quand un mot ne tient
// plus dans sa moitié. Marges fixes de l'écran et marges latérales de la zone sûre comptées. Jest ne
// calcule pas la mise en page : on simule `useWindowDimensions` et les marges de la zone sûre
// (fournies par le contexte de `SafeAreaProvider`, nulles sans lui : revue du 091a).
// Puis un cas en taille de texte 2,0 par boîte qui l'adopte. Données fictives (SEC-13).
import { render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { labels } from '@/config/libelles';
import { Button } from '@/ui/Button';
import { CARD_SIDES, Card } from '@/ui/Card';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { DUO_TEXT, DuoRow, type DuoVariant, SCREEN_SIDES } from '@/ui/DuoRow';
import { RestoreActions } from '@/ui/RestoreSummary';
import { longestWordWidth } from '@/ui/textWidth';

let mockWindow = { width: 411, height: 914, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));
let mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock').default;
  const { createElement } = require('react');
  return {
    ...mock,
    SafeAreaProvider: ({ children }: { children: ReactNode }) =>
      createElement(mock.SafeAreaInsetsContext.Provider, { value: mockInsets }, children),
  };
});

/** Direction de la rangée, puis libellé et part de chaque bouton, dans l'ordre de lecture. */
const layout = (testID: string) => {
  const row = screen.getByTestId(testID);
  const buttons = within(row).getAllByRole('button');
  return {
    direction: StyleSheet.flatten(row.props.style).flexDirection,
    labels: buttons.map((b) => within(b).getByText(/.+/).props.children),
    flex: buttons.map((b) => StyleSheet.flatten(b.props.style).flex),
  };
};

const duo = (fixed: number, secondary: string, primary: string) => (
  <DuoRow
    testID="duo"
    fixed={fixed}
    secondary={{ label: secondary, onPress: jest.fn() }}
    primary={{ label: primary, variant: 'destructive', onPress: jest.fn() }}
  />
);
const row = (fixed = SCREEN_SIDES, primary = 'Retirer du groupe') =>
  render(<SafeAreaProvider>{duo(fixed, 'Annuler', primary)}</SafeAreaProvider>);

const THIRDS = { direction: 'row', labels: ['Annuler', 'Retirer du groupe'], flex: [1, 2] };
const HALVES = { ...THIRDS, flex: [1, 1] };
const STACKED = { direction: 'column', labels: THIRDS.labels, flex: [undefined, undefined] };

beforeEach(() => {
  mockWindow = { width: 411, height: 914, scale: 1, fontScale: 1 };
  mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
});

describe('091a mesure des mots (Plex Sans 600, avance des glyphes)', () => {
  it('091a NF-06 plus long mot : « Annuler » en 15 pt, « groupe » en 17 pt (mesures du 089)', () => {
    expect(longestWordWidth('Annuler', 15)).toBeCloseTo(55.2, 1);
    expect(longestWordWidth('Retirer du groupe', 17)).toBeCloseTo(55.2, 1);
  });

  it('091a NF-06 une espace insécable ne coupe pas le mot ; un signe inconnu compte large', () => {
    expect(longestWordWidth('Garder tout', 15)).toBeGreaterThan(longestWordWidth('Garder', 15));
    expect(longestWordWidth('☃', 10)).toBe(10);
  });

  it.each<[DuoVariant, number, boolean]>([
    ['secondary', 15, true],
    ['destructiveSecondary', 15, true],
    ['primary', 17, false],
    ['destructive', 17, false],
  ])('091a NF-06 taille et bordure du bouton %s comme Button', async (variant, size, outlined) => {
    await render(<Button label="Mot" variant={variant} onPress={jest.fn()} />);
    const box = StyleSheet.flatten(screen.getByRole('button').props.style);
    expect(StyleSheet.flatten(screen.getByText('Mot').props.style).fontSize).toBe(size);
    expect(DUO_TEXT[variant]).toEqual({ size, border: outlined ? box.borderWidth * 2 : 0 });
  });
});

describe('091a DuoRow : un tiers et deux tiers, deux moitiés, empilée (NF-05, NF-06)', () => {
  it('091a NF-06 411 dp, texte 1,0 : un tiers et deux tiers (maquette)', async () => {
    await row();
    expect(layout('duo')).toEqual(THIRDS);
  });

  it('091a NF-06 320 dp, texte 1,0 : un tiers et deux tiers (maquette)', async () => {
    mockWindow = { ...mockWindow, width: 320 };
    await row();
    expect(layout('duo')).toEqual(THIRDS);
  });

  it('091a NF-06 320 dp, texte 1,3 : « Annuler » ne tient plus dans son tiers, deux moitiés', async () => {
    mockWindow = { ...mockWindow, width: 320, fontScale: 1.3 };
    await row();
    expect(layout('duo')).toEqual(HALVES);
  });

  it('091a NF-06 411 dp, texte 2,0 : « Annuler » ne tient plus dans son tiers, deux moitiés', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    await row();
    expect(layout('duo')).toEqual(HALVES);
  });

  it('091a NF-06 320 dp, texte 2,0 : un mot ne tient plus dans sa moitié, secondaire d’abord', async () => {
    mockWindow = { ...mockWindow, width: 320, fontScale: 2 };
    await row();
    expect(layout('duo')).toEqual(STACKED);
  });

  it('091a NF-06 les marges fixes de l’écran sont comptées : 411 dp, texte 1,6', async () => {
    mockWindow = { ...mockWindow, fontScale: 1.6 };
    await row();
    expect(layout('duo')).toEqual(THIRDS);
    await screen.unmount();
    await row(SCREEN_SIDES + 40);
    expect(layout('duo')).toEqual(HALVES);
  });

  it('091a NF-06 sans fournisseur de zone sûre (écran de récupération) : marges nulles', async () => {
    await render(duo(SCREEN_SIDES, 'Annuler', 'Retirer du groupe'));
    expect(layout('duo')).toEqual(THIRDS);
  });

  it('091a NF-06 marges latérales de la zone sûre comptées : 411 dp, texte 2,0, 30 dp de chaque côté', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    mockInsets = { top: 0, bottom: 0, left: 30, right: 30 };
    await row();
    expect(layout('duo')).toEqual(STACKED);
  });

  it('091b NF-06 tablette : marges de la zone sûre retirées de la fenêtre avant la colonne de 640 dp', async () => {
    // 1000 dp, 30 dp de chaque côté : il reste 940 dp, la colonne de 640 dp tient en entier.
    // « Annuler » (58,2) a 171,7 dp dans son tiers : il tient jusqu'au texte 2,95.
    mockWindow = { ...mockWindow, width: 1000, fontScale: 2.8 };
    mockInsets = { top: 0, bottom: 0, left: 30, right: 30 };
    await row();
    expect(layout('duo')).toEqual(THIRDS);
  });

  it('091b NF-06 bouton principal mesuré sur sa forme la plus longue (`measure`)', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    const measured = (measure?: string) =>
      render(
        <DuoRow
          testID="duo"
          fixed={SCREEN_SIDES}
          secondary={{ label: 'Nouveau membre', onPress: jest.fn() }}
          primary={{ label: 'Inscrire 1 membre', measure, onPress: jest.fn() }}
        />,
      );
    await measured();
    expect(layout('duo').flex).toEqual([1, 1]);
    await screen.unmount();
    await measured('Inscrire 2 membres');
    expect(layout('duo').flex).toEqual([undefined, undefined]);
  });
});

describe('091b marges de la carte', () => {
  it('091b NF-06 CARD_SIDES : marge intérieure et bordure de Card, des deux côtés', async () => {
    await render(
      <Card testID="card">
        <Text>Exemple fictif</Text>
      </Card>,
    );
    const style = StyleSheet.flatten(screen.getByTestId('card').props.style);
    expect(CARD_SIDES).toBe(2 * (style.padding + style.borderWidth));
  });
});

describe('091a « Supprimer définitivement » : l’empilement seulement quand les moitiés ne tiennent pas (revue)', () => {
  const thirds = {
    direction: 'row',
    labels: ['Annuler', 'Supprimer définitivement'],
    flex: [1, 2],
  };

  it('091a NF-06 411 dp, texte 1,3 : « définitivement » tient dans ses deux tiers, maquette', async () => {
    mockWindow = { ...mockWindow, fontScale: 1.3 };
    await row(SCREEN_SIDES, 'Supprimer définitivement');
    expect(layout('duo')).toEqual(thirds);
  });

  it('091a NF-06 320 dp, texte 1,0 : un tiers et deux tiers (maquette)', async () => {
    mockWindow = { ...mockWindow, width: 320 };
    await row(SCREEN_SIDES, 'Supprimer définitivement');
    expect(layout('duo')).toEqual(thirds);
  });

  it('091a NF-06 411 dp, texte 2,0 : ni les tiers ni les moitiés, l’un sous l’autre', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    await row(SCREEN_SIDES, 'Supprimer définitivement');
    expect(layout('duo')).toEqual({ ...thirds, direction: 'column', flex: [undefined, undefined] });
  });
});

describe('091a boîtes qui adoptent la rangée, texte 2,0 à 411 dp (NF-06)', () => {
  beforeEach(() => {
    mockWindow = { ...mockWindow, fontScale: 2 };
  });
  const dialog = (confirmLabel: string, harmless = false) =>
    render(
      <ConfirmDialog
        visible
        title="Faire un autre appel ?"
        message="Exemple fictif."
        cancelLabel={labels.common.keep}
        confirmLabel={confirmLabel}
        harmless={harmless}
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />,
    );

  it('091a NF-06 ConfirmDialog « Garder » / « Faire un autre appel » : deux moitiés', async () => {
    await dialog('Faire un autre appel', true);
    expect(layout('confirm-actions')).toEqual({
      direction: 'row',
      labels: [labels.common.keep, 'Faire un autre appel'],
      flex: [1, 1],
    });
  });

  it('091a NF-06 ConfirmDialog « Supprimer définitivement » : l’un sous l’autre, « Garder » d’abord', async () => {
    await dialog(labels.common.deleteForever);
    expect(layout('confirm-actions')).toEqual({
      direction: 'column',
      labels: [labels.common.keep, labels.common.deleteForever],
      flex: [undefined, undefined],
    });
  });

  it('091a NF-06 restauration « Annuler » / « Remplacer mes données » : l’un sous l’autre', async () => {
    await render(<RestoreActions busy={false} onCancel={jest.fn()} onConfirm={jest.fn()} />);
    expect(layout('restore-actions')).toEqual({
      direction: 'column',
      labels: [labels.restore.cancel, labels.restore.confirm],
      flex: [undefined, undefined],
    });
  });

  it('091a NF-06 restauration en texte 1,0 : un tiers et deux tiers (maquette)', async () => {
    mockWindow = { ...mockWindow, fontScale: 1 };
    await render(<RestoreActions busy={false} onCancel={jest.fn()} onConfirm={jest.fn()} />);
    expect(layout('restore-actions').flex).toEqual([1, 2]);
  });
});
