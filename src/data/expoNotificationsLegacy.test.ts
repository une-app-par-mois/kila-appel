/**
 * @jest-environment node
 */
// Adaptateur expo-notifications après la reprise de la 1.1.3 (ticket 111, EX-28, EX-29, SEC-12,
// ABS-04 ; zone sensible). Le module natif est imité en mémoire (src/__fixtures__/expoModules.ts).
// La 1.1.3 programmait ses relances avec des UUID, sur le même canal `relances`, et des données
// `{ type, creneauId, date }` ; l'encadrant a pu y couper ce canal.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Platform } from 'react-native';
import ts from 'typescript';
import type { fakeNotifications } from '@/__fixtures__/expoModules';
import {
  createReminderChannel,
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
  // Le canal n'existe que sur Android ; jest-expo simule iOS par défaut.
  jest.replaceProperty(Platform, 'OS', 'android');
});
afterEach(() => {
  logs.mockRestore();
  jest.restoreAllMocks();
});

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

  it('EX-29 canal absent (pas encore créé) : la permission seule compte', async () => {
    expect(await reminderPermissionState()).toBe('granted');
  });

  it.each(['MIN', 'LOW', 'DEFAULT', 'HIGH'] as const)(
    'EX-29 canal actif en importance %s : « granted »',
    async (level) => {
      channel(fake.AndroidImportance[level]);
      expect(await reminderPermissionState()).toBe('granted');
    },
  );

  it('EX-29 iOS : le canal n’est pas lu (aucun canal sur iOS)', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    channel(fake.AndroidImportance.NONE);
    const read = jest.spyOn(fake, 'getNotificationChannelAsync');
    expect(await reminderPermissionState()).toBe('granted');
    expect(read).not.toHaveBeenCalled();
  });

  it('EX-29 canal coupé puis recréé par la passe : il reste coupé, « blocked »', async () => {
    channel(fake.AndroidImportance.NONE);
    expect(await createReminderChannel('Relances')).toBe(true);
    expect(await reminderPermissionState()).toBe('blocked');
  });

  it('EX-29 un autre canal coupé ne compte pas', async () => {
    state.channels = [{ id: 'autre', channel: { importance: fake.AndroidImportance.NONE } }];
    expect(await reminderPermissionState()).toBe('granted');
  });

  it('EX-29 permission refusée : son état, le canal n’est pas lu', async () => {
    channel(fake.AndroidImportance.NONE);
    state.permission = { granted: false, canAskAgain: true, status: 'denied' };
    const read = jest.spyOn(fake, 'getNotificationChannelAsync');
    expect(await reminderPermissionState()).toBe('denied');
    expect(read).not.toHaveBeenCalled();
  });

  it('ABS-04 lecture du canal en échec : la permission seule compte, un code journalisé', async () => {
    state.fail.add('getNotificationChannelAsync');
    expect(await reminderPermissionState()).toBe('granted');
    expect(loggedCodes()).toEqual(['REMINDER_CHANNEL_READ_FAILED']);
  });
});

// Garde-fou de l'annulation large (décision du porteur du 2026-12-04, 111) : `sync` annule toute
// notification programmée hors du plan. Elle ne reste sûre que si l'appli ne programme que des
// relances : `scheduleNotificationAsync` n'est appelée que par `scheduleReminders`, avec un
// identifiant écrit par `reminderIdOf`. Un autre type de notification fait échouer ce test.
const SCHEDULE = 'scheduleNotificationAsync';

/** La déclaration de plus haut niveau qui contient `node` (fonction exportée de l'adaptateur). */
const topDeclaration = (node: ts.Node): string | undefined => {
  let name: string | undefined;
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent)
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) name = n.name.text;
  return name;
};

/** L'objet passé a une propriété `identifier: reminderIdOf(…)`. */
const idByReminderIdOf = (call: ts.CallExpression): boolean => {
  const [arg] = call.arguments;
  if (arg === undefined || !ts.isObjectLiteralExpression(arg)) return false;
  return arg.properties.some(
    (p) =>
      ts.isPropertyAssignment(p) &&
      p.name.getText() === 'identifier' &&
      ts.isCallExpression(p.initializer) &&
      p.initializer.expression.getText() === 'reminderIdOf',
  );
};

const scheduleViolations = (source: string): string[] => {
  const tree = ts.createSourceFile('a.ts', source, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node) && node.text === SCHEDULE) {
      const parent = node.parent;
      if (ts.isImportSpecifier(parent)) {
        if (parent.propertyName !== undefined) found.push('import renommé');
      } else if (!ts.isCallExpression(parent) || parent.expression !== node) {
        found.push('utilisée hors d’un appel');
      } else {
        if (topDeclaration(parent) !== 'scheduleReminders') found.push('hors de scheduleReminders');
        if (!idByReminderIdOf(parent)) found.push('identifiant sans reminderIdOf');
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
};

describe('111 garde-fou : l’appli ne programme que des relances', () => {
  const IMPORT = `import { ${SCHEDULE} } from 'expo-notifications';`;

  it('l’adaptateur respecte la règle, et programme bien par scheduleReminders', () => {
    const source = readFileSync(join(__dirname, 'expoNotifications.ts'), 'utf8');
    expect(scheduleViolations(source)).toEqual([]);
    expect(source.split(`await ${SCHEDULE}(`)).toHaveLength(2);
  });

  it.each([
    [
      'appel dans scheduleReminders avec reminderIdOf',
      `const scheduleReminders = async () => { await ${SCHEDULE}({ identifier: reminderIdOf(r) }); };`,
      [],
    ],
    [
      'autre fonction (nouveau type de notification)',
      `const scheduleBackup = () => ${SCHEDULE}({ identifier: reminderIdOf(r) });`,
      ['hors de scheduleReminders'],
    ],
    [
      'identifiant écrit à la main',
      `const scheduleReminders = () => ${SCHEDULE}({ identifier: 'sauvegarde-1' });`,
      ['identifiant sans reminderIdOf'],
    ],
    ['fonction passée en valeur', `const f = ${SCHEDULE};`, ['utilisée hors d’un appel']],
    [
      'import renommé',
      `import { ${SCHEDULE} as s } from 'expo-notifications';`,
      ['import renommé'],
    ],
  ])('cas : %s', (_, code, expected) => {
    expect(scheduleViolations(`${IMPORT} ${code}`)).toEqual(expected);
  });
});
