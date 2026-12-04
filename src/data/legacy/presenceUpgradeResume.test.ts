/**
 * @jest-environment node
 */
// Ticket 110a, EX-44, ABS-05 : nouvel essai de la reprise après un arrêt brutal (appli tuée,
// batterie) ou un échec, à chaque étape de 2 à 6. Les étapes se décident d'après les fichiers
// présents ; le résultat est le même qu'une reprise sans interruption, et l'ancienne base reste
// identique octet pour octet jusqu'à l'étape 6. node:fs et node:sqlite, données fictives.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import {
  at,
  changedMarker,
  dumpKila,
  type FileOp,
  fail,
  freezeWriting,
  type Intercept,
  legacyDir,
  nodeLegacyFiles,
  recordingOpener,
  stopper,
  TODAY,
} from '@/__fixtures__/legacyFiles';
import type { Db } from '@/data/db';
import { migrate } from '@/data/migrations';
import { openNodeDb } from '@/data/nodeDb';
import { upgradePresence } from './presenceUpgrade';

let env: ReturnType<typeof legacyDir>;
let reference: Awaited<ReturnType<typeof dumpKila>>;
let referenceSummary: unknown;
let consoles: jest.SpyInstance[];

beforeAll(async () => {
  const quiet = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  const ref = legacyDir();
  referenceSummary = ((await run(ref, nodeLegacyFiles())) as { summary: unknown }).summary;
  reference = await dumpKila(ref.at('kila.db'));
  ref.remove();
  quiet.mockRestore();
});
beforeEach(() => {
  consoles = (['log', 'warn', 'error'] as const).map((m) =>
    jest.spyOn(console, m).mockImplementation(() => undefined),
  );
  env = legacyDir();
});
afterEach(() => {
  for (const spy of consoles) spy.mockRestore();
  env.remove();
});

function run(
  where: ReturnType<typeof legacyDir>,
  files: ReturnType<typeof nodeLegacyFiles>,
  openDb = recordingOpener([]),
  source?: 'presence-illisible.db',
) {
  const { dir, settingsPath } = where;
  return upgradePresence({
    files,
    openDb,
    dir,
    settingsPath,
    today: TODAY,
    ...(source && { source }),
  });
}

// Le test attend que l'arrêt soit atteint (`reached`) avant le nouvel essai.
let stopping = stopper();
beforeEach(() => {
  stopping = stopper();
});
const settle = () => stopping.reached;
const stop = () => stopping.stop();

type Case = [label: string, step: number, op: FileOp, name: string, after: 'done' | 'resumed'];

const CASES: Case[] = [
  ['copie de secours', 2, 'copy', 'presence.db', 'done'],
  ['renommage de la copie de secours', 2, 'move', 'presence-secours.db.tmp', 'done'],
  ['copie de travail', 3, 'copy', 'presence-secours.db', 'done'],
  ['lecture du fichier MMKV', 3, 'read', 'jvp.preferences', 'done'],
  ['écriture du témoin', 5, 'write', 'reprise-a-terminer.tmp', 'done'],
  ['renommage du témoin', 5, 'move', 'reprise-a-terminer.tmp', 'done'],
  ['renommage en kila.db', 5, 'move', 'kila-import.db', 'resumed'],
  ['effacement de presence.db', 6, 'remove', 'presence.db', 'resumed'],
  ['effacement du témoin', 6, 'remove', 'reprise-a-terminer', 'resumed'],
];

/** Nouvel essai sans échec : même kila.db qu'une reprise sans interruption, rien d'autre. */
const retryGivesReference = async (
  after: 'done' | 'resumed',
  opened: string[] = [],
  wrap?: Parameters<typeof recordingOpener>[1],
) => {
  const retry = await run(env, nodeLegacyFiles(), recordingOpener(opened, wrap));
  // Décision du porteur du 2026-12-04 : le résumé est gardé dans le témoin, rendu au nouvel essai.
  expect(retry).toEqual({ status: after, summary: referenceSummary });
  expect(await dumpKila(env.at('kila.db'))).toEqual(reference);
  expect(env.list()).toEqual(['kila.db', 'presence-secours.db']);
  expect(opened).not.toContain('presence.db');
};

