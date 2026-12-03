// Puce de filtre, champ de choix et champ facultatif (ticket 007b, décisions du porteur) ;
// champs de date et d'heure : masque, pavé numérique, longueur bornée par le masque seul (ticket 088).
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { DateChips } from '@/ui/DateChips';
import { FilterChip } from '@/ui/FilterChip';
import { Select } from '@/ui/Select';
import { TextField } from '@/ui/TextField';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// Données fictives (SEC-13).
const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const options = [
  { value: 1, label: 'Poussins mercredi' },
  { value: 2, label: 'Benjamins lundi' },
];

describe('FilterChip (maquette Membres)', () => {
  it('bouton de 44 pt, état sélectionné annoncé, bordure Encre quand active', async () => {
    const onPress = jest.fn();
    await render(<FilterChip label="Archivés (4)" selected onPress={onPress} />);
    const chip = screen.getByRole('button', { name: 'Archivés (4)' });
    expect(chip.props.accessibilityState).toMatchObject({ selected: true });
    expect(flat(chip.props.style).minHeight).toBeGreaterThanOrEqual(theme.minTouchTarget);
    expect(flat(chip.props.style).borderColor).toBe(theme.colors.encre);
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('au repos : bordure Quadrillage', async () => {
    await render(<FilterChip label="Tous les groupes" selected={false} onPress={() => {}} />);
    const chip = screen.getByRole('button', { name: 'Tous les groupes' });
    expect(flat(chip.props.style).borderColor).toBe(theme.colors.quadrillage);
  });
});

describe('Select : champ « ▾ » et liste plein écran', () => {
  it('affiche le choix en cours ; un appui ouvre la liste, coche sur le choix en cours', async () => {
    const onChange = jest.fn();
    await render(
      <Select label="Groupe" value={2} options={options} placeholder="Aucun" onChange={onChange} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Groupe, Benjamins lundi' }));
    expect(screen.getByRole('header', { name: 'Groupe' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Benjamins lundi' }).props.accessibilityState,
    ).toMatchObject({
      selected: true,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Poussins mercredi' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(screen.queryByRole('header', { name: 'Groupe' })).toBeNull();
  });

  it('sans choix : le texte d’attente ; le retour ferme sans rien changer', async () => {
    const onChange = jest.fn();
    await render(
      <Select
        label="Groupe"
        value={null}
        options={options}
        placeholder="Aucun groupe"
        onChange={onChange}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Groupe, Aucun groupe' }));
    await fireEvent.press(screen.getByRole('button', { name: labels.common.back }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('header', { name: 'Groupe' })).toBeNull();
  });

  it('une indication (« facultatif ») suit l’étiquette', async () => {
    await render(
      <Select
        label="Groupe"
        hint="facultatif"
        value={null}
        options={options}
        placeholder="Aucun"
        onChange={() => {}}
      />,
    );
    expect(screen.getByText('facultatif')).toBeTruthy();
  });
});

describe('TextField : indication et sortie du champ', () => {
  it('« facultative » suit l’étiquette ; onBlur est appelé en quittant le champ', async () => {
    const onBlur = jest.fn();
    await render(
      <TextField
        label="Date de naissance"
        hint="facultative"
        value=""
        onChangeText={() => {}}
        onBlur={onBlur}
      />,
    );
    expect(screen.getByText('facultative')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Date de naissance'), 'blur');
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

const Controlled = ({ format }: { format?: 'date' | 'time' }) => {
  const [value, setValue] = useState('');
  return <TextField label="Champ" value={value} onChangeText={setValue} format={format} />;
};

const Chips = () => {
  const [text, setText] = useState('');
  return (
    <DateChips dates={[]} text={text} onChangeText={setText} onAdd={() => {}} onRemove={() => {}} />
  );
};

/** Frappe touche par touche : chaque saisie part du texte affiché. */
const typeKeys = async (label: string, keys: string) => {
  for (const key of keys) {
    const field = screen.getByLabelText(label);
    await fireEvent.changeText(field, `${field.props.value}${key}`);
  }
};

describe('TextField format="date" (088)', () => {
  it('088 « 27122026 » tapé chiffre par chiffre affiche « 27/12/2026 »', async () => {
    await render(<Controlled format="date" />);
    await typeKeys('Champ', '271');
    expect(screen.getByLabelText('Champ').props.value).toBe('27/1');
    await typeKeys('Champ', '22026');
    expect(screen.getByLabelText('Champ').props.value).toBe('27/12/2026');
  });

  it('088 pavé numérique, sans maxLength natif (il couperait un collage avant le masque)', async () => {
    await render(<Controlled format="date" />);
    const field = screen.getByLabelText('Champ');
    expect(field.props.keyboardType).toBe('number-pad');
    expect(field.props.maxLength).toBeUndefined();
  });

  it('088 collage « Le 27/12/2026 » : « 27/12/2026 »', async () => {
    await render(<Controlled format="date" />);
    await fireEvent.changeText(screen.getByLabelText('Champ'), 'Le 27/12/2026');
    const field = screen.getByLabelText('Champ');
    expect(field.props.value).toBe('27/12/2026');
    expect(field.props.maxLength).toBeUndefined();
  });

  it('effacer après un « / » efface le « / » et le chiffre qui le précède', async () => {
    await render(<Controlled format="date" />);
    await typeKeys('Champ', '123');
    await fireEvent.changeText(screen.getByLabelText('Champ'), '123');
    expect(screen.getByLabelText('Champ').props.value).toBe('13');
  });

  it('une valeur préremplie s’affiche telle quelle', async () => {
    await render(
      <TextField label="Début" value="01/09/2026" onChangeText={() => {}} format="date" />,
    );
    expect(screen.getByLabelText('Début').props.value).toBe('01/09/2026');
  });
});

describe('TextField format="time" (088, pour le 090)', () => {
  it('088 « 930 » affiche « 09:30 », pavé numérique, sans maxLength natif', async () => {
    await render(<Controlled format="time" />);
    await typeKeys('Champ', '930');
    const field = screen.getByLabelText('Champ');
    expect(field.props.value).toBe('09:30');
    expect(field.props.keyboardType).toBe('number-pad');
    expect(field.props.maxLength).toBeUndefined();
  });
});

describe('TextField sans format', () => {
  it('saisie transmise sans masque, clavier par défaut, sans longueur maximale', async () => {
    await render(<Controlled />);
    await fireEvent.changeText(screen.getByLabelText('Champ'), '2026-2027');
    const field = screen.getByLabelText('Champ');
    expect(field.props.value).toBe('2026-2027');
    expect(field.props.keyboardType).toBe('default');
    expect(field.props.maxLength).toBeUndefined();
  });
});

describe('DateChips : champ de date (088)', () => {
  it('088 masque de date, pavé numérique, sans maxLength natif', async () => {
    await render(<Chips />);
    await fireEvent.press(screen.getByRole('button', { name: labels.slotForm.addDateOpen }));
    await typeKeys(labels.slotForm.dateField, '27122026');
    const field = screen.getByLabelText(labels.slotForm.dateField);
    expect(field.props.value).toBe('27/12/2026');
    expect(field.props.keyboardType).toBe('number-pad');
    expect(field.props.maxLength).toBeUndefined();
  });
});
