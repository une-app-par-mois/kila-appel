// Fichiers MMKV fictifs (ticket 108b), au format documenté par le projet MMKV : taille utile sur
// 4 octets little-endian, varint de tête, puis paires « varint de longueur + octets » pour la clé
// et pour la valeur, et des zéros jusqu'à 4096 octets. Réutilisés au ticket 113. Aucune donnée
// réelle : seulement des réglages fictifs. Le varint de tête est sauté par le lecteur.

export const MMKV_PAGE_SIZE = 4096;

/** Varint non signé (protobuf) d'un entier de 0 à 2^32 − 1. */
export const varint = (value: number): Uint8Array => {
  const out: number[] = [];
  let rest = value;
  while (rest >= 0x80) {
    out.push((rest % 0x80) | 0x80);
    rest = Math.floor(rest / 0x80);
  }
  out.push(rest);
  return Uint8Array.from(out);
};

export const concatBytes = (...parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

/** Valeur d'un nombre : double sur 8 octets little-endian. */
export const mmkvDouble = (value: number): Uint8Array => {
  const out = new Uint8Array(8);
  new DataView(out.buffer).setFloat64(0, value, true);
  return out;
};

/** Valeur d'un booléen : un octet, 0 ou 1. */
export const mmkvBool = (value: boolean): Uint8Array => Uint8Array.of(value ? 1 : 0);

/** Valeur d'un texte : varint de longueur puis octets UTF-8 (jamais reprise, ticket 108b). */
export const mmkvString = (value: string): Uint8Array => {
  const bytes = new TextEncoder().encode(value);
  return concatBytes(varint(bytes.length), bytes);
};

export type MmkvEntry = readonly [key: string | Uint8Array, value: Uint8Array];

export type MmkvOptions = {
  /**
   * Varint de tête : MMKV y écrit une valeur aléatoire sur 4 octets, dont
   * `FF FF FF 07` (défaut ici) n'est qu'un exemple ; ou la vraie taille des paires.
   */
  head?: 'placeholder' | 'size';
  /** Taille utile écrite dans l'en-tête, pour fabriquer un fichier incohérent. */
  declaredSize?: number;
};

const keyBytes = (key: string | Uint8Array): Uint8Array =>
  typeof key === 'string' ? new TextEncoder().encode(key) : key;

/** Paires encodées, sans en-tête ni varint de tête. */
export const mmkvPairs = (entries: readonly MmkvEntry[]): Uint8Array =>
  concatBytes(
    ...entries.flatMap(([key, value]) => {
      const k = keyBytes(key);
      return [varint(k.length), k, varint(value.length), value];
    }),
  );

/** Fichier MMKV complet ; les paires sont écrites dans l'ordre, comme un fichier tenu en ajout. */
export const mmkvFile = (entries: readonly MmkvEntry[], options: MmkvOptions = {}): Uint8Array => {
  const pairs = mmkvPairs(entries);
  const head =
    options.head === 'size' ? varint(pairs.length) : Uint8Array.of(0xff, 0xff, 0xff, 0x07);
  const body = entries.length === 0 ? new Uint8Array(0) : concatBytes(head, pairs);
  const size = options.declaredSize ?? body.length;
  const file = new Uint8Array(Math.max(MMKV_PAGE_SIZE, 4 + body.length));
  new DataView(file.buffer).setUint32(0, size, true);
  file.set(body, 4);
  return file;
};

/** Les 4 réglages repris, avec des valeurs fictives différentes des défauts. */
export const PRESENCE_SETTINGS_FILE = (): Uint8Array =>
  mmkvFile([
    ['fonctionnement.seuilAssiduite', mmkvDouble(5)],
    ['donnees.conservationSaisons', mmkvDouble(2)],
    ['fonctionnement.relanceActive', mmkvBool(false)],
    ['fonctionnement.delaiRelanceMinutes', mmkvDouble(45)],
    ['sauvegarde.inviteVue', mmkvBool(true)],
    ['fichiers.dossier', mmkvString('stockage/dossier-fictif/Martin-Zoe')],
  ]);

/** Générateur pseudo-aléatoire à graine fixe (mulberry32), pour des essais reproductibles. */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
