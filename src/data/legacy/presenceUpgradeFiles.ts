// Fichiers de la reprise des données de l'ancienne version (ticket 110a, ADR-010 point 4) : noms,
// interface de l'adaptateur (node:fs dans les tests, expo-file-system au 110b), copies avec leurs
// fichiers annexes, place libre, cause d'un échec. Aucun nom de fichier ni message ne va au
// journal (ABS-04) : seulement des codes.
import type { Corrections } from './presenceClean';
import { type ConvertCounts, sqliteCode } from './presenceConvert';
import { KILA_COLUMNS } from './presenceMap';

/** Opérations sur les fichiers, par chemin absolu. */
export interface LegacyFiles {
  exists(path: string): Promise<boolean>;
  size(path: string): Promise<number>;
  read(path: string): Promise<Uint8Array>;
  /** Crée ou remplace un petit fichier texte (le témoin). */
  write(path: string, text: string): Promise<void>;
  copy(from: string, to: string): Promise<void>;
  /** Déplacement **sans écrasement** : lève si `to` existe. Pas forcément atomique (Android 7). */
  move(from: string, to: string): Promise<void>;
  /** Empreinte du contenu (SHA-256 en hexadécimal dans les tests ; expo : `File.digest`). */
  digest(path: string): Promise<string>;
  /** Efface ; un fichier absent n'est pas une erreur. */
  remove(path: string): Promise<void>;
  /** Octets de `copy` identiques au début de `source`, lus par blocs (`startsWith`, 111q). */
  sameStart(copy: string, source: string): Promise<boolean>;
  /** Place libre, en octets, sur le volume du dossier des bases. */
  freeSpace(): Promise<number>;
}

/** Nom de l'ancienne base au démarrage, et celui de la base mise de côté (111b). */
export const LEGACY_SOURCES = ['presence.db', 'presence-illisible.db'] as const;
export type LegacySource = (typeof LEGACY_SOURCES)[number];

export const SAFETY = 'presence-secours.db';
export const WORK = 'presence-lecture.db';
export const IMPORT = 'kila-import.db';
export const APP = 'kila.db';
/** Témoin (décision du porteur du 2026-12-04) : sans lui, l'ancienne base n'est jamais effacée. */
export const MARKER = 'reprise-a-terminer';
/**
 * Marque « promotion en cours » (111r, décision du porteur du 2026-12-05) : posée avant le premier
 * renommage de la promotion, retirée quand elle est finie. Contient seulement le nom de la source
 * (`LEGACY_SOURCES`), aucune donnée personnelle.
 */
export const PROMOTION_MARK = 'promotion-en-cours';
const TMP = '.tmp';

/** Fichiers annexes de SQLite, que l'on copie et efface avec leur base. */
export const ANNEXES = ['-journal', '-wal', '-shm'] as const;

/** Marge ajoutée à 3 × la taille de l'ancienne base (journaux de SQLite, fichier MMKV). */
export const SPACE_MARGIN = 10 * 1024 * 1024;

/** Causes rendues à l'appelant (états du 110b) : place manquante, trop gros, tout le reste. */
export type UpgradeCause = 'space' | 'too_large' | 'invalid';

/** Échec étiqueté : seule la cause en sort (ABS-04). */
export class UpgradeFailure extends Error {
  constructor(readonly reason: UpgradeCause) {
    super(`Reprise impossible : ${reason}`);
  }
}

export const failWith = (cause: UpgradeCause): never => {
  throw new UpgradeFailure(cause);
};

/** Disque plein : SQLITE_FULL (13, sous ses deux formes) ou ENOSPC d'une copie. */
const isSpaceError = (error: unknown): boolean =>
  sqliteCode(error) === 13 ||
  (typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'ENOSPC');

export const causeOf = (error: unknown): UpgradeCause => {
  if (error instanceof UpgradeFailure) return error.reason;
  return isSpaceError(error) ? 'space' : 'invalid';
};

/** Résumé de la reprise, sans aucun nom (ABS-04) : comptes, corrections, réglages. */
export type UpgradeSummary = {
  counts: ConvertCounts;
  corrections: Corrections;
  settings: { corrections: number; unreadable: boolean };
};

/**
 * Contenu du témoin (décisions du porteur du 2026-12-04) : l'ancienne base à effacer, la taille et
 * l'empreinte de `kila-import.db` (l'ancienne base n'est effacée que si `kila.db` est cet import),
 * et le résumé rendu au nouvel essai.
 */
export type Marker = {
  source: LegacySource;
  size: number;
  digest: string;
  summary: UpgradeSummary;
};

const isCount = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
const countsOf = (value: unknown, keys: readonly string[]) =>
  isRecord(value) && keys.every((key) => isCount(value[key]));

const COUNT_KEYS = Object.keys(KILA_COLUMNS);
const CORRECTION_KEYS = ['date', 'fin', 'invisible'];
/** Copie des seules clés attendues : une clé inconnue du témoin n'en sort jamais (revue, C). */
const pick = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.fromEntries(keys.map((key) => [key, value[key]]));

