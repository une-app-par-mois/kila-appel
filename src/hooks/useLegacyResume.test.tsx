// Ticket 111n, EX-44 (zone sensible ; revue de sécurité du 2026-12-05) : `useLegacyResume` en
// StrictMode (effets montés, démontés puis remontés) : un seul lancement de la séquence, le « oui »
// arrive, le démontage rend « non ». Remontage : la nouvelle instance relance après la fin de
// l'ancienne. La séquence du 111m est imitée.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StrictMode, useState } from 'react';
import { Pressable, Text } from 'react-native';
import type { LegacyResumeState, LegacyResumeUi } from '@/hooks/legacyResume';
import { resetLegacyResumeForTests, useLegacyResume } from '@/hooks/useLegacyResume';

const mockCalls = jest.fn();
let mockAnswers: boolean[] = [];
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => ({}) }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/hooks/legacyResume', () => ({
  resumeLegacy: async (_deps: unknown, _db: unknown, ui: LegacyResumeUi) => {
    mockCalls();
    await Promise.resolve();
    const summary = { members: 1, groups: 1, recordedSessions: 1, backupDate: null };
    ui.show({ step: 'confirm', summary, draft: null, replaces: true } as LegacyResumeState);
    mockAnswers.push(await ui.decide());
    return { kind: 'declined' };
  },
}));

const Probe = () => {
  const { state, confirm, cancel } = useLegacyResume({} as never, { onDone: () => undefined });
  const [left, setLeft] = useState<boolean | null>(null);
  return (
    <>
      <Text>{state.step}</Text>
      <Pressable accessibilityRole="button" onPress={confirm}>
        <Text>oui</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          confirm();
          setLeft(cancel());
        }}
      >
        <Text>oui puis retour</Text>
      </Pressable>
      {left !== null && <Text>{left ? 'quitté' : 'resté'}</Text>}
    </>
  );
};
const flush = () => act(async () => undefined);

beforeEach(() => {
  resetLegacyResumeForTests();
  mockCalls.mockClear();
  mockAnswers = [];
});

describe('EX-44 useLegacyResume (ticket 111n)', () => {
  it('StrictMode : un seul lancement, le « oui » arrive', async () => {
    await render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );
    await flush();
    expect(mockCalls).toHaveBeenCalledTimes(1);
    expect(screen.getByText('confirm')).toBeTruthy();
    await fireEvent.press(screen.getByText('oui'));
    await flush();
    await flush();
    expect(mockAnswers).toEqual([true]);
    expect(mockCalls).toHaveBeenCalledTimes(1);
  });

  it('StrictMode : le démontage rend « non »', async () => {
    const view = await render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );
    await flush();
    await view.unmount();
    await flush();
    expect(mockAnswers).toEqual([false]);
  });

  it('remontage : la nouvelle instance relance une fois l’ancienne finie', async () => {
    const view = await render(<Probe />);
    await flush();
    await view.unmount();
    await render(<Probe />);
    await flush();
    await flush();
    expect(mockCalls).toHaveBeenCalledTimes(2);
    expect(mockAnswers).toEqual([false]);
  });

  it('« non » sans effet une fois la confirmation donnée : `cancel` rend faux', async () => {
    await render(<Probe />);
    await flush();
    await fireEvent.press(screen.getByText('oui puis retour'));
    await flush();
    expect(screen.getByText('resté')).toBeTruthy();
    expect(mockAnswers).toEqual([true]);
  });
});
