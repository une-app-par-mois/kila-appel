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

/** Clés demandées dans ces tests : celles du fichier fictif et quelques clés d'essai. */
const TEST_KEYS: ReadonlySet<string> = new Set([
  'fonctionnement.seuilAssiduite',
  'donnees.conservationSaisons',
  'fonctionnement.relanceActive',
  'fonctionnement.delaiRelanceMinutes',
  'sauvegarde.inviteVue',
  'fichiers.dossier',
  'Fonctionnement.RelanceActive',
  'a',
  'b',
]);
const readAll = (bytes: Uint8Array) => readMmkv(bytes, TEST_KEYS);

describe('EX-44 readMmkv : lecture des paires', () => {
  it('EX-44 lit les paires du fichier fictif, varint de tête réservé', () => {
    const map = readAll(PRESENCE_SETTINGS_FILE());
    expect(map).not.toBeNull();
    expect(decodeDouble(map?.get('fonctionnement.seuilAssiduite'))).toBe(5);
    expect(decodeDouble(map?.get('donnees.conservationSaisons'))).toBe(2);
    expect(decodeBool(map?.get('fonctionnement.relanceActive'))).toBe(false);
    expect(decodeDouble(map?.get('fonctionnement.delaiRelanceMinutes'))).toBe(45);
    expect(map?.size).toBe(6);
  });

  it('EX-44 lit aussi un varint de tête qui porte la vraie taille', () => {
    const file = mmkvFile([['fonctionnement.relanceActive', mmkvBool(true)]], { head: 'size' });
    expect(decodeBool(readAll(file)?.get('fonctionnement.relanceActive'))).toBe(true);
  });

  it('EX-44 taille utile 0 : table vide', () => {
    const map = readAll(mmkvFile([]));
    expect(map).not.toBeNull();
    expect(map?.size).toBe(0);
  });

  it('EX-44 clé écrite deux fois : la dernière valeur gagne', () => {
    const file = mmkvFile([
      ['fonctionnement.seuilAssiduite', mmkvDouble(4)],
      ['fonctionnement.seuilAssiduite', mmkvDouble(7)],
    ]);
    expect(decodeDouble(readAll(file)?.get('fonctionnement.seuilAssiduite'))).toBe(7);
  });

  it('EX-44 une valeur vide efface la clé', () => {
    const file = mmkvFile([
      ['fonctionnement.relanceActive', mmkvBool(false)],
      ['fonctionnement.relanceActive', new Uint8Array(0)],
    ]);
    expect(readAll(file)?.has('fonctionnement.relanceActive')).toBe(false);
  });

  it('EX-44 une clé non ASCII est ignorée, les autres restent', () => {
    const file = mmkvFile([
      [Uint8Array.of(0x63, 0xc3, 0xa9), mmkvBool(true)],
      ['fonctionnement.relanceActive', mmkvBool(true)],
    ]);
    const map = readAll(file);
    expect(map?.size).toBe(1);
    expect(decodeBool(map?.get('fonctionnement.relanceActive'))).toBe(true);
  });

  it.each([128, 200, 16384])(
    'EX-44 valeur de %i octets (varint de longueur sur plusieurs octets), réglage suivant relu',
    (length) => {
      const file = mmkvFile([
        ['b', new Uint8Array(length).fill(0x41)],
        ['fonctionnement.seuilAssiduite', mmkvDouble(6)],
      ]);
      const map = readAll(file);
      expect(map?.get('b')?.length).toBe(length);
      expect(decodeDouble(map?.get('fonctionnement.seuilAssiduite'))).toBe(6);
    },
  );

  it.each([128, 200, 16384])(
    'EX-44 clé de %i octets (varint sur plusieurs octets) non demandée, réglage suivant relu',
    (length) => {
      const file = mmkvFile([
        [new Uint8Array(length).fill(0x7a), mmkvBool(true)],
        ['fonctionnement.relanceActive', mmkvBool(false)],
      ]);
      const map = readAll(file);
      expect(map?.size).toBe(1);
      expect(decodeBool(map?.get('fonctionnement.relanceActive'))).toBe(false);
    },
  );

  it.each([0x0a, 0x00, 0x1f, 0x7f])(
    'EX-44 une clé avec le caractère de contrôle %i est ignorée, les autres restent',
    (control) => {
      const file = mmkvFile([
        [Uint8Array.of(0x61, control), mmkvBool(true)],
        [Uint8Array.of(control), mmkvBool(true)],
        ['fonctionnement.relanceActive', mmkvBool(true)],
      ]);
      const keys = new Set([
        ...TEST_KEYS,
        String.fromCharCode(0x61, control),
        String.fromCharCode(control),
      ]);
      const map = readMmkv(file, keys);
      expect([...(map?.keys() ?? [])]).toEqual(['fonctionnement.relanceActive']);
    },
  );

  it('EX-44 ne garde que les clés demandées : le dernier dossier ne sort pas du lecteur', () => {
    const map = readMmkv(PRESENCE_SETTINGS_FILE(), new Set(['fonctionnement.relanceActive']));
    expect([...(map?.keys() ?? [])]).toEqual(['fonctionnement.relanceActive']);
  });

  it('EX-44 une clé non demandée reste contrôlée : clé vide ou paire tronquée rendent null', () => {
    const none = new Set<string>();
    expect(readMmkv(mmkvFile([['', mmkvBool(true)]]), none)).toBeNull();
    const body = concatBytes(HEAD, varint(1), ascii('z'), varint(200), mmkvDouble(3));
    expect(readMmkv(rawFile(body), none)).toBeNull();
  });

  it('EX-44 compare les clés octet par octet, sans normaliser la casse', () => {
    const map = readAll(mmkvFile([['Fonctionnement.RelanceActive', mmkvBool(true)]]));
    expect(map?.has('fonctionnement.relanceActive')).toBe(false);
  });
});

