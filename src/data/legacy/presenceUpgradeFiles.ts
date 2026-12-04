// Fichiers de la reprise des données de l'ancienne version (ticket 110a, ADR-010 point 4) : noms,
// interface de l'adaptateur (node:fs dans les tests, expo-file-system au 110b), copies avec leurs
// fichiers annexes, place libre, cause d'un échec. Aucun nom de fichier ni message ne va au
// journal (ABS-04) : seulement des codes.
import { sqliteCode } from './presenceConvert';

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
  /** Efface ; un fichier absent n'est pas une erreur. */
  remove(path: string): Promise<void>;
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
 * Copie de secours, jamais écrasée : chaque fichier est copié en `.tmp`, puis les annexes sont
 * renommées, et la base en dernier. La base présente veut donc dire une copie complète.
 */
export const safetyCopy = async (files: LegacyFiles, folder: Folder, source: string) => {
  if (await folder.exists(SAFETY)) return;
  const suffixes = [...(await folder.annexes(source)), ''];
  for (const suffix of suffixes) {
    await files.copy(folder.at(source + suffix), folder.at(SAFETY + suffix + TMP));
  }
  for (const suffix of suffixes) {
    await files.move(folder.at(SAFETY + suffix + TMP), folder.at(SAFETY + suffix));
  }
};

/**
 * Témoin écrit en `.tmp` puis renommé : jamais à moitié écrit sous son nom. Il porte le nom de
 * l'ancienne base à effacer.
 */
export const writeMarker = async (files: LegacyFiles, folder: Folder, source: string) => {
  await files.write(folder.at(MARKER + TMP), source);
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