describe('EX-44 nouvel essai après un arrêt brutal', () => {
  it.each(CASES)(
    'EX-44 arrêt à l’étape %s (%i) : mêmes lignes au nouvel essai',
    async (_l, step, op, name, after) => {
      const original = env.sha('presence.db');
      const opened: string[] = [];
      void run(env, nodeLegacyFiles({ intercept: at(op, name, stop) }), recordingOpener(opened));
      await settle();
      if (step < 6) expect(env.sha('presence.db')).toBe(original);
      await retryGivesReference(after, opened);
    },
  );

  it('EX-44 déplacement partiel en kila.db (5) : kila.db et ses annexes effacées avant de l’ouvrir', async () => {
    const partialMove: Intercept = (op, name) => {
      if (op !== 'move' || name !== 'kila-import.db') return undefined;
      // Moitié de l'import : doit échouer à checkApp, donc être traitée comme une copie partielle.
      const half = readFileSync(env.at('kila-import.db'));
      writeFileSync(env.at('kila.db'), half.slice(0, Math.floor(half.length / 2)));
      writeFileSync(env.at('kila.db-journal'), 'annexe orpheline');
      return stop();
    };
    const original = env.sha('presence.db');
    void run(env, nodeLegacyFiles({ intercept: partialMove }));
    await settle();
    expect(env.sha('presence.db')).toBe(original);
    expect(env.list()).toContain('kila.db-journal');
    const noAnnex = (name: string, db: Db) => {
      if (name === 'kila.db') expect(env.list()).not.toContain('kila.db-journal');
      return db;
    };
    await retryGivesReference('resumed', [], noAnnex);
  });

  it('EX-44 arrêt à l’ouverture de kila-import.db (4) : mêmes lignes au nouvel essai', async () => {
    const original = env.sha('presence.db');
    const hang = async (name: string, db: Db): Promise<Db> => {
      if (name !== 'kila-import.db') return db;
      await db.close();
      return stop();
    };
    void run(env, nodeLegacyFiles(), recordingOpener([], hang));
    await settle();
    expect(env.sha('presence.db')).toBe(original);
    await retryGivesReference('done');
  });
});

/** Arrêt juste avant le déplacement : témoin et kila-import.db présents. */
const killBeforeMove = async (source?: 'presence-illisible.db') => {
  const files = nodeLegacyFiles({ intercept: at('move', 'kila-import.db', stop) });
  void run(env, files, recordingOpener([]), source);
  await settle();
};

/** Le nouvel essai échoue (`invalid`) et l'ancienne base reste identique. */
const failsAndKeeps = async (files = nodeLegacyFiles(), openDb = recordingOpener([])) => {
  const original = env.sha('presence.db');
  await expect(run(env, files, openDb)).resolves.toEqual({ status: 'failed', cause: 'invalid' });
  expect(env.sha('presence.db')).toBe(original);
};