describe('EX-44 readMmkv : null à la moindre incohérence, jamais d’exception', () => {
  it('EX-44 une clé vide rend null', () => {
    expect(readAll(mmkvFile([['', mmkvBool(true)]]))).toBeNull();
  });

  it.each([0, 1, 3])('EX-44 un fichier de %i octets rend null', (length) => {
    expect(readAll(new Uint8Array(length))).toBeNull();
  });

  it('EX-44 une taille utile au-delà du fichier rend null', () => {
    const file = mmkvFile([['a', mmkvBool(true)]], { declaredSize: MMKV_PAGE_SIZE - 3 });
    expect(readAll(file)).toBeNull();
  });

  it('EX-44 un fichier tronqué au milieu des paires rend null', () => {
    const full = rawFile(concatBytes(HEAD, varint(1), ascii('a'), varint(8), mmkvDouble(3)));
    for (let cut = 4; cut < full.length; cut += 1) {
      expect(readAll(full.slice(0, cut))).toBeNull();
    }
  });

  it('EX-44 une taille utile qui coupe une paire rend null', () => {
    const body = concatBytes(HEAD, varint(1), ascii('a'), varint(8), mmkvDouble(3));
    const file = mmkvFile([['a', mmkvDouble(3)]], { declaredSize: body.length - 2 });
    expect(readAll(file)).toBeNull();
  });

  it('EX-44 une longueur qui dépasse la taille utile rend null', () => {
    const body = concatBytes(HEAD, varint(1), ascii('a'), varint(200), mmkvDouble(3));
    expect(readAll(rawFile(body))).toBeNull();
  });

  it('EX-44 un varint de tête qui dépasse la taille utile rend null', () => {
    const file = new Uint8Array(64);
    new DataView(file.buffer).setUint32(0, 3, true);
    file.set(HEAD, 4);
    expect(readAll(file)).toBeNull();
  });

  it('EX-44 un varint de plus de 5 octets rend null', () => {
    const tooLong = Uint8Array.of(0x81, 0x80, 0x80, 0x80, 0x80, 0x00);
    expect(readAll(rawFile(concatBytes(HEAD, tooLong, ascii('a'))))).toBeNull();
    expect(readAll(rawFile(concatBytes(tooLong, varint(1), ascii('a'), varint(0))))).toBeNull();
  });

  it('EX-44 un fichier de plus de 1 Mio rend null', () => {
    const file = new Uint8Array(MMKV_MAX_BYTES + 1);
    expect(MMKV_MAX_BYTES).toBe(1024 * 1024);
    expect(readAll(file)).toBeNull();
  });

  it('EX-44 octets aléatoires (graine fixe) : jamais d’exception', () => {
    const random = seededRandom(108);
    for (let run = 0; run < 2000; run += 1) {
      const length = Math.floor(random() * 96);
      const bytes = Uint8Array.from({ length }, () => Math.floor(random() * 256));
      if (length >= 4 && random() < 0.7) {
        new DataView(bytes.buffer).setUint32(0, Math.floor(random() * (length - 3)), true);
      }
      expect(() => readAll(bytes)).not.toThrow();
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
