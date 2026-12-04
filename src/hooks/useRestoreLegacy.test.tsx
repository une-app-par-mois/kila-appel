/**
 * @jest-environment node
 */
// useRestore avec une sauvegarde `.jvpresence` de l'ancienne version (ticket 116, EX-45, EX-20,
// SEC-10 ; zone sensible) : vrai cycle sur node:fs et node:sqlite, sélecteur imité. Les refus
// laissent les données en place ; aucune copie ne reste ; aucune valeur dans le journal (ABS-04).
// Horloge figée au 27/11/2026.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native';
import { nodePicker, nodeStorage, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { buildPresenceDb, damageLastPage, samplePresence } from '@/__fixtures__/presenceDb';
import { backupFile, dump } from '@/__fixtures__/restoreFiles';
import { seed } from '@/__fixtures__/seed';
import { restoreBackup } from '@/data/backup';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import { currentSettings, KILA_DEFAULT_SETTINGS } from '@/data/legacy/presenceBackup';
import { convertPresence } from '@/data/legacy/presenceConvert';
import type { PresenceRows } from '@/data/legacy/presenceTypes';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { fileLock } from '@/hooks/fileLock';
import { restoreOnce } from '@/hooks/restoreFlow';
import { useRestore } from '@/hooks/useRestore';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };
jest.mock('@/data/expoNotifications', () => ({
  cancelAllReminders: jest.fn(async () => true),
  dismissAllReminders: jest.fn(async () => {}),
}));

const SECRETS = ['Fictif', 'Alix', 'Imaginaire', 'Basile', 'Gymnase', '0600000001'];

/** `.jvpresence` fictive : base de l'ancienne version, puis sa copie par `VACUUM INTO`. */
const jvpresence = (path: string, rows: PresenceRows = samplePresence(), version?: number) => {
  buildPresenceDb(`${path}.source`, { rows, version });
  const db = new DatabaseSync(`${path}.source`);
  try {
    db.prepare('VACUUM INTO ?').run(path);
  } finally {
    db.close();
  }
  rmSync(`${path}.source`, { recursive: true, force: true });
  return path;
};

const longName = () => {
  const rows = samplePresence();
  const [first] = rows.members;
  if (first === undefined) throw new Error('jeu vide');
  rows.members[0] = { ...first, lastName: 'N'.repeat(101) };
  return rows;
};

