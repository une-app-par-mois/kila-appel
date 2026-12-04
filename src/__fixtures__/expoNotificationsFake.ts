// Imitation d'expo-notifications pour Jest (ticket 028a), sortie de expoModules.ts au 111 (limite
// de 300 lignes) et réexportée par lui. À utiliser dans une fabrique de jest.mock :
// `require('@/__fixtures__/expoModules').fakeNotifications()`.

type FakeRequest = { identifier: string; content: { data?: Record<string, unknown> } };
type FakeResponse = { notification: { date: number; request: FakeRequest } };
type FakeSchedule = { identifier: string; content: object; trigger: object };

/**
 * expo-notifications (ticket 028a) : notifications programmées et affichées tenues en mémoire,
 * permission, réponse à la demande, canaux et dernière réponse réglables ; une fonction nommée
 * dans `fail` échoue. Constantes recopiées du paquet (58.1.10), car seul l'adaptateur peut
 * l'importer (ABS-01).
 */
export const fakeNotifications = () => {
  const state = {
    scheduled: [] as FakeSchedule[],
    presented: [] as FakeRequest[],
    /** Canaux Android ; le dernier écrit pour un identifiant est celui que lit le module (111). */
    channels: [] as { id: string; channel: object }[],
    permission: { granted: false, canAskAgain: true, status: 'undetermined' },
    /** Réponse du système à la demande (029) et options de chaque demande. */
    answer: { granted: true, canAskAgain: true, status: 'granted' },
    requests: [] as object[],
    lastResponse: null as FakeResponse | null,
    listeners: [] as ((response: FakeResponse) => void)[],
    fail: new Set<string>(),
  };
  /** Dernier canal écrit pour un identifiant : celui que lit le module. */
  const latest = (id: string) =>
    [...state.channels].reverse().find((x) => x.id === id)?.channel as
      | { importance?: number }
      | undefined;
  const guard = (name: string) => {
    if (state.fail.has(name)) throw new Error(`échec simulé : ${name}`);
  };
  return {
    state,
    SchedulableTriggerInputTypes: { DATE: 'date' },
    AndroidImportance: { NONE: 2, MIN: 3, LOW: 4, DEFAULT: 5, HIGH: 6 },
    scheduleNotificationAsync: async (request: FakeSchedule) => {
      guard('scheduleNotificationAsync');
      state.scheduled = state.scheduled.filter((x) => x.identifier !== request.identifier);
      state.scheduled.push(request);
      return request.identifier;
    },
    cancelAllScheduledNotificationsAsync: async () => {
      guard('cancelAllScheduledNotificationsAsync');
      state.scheduled = [];
    },
    getPermissionsAsync: async () => {
      guard('getPermissionsAsync');
      return state.permission;
    },
    requestPermissionsAsync: async (options: object) => {
      guard('requestPermissionsAsync');
      state.requests.push(options);
      state.permission = state.answer;
      return state.answer;
    },
    // Ticket 111 : comme Android, recréer un canal ne relève pas l'importance choisie par
    // l'encadrant (canal coupé ou baissé dans les réglages du téléphone).
    setNotificationChannelAsync: async (id: string, channel: { importance?: number }) => {
      guard('setNotificationChannelAsync');
      const before = latest(id)?.importance;
      const lower = before !== undefined && before < (channel.importance ?? before);
      const written = lower ? { ...channel, importance: before } : channel;
      state.channels.push({ id, channel: written });
      return written;
    },
    // Ticket 111 : état du canal (null s'il n'existe pas, comme sur iOS).
    getNotificationChannelAsync: async (id: string) => {
      guard('getNotificationChannelAsync');
      return latest(id) ?? null;
    },
    getPresentedNotificationsAsync: async () => {
      guard('getPresentedNotificationsAsync');
      return state.presented.map((request) => ({ date: 0, request }));
    },
    dismissNotificationAsync: async (identifier: string) => {
      guard('dismissNotificationAsync');
      state.presented = state.presented.filter((x) => x.identifier !== identifier);
    },
    getLastNotificationResponse: () => {
      guard('getLastNotificationResponse');
      return state.lastResponse;
    },
    addNotificationResponseReceivedListener: (listener: (response: FakeResponse) => void) => {
      guard('addNotificationResponseReceivedListener');
      state.listeners.push(listener);
      return {
        remove: () => {
          state.listeners = state.listeners.filter((x) => x !== listener);
        },
      };
    },
    // Ticket 028b : comportement au premier plan, relevé par jest.spyOn dans les tests.
    setNotificationHandler: (_handler: object | null) => {
      guard('setNotificationHandler');
    },
    // Ticket 028b : n'annuler que les relances qui ne sont plus prévues.
    getAllScheduledNotificationsAsync: async () => {
      guard('getAllScheduledNotificationsAsync');
      return [...state.scheduled];
    },
    cancelScheduledNotificationAsync: async (identifier: string) => {
      guard('cancelScheduledNotificationAsync');
      state.scheduled = state.scheduled.filter((x) => x.identifier !== identifier);
    },
  };
};
