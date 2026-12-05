/**
 * @jest-environment node
 */
// Ticket 111q, ABS-05 (garde-fou de Q1, décision du porteur du 2026-12-05) : la copie n'est le
// début de la source que si ses octets sont exactement ceux du début de la source, comparés par
// blocs sur toute sa longueur. Vrais fichiers sur node:fs, avec le lecteur des tests.
import { writeFileSync } from 'node:fs';
import { tempDir } from '@/__fixtures__/backupFiles';
import { nodeReader } from '@/__fixtures__/legacyFiles';
import { startsWith } from './legacySameStart';

let tmp: ReturnType<typeof tempDir>;
beforeEach(() => {
  tmp = tempDir();
});
afterEach(() => tmp.remove());

const compare = async (copy: Uint8Array, source: Uint8Array, block?: number) => {
  writeFileSync(tmp.path('copie'), copy);
  writeFileSync(tmp.path('source'), source);
  return startsWith(nodeReader, tmp.path('copie'), tmp.path('source'), block);
};
const bytes = (length: number) => Uint8Array.from({ length }, (_, i) => (i * 7) % 251);

describe('ABS-05 startsWith : la copie est le début de la source (111q)', () => {
  it.each([1, 3, 64, 1000])('début exact et copie entière, blocs de %i octets', async (block) => {
    const source = bytes(1000);
    await expect(compare(source.subarray(0, 999), source, block)).resolves.toBe(true);
    await expect(compare(source, source, block)).resolves.toBe(true);
    await expect(compare(new Uint8Array(0), source, block)).resolves.toBe(true);
  });

  it.each([0, 500, 998])('un octet différent (position %i) : faux', async (at) => {
    const source = bytes(1000);
    const copy = source.slice(0, 999);
    copy[at] = (copy[at] ?? 0) ^ 0xff;
    await expect(compare(copy, source, 64)).resolves.toBe(false);
  });

  it('copie plus longue que la source : faux', async () => {
    const source = bytes(100);
    await expect(compare(Uint8Array.from([...source, 0]), source)).resolves.toBe(false);
  });

  it('lecture qui lève : l’erreur remonte, les deux fichiers sont refermés', async () => {
    const closed: string[] = [];
    const failing = (path: string) => {
      const reader = nodeReader(path);
      return {
        size: reader.size,
        read: async () => {
          throw new Error('panne fictive');
        },
        close: () => {
          closed.push(path);
          reader.close();
        },
      };
    };
    writeFileSync(tmp.path('copie'), bytes(10));
    writeFileSync(tmp.path('source'), bytes(10));
    await expect(startsWith(failing, tmp.path('copie'), tmp.path('source'))).rejects.toThrow();
    expect(closed.sort()).toEqual([tmp.path('copie'), tmp.path('source')]);
  });
});