describe('EX-22 nouvel essai après un échec', () => {
  // La lecture du fichier MMKV n'échoue jamais : défauts, voir presenceUpgrade.test.ts.
  it.each(CASES.filter((c) => c[3] !== 'jvp.preferences'))(
    'EX-22 échec à l’étape %s (%i) : rien n’est effacé avant le témoin, puis mêmes lignes',
    async (_l, step, op, name, after) => {
      const original = env.sha('presence.db');
      const files = nodeLegacyFiles({ intercept: at(op, name, fail) });
      await expect(run(env, files)).resolves.toEqual({ status: 'failed', cause: 'invalid' });
      if (step < 6) expect(env.sha('presence.db')).toBe(original);
      if (after === 'done') {
        expect(env.list()).toEqual(['presence-secours.db', 'presence.db'].slice(step > 2 ? 0 : 1));
      }
      await retryGivesReference(after);
    },
  );

  // Restauration (sans import) ou « Commencer sans » puis saisie (import resté là, contrat A) :
  // une kila.db valide qui n'est pas l'import du témoin n'est jamais effacée ni l'ancienne base.
  it.each([
    ['restaurée, sans kila-import.db', true],
    ['saisie après « Commencer sans », kila-import.db resté', false],
  ])('ABS-05 témoin et kila.db valide %s : rien n’est effacé', async (_w, noImport) => {
    await killBeforeMove();
    if (noImport) await nodeLegacyFiles().remove(env.at('kila-import.db'));
    const fresh = openNodeDb(env.at('kila.db'));
    await migrate(fresh);
    await fresh.execute(
      "INSERT INTO seasons (name, start_date, end_date) VALUES ('S', '2026-09-01', '2027-06-30')",
    );
    await fresh.close();
    const kila = env.sha('kila.db');
    await failsAndKeeps();
    expect(env.sha('kila.db')).toBe(kila);
    expect(env.list()).toContain('reprise-a-terminer');
  });

  it.each([
    ['quick_check', { quick_check: 'page abîmée' }],
    ['user_version', { user_version: 0 }],
  ])('ABS-05 kila.db refusée par %s : rien n’est effacé', async (pragma, answer) => {
    const lying = (name: string, db: Db): Db =>
      name !== 'kila.db'
        ? db
        : {
            ...db,
            query: (sql, p) =>
              sql === `PRAGMA ${pragma}` ? Promise.resolve([answer] as never[]) : db.query(sql, p),
          };
    await failsAndKeeps(undefined, recordingOpener([], lying));
  });

  const markerWith = (change: Record<string, unknown>) => changedMarker(env.dir, change);

  it.each([
    ['contenu tronqué', () => '{"source":"presence.db"'],
    ['ancienne base inconnue', () => markerWith({ source: 'presence.db.bak' })],
    ['résumé incomplet', () => markerWith({ summary: { counts: {} } })],
    ['empreinte vide', () => markerWith({ digest: '' })],
    ['empreinte mal formée', () => markerWith({ digest: 'A'.repeat(64) })],
  ])('EX-44 témoin illisible (%s) sans kila.db : effacé, reprise refaite', async (_w, text) => {
    await killBeforeMove();
    writeFileSync(env.at('reprise-a-terminer'), text());
    await retryGivesReference('done');
  });

  it('ABS-04 témoin forgé : une clé inconnue du résumé n’est jamais rendue', async () => {
    await killBeforeMove();
    const real = JSON.parse(readFileSync(env.at('reprise-a-terminer'), 'utf8'));
    const forged = { ...real.summary, nom: 'Fictif', counts: { ...real.summary.counts, nom: 1 } };
    writeFileSync(env.at('reprise-a-terminer'), markerWith({ summary: forged }));
    await retryGivesReference('resumed');
  });

  it('ABS-05 le témoin désigne l’ancienne base à effacer (presence-illisible.db)', async () => {
    copyFileSync(env.at('presence.db'), env.at('presence-illisible.db'));
    await killBeforeMove('presence-illisible.db');
    await expect(run(env, nodeLegacyFiles())).resolves.toMatchObject({ status: 'resumed' });
    expect(env.list()).toEqual(['kila.db', 'presence-secours.db', 'presence.db']);
  });

  it('ABS-05 témoin illisible avec kila.db : échec, rien n’est effacé', async () => {
    await killBeforeMove();
    copyFileSync(env.at('kila-import.db'), env.at('kila.db'));
    writeFileSync(env.at('reprise-a-terminer'), markerWith({ source: 'xpresence.db' }));
    await failsAndKeeps();
  });

  it('ABS-05 constat 4 : une erreur passagère sur le témoin n’efface rien', async () => {
    await killBeforeMove();
    const flaky = nodeLegacyFiles({ intercept: at('exists', 'reprise-a-terminer', fail) });
    await failsAndKeeps(flaky);
    expect(env.list()).toContain('kila-import.db');
    await retryGivesReference('resumed');
  });

  it('ABS-05 témoin posé puis déplacement en échec : le témoin est effacé, reprise refaite', async () => {
    const landed: Intercept = (op, name) => {
      if (op !== 'move' || name !== 'reprise-a-terminer.tmp') return undefined;
      copyFileSync(env.at('reprise-a-terminer.tmp'), env.at('reprise-a-terminer'));
      throw new Error('effacement du .tmp impossible');
    };
    await failsAndKeeps(nodeLegacyFiles({ intercept: landed }));
    expect(env.list()).toEqual(['presence-secours.db', 'presence.db']);
    await retryGivesReference('done');
  });

  it('EX-44 copie de secours partielle : refaite d’après la source', async () => {
    const partial: Intercept = (op, name) => {
      if (op !== 'move' || name !== 'presence-secours.db.tmp') return undefined;
      writeFileSync(env.at('presence-secours.db'), 'SQLite format 3\0partiel');
      return stop();
    };
    const original = env.sha('presence.db');
    void run(env, nodeLegacyFiles({ intercept: partial }));
    await settle();
    await retryGivesReference('done');
    expect(env.sha('presence-secours.db')).toBe(original);
  });

  it('EX-44 copie de secours : annexes renommées avant la base', async () => {
    freezeWriting(env.at('presence.db'), 'journal', ['DELETE FROM presence']);
    const journal = env.sha('presence.db-journal');
    void run(
      env,
      nodeLegacyFiles({ intercept: at('move', 'presence-secours.db-journal.tmp', stop) }),
    );
    await settle();
    expect(env.list()).not.toContain('presence-secours.db');
    await expect(run(env, nodeLegacyFiles())).resolves.toMatchObject({
      summary: { counts: { attendances: 4 } },
    });
    expect(env.sha('presence-secours.db-journal')).toBe(journal);
  });
});
