// Ticket 111g (ABS-05, EX-44, ADR-010 point 8) : après une suppression ou une correction de
// l'organisation, marque posée puis copie de secours de l'ancienne version effacée ; la marque
// n'est retirée que si l'effacement a abouti. Ne rejette jamais. La marque et l'effacement sont
// imités (vrais fichiers dans expoSafetyErase.test, verrou dans startupUpgrade.test).
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
const steps: string[] = [];
const mockSetPending = jest.fn();
const mockClearPending = jest.fn();
jest.mock('@/data/settingsRepo', () => ({
  settingsRepo: () => ({
    setSafetyErasePending: () => mockSetPending(),
    clearSafetyErasePending: () => mockClearPending(),
  }),
}));
jest.mock('@/hooks/startupUpgrade', () => ({ eraseSafetyCopyLocked: jest.fn() }));
const { eraseSafetyCopyLocked: eraseSafety } = jest.requireMock('@/hooks/startupUpgrade') as {
  eraseSafetyCopyLocked: jest.Mock;
};

const db = { fake: true } as never;

describe('afterErasingChange (ticket 111g, ABS-05)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    steps.length = 0;
    mockSetPending.mockImplementation(async () => void steps.push('marque'));
    mockClearPending.mockImplementation(async () => void steps.push('retrait'));
    eraseSafety.mockImplementation(async () => {
      steps.push('effacement');
      return 'erased';
    });
  });

  it('ABS-05 : pose la marque, efface, puis retire la marque', async () => {
    await afterErasingChange(db);
    expect(steps).toEqual(['marque', 'effacement', 'retrait']);
  });

  it.each(['erased', 'none'])('ABS-05 : issue « %s », marque retirée', async (outcome) => {
    eraseSafety.mockResolvedValue(outcome);
    await afterErasingChange(db);
    expect(mockClearPending).toHaveBeenCalledTimes(1);
  });

  it.each(['failed', 'skipped'])(
    'ABS-05 : issue « %s », marque gardée pour le nouvel essai au démarrage',
    async (outcome) => {
      eraseSafety.mockResolvedValue(outcome);
      await afterErasingChange(db);
      expect(mockClearPending).not.toHaveBeenCalled();
    },
  );

  it("ABS-05 : une marque non posée n'empêche pas l'effacement ; code seul au journal", async () => {
    mockSetPending.mockRejectedValue(new Error('/chemin/privé'));
    await expect(afterErasingChange(db)).resolves.toBeUndefined();
    expect(eraseSafety).toHaveBeenCalledTimes(1);
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_PENDING_SAVE_FAILED']]);
  });

  it('ABS-05 : ne rejette jamais, même si l’effacement rejette', async () => {
    eraseSafety.mockRejectedValue(new Error('/chemin/privé'));
    await expect(afterErasingChange(db)).resolves.toBeUndefined();
    expect(mockClearPending).not.toHaveBeenCalled();
    expect(log.mock.calls).toEqual([['LEGACY_SAFETY_TRIGGER_FAILED']]);
  });
});
