/**
 * @jest-environment node
 */
// Ticket 110a, EX-44, EX-22, ABS-05 : reprise des données de l'ancienne version au premier
// lancement, sur node:fs et node:sqlite (ADR-008), bases `presence` fictives (SEC-13). L'ancienne
// base n'est jamais ouverte par SQLite et n'est effacée qu'à la fin, après le témoin.
import { copyFileSync, writeFileSync } from 'node:fs';
import {
  dumpKila,
  freezeWriting,
  legacyDir,
  nodeLegacyFiles,
  recordingOpener,
  TODAY,
} from '@/__fixtures__/legacyFiles';
import {
  NO_ROWS,
  samplePresence,
  writeEmptyFile,
  writeRandomBytes,
} from '@/__fixtures__/presenceDb';
import type { Db } from '@/data/db';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { upgradePresence } from './presenceUpgrade';

const CONSOLE = ['log', 'info', 'warn', 'error', 'debug'] as const;
let consoles: jest.SpyInstance[];
let env: ReturnType<typeof legacyDir>;

beforeEach(() => {
  consoles = CONSOLE.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
  env = legacyDir();
});
afterEach(() => {
  for (const spy of consoles) spy.mockRestore();
  env.remove();
});

const run = (
  options: { files?: ReturnType<typeof nodeLegacyFiles>; opened?: string[] } & Partial<
    Parameters<typeof upgradePresence>[0]
  > = {},
) =>
  upgradePresence({
    files: options.files ?? nodeLegacyFiles(),
    openDb: options.openDb ?? recordingOpener(options.opened ?? []),
    dir: env.dir,
    settingsPath: env.settingsPath,
    today: TODAY,
    ...(options.source === undefined ? {} : { source: options.source }),
  });

/** Codes écrits au journal (`[kila] CODE`), dans l'ordre. */
const codes = () =>
  consoles.flatMap((spy) => spy.mock.calls.map((call) => String(call[1] ?? call[0])));

/** Jeu fictif dont le premier membre porte ce nom. */
const named = (lastName: string) => {
  const rows = samplePresence();
  return { ...rows, members: rows.members.map((m) => (m.id === 1 ? { ...m, lastName } : m)) };
};

