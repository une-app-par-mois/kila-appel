// Carte « Sauvegarde de l'ancienne version » et son refus (ticket 116, EX-45, EX-20, maquette
// `restauration-ancienne` reprise mot pour mot). Une sauvegarde Ki&La garde sa carte d'avant.
import { render, screen } from '@testing-library/react-native';
import { RestoreRefusal, RestoreSummary, refusalOf } from '@/ui/RestoreSummary';

const counts = { members: 65, groups: 3, recordedSessions: 112, backupDate: null };
const NONE = { date: 0, fin: 0, invisible: 0 };
const legacy = (corrections = NONE, lastSession: string | null = '2026-10-15') => ({
  ...counts,
  legacy: { lastSession, corrections },
});

describe('EX-45 RestoreSummary, ancienne version (ticket 116)', () => {
  it('EX-45 carte de la maquette : titre sans date, comptes, dernière séance, corrections', async () => {
    const summary = legacy({ date: 2, fin: 1, invisible: 0 });
    await render(<RestoreSummary summary={summary} draft={{ groupName: 'Poussins mercredi' }} />);
    for (const text of [
      'Sauvegarde de l’ancienne version',
      '65 membres · 3 groupes · 112 séances',
      'Dernière séance : 15/10/2026',
      'Corrections qui seront faites : 2 dates invalides vidées, 1 fin d’inscription ramenée à son début.',
      'Le lieu et le nom de chaque séance n’ont pas été repris.',
      'Toutes les données actuelles de l’appareil seront remplacées par celles de ce fichier.',
      'L’appel en cours (Poussins mercredi) sera aussi remplacé.',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it('EX-45 seules les sortes qui ont eu lieu, au singulier ou au pluriel', async () => {
    await render(
      <RestoreSummary summary={legacy({ date: 0, fin: 2, invisible: 1 })} draft={null} />,
    );
    expect(
      screen.getByText(
        'Corrections qui seront faites : 2 fins d’inscription ramenées à leur début, 1 caractère invisible retiré.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/appel en cours/)).toBeNull();
  });

  it('EX-45 sans correction ni séance enregistrée : ni phrase des corrections ni dernière séance', async () => {
    await render(<RestoreSummary summary={legacy(NONE, null)} draft={null} />);
    expect(screen.queryByText(/Corrections/)).toBeNull();
    expect(screen.queryByText(/Dernière séance/)).toBeNull();
    expect(
      screen.getByText('Le lieu et le nom de chaque séance n’ont pas été repris.'),
    ).toBeTruthy();
  });

  it('sauvegarde Ki&La : carte d’avant, sans les lignes de l’ancienne version', async () => {
    await render(<RestoreSummary summary={{ ...counts, backupDate: '2026-10-22' }} draft={null} />);
    expect(screen.getByText('Sauvegarde du 22/10/2026')).toBeTruthy();
    expect(screen.queryByText(/ancienne version|repris|Dernière séance/)).toBeNull();
  });

  it('EX-45 refus d’une ancienne version reconnue : message de la maquette', async () => {
    const message = refusalOf({ step: 'rejected', reason: 'LEGACY_REFUSED' });
    expect(message).toBe('Cette sauvegarde de l’ancienne version ne peut pas être reprise');
    await render(<RestoreRefusal message={message ?? ''} />);
    expect(screen.getByText('Rien n’a été modifié. Choisissez un autre fichier.')).toBeTruthy();
  });
});
