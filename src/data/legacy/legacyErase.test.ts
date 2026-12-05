/**
 * @jest-environment node
 */
// Ticket 111e, EX-23, ABS-05, SEC-11 (zone sensible) : Tout effacer efface aussi les fichiers de
// l'ancienne version, dans l'ordre décidé par le porteur le 2026-12-04 (annexes avant chaque base,
// base en dernier, arrêt au premier échec) ; `kila.db` et les leurres restent intacts (SHA-256).
// node:fs, fichiers fictifs (SEC-13).
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { at, type FileOp, fail, legacyDir, nodeLegacyFiles } from '@/__fixtures__/legacyFiles';
import { sha256 } from '@/__fixtures__/presenceDb';
import { eraseLegacy, eraseSafetyCopy, LegacyEraseFailure } from './legacyErase';

let env: ReturnType<typeof legacyDir>;
let mmkv: string;
beforeEach(() => {
  env = legacyDir();
  mmkv = dirname(env.settingsPath);
});
afterEach(() => env.remove());

const ANNEXES = ['-journal', '-wal', '-shm'];
const withAnnexes = (name: string) => [...ANNEXES.map((suffix) => name + suffix), name];
const SAFETY_TMP = [...ANNEXES, ''].map((suffix) => `presence-secours.db${suffix}.tmp`);
/** Ordre attendu des effacements, étape par étape (décision du porteur du 2026-12-04). */
const ORDER = [
  ...withAnnexes('kila-import.db'),
  ...withAnnexes('presence-lecture.db'),
  ...SAFETY_TMP,
  'reprise-a-terminer.tmp',
  'reprise-a-terminer',
  ...withAnnexes('presence.db'),
  ...withAnnexes('presence-illisible.db'),
  ...withAnnexes('presence-secours.db'),
  'jvp.preferences.crc',
  'jvp.preferences',
  // 111r : la marque « promotion en cours », en dernier.
  'promotion-en-cours',
];
const DECOYS = ['kila.db', 'kila.db-journal', 'kila.db-wal', 'autre.db', 'presence.db.bak'];
const MMKV_DECOYS = ['autre.crc', 'jvp.preferences.bak'];

/** Dossier complet : tous les fichiers hérités, `kila.db` et ses annexes, des leurres. */
const fullDir = () => {
  for (const name of ORDER.filter((n) => !n.startsWith('jvp.'))) {
    if (!existsSync(env.at(name))) writeFileSync(env.at(name), `${name} fictif`);
  }
  writeFileSync(`${env.settingsPath}.crc`, 'crc fictif');
  for (const name of DECOYS) writeFileSync(env.at(name), `leurre ${name}`);
  for (const name of MMKV_DECOYS) writeFileSync(join(mmkv, name), `leurre ${name}`);
  const keep = [...DECOYS.map(env.at), ...MMKV_DECOYS.map((name) => join(mmkv, name))];
  return new Map(keep.map((path) => [path, sha256(path)]));
};
const expectIntact = (kept: Map<string, string>) => {
  for (const [path, digest] of kept) expect(sha256(path)).toBe(digest);
};
const removals = (calls: string[]) => ({
  intercept: (op: FileOp, name: string) => {
    if (op === 'remove') calls.push(name);
    return undefined;
  },
});