describe('EX-44 reprise des données de l’ancienne version', () => {
  it('EX-44 reprend le jeu fictif : kila.db créée, ancienne base effacée, copie de secours gardée', async () => {
    const original = env.sha('presence.db');
    const opened: string[] = [];
    const result = await run({ opened });
    expect(result).toMatchObject({
      status: 'done',
      summary: { counts: { members: 3, attendances: 4 }, settings: { unreadable: false } },
    });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
    expect(env.sha('presence-secours.db')).toBe(original);
    const rows = await dumpKila(env.at('kila.db'));
    expect(rows.members).toHaveLength(3);
    // Réglages du fichier MMKV fictif (seuil 5).
    expect(rows.settings).toContainEqual({ key: 'alert_threshold', value: '5' });
    expect(opened).not.toContain('presence.db');
    expect(opened).not.toContain('presence-secours.db');
  });

  it('EX-44 ABS-04 n’écrit au journal que des codes LEGACY_ et des comptes, aucun nom', async () => {
    await run();
    expect(codes()).toEqual(
      expect.arrayContaining(['LEGACY_UPGRADE_START', 'LEGACY_UPGRADE_DONE']),
    );
    for (const code of codes()) expect(code).toMatch(/^(LEGACY_|\[kila\])/);
    // Constat 7 de la revue : l'effacement de l'ancienne base est journalisé.
    expect(consoles[0]?.mock.calls).toContainEqual([
      '[kila]',
      'LEGACY_UPGRADE_SOURCE_REMOVED',
      { stepId: 6 },
    ]);
    const text = JSON.stringify(consoles.flatMap((spy) => spy.mock.calls));
    for (const name of ['Fictif', 'Alix', 'Basile', 'Poussins', '0600000000', 'Martin']) {
      expect(text).not.toContain(name);
    }
  });

  it('EX-44 sans ancienne base : rien à faire, aucun fichier créé', async () => {
    const files = nodeLegacyFiles();
    await files.remove(env.at('presence.db'));
    await expect(run({ files })).resolves.toEqual({ status: 'none' });
    expect(env.list()).toEqual([]);
  });

  it('ABS-05 kila.db sans témoin à côté de presence.db : rien n’est touché', async () => {
    const app = openNodeDb(env.at('kila.db'));
    await migrate(app);
    await app.close();
    const before = { presence: env.sha('presence.db'), kila: env.sha('kila.db') };
    const opened: string[] = [];
    await expect(run({ opened })).resolves.toEqual({ status: 'kept' });
    expect(env.list()).toEqual(['kila.db', 'presence.db']);
    expect({ presence: env.sha('presence.db'), kila: env.sha('kila.db') }).toEqual(before);
    expect(opened).toEqual([]);
  });

  it('EX-44 rejoue un -journal resté là dans la copie de travail seulement', async () => {
    // Transaction interrompue : les présences effacées sur le disque, le journal garde l'ancien état.
    freezeWriting(env.at('presence.db'), 'journal', [
      'DELETE FROM presence',
      "UPDATE seance SET commentaire = printf('%.5000c', 'x')",
    ]);
    const shas = { db: env.sha('presence.db'), journal: env.sha('presence.db-journal') };

    const opened: string[] = [];
    const result = await run({ opened });
    expect(result).toMatchObject({ status: 'done', summary: { counts: { attendances: 4 } } });
    expect(env.sha('presence-secours.db')).toBe(shas.db);
    expect(env.sha('presence-secours.db-journal')).toBe(shas.journal);
    expect(opened).toContain('presence-lecture.db');
    expect(opened).not.toContain('presence.db');
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db', 'presence-secours.db-journal']);
  });

  it('EX-44 emporte un -wal avec la copie de travail : l’écriture validée est reprise', async () => {
    freezeWriting(env.at('presence.db'), 'wal', ['DELETE FROM presence']);
    await expect(run()).resolves.toMatchObject({
      status: 'done',
      summary: { counts: { attendances: 0, members: 3 } },
    });
    expect(env.list()).toContain('presence-secours.db-wal');
  });

  it('EX-44 ancienne base vide : reprise faite, issue empty', async () => {
    env.remove();
    env = legacyDir(NO_ROWS);
    await expect(run()).resolves.toMatchObject({ status: 'empty' });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
  });

  it.each([
    ['de 0 octet', (p: string) => writeEmptyFile(p)],
    ['étrangère', (p: string) => writeRandomBytes(p)],
  ])('EX-22 base %s : échec, rien n’est effacé', async (_what, make) => {
    make(env.at('presence.db'));
    const original = env.sha('presence.db');
    await expect(run()).resolves.toEqual({ status: 'failed', cause: 'invalid' });
    expect(env.sha('presence.db')).toBe(original);
    expect(env.list().filter((n) => !n.startsWith('presence-secours'))).toEqual(['presence.db']);
  });

  it('EX-22 base de plus de 50 Mo : too_large, avant toute écriture', async () => {
    const files = nodeLegacyFiles({
      sizeOf: (name) => (name === 'presence.db' ? 51 * 1024 * 1024 : undefined),
    });
    await expect(run({ files })).resolves.toEqual({ status: 'failed', cause: 'too_large' });
    expect(env.list()).toEqual(['presence.db']);
  });

  it('EX-22 texte de plus de 64 Kio : too_large, rien n’est effacé', async () => {
    env.remove();
    env = legacyDir(named('x'.repeat(70000)));
    await expect(run()).resolves.toEqual({ status: 'failed', cause: 'too_large' });
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
  });

  it('EX-22 nom trop long pour Ki&La (too_long) : too_large, un nouvel essai serait vain', async () => {
    env.remove();
    env = legacyDir(named('x'.repeat(200)));
    await expect(run()).resolves.toEqual({ status: 'failed', cause: 'too_large' });
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
  });

  it('EX-22 vérification de la conversion en échec : invalid, jamais space', async () => {
    // Une clé étrangère rompue à la vérification de convertPresence : refus `verification`.
    const fkBroken = (tx: Db): Db => ({
      ...tx,
      query: (sql, p) =>
        /foreign_key_check/.test(sql) ? Promise.resolve([{}] as never[]) : tx.query(sql, p),
    });
    const broken = (name: string, db: Db): Db =>
      name === 'kila-import.db'
        ? { ...db, transaction: (fn) => db.transaction((tx) => fn(fkBroken(tx))) }
        : db;
    await expect(run({ openDb: recordingOpener([], broken) })).resolves.toEqual({
      status: 'failed',
      cause: 'invalid',
    });
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
  });

  it.each([
    [3, false],
    [2, true],
  ])('EX-22 place libre : %i copies + la marge, à l’octet près', async (copies, secours) => {
    if (secours) copyFileSync(env.at('presence.db'), env.at('presence-secours.db'));
    // Marge de 10 Mio écrite en clair : une mutation de SPACE_MARGIN se voit.
    const needed =
      copies * (await nodeLegacyFiles().size(env.at('presence.db'))) + 10 * 1024 * 1024;
    const short = nodeLegacyFiles({ freeSpace: needed - 1 });
    await expect(run({ files: short })).resolves.toEqual({ status: 'failed', cause: 'space' });
    await expect(run({ files: nodeLegacyFiles({ freeSpace: needed }) })).resolves.toMatchObject({
      status: 'done',
    });
  });

  it('EX-22 place libre insuffisante : space, contrôlée avant toute écriture', async () => {
    const files = nodeLegacyFiles({ freeSpace: 1024 });
    await expect(run({ files })).resolves.toEqual({ status: 'failed', cause: 'space' });
    expect(env.list()).toEqual(['presence.db']);
    expect(codes()).toContain('LEGACY_UPGRADE_FAILED_SPACE');
  });

  it.each([
    ['errcode 13 (node:sqlite)', () => Object.assign(new Error('disk'), { errcode: 13 })],
    ['« Error code 13 » (expo-sqlite)', () => new Error('Error code 13: database or disk is full')],
  ])('EX-22 SQLITE_FULL %s : space, rien n’est effacé', async (_what, error) => {
    const original = env.sha('presence.db');
    const full = (name: string, db: Db): Db =>
      name === 'kila-import.db' ? { ...db, transaction: () => Promise.reject(error()) } : db;
    await expect(run({ openDb: recordingOpener([], full) })).resolves.toEqual({
      status: 'failed',
      cause: 'space',
    });
    expect(env.sha('presence.db')).toBe(original);
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
  });

  it('EX-22 NOT_EMPTY_TARGET : échec générique, un code au journal', async () => {
    const filled = async (name: string, db: Db): Promise<Db> => {
      if (name !== 'kila-import.db') return db;
      await migrate(db);
      await db.execute(
        "INSERT INTO seasons (id, name, start_date, end_date) VALUES (9, 'S', '2025-09-01', '2026-06-30')",
      );
      return db;
    };
    await expect(run({ openDb: recordingOpener([], filled) })).resolves.toEqual({
      status: 'failed',
      cause: 'invalid',
    });
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
    expect(codes()).toContain('LEGACY_UPGRADE_FAILED_INVALID');
  });

  it('EX-44 lit l’ancienne base mise de côté (presence-illisible.db) si on la nomme', async () => {
    copyFileSync(env.at('presence.db'), env.at('presence-illisible.db'));
    await nodeLegacyFiles().remove(env.at('presence.db'));
    await expect(run({ source: 'presence-illisible.db' })).resolves.toMatchObject({
      status: 'done',
    });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
  });

  it('EX-44 fichier MMKV qui ne se lit pas : défauts, illisible, reprise faite', async () => {
    const failing = nodeLegacyFiles({
      intercept: (op, name) => {
        if (op === 'read' && name === 'jvp.preferences') throw new Error('lecture');
        return undefined;
      },
    });
    await expect(run({ files: failing })).resolves.toMatchObject({
      status: 'done',
      summary: { settings: { corrections: 0, unreadable: true } },
    });
  });

  it('EX-44 fichier MMKV absent : défauts de l’ancienne version, pas illisible', async () => {
    await nodeLegacyFiles().remove(env.settingsPath);
    await expect(run()).resolves.toMatchObject({ summary: { settings: { unreadable: false } } });
  });

  it('EX-44 copie de secours avec un -journal que la source n’a pas : refaite sans annexe', async () => {
    copyFileSync(env.at('presence.db'), env.at('presence-secours.db'));
    writeFileSync(env.at('presence-secours.db-journal'), 'annexe en trop');
    await expect(run()).resolves.toMatchObject({ status: 'done' });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
  });

  it('EX-44 fichier MMKV de plus de 1 Mio : réglages illisibles, défauts appliqués', async () => {
    writeFileSync(env.settingsPath, new Uint8Array(1024 * 1024 + 1));
    await expect(run()).resolves.toMatchObject({
      status: 'done',
      summary: { settings: { unreadable: true } },
    });
  });
});
