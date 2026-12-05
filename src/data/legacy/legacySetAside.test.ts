/**
 * @jest-environment node
 */
// Ticket 111b, EX-22, ABS-05 (zone sensible) : « Commencer sans les anciennes données » met
// l'ancienne base de côté, intacte (SHA-256), sans rien écraser ; un renommage interrompu est
// terminé avant la reprise suivante. node:fs, bases `presence` fictives (SEC-13).
import { copyFileSync, rmSync, writeFileSync } from 'node:fs';
import {
  at,
  type FileOp,
  fail,
  freezeWriting,
  type Intercept,
  legacyDir,
  nodeLegacyFiles,
  stopper,
} from '@/__fixtures__/legacyFiles';
import { finishSetAside, setAsideLegacy, setAsideSafety } from './legacySetAside';

let env: ReturnType<typeof legacyDir>;
beforeEach(() => {
  env = legacyDir();
});
afterEach(() => env.remove());

const ASIDE = 'presence-illisible.db';
/** Ancienne base avec un `-wal` (écriture restée dans le journal), et ses empreintes. */
const withWal = (name = 'presence.db') => {
  if (name !== 'presence.db') copyFileSync(env.at('presence.db'), env.at(name));
  freezeWriting(env.at(name), 'wal', [
    'CREATE TABLE fictive (x)',
    'INSERT INTO fictive VALUES (1)',
  ]);
  return { base: env.sha(name), wal: env.sha(`${name}-wal`) };
};
/** Import, copie de travail, témoin et `kila.db` fictifs, laissés par un échec de la reprise. */
const LEFTOVERS = [
  'kila-import.db',
  'kila-import.db-journal',
  'presence-lecture.db',
  'presence-lecture.db-wal',
  'reprise-a-terminer',
];
const leftovers = () => {
  for (const name of LEFTOVERS) {
    writeFileSync(env.at(name), 'fictif');
  }
  writeFileSync(env.at('kila.db'), 'kila fictive');
};
const recording = (calls: string[], extra?: Intercept): Intercept => {
  return (op: FileOp, name: string, to?: string) => {
    if (op === 'remove' || op === 'move')
      calls.push(to === undefined ? `${op} ${name}` : `${op} ${name} ${to}`);
    return extra?.(op, name, to);
  };
};

