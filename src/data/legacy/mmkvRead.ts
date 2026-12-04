// Lecteur MMKV maison (ticket 108b, EX-44, ADR-010) : ABS-07, aucune dépendance. Fonction pure,
// sans journal (ABS-04) : le fichier vient de l'ancienne version et n'est pas digne de confiance.
// Format (projet MMKV) : taille utile sur 4 octets little-endian, puis un varint de tête, puis des
// paires « varint de longueur + octets » pour la clé et pour la valeur. Le fichier s'écrit en ajout :
// la dernière valeur d'une clé l'emporte, une valeur vide efface la clé. Le CRC (fichier `.crc`)
// n'est pas vérifié : seule la taille de l'en-tête compte (décision du ticket 108b, vérifiée au 113).

/** Plafond : le fichier de l'ancienne version fait quelques kilo-octets. */
export const MMKV_MAX_BYTES = 1024 * 1024;

const HEADER_BYTES = 4;
const VARINT_MAX_BYTES = 5;
const ASCII_FIRST = 0x20;
const ASCII_LAST = 0x7e;

/** Lit un varint de 5 octets au plus ; null s'il est trop long ou dépasse `end`. */
const readVarint = (
  bytes: Uint8Array,
  start: number,
  end: number,
): { value: number; next: number } | null => {
  let value = 0;
  let factor = 1;
  for (let i = 0; i < VARINT_MAX_BYTES; i += 1) {
    const pos = start + i;
    if (pos >= end) return null;
    const byte = bytes[pos] as number;
    value += (byte & 0x7f) * factor;
    if (byte < 0x80) return { value, next: pos + 1 };
    factor *= 0x80;
  }
  return null;
};

/** Clé en ASCII imprimable, octet par octet ; null si un octet en sort. */
const asciiKey = (bytes: Uint8Array): string | null => {
  let key = '';
  for (const byte of bytes) {
    if (byte < ASCII_FIRST || byte > ASCII_LAST) return null;
    key += String.fromCharCode(byte);
  }
  return key;
};

/** Lit un bloc « varint de longueur + octets » ; null s'il dépasse `end`. */
const readChunk = (
  bytes: Uint8Array,
  start: number,
  end: number,
): { chunk: Uint8Array; next: number } | null => {
  const length = readVarint(bytes, start, end);
  if (length === null || length.value > end - length.next) return null;
  const next = length.next + length.value;
  return { chunk: bytes.subarray(length.next, next), next };
};

/**
 * Paires clé et valeur d'un fichier MMKV, limitées aux clés demandées (`keys`) : une autre clé,
 * comme le dernier dossier qui peut porter un nom, ne sort jamais du lecteur. Toutes les paires
 * restent contrôlées ; null à la moindre incohérence, jamais d'exception.
 */
export const readMmkv = (
  bytes: Uint8Array,
  keys: ReadonlySet<string>,
): Map<string, Uint8Array> | null => {
  if (bytes.length < HEADER_BYTES || bytes.length > MMKV_MAX_BYTES) return null;
  const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true);
  if (size > bytes.length - HEADER_BYTES) return null;
  const end = HEADER_BYTES + size;
  const map = new Map<string, Uint8Array>();
  if (size === 0) return map;

  const head = readVarint(bytes, HEADER_BYTES, end);
  if (head === null) return null;
  let pos = head.next;
  while (pos < end) {
    const key = readChunk(bytes, pos, end);
    if (key === null || key.chunk.length === 0) return null;
    const value = readChunk(bytes, key.next, end);
    if (value === null) return null;
    pos = value.next;
    const name = asciiKey(key.chunk);
    if (name === null || !keys.has(name)) continue;
    if (value.chunk.length === 0) map.delete(name);
    else map.set(name, value.chunk.slice());
  }
  return map;
};

/** Nombre : double sur 8 octets little-endian exactement, sinon null. */
export const decodeDouble = (value: Uint8Array | undefined): number | null =>
  value?.length === 8
    ? new DataView(value.buffer, value.byteOffset, value.byteLength).getFloat64(0, true)
    : null;

/**
 * Booléen : un octet, 0 ou 1, sinon null. Plus strict que MMKV, qui lit « octet ≠ 0 » : un autre
 * octet vient d'un fichier abîmé (décision du ticket 108b).
 */
export const decodeBool = (value: Uint8Array | undefined): boolean | null =>
  value?.length === 1 && (value[0] === 0 || value[0] === 1) ? value[0] === 1 : null;
