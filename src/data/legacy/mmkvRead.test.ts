// Ticket 108b, EX-44 : lecteur MMKV maison (ABS-07 : aucune dépendance). Fichiers fictifs.
import {
  concatBytes,
  MMKV_PAGE_SIZE,
  mmkvBool,
  mmkvDouble,
  mmkvFile,
  PRESENCE_SETTINGS_FILE,
  seededRandom,
  varint,
} from '@/__fixtures__/mmkvFiles';
import { decodeBool, decodeDouble, MMKV_MAX_BYTES, readMmkv } from '@/data/legacy/mmkvRead';

const CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;
let spies: jest.SpyInstance[] = [];

beforeEach(() => {
  spies = CONSOLE_METHODS.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
});
afterEach(() => {
  // ABS-04 : le lecteur n'écrit jamais rien dans un journal.
  for (const spy of spies) {
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  }
});

/** Fichier dont la taille utile vaut exactement le corps donné. */
const rawFile = (body: Uint8Array): Uint8Array => {
  const file = new Uint8Array(4 + body.length);
  new DataView(file.buffer).setUint32(0, body.length, true);
  file.set(body, 4);
  return file;
};
const HEAD = Uint8Array.of(0xff, 0xff, 0xff, 0x07);
const ascii = (text: string) => new TextEncoder().encode(text);

describe('EX-44 readMmkv : lecture des paires', () => {
  it('EX-44 lit les paires du fichier fictif, varint de tête réservé', () => {
    const map = readMmkv(PRESENCE_SETTINGS_FILE());
    expect(map).not.toBeNull();
    expect(decodeDouble(map?.get('fonctionnement.seuilAssiduite'))).toBe(5);
    expect(decodeDouble(map?.get('donnees.conservationSaisons'))).toBe(2);
    expect(decodeBool(map?.get('fonctionnement.relanceActive'))).toBe(false);
    expect(decodeDouble(map?.get('fonctionnement.delaiRelanceMinutes'))).toBe(45);
    expect(map?.size).toBe(6);
  });

  it('EX-44 lit aussi un varint de tête qui porte la vraie taille', () => {
    const file = mmkvFile([['fonctionnement.relanceActive', mmkvBool(true)]], { head: 'size' });
    expect(decodeBool(readMmkv(file)?.get('fonctionnement.relanceActive'))).toBe(true);
  });

  it('EX-44 taille utile 0 : table vide', () => {
    const map = readMmkv(mmkvFile([]));
    expect(map).not.toBeNull();
    expect(map?.size).toBe(0);
  });

  it('EX-44 clé écrite deux fois : la dernière valeur gagne', () => {
    const file = mmkvFile([
      ['fonctionnement.seuilAssiduite', mmkvDouble(4)],
      ['fonctionnement.seuilAssiduite', mmkvDouble(7)],
    ]);
    expect(decodeDouble(readMmkv(file)?.get('fonctionnement.seuilAssiduite'))).toBe(7);
  });

  it('EX-44 une valeur vide efface la clé', () => {
    const file = mmkvFile([
      ['fonctionnement.relanceActive', mmkvBool(false)],
      ['fonctionnement.relanceActive', new Uint8Array(0)],
    ]);
    expect(readMmkv(file)?.has('fonctionnement.relanceActive')).toBe(false);
  });

  it('EX-44 une clé non ASCII est ignorée, les autres restent', () => {
    const file = mmkvFile([
      [Uint8Array.of(0x63, 0xc3, 0xa9), mmkvBool(true)],
      ['fonctionnement.relanceActive', mmkvBool(true)],
    ]);
    const map = readMmkv(file);
    expect(map?.size).toBe(1);
    expect(decodeBool(map?.get('fonctionnement.relanceActive'))).toBe(true);
  });

  it('EX-44 compare les clés octet par octet, sans normaliser la casse', () => {
    const map = readMmkv(mmkvFile([['Fonctionnement.RelanceActive', mmkvBool(true)]]));
    expect(map?.has('fonctionnement.relanceActive')).toBe(false);
  });
});