describe('EX-23 Tout effacer : fichiers de l’ancienne version (ticket 111e)', () => {
  it('dossier complet : plus aucun fichier hérité, kila.db et leurres intacts (SHA-256)', async () => {
    const kept = fullDir();
    await expect(eraseLegacy(nodeLegacyFiles(), env.dir, env.settingsPath)).resolves.toEqual({
      erased: true,
    });
    expect(env.list()).toEqual([...DECOYS].sort());
    expect(readdirSync(mmkv).sort()).toEqual([...MMKV_DECOYS].sort());
    expectIntact(kept);
  });

  it('ordre : travail, témoin, anciennes bases, copie de secours, réglages, marque ; annexes d’abord', async () => {
    fullDir();
    const calls: string[] = [];
    await eraseLegacy(nodeLegacyFiles(removals(calls)), env.dir, env.settingsPath);
    expect(calls).toEqual(ORDER);
  });

  it('sans fichier hérité : rien d’autre n’est touché, aucune erreur, `erased` faux', async () => {
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    rmSync(env.settingsPath, { recursive: true, force: true });
    writeFileSync(env.at('kila.db'), 'kila fictive');
    const kila = env.sha('kila.db');
    await expect(eraseLegacy(nodeLegacyFiles(), env.dir, env.settingsPath)).resolves.toEqual({
      erased: false,
    });
    expect(env.list()).toEqual(['kila.db']);
    expect(env.sha('kila.db')).toBe(kila);
  });

  /**
   * Étape de chaque fichier (stepId du journal) : 1 travail, 2 témoin, 3 bases, 4 copie,
   * 5 réglages, 6 marque « promotion en cours » (111r).
   */
  const stepOf = (index: number) => {
    const ends = [13, 14, 22, 26, 28, 29];
    return ends.findIndex((end) => index < end) + 1;
  };
  it.each(ORDER.map((name, index) => [name, index] as const))(
    'effacement de %s en échec : arrêt, rien d’effacé après lui, étape et `erased` rendus',
    async (name, index) => {
      const kept = fullDir();
      const calls: string[] = [];
      const record = removals(calls).intercept;
      const files = nodeLegacyFiles({
        intercept: (op, n, to) => record(op, n) ?? at('remove', name, fail)(op, n, to),
      });
      const error = await eraseLegacy(files, env.dir, env.settingsPath).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(LegacyEraseFailure);
      expect(error).toMatchObject({ step: stepOf(index), erased: index > 0 });
      expect(String(error)).not.toMatch(/\//);
      expect(calls).toEqual(ORDER.slice(0, index + 1));
      for (const later of ORDER.slice(index)) {
        const path = later.startsWith('jvp.') ? join(mmkv, later) : env.at(later);
        expect(existsSync(path)).toBe(true);
      }
      expectIntact(kept);
    },
  );
});

describe('EX-23 défense : témoin encore présent après son effacement (revue, constat 3)', () => {
  it('rejet à l’étape du témoin, jvp.preferences gardé, kila.db intacte', async () => {
    writeFileSync(env.at('reprise-a-terminer'), 'témoin fictif');
    writeFileSync(env.at('kila.db'), 'kila fictive');
    const kila = env.sha('kila.db');
    const real = nodeLegacyFiles();
    const files = {
      exists: async (path: string) =>
        path.endsWith('/reprise-a-terminer') ? true : real.exists(path),
      remove: real.remove,
    };
    const error = await eraseLegacy(files, env.dir, env.settingsPath).catch((e: unknown) => e);
    expect(error).toMatchObject({ step: 2, erased: true });
    expect(existsSync(env.settingsPath)).toBe(true);
    expect(env.sha('kila.db')).toBe(kila);
  });
});

describe('ADR-010 point 8 : effaceur de la copie de secours et de jvp.preferences (ticket 111e)', () => {
  const safety = () => {
    for (const name of withAnnexes('presence-secours.db')) writeFileSync(env.at(name), 'fictif');
    writeFileSync(`${env.settingsPath}.crc`, 'crc fictif');
  };
  const settings = () => readdirSync(mmkv).sort();

  it('mode « tout » : copie, annexes et réglages effacés, même avec une ancienne base', async () => {
    safety();
    writeFileSync(env.at('presence-illisible.db'), 'fictive');
    const calls: string[] = [];
    const files = nodeLegacyFiles(removals(calls));
    await expect(
      eraseSafetyCopy(files, env.dir, env.settingsPath, { keepSettings: 'never' }),
    ).resolves.toBe('erased');
    // Sans la marque « promotion en cours » (111r), que seul Tout effacer efface.
    expect(calls).toEqual(ORDER.slice(-7, -1));
    expect(env.list()).toEqual(['presence-illisible.db', 'presence.db']);
    expect(settings()).toEqual([]);
  });

  it('témoin présent : rien n’est effacé (`skipped`)', async () => {
    safety();
    writeFileSync(env.at('reprise-a-terminer'), 'témoin fictif');
    const calls: string[] = [];
    const rule = { keepSettings: 'whileLegacyBase' } as const;
    const files = nodeLegacyFiles(removals(calls));
    await expect(eraseSafetyCopy(files, env.dir, env.settingsPath, rule)).resolves.toBe('skipped');
    expect(calls).toEqual([]);
  });

  it.each(['presence.db', 'presence-illisible.db'])(
    'ancienne base non reprise (%s) : jvp.preferences gardé, copie de secours effacée',
    async (name) => {
      safety();
      rmSync(env.at('presence.db'), { recursive: true, force: true });
      writeFileSync(env.at(name), 'fictive');
      const before = sha256(env.settingsPath);
      const rule = { keepSettings: 'whileLegacyBase' } as const;
      await eraseSafetyCopy(nodeLegacyFiles(), env.dir, env.settingsPath, rule);
      expect(env.list()).toEqual([name]);
      expect(settings()).toEqual(['jvp.preferences', 'jvp.preferences.crc']);
      expect(sha256(env.settingsPath)).toBe(before);
    },
  );

  it('sans ancienne base : jvp.preferences effacé avec la copie de secours', async () => {
    safety();
    rmSync(env.at('presence.db'), { recursive: true, force: true });
    const rule = { keepSettings: 'whileLegacyBase' } as const;
    await eraseSafetyCopy(nodeLegacyFiles(), env.dir, env.settingsPath, rule);
    expect(env.list()).toEqual([]);
    expect(settings()).toEqual([]);
  });
});
