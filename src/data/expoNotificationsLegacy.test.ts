/**
 * @jest-environment node
 */
// Adaptateur expo-notifications après la reprise de la 1.1.3 (ticket 111, EX-28, EX-29, SEC-12,
// ABS-04 ; zone sensible). Le module natif est imité en mémoire (src/__fixtures__/expoModules.ts).
// La 1.1.3 programmait ses relances avec des UUID, sur le même canal `relances`, et des données
// `{ type, creneauId, date }` ; l'encadrant a pu y couper ce canal.

import type { fakeNotifications } from '@/__fixtures__/expoModules';
import {
  lastReminderTarget,
  onReminderTarget,
  reminderPermissionState,
  scheduledReminderIds,
} from '@/data/expoNotifications';

jest.mock('expo-notifications', () => require('@/__fixtures__/expoModules').fakeNotifications());

const fake = jest.requireMock('expo-notifications') as ReturnType<typeof fakeNotifications>;
const { state } = fake;
let logs: jest.SpyInstance;

const UUID = '0b6f8d2e-4c1a-4f7e-9a3b-5d2c8e1f6a70';
const GRANTED = { granted: true, canAskAgain: true, status: 'granted' };
/** Réponse du module à l'appui sur une relance de la 1.1.3 (données fictives). */
const legacyResponse = () => ({
  notification: {
    date: 0,
    request: {
      identifier: UUID,
      trigger: { type: 'date' },
      content: {
        title: 'Martin Léa',
        data: { type: 'relance', creneauId: 3, date: '2026-11-27' },
      },
    },
  },
});
const loggedCodes = () => logs.mock.calls.map((call) => call[1]);

beforeEach(() => {
  state.scheduled = [];
  state.channels = [];
  state.permission = GRANTED;
  state.requests = [];
  state.lastResponse = null;
  state.listeners = [];
  state.fail.clear();
  logs = jest.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => logs.mockRestore());

describe('111 relances programmées par la 1.1.3', () => {
  it('EX-28 la liste des relances programmées rend aussi les identifiants UUID', async () => {
    state.scheduled = [
      { identifier: UUID, content: {}, trigger: {} },
      { identifier: 'relance-3-2026-12-02', content: {}, trigger: {} },
    ];
    expect(await scheduledReminderIds()).toEqual([UUID, 'relance-3-2026-12-02']);
  });

  it('SEC-12 appui sur une relance de la 1.1.3 : aucune cible, à froid comme appli ouverte', () => {
    state.lastResponse = legacyResponse();
    expect(lastReminderTarget()).toBeNull();
    const seen: unknown[] = [];
    const stop = onReminderTarget((t) => seen.push(t));
    for (const listener of state.listeners) listener(legacyResponse());
    expect(seen).toEqual([null]);
    stop();
    expect(JSON.stringify(logs.mock.calls)).not.toContain('Martin');
  });
});

describe('111 canal `relances` coupé (décision du porteur du 2026-12-04)', () => {
  const channel = (importance: number) => {
    state.channels = [{ id: 'relances', channel: { importance } }];
  };

  it('EX-29 permission accordée, canal coupé : « blocked », comme un refus définitif', async () => {
    channel(fake.AndroidImportance.NONE);
    expect(await reminderPermissionState()).toBe('blocked');
    expect(state.requests).toEqual([]);
  });

  it('EX-29 canal actif, ou absent (pas encore créé, iOS) : la permission seule compte', async () => {
    expect(await reminderPermissionState()).toBe('granted');
    channel(fake.AndroidImportance.HIGH);
    expect(await reminderPermissionState()).toBe('granted');
  });

  it('EX-29 un autre canal coupé ne compte pas', async () => {
    state.channels = [{ id: 'autre', channel: { importance: fake.AndroidImportance.NONE } }];
    expect(await reminderPermissionState()).toBe('granted');
  });

  it('EX-29 permission refusée : son état, que le canal soit coupé ou non', async () => {
    channel(fake.AndroidImportance.NONE);
    state.permission = { granted: false, canAskAgain: true, status: 'denied' };
    expect(await reminderPermissionState()).toBe('denied');
  });

  it('ABS-04 lecture du canal en échec : la permission seule compte, un code journalisé', async () => {
    state.fail.add('getNotificationChannelAsync');
    expect(await reminderPermissionState()).toBe('granted');
    expect(loggedCodes()).toEqual(['REMINDER_CHANNEL_READ_FAILED']);
  });
});