describe('EX-22 Commencer sans : ancienne base mise de côté (ticket 111b)', () => {
  it('efface l’import et la copie de travail, puis le témoin, renomme les annexes puis la base : SHA-256 identique', async () => {
    const before = withWal();
    leftovers();
    const kila = env.sha('kila.db');
    const calls: string[] = [];
    const files = nodeLegacyFiles({ intercept: recording(calls) });
    await expect(setAsideLegacy(files, env.dir)).resolves.toBe('done');
    expect(env.list()).toEqual(['kila.db', ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
    expect(env.sha('kila.db')).toBe(kila);
    const order = calls.filter((c) => c.startsWith('move') || c === 'remove kila-import.db');
    expect(order).toEqual([
      'remove kila-import.db',
      `move presence.db-wal ${ASIDE}-wal`,
      `move presence.db ${ASIDE}`,
    ]);
    const marker = calls.indexOf('remove reprise-a-terminer');
    expect(marker).toBeGreaterThan(calls.indexOf('remove kila-import.db'));
    expect(marker).toBeGreaterThan(calls.indexOf('remove presence-lecture.db'));
    expect(marker).toBeGreaterThan(calls.indexOf('remove presence-lecture.db-wal'));
    expect(marker).toBeLessThan(calls.indexOf(`move presence.db-wal ${ASIDE}-wal`));
  });

  it.each(['kila-import.db', 'presence-lecture.db', 'reprise-a-terminer'])(
    'effacement de %s en échec : `failedBeforeMarker`, témoin et ancienne base intacts',
    async (name) => {
      const before = withWal();
      leftovers();
      const files = nodeLegacyFiles({ intercept: at('remove', name, fail) });
      await expect(setAsideLegacy(files, env.dir)).resolves.toBe('failedBeforeMarker');
      expect(env.list()).toContain('reprise-a-terminer');
      expect(env.sha('presence.db')).toBe(before.base);
      expect(env.sha('presence.db-wal')).toBe(before.wal);
      expect(env.list()).not.toContain(ASIDE);
    },
  );

  it('renommage en échec après le témoin : rejet (pas `failedBeforeMarker`)', async () => {
    withWal();
    leftovers();
    const files = nodeLegacyFiles({ intercept: at('move', 'presence.db', fail) });
    await expect(setAsideLegacy(files, env.dir)).rejects.toThrow();
    expect(env.list()).not.toContain('reprise-a-terminer');
  });

  it('cible déjà présente : jamais écrasée, ancienne base laissée en place (`kept`)', async () => {
    const before = withWal();
    leftovers();
    writeFileSync(env.at(ASIDE), 'ancienne base mise de côté fictive');
    const aside = env.sha(ASIDE);
    await expect(setAsideLegacy(nodeLegacyFiles(), env.dir)).resolves.toBe('kept');
    expect(env.sha(ASIDE)).toBe(aside);
    expect(env.sha('presence.db')).toBe(before.base);
    expect(env.sha('presence.db-wal')).toBe(before.wal);
    expect(env.list()).not.toContain('kila-import.db');
    expect(env.list()).not.toContain('reprise-a-terminer');
  });

  it('sans ancienne base : `none`, import et témoin effacés quand même', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    leftovers();
    await expect(setAsideLegacy(nodeLegacyFiles(), env.dir)).resolves.toBe('none');
    expect(env.list()).toEqual(['kila.db']);
  });

  it('renommage interrompu avant la base : terminé avant la reprise suivante, SHA identique', async () => {
    const before = withWal();
    const { reached, stop } = stopper();
    const files = nodeLegacyFiles({ intercept: at('move', 'presence.db', stop, ASIDE) });
    void setAsideLegacy(files, env.dir);
    await reached;
    expect(env.list()).toEqual([`${ASIDE}-wal`, 'presence.db']);
    await expect(finishSetAside(nodeLegacyFiles(), env.dir)).resolves.toBe(true);
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('un nouvel appui après un renommage interrompu le termine aussi', async () => {
    const before = withWal();
    const { reached, stop } = stopper();
    void setAsideLegacy(nodeLegacyFiles({ intercept: at('move', 'presence.db', stop) }), env.dir);
    await reached;
    await expect(setAsideLegacy(nodeLegacyFiles(), env.dir)).resolves.toBe('done');
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('constat 3 : avec presence.db et la copie de secours, l’annexe orpheline rejoint presence.db', async () => {
    const before = withWal();
    writeFileSync(env.at('presence-secours.db'), 'copie de secours fictive');
    const safety = env.sha('presence-secours.db');
    await nodeLegacyFiles().move(env.at('presence.db-wal'), env.at(`${ASIDE}-wal`));
    await expect(finishSetAside(nodeLegacyFiles(), env.dir)).resolves.toBe(true);
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`, 'presence-secours.db']);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
    expect(env.sha('presence-secours.db')).toBe(safety);
  });

  it('rien à terminer : aucun fichier touché', async () => {
    const calls: string[] = [];
    const files = nodeLegacyFiles({ intercept: recording(calls) });
    await expect(finishSetAside(files, env.dir)).resolves.toBe(false);
    writeFileSync(env.at(ASIDE), 'fictive');
    writeFileSync(env.at(`${ASIDE}-wal`), 'fictif');
    await expect(finishSetAside(files, env.dir)).resolves.toBe(false);
    expect(calls).toEqual([]);
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`, 'presence.db']);
  });

  // Décision du porteur du 2026-12-04 (111e) : déplacement d'une annexe interrompu pendant sa copie.
  const doubled = () => {
    const before = withWal();
    writeFileSync(env.at(`${ASIDE}-wal`), 'copie partielle fictive');
    return before;
  };
  it('annexe en double : celle de la source fait foi, la copie partielle est effacée puis le déplacement rejoué', async () => {
    const before = doubled();
    const calls: string[] = [];
    await expect(
      finishSetAside(nodeLegacyFiles({ intercept: recording(calls) }), env.dir),
    ).resolves.toBe(true);
    expect(calls).toEqual([
      `remove ${ASIDE}-wal`,
      `move presence.db-wal ${ASIDE}-wal`,
      `move presence.db ${ASIDE}`,
    ]);
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('annexe en double : « Commencer sans » aboutit aussi (`done`), SHA-256 identique', async () => {
    const before = doubled();
    await expect(setAsideLegacy(nodeLegacyFiles(), env.dir)).resolves.toBe('done');
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('annexe en double avec presence.db et la copie de secours : source incertaine, échec sans rien effacer (revue, constat 4)', async () => {
    withWal();
    writeFileSync(env.at('presence-secours.db'), 'copie de secours fictive');
    // Copie de secours mise de côté à moitié : son `-wal` est déjà sous le nom mis de côté.
    writeFileSync(env.at(`${ASIDE}-wal`), 'wal de la copie de secours fictif');
    const names = env.list();
    const before = names.map((name) => env.sha(name));
    await expect(finishSetAside(nodeLegacyFiles(), env.dir)).rejects.toThrow();
    expect(env.list()).toEqual(names);
    expect(names.map((name) => env.sha(name))).toEqual(before);
  });

  it('annexes mises de côté sans base ni source : gardées telles quelles', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    writeFileSync(env.at(`${ASIDE}-wal`), 'fictif');
    await expect(finishSetAside(nodeLegacyFiles(), env.dir)).resolves.toBe(false);
    expect(env.list()).toEqual([`${ASIDE}-wal`]);
  });
});

describe('EX-22 base abîmée après la reprise : copie de secours mise de côté (ticket 111b)', () => {
  const noLegacy = () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
  };

  it('presence-secours.db renommée avec ses annexes, SHA-256 identique', async () => {
    const before = withWal('presence-secours.db');
    noLegacy();
    await expect(setAsideSafety(nodeLegacyFiles(), env.dir)).resolves.toBe('done');
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
    expect(env.sha(`${ASIDE}-wal`)).toBe(before.wal);
  });

  it('cible déjà présente : copie de secours laissée en place, cible intacte', async () => {
    const before = withWal('presence-secours.db');
    noLegacy();
    writeFileSync(env.at(ASIDE), 'fictive');
    // 111q : une annexe de la copie absente de la base mise de côté serait une promotion coupée.
    writeFileSync(env.at(`${ASIDE}-wal`), 'annexe fictive');
    const aside = env.sha(ASIDE);
    await expect(setAsideSafety(nodeLegacyFiles(), env.dir)).resolves.toBe('kept');
    expect(env.sha(ASIDE)).toBe(aside);
    expect(env.sha('presence-secours.db')).toBe(before.base);
  });

  it('sans copie de secours : `none`', async () => {
    noLegacy();
    await expect(setAsideSafety(nodeLegacyFiles(), env.dir)).resolves.toBe('none');
    expect(env.list()).toEqual([]);
  });

  it('renommage interrompu : terminé depuis la copie de secours s’il n’y a plus d’ancienne base', async () => {
    const before = withWal('presence-secours.db');
    noLegacy();
    const { reached, stop } = stopper();
    void setAsideSafety(
      nodeLegacyFiles({ intercept: at('move', 'presence-secours.db', stop) }),
      env.dir,
    );
    await reached;
    await expect(finishSetAside(nodeLegacyFiles(), env.dir)).resolves.toBe(true);
    expect(env.list()).toEqual([ASIDE, `${ASIDE}-wal`]);
    expect(env.sha(ASIDE)).toBe(before.base);
  });
});
