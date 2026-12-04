/**
 * @jest-environment node
 */
// Ticket 116, EX-45, EX-20, SEC-10 (zone sensible) : une sauvegarde `.jvpresence` de l'ancienne
// version (copie `VACUUM INTO`, `user_version` 8) est lue, convertie dans une base Ki&La vide,
// puis vérifiée comme toute sauvegarde. Fichiers fictifs écrits à l'exécution (SEC-13), sur
// node:fs et node:sqlite. ABS-04 : aucune valeur du fichier dans le journal.
import { rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { buildPresenceDb, damageLastPage, samplePresence } from '@/__fixtures__/presenceDb';
import { backupFile, dump } from '@/__fixtures__/restoreFiles';
import { seed } from '@/__fixtures__/seed';
import { restoreBackup } from '@/data/backup';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { currentSettings, KILA_DEFAULT_SETTINGS, verifyLegacyBackup } from './presenceBackup';
import { convertPresence } from './presenceConvert';
import type { PresenceRows } from './presenceTypes';

jest.mock('@/data/log', () => ({ log: jest.fn() }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

const TODAY = '2026-11-27';
const SETTINGS = { ...KILA_DEFAULT_SETTINGS, alertThreshold: 5 };
// Noms et valeurs du jeu fictif qui ne doivent jamais sortir de l'écran (ABS-04).
const SECRETS = ['Fictif', 'Alix', 'Imaginaire', 'Basile', 'Gymnase', '0600000001', '2014-03-02'];
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug'] as const;

/** `.jvpresence` fictive : base de l'ancienne version, puis sa copie par `VACUUM INTO`. */
const jvpresence = (path: string, rows: PresenceRows = samplePresence(), version?: number) => {
  const source = `${path}.source`;
  buildPresenceDb(source, { rows, version });
  const db = new DatabaseSync(source);
  try {
    db.prepare('VACUUM INTO ?').run(path);
  } finally {
    db.close();
  }
  rmSync(source, { recursive: true, force: true });
  return path;
};

/** Même jeu converti directement (109) dans une base vide, à comparer. */
const converted = async (rows: PresenceRows) => {
  const db = openNodeDb();
  await migrate(db);
  await convertPresence(db, rows, SETTINGS, { today: TODAY });
  const out = await dump(db);
  await db.close();
  return out;
};

describe('EX-45 verifyLegacyBackup (ticket 116)', () => {
  let dir: ReturnType<typeof tempDir>;
  let consoles: jest.SpyInstance[];
  const check = (picked: string, files = nodeFiles) =>
    verifyLegacyBackup(picked, dir.path(''), {
      files,
      open: openNode,
      today: TODAY,
      settings: SETTINGS,
    });

  beforeEach(() => {
    dir = tempDir();
    log.mockClear();
    consoles = CONSOLE.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
  });
  afterEach(() => {
    // ABS-04 : ni le journal ni la console ne portent une valeur du fichier.
    const logged = JSON.stringify([log.mock.calls, consoles.map((s) => s.mock.calls)]);
    for (const secret of SECRETS) expect(logged).not.toContain(secret);
    for (const spy of consoles) spy.mockRestore();
    dir.remove();
  });

  it('EX-45 restaurée : mêmes lignes qu’une conversion du même jeu', async () => {
    const result = await check(jvpresence(dir.path('kila.jvpresence')));
    if (result.kind !== 'ok') throw new Error(`refusée : ${result.kind}`);
    expect(result.backup.summary).toEqual({
      members: 3,
      groups: 2,
      recordedSessions: 2,
      backupDate: null,
    });
    // « Dernière séance » : la dernière séance enregistrée de la base convertie.
    expect(result.legacy).toEqual({
      lastSession: '2025-09-06',
      corrections: { date: 0, fin: 0, invisible: 0 },
    });
    const app = await prepareDatabase(openNodeDb());
    await seed(app);
    await restoreBackup(app, result.backup);
    expect(await dump(app)).toEqual(await converted(samplePresence()));
    await app.close();
  });

  it('EX-45 corrections comptées par sorte, sans valeur', async () => {
    const rows = samplePresence();
    const [first] = rows.members;
    if (first === undefined) throw new Error('jeu vide');
    rows.members[0] = { ...first, birthDate: '2014-02-31' };
    const result = await check(jvpresence(dir.path('kila.jvpresence'), rows));
    expect(result).toMatchObject({ kind: 'ok', legacy: { corrections: { date: 1 } } });
  });

  it('EX-45 aucune séance enregistrée : pas de « Dernière séance »', async () => {
    const rows = { ...samplePresence(), sessions: [], sessionGroups: [], attendances: [] };
    const result = await check(jvpresence(dir.path('kila.jvpresence'), rows));
    expect(result).toMatchObject({ kind: 'ok', legacy: { lastSession: null } });
  });

  it.each([
    ['base de l’ancienne version en version 9', (p: string) => jvpresence(p, undefined, 9)],
    ['sauvegarde Ki&La', (p: string) => backupFile(p)],
    [
      'base SQLite étrangère',
      (p: string) => {
        const db = new DatabaseSync(p);
        db.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, texte TEXT)');
        db.close();
        return p;
      },
    ],
    ['fichier trop court', (p: string) => writeFileSync(p, 'SQLite format 3')],
  ])('%s : pas reconnue, le message de Ki&La reste', async (_, write) => {
    const picked = dir.path('choisi.db');
    await write(picked);
    expect(await check(picked)).toEqual({ kind: 'unknown' });
  });

  it('EX-45 base illisible (quick_check) : reconnue, refusée', async () => {
    const picked = jvpresence(dir.path('kila.jvpresence'));
    damageLastPage(picked);
    expect(await check(picked)).toEqual({ kind: 'rejected' });
  });

  it('EX-45 nom d’un membre de 101 caractères : reconnue, refusée (rien n’est tronqué)', async () => {
    const rows = samplePresence();
    const [first] = rows.members;
    if (first === undefined) throw new Error('jeu vide');
    rows.members[0] = { ...first, lastName: 'N'.repeat(101) };
    expect(await check(jvpresence(dir.path('kila.jvpresence'), rows))).toEqual({
      kind: 'rejected',
    });
  });

  it('copie impossible (disque plein) : l’erreur remonte (état « n’a pas abouti »)', async () => {
    const picked = jvpresence(dir.path('kila.jvpresence'));
    const files = { ...nodeFiles, copy: () => Promise.reject(new Error('disque plein')) };
    await expect(check(picked, files)).rejects.toThrow('disque plein');
  });
});

describe('EX-45 currentSettings (ticket 116)', () => {
  it('les 4 réglages actuels de Ki&La, sans correction', async () => {
    const db = await prepareDatabase(openNodeDb());
    await settingsRepo(db).setAlertThreshold(5);
    await settingsRepo(db).setRetentionSeasons(2);
    await settingsRepo(db).setReminderEnabled(true);
    expect(await currentSettings(db)).toEqual({
      ...KILA_DEFAULT_SETTINGS,
      alertThreshold: 5,
      retentionSeasons: 2,
      reminderEnabled: true,
    });
    await db.close();
  });

  it('base vide : les valeurs de Ki&La par défaut', async () => {
    const db = await prepareDatabase(openNodeDb());
    expect(await currentSettings(db)).toEqual(KILA_DEFAULT_SETTINGS);
    await db.close();
  });
});
