// Retrait d'un membre d'un groupe (EX-04, ticket 089) : date de départ au pavé numérique, « / »
// ajoutés à la frappe (RM-04), même date enregistrée qu'avant. Rangée de boutons (NF-06 ; « Annuler »
// vu coupé en « Annule / r » à la taille de texte 2,0 au 087) : un tiers et deux tiers comme la
// maquette ; deux moitiés quand « Annuler » ne tient plus dans son tiers ; l'un sous l'autre quand
// un mot ne tient plus dans sa moitié (décision du porteur du 2026-12-03, règle de la carte « Appel
// en cours »). Jest ne calcule pas la mise en page : on simule `useWindowDimensions` et les marges
// de la zone sûre, fournies par le contexte de `SafeAreaProvider` (`DuoRow`, revue du 091a).
// « Annuler » désactivé pendant le retrait, comme les autres boîtes (091a). Données fictives (SEC-13).
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { labels } from '@/config/libelles';
import { WithdrawDialog } from '@/ui/WithdrawDialog';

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

const t = labels.withdrawal;

const open = (onConfirm = jest.fn(async () => {})) =>
  render(
    <WithdrawDialog
      visible
      title="Retirer Alix Exemple de Poussins ?"
      initialDate="2026-11-27"
      onConfirm={onConfirm}
      onCancel={jest.fn()}
    />,
  );

/** Direction de la rangée, puis libellé et part de chaque bouton, dans l'ordre de lecture. */
const layout = () => {
  const row = screen.getByTestId('withdraw-actions');
  const buttons = within(row).getAllByRole('button');
  return {
    direction: StyleSheet.flatten(row.props.style).flexDirection,
    labels: buttons.map((b) => within(b).getByText(/.+/).props.children),
    flex: buttons.map((b) => StyleSheet.flatten(b.props.style).flex),
  };
};

describe('WithdrawDialog : date de départ (089, EX-04)', () => {
  beforeEach(() => {
    mockWindow = { width: 411, height: 914, scale: 1, fontScale: 1 };
    mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
  });

  it('089 RM-04 EX-04 date préremplie telle quelle ; pavé numérique, « 01122026 » affiche « 01/12/2026 »', async () => {
    const onConfirm = jest.fn(async () => {});
    await open(onConfirm);
    const field = screen.getByLabelText(t.date);
    expect(field.props.value).toBe('27/11/2026');
    expect(field.props.keyboardType).toBe('number-pad');
    await fireEvent.changeText(field, '');
    for (const digit of '01122026') {
      const current = screen.getByLabelText(t.date);
      await fireEvent.changeText(current, `${current.props.value}${digit}`);
    }
    expect(screen.getByLabelText(t.date).props.value).toBe('01/12/2026');
    // EX-04 : même date enregistrée que si « 01/12/2026 » avait été tapé en entier.
    await fireEvent.press(screen.getByRole('button', { name: t.confirm }));
    expect(onConfirm).toHaveBeenCalledWith('2026-12-01');
  });

  it('089 NF-06 411 dp, texte 1,0 : côte à côte, un tiers et deux tiers (maquette)', async () => {
    await open();
    expect(layout()).toEqual({ direction: 'row', labels: [t.cancel, t.confirm], flex: [1, 2] });
  });

  it('089 NF-06 411 dp, texte 2,0 : « Annuler » ne tient plus dans son tiers, deux moitiés', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    await open();
    expect(layout()).toEqual({ direction: 'row', labels: [t.cancel, t.confirm], flex: [1, 1] });
  });

  it('089 NF-06 320 dp, texte 2,0 : « Annuler » puis « Retirer du groupe », l’un sous l’autre', async () => {
    mockWindow = { ...mockWindow, width: 320, fontScale: 2 };
    await open();
    expect(layout()).toEqual({
      direction: 'column',
      labels: [t.cancel, t.confirm],
      flex: [undefined, undefined],
    });
  });

  it('089 NF-06 marges latérales de la zone sûre comptées : 411 dp, texte 2,0, 30 dp de chaque côté', async () => {
    mockWindow = { ...mockWindow, fontScale: 2 };
    mockInsets = { top: 0, bottom: 0, left: 30, right: 30 };
    await open();
    expect(layout().direction).toBe('column');
  });

  it('089 NF-06 411 dp, texte 1,3 : « Annuler » tient dans son tiers, côte à côte', async () => {
    mockWindow = { ...mockWindow, fontScale: 1.3 };
    await open();
    expect(layout().direction).toBe('row');
  });

  it('091a EX-04 pendant le retrait, « Annuler » est désactivé comme l’action', async () => {
    let finish: () => void = () => undefined;
    const onConfirm = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await open(onConfirm);
    await fireEvent.press(screen.getByRole('button', { name: t.confirm }));
    expect(screen.getByRole('button', { name: t.cancel })).toBeDisabled();
    expect(screen.getByRole('button', { name: t.confirm })).toBeDisabled();
    await act(async () => finish());
    expect(screen.getByRole('button', { name: t.cancel })).toBeEnabled();
  });
});