describe('EX-44 readMmkv : null à la moindre incohérence, jamais d’exception', () => {
  it('EX-44 une clé vide rend null', () => {
    expect(readMmkv(mmkvFile([['', mmkvBool(true)]]))).toBeNull();
  });

  it.each([0, 1, 3])('EX-44 un fichier de %i octets rend null', (length) => {
    expect(readMmkv(new Uint8Array(length))).toBeNull();
  });

  it('EX-44 une taille utile au-delà du fichier rend null', () => {
    const file = mmkvFile([['a', mmkvBool(true)]], { declaredSize: MMKV_PAGE_SIZE - 3 });
    expect(readMmkv(file)).toBeNull();
  });

  it('EX-44 un fichier tronqué au milieu des paires rend null', () => {
    const full = rawFile(concatBytes(HEAD, varint(1), ascii('a'), varint(8), mmkvDouble(3)));
    for (let cut = 4; cut < full.length; cut += 1) {
      expect(readMmkv(full.slice(0, cut))).toBeNull();
    }
  });

  it('EX-44 une taille utile qui coupe une paire rend null', () => {
    const body = concatBytes(HEAD, varint(1), ascii('a'), varint(8), mmkvDouble(3));
    const file = mmkvFile([['a', mmkvDouble(3)]], { declaredSize: body.length - 2 });
    expect(readMmkv(file)).toBeNull();
  });

  it('EX-44 une longueur qui dépasse la taille utile rend null', () => {
    const body = concatBytes(HEAD, varint(1), ascii('a'), varint(200), mmkvDouble(3));
    expect(readMmkv(rawFile(body))).toBeNull();
  });

  it('EX-44 un varint de plus de 5 octets rend null', () => {
    const tooLong = Uint8Array.of(0x81, 0x80, 0x80, 0x80, 0x80, 0x00);
    expect(readMmkv(rawFile(concatBytes(HEAD, tooLong, ascii('a'))))).toBeNull();
    expect(readMmkv(rawFile(concatBytes(tooLong, varint(1), ascii('a'), varint(0))))).toBeNull();
  });

  it('EX-44 un fichier de plus de 1 Mio rend null', () => {
    const file = new Uint8Array(MMKV_MAX_BYTES + 1);
    expect(MMKV_MAX_BYTES).toBe(1024 * 1024);
    expect(readMmkv(file)).toBeNull();
  });

  it('EX-44 octets aléatoires (graine fixe) : jamais d’exception', () => {
    const random = seededRandom(108);
    for (let run = 0; run < 2000; run += 1) {
      const length = Math.floor(random() * 96);
      const bytes = Uint8Array.from({ length }, () => Math.floor(random() * 256));
      if (length >= 4 && random() < 0.7) {
        new DataView(bytes.buffer).setUint32(0, Math.floor(random() * (length - 3)), true);
      }
      expect(() => readMmkv(bytes)).not.toThrow();
    }
  });
});

describe('EX-44 décodage des valeurs', () => {
  it('EX-44 decodeDouble : 8 octets exactement, sinon null', () => {
    expect(decodeDouble(mmkvDouble(30))).toBe(30);
    expect(decodeDouble(mmkvDouble(2.5))).toBe(2.5);
    expect(decodeDouble(new Uint8Array(7))).toBeNull();
    expect(decodeDouble(new Uint8Array(9))).toBeNull();
    expect(decodeDouble(undefined)).toBeNull();
  });

  it('EX-44 decodeBool : 1 octet, 0 ou 1, sinon null', () => {
    expect(decodeBool(Uint8Array.of(1))).toBe(true);
    expect(decodeBool(Uint8Array.of(0))).toBe(false);
    expect(decodeBool(Uint8Array.of(2))).toBeNull();
    expect(decodeBool(Uint8Array.of(1, 0))).toBeNull();
    expect(decodeBool(undefined)).toBeNull();
  });
});