describe('EX-45 useRestore, sauvegarde de l’ancienne version (ticket 116)', () => {
  let dir: ReturnType<typeof tempDir>;
  let db: Db;
  let picker: ReturnType<typeof nodePicker>;
  let deps: RestoreDeps;
  const nav = { onCancel: jest.fn(), onDone: jest.fn() };
  const noCopyLeft = () => {
    for (const d of [dir.path('restauration'), dir.path('DocumentPicker')]) {
      expect(existsSync(d) ? readdirSync(d) : []).toEqual([]);
    }
  };
  const start = () => renderHook(() => useRestore(deps, nav));

  beforeEach(async () => {
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
    dir = tempDir();
    picker = nodePicker(dir.path('DocumentPicker'));
    deps = { files: nodeStorage(dir.path('restauration')), open: openNode, ...picker };
    deps.pick = () => picker.pick();
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    await settingsRepo(db).setAlertThreshold(5);
    mockDb = db;
    nav.onDone.mockClear();
    log.mockClear();
  });
  afterEach(async () => {
    await cleanup();
    await waitFor(() => expect(fileLock.holder()).toBeNull());
    const logged = JSON.stringify(log.mock.calls);
    for (const secret of SECRETS) expect(logged).not.toContain(secret);
    jest.useRealTimers();
    mockDb = null;
    await db.close();
    dir.remove();
  });

  it('EX-45 carte de l’ancienne version, puis mêmes lignes qu’une conversion du même jeu', async () => {
    picker.next = jvpresence(dir.path('kila.jvpresence'));
    // Réglages actuels de Ki&La gardés (le fichier n'en porte pas).
    const expected = openNodeDb();
    await migrate(expected);
    await convertPresence(expected, samplePresence(), await currentSettings(db), {
      today: '2026-11-27',
    });
    const { result } = await start();
    await waitFor(() => expect(result.current.state.step).toBe('confirm'));
    expect(result.current.state).toEqual({
      step: 'confirm',
      summary: {
        members: 3,
        groups: 2,
        recordedSessions: 2,
        backupDate: null,
        legacy: { lastSession: '2025-09-06', corrections: { date: 0, fin: 0, invisible: 0 } },
      },
      draft: { groupName: 'Poussins' },
    });
    // La copie du sélecteur est effacée dès la vérification.
    expect(readdirSync(dir.path('DocumentPicker'))).toEqual([]);
    await act(async () => result.current.confirm());
    await waitFor(() => expect(nav.onDone).toHaveBeenCalledTimes(1));
    expect(await dump(db)).toEqual(await dump(expected));
    await expected.close();
    noCopyLeft();
  });

  it.each([
    ['base illisible', 'LEGACY_REFUSED', (p: string) => damageLastPage(jvpresence(p))],
    ['nom de 101 caractères', 'LEGACY_REFUSED', (p: string) => jvpresence(p, longName())],
    ['version 7', 'LEGACY_REFUSED', (p: string) => jvpresence(p, undefined, 7)],
    ['version 9', 'LEGACY_REFUSED', (p: string) => jvpresence(p, undefined, 9)],
    [
      'sauvegarde Ki&La en version 8',
      'NEWER_VERSION',
      (p: string) => backupFile(p, (other) => other.execute('PRAGMA user_version = 8')),
    ],
    [
      'fichier étranger',
      'NOT_A_BACKUP',
      (p: string) => {
        const other = new DatabaseSync(p);
        other.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, texte TEXT)');
        other.close();
      },
    ],
  ])('%s : refus %s, données en place intactes', async (_, reason, write) => {
    picker.next = dir.path('choisi.jvpresence');
    await write(picker.next);
    const before = await dump(db);
    const { result } = await start();
    await waitFor(() => expect(result.current.state).toEqual({ step: 'rejected', reason }));
    expect(await dump(db)).toEqual(before);
    noCopyLeft();
  });

  it('copie de la base convertie impossible (disque plein) : « n’a pas abouti »', async () => {
    picker.next = jvpresence(dir.path('kila.jvpresence'));
    const files = deps.files;
    deps.files = {
      ...files,
      copy: (from, to) =>
        to.endsWith('verifiee.db')
          ? Promise.reject(new Error('disque plein'))
          : files.copy(from, to),
    };
    const before = await dump(db);
    const { result } = await start();
    await waitFor(() => expect(result.current.state).toEqual({ step: 'failed' }));
    expect(await dump(db)).toEqual(before);
    noCopyLeft();
  });

  // Revue, constat 2 : un fichier étranger n'aboutit jamais à « n'a pas abouti ».
  it('fichier étranger, réglages illisibles : NOT_A_BACKUP, sans copie de plus', async () => {
    picker.next = dir.path('notes.db');
    const other = new DatabaseSync(picker.next);
    other.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, texte TEXT)');
    other.close();
    const copy = jest.fn(deps.files.copy);
    deps.files = { ...deps.files, copy };
    const outcome = await restoreOnce(deps, {
      show: () => undefined,
      decide: async () => true,
      draft: async () => null,
      apply: async () => ({ step: 'failed' }),
      settings: () => Promise.reject(new Error('réglages')),
    });
    expect(outcome).toEqual({ kind: 'show', state: { step: 'rejected', reason: 'NOT_A_BACKUP' } });
    expect(copy).toHaveBeenCalledTimes(1);
    noCopyLeft();
  });

  it('M17 le fichier choisi n’est jamais ouvert comme base, seulement sa copie', async () => {
    picker.next = jvpresence(dir.path('kila.jvpresence'));
    const opened: string[] = [];
    deps.open = (path) => {
      opened.push(path);
      return openNode(path);
    };
    const { result } = await start();
    await waitFor(() => expect(result.current.state.step).toBe('confirm'));
    const restoreDir = `${dir.path('restauration')}/`;
    expect(opened.length).toBeGreaterThan(0);
    for (const path of opened)
      expect(path === ':memory:' || path.startsWith(restoreDir)).toBe(true);
  });

  it('sauvegarde Ki&La : carte d’avant, sans les lignes de l’ancienne version', async () => {
    picker.next = await backupFile(dir.path('choisi.db'));
    const { result } = await start();
    await waitFor(() => expect(result.current.state.step).toBe('confirm'));
    expect(result.current.state).toMatchObject({ summary: { backupDate: '2026-10-22' } });
    expect(result.current.state).not.toHaveProperty('summary.legacy');
  });

  // Cycle de l'écran « Base illisible » (useRecovery) : aucun réglage lisible à garder.
  it('EX-22 sans réglages actuels : valeurs de Ki&La par défaut', async () => {
    picker.next = jvpresence(dir.path('kila.jvpresence'));
    const outcome = await restoreOnce(deps, {
      show: () => undefined,
      decide: async () => true,
      draft: async () => null,
      apply: async (backup, notice) => {
        await restoreBackup(db, backup);
        return { step: 'done', ...notice };
      },
    });
    expect(outcome).toMatchObject({
      kind: 'show',
      state: { step: 'done', summary: { legacy: { lastSession: '2025-09-06' } } },
    });
    expect(await currentSettings(db)).toEqual(KILA_DEFAULT_SETTINGS);
    noCopyLeft();
  });
});