/** Résumé reconstruit clé par clé ; null si une valeur manque ou est mal typée. */
const readSummary = (value: unknown): UpgradeSummary | null => {
  if (!isRecord(value) || !isRecord(value.counts) || !isRecord(value.corrections)) return null;
  const { settings } = value;
  if (!countsOf(value.counts, COUNT_KEYS) || !countsOf(value.corrections, CORRECTION_KEYS)) {
    return null;
  }
  if (!isRecord(settings) || !isCount(settings.corrections)) return null;
  if (typeof settings.unreadable !== 'boolean') return null;
  return {
    counts: pick(value.counts, COUNT_KEYS) as ConvertCounts,
    corrections: pick(value.corrections, CORRECTION_KEYS) as Corrections,
    settings: { corrections: settings.corrections as number, unreadable: settings.unreadable },
  };
};

/** Empreinte SHA-256 en hexadécimal minuscule (node:crypto ; `File.digest` d'expo, Android et iOS). */
const DIGEST = /^[0-9a-f]{64}$/;

/** Témoin lu et contrôlé champ par champ ; null s'il est tronqué ou inconnu. */
export const parseMarker = (bytes: Uint8Array): Marker | null => {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;
  const source = LEGACY_SOURCES.find((name) => name === value.source);
  const { size, digest, summary } = value;
  if (source === undefined || !isCount(size) || typeof digest !== 'string') return null;
  const read = readSummary(summary);
  if (!DIGEST.test(digest) || read === null) return null;
  return { source, size: size as number, digest, summary: read };
};

/** Fichiers d'un dossier, par nom. */
export const inDir = (files: LegacyFiles, dir: string) => {
  const at = (name: string) => `${dir}/${name}`;
  return {
    at,
    exists: (name: string) => files.exists(at(name)),
    /** Fichiers annexes présents de `name`. */
    annexes: async (name: string) => {
      const found: string[] = [];
      for (const suffix of ANNEXES) if (await files.exists(at(name + suffix))) found.push(suffix);
      return found;
    },
    /** Efface les annexes, puis la base. */
    removeAll: async (name: string) => {
      for (const suffix of ANNEXES) await files.remove(at(name + suffix));
      await files.remove(at(name));
    },
  };
};
export type Folder = ReturnType<typeof inDir>;

/** Taille de la base `name` et de ses annexes présentes. */
export const totalSize = async (files: LegacyFiles, folder: Folder, name: string) => {
  let total = await files.size(folder.at(name));
  for (const suffix of await folder.annexes(name))
    total += await files.size(folder.at(name + suffix));
  return total;
};

/**
 * Copie de secours conforme à la source encore présente (jamais ouverte, elle fait foi) : mêmes
 * fichiers annexes, mêmes tailles.
 */
export const safetyMatches = async (files: LegacyFiles, folder: Folder, source: string) => {
  for (const suffix of ['', ...ANNEXES]) {
    const there = await folder.exists(source + suffix);
    if (there !== (await folder.exists(SAFETY + suffix))) return false;
    if (!there) continue;
    const size = await files.size(folder.at(source + suffix));
    if (size !== (await files.size(folder.at(SAFETY + suffix)))) return false;
  }
  return true;
};

/**
 * Copie de secours, jamais écrasée sauf si elle ne correspond pas à la source (décision du porteur
 * du 2026-12-04) : chaque fichier est copié en `.tmp`, puis les annexes sont renommées, et la base
 * en dernier.
 */
export const safetyCopy = async (
  files: LegacyFiles,
  folder: Folder,
  source: string,
  ok: boolean,
) => {
  if (ok) return;
  await folder.removeAll(SAFETY);
  const suffixes = [...(await folder.annexes(source)), ''];
  for (const suffix of suffixes) {
    await files.copy(folder.at(source + suffix), folder.at(SAFETY + suffix + TMP));
  }
  for (const suffix of suffixes) {
    await files.move(folder.at(SAFETY + suffix + TMP), folder.at(SAFETY + suffix));
  }
};

/** Témoin écrit en `.tmp` puis renommé : jamais à moitié écrit sous son nom (si possible). */
export const writeMarker = async (files: LegacyFiles, folder: Folder, marker: Marker) => {
  await files.write(folder.at(MARKER + TMP), JSON.stringify(marker));
  await files.move(folder.at(MARKER + TMP), folder.at(MARKER));
};

/**
 * Restes d'un essai interrompu avant le témoin, tous refaits : témoin en `.tmp`, `.tmp` et annexes d'une copie de
 * secours incomplète, copie de travail, `kila-import.db`. Rien d'autre n'est effacé.
 */
export const removeLeftovers = async (files: LegacyFiles, folder: Folder) => {
  for (const suffix of [...ANNEXES, '']) await files.remove(folder.at(SAFETY + suffix + TMP));
  await files.remove(folder.at(MARKER + TMP));
  if (!(await folder.exists(SAFETY))) {
    for (const suffix of ANNEXES) await files.remove(folder.at(SAFETY + suffix));
  }
  await folder.removeAll(WORK);
  await folder.removeAll(IMPORT);
};

/** Copie de travail, tirée de la copie de secours avec ses annexes renommées comme elle. */
export const workCopy = async (files: LegacyFiles, folder: Folder) => {
  await folder.removeAll(WORK);
  for (const suffix of await folder.annexes(SAFETY)) {
    await files.copy(folder.at(SAFETY + suffix), folder.at(WORK + suffix));
  }
  await files.copy(folder.at(SAFETY), folder.at(WORK));
  // L'ouvreur d'expo crée un fichier vide s'il manque : la copie doit exister (report du 108).
  if (!(await folder.exists(WORK))) failWith('invalid');
  return folder.at(WORK);
};
