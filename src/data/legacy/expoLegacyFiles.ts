// Adaptateur expo de la reprise des données de l'ancienne version (ticket 110b, EX-44 ; zone
// sensible : fichiers de l'ancienne version, ABS-01, ABS-05, SEC-11). Troisième fichier autorisé à
// importer expo-file-system (décision du porteur du 2026-12-04), avec les mêmes interdits : ni
// téléchargement, ni envoi, ni sous-chemin (src/staticChecksFiles.test.ts).
// Liste blanche : le dossier exact des bases d'expo-sqlite et des noms fixes, comparés tels quels,
// sans préfixe ni motif ; le fichier des réglages en lecture seule. Erreurs sans chemin (ABS-04).
// Seule exception (111f) : la racine du cache, où seuls les fichiers des motifs exacts de la 1.1.3
// (`legacyCache.ts`) sont effacés.
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { defaultDatabaseDirectory } from 'expo-sqlite';
import type { OpenDb } from '@/data/backupCheck';
import { checkSystemPath, openExpoCopy } from '@/data/expoDb';
import { checkChild, pathToUri, refused, uriToPath } from '@/data/expoFiles';
import { log } from '@/data/log';
import { toIsoDate } from '@/domain/formats';
import { clearLegacyCache } from './legacyCache';
import { guarded } from './legacyGuarded';
import { type ByteReader, startsWith } from './legacySameStart';
import { finishPromotion, finishSetAside, setAsideLegacy, setAsideSafety } from './legacySetAside';
import { sqliteCode } from './presenceConvert';
import { MAX_LEGACY_BYTES } from './presenceRead';
import { type UpgradeResult, upgradePresence } from './presenceUpgrade';
import {
  ANNEXES,
  APP,
  failWith,
  IMPORT,
  LEGACY_SOURCES,
  type LegacyFiles,
  type LegacySource,
  MARKER,
  SAFETY,
  SPACE_MARGIN,
  WORK,
} from './presenceUpgradeFiles';

// Suffixe des fichiers écrits puis renommés par le 110a (copie de secours, témoin).
const TMP = '.tmp';
const withAnnexes = (name: string) => [name, ...ANNEXES.map((suffix) => name + suffix)];

/** Noms de fichiers que la reprise peut toucher dans le dossier des bases (liste fermée). */
export const LEGACY_NAMES: ReadonlySet<string> = new Set([
  ...[...LEGACY_SOURCES, SAFETY, WORK, IMPORT, APP].flatMap(withAnnexes),
  MARKER,
  MARKER + TMP,
  ...withAnnexes(SAFETY).map((name) => name + TMP),
]);

/** Seules bases que SQLite ouvre : jamais l'ancienne base ni sa copie de secours (110a). */
const OPENABLE = new Set([WORK, IMPORT, APP]);

/** Fichier MMKV de l'ancienne version, à côté du dossier des bases (à confirmer au 113). */
const SETTINGS = 'mmkv/jvp.preferences';

/** Nom d'un chemin de la liste blanche du dossier `dir` ; sinon refus, sans le chemin. */
const nameIn = (dir: string, path: string): string => {
  checkSystemPath(path);
  const cut = path.lastIndexOf('/');
  const name = path.slice(cut + 1);
  if (path.slice(0, cut) !== dir || !LEGACY_NAMES.has(name)) throw refused();
  return name;
};

export const fileAt = (path: string) => new File(pathToUri(path));
const NO_OVERWRITE = { overwrite: false };

/** Lecteur par blocs d'un `FileHandle` en lecture seule (111q) ; taille inconnue : refus. */
const readerOf = (file: File): ByteReader => {
  const handle = file.open(FileMode.ReadOnly);
  const { size } = handle;
  if (size === null) {
    handle.close();
    throw new Error('Taille inconnue');
  }
  return { size, read: (length) => handle.readBytes(length), close: () => handle.close() };
};

/**
 * `LegacyFiles` sur expo-file-system, limité au dossier `dir` et à la liste blanche ;
 * `settingsPath` se lit seulement (`exists`, `size`, `read`).
 */
export const expoLegacyFiles = (dir: string, settingsPath: string): LegacyFiles => {
  const allowed = (path: string) => {
    nameIn(dir, path);
    return fileAt(path);
  };
  const readable = (path: string) => (path === settingsPath ? fileAt(path) : allowed(path));
  /** Copie ou déplacement, jamais par-dessus un fichier existant (vérifié, puis `overwrite: false`). */
  const relocate = async (from: string, to: string, act: (s: File, t: File) => Promise<void>) => {
    const [source, target] = [allowed(from), allowed(to)];
    await guarded(() => {
      if (target.exists) throw new Error('présent');
      return act(source, target);
    });
  };
  return {
    exists: async (path) => {
      const file = readable(path);
      const there = await guarded(() => file.exists);
      // Réglages absents : un code sans chemin, pour confirmer leur chemin sur l'appareil (113).
      if (!there && path === settingsPath) log('LEGACY_SETTINGS_ABSENT');
      return there;
    },
    size: async (path) => {
      const file = readable(path);
      return guarded(() => {
        // Le module rend 0 pour un fichier absent : ce serait une base vide.
        if (!file.exists) throw new Error('absent');
        return file.size;
      });
    },
    read: async (path) => {
      const file = readable(path);
      return guarded(() => file.bytes());
    },
    write: async (path, text) => {
      const file = allowed(path);
      await guarded(() => file.write(text));
    },
    copy: (from, to) => relocate(from, to, (source, target) => source.copy(target, NO_OVERWRITE)),
    move: (from, to) => relocate(from, to, (source, target) => source.move(target, NO_OVERWRITE)),
    digest: async (path) => {
      const file = allowed(path);
      const digest = await guarded(() => file.digest('SHA-256'));
      if (!/^[0-9a-f]{64}$/.test(digest)) throw new Error('Empreinte inattendue');
      return digest;
    },
    remove: async (path) => {
      const file = allowed(path);
      await guarded(() => {
        if (file.exists) file.delete();
      });
    },
    sameStart: (copy, source) =>
      guarded(() => startsWith((path) => readerOf(allowed(path)), copy, source)),
    freeSpace: async () => {
      const free = await guarded(() => Paths.availableDiskSpace);
      if (!Number.isFinite(free) || free < 0) throw new Error('Place libre inconnue');
      return free;
    },
  };
};

/**
 * Ouvre une base de la reprise telle quelle (`openExpoCopy`) : copie de travail, import ou
 * `kila.db`, qui doit déjà exister (sauf l'import, créé neuf) ; erreur sans chemin, code de
 * SQLite gardé (disque plein, « Error code 13 »).
 */
export const expoLegacyOpener =
  (dir: string): OpenDb =>
  async (path) => {
    const name = nameIn(dir, path);
    if (!OPENABLE.has(name)) throw refused();
    if (name !== IMPORT && !fileAt(path).exists) throw new Error('Base absente');
    try {
      return await openExpoCopy(path);
    } catch (error) {
      const code = sqliteCode(error);
      throw new Error(code === undefined ? 'Ouverture impossible' : `Error code ${code}`);
    }
  };

/** Dossier des bases lu au moment de l'appel ; null s'il manque ou n'est pas un chemin absolu. */
const databaseDir = (): string | null => {
  const raw: unknown = defaultDatabaseDirectory;
  if (typeof raw !== 'string') return null;
  try {
    return checkSystemPath(raw.replace(/\/+$/, ''));
  } catch {
    return null;
  }
};

/** Adaptateur et chemins du dossier des bases ; null si ce dossier est inconnu. */
export const expoFolder = () => {
  const dir = databaseDir();
  if (dir === null) return null;
  const settingsPath = `${dir.slice(0, dir.lastIndexOf('/'))}/${SETTINGS}`;
  return { dir, settingsPath, files: expoLegacyFiles(dir, settingsPath) };
};

/**
 * Reprise de `presence.db` au démarrage, avant toute ouverture de `kila.db` (110b). Une mise de
 * côté interrompue est d'abord terminée (111b). Ne lève pas : un dossier des bases inconnu, ou une
 * mise de côté qui ne se termine pas, donne `failed`/`invalid`, et rien n'est ouvert.
 */
export const expoUpgradePresence = async (): Promise<UpgradeResult> => {
  const folder = expoFolder();
  if (folder === null) {
    log('LEGACY_UPGRADE_FAILED_INVALID', { stepId: 1 });
    return { status: 'failed', cause: 'invalid' };
  }
  const { dir, settingsPath, files } = folder;
  try {
    if (await finishSetAside(files, dir)) log('LEGACY_SET_ASIDE_FINISHED');
  } catch {
    log('LEGACY_SET_ASIDE_FINISH_FAILED');
    return { status: 'failed', cause: 'invalid' };
  }
  // 111m, 111q : promotion interrompue ou coupée, terminée avant que la reprise ne la touche. En
  // échec : un code, rien n'est effacé, l'état reste bloqué (`promotionUnfinished`) et la reprise
  // continue : l'appli s'ouvre (décision du porteur du 2026-12-05).
  try {
    const promotion = await finishPromotion(files, dir);
    if (promotion === 'finished') log('LEGACY_PROMOTION_FINISHED');
    if (promotion === 'repaired') log('LEGACY_PROMOTION_REPAIRED');
  } catch {
    log('LEGACY_PROMOTION_FINISH_FAILED');
  }
  return upgradePresence({
    files,
    openDb: expoLegacyOpener(dir),
    dir,
    settingsPath,
    today: toIsoDate(new Date()),
  });
};

/**
 * Ancienne base présente (`presence.db`) : l'écran « Reprise en cours » peut s'afficher (111b).
 * Faux si le dossier est inconnu ou si la lecture échoue.
 */
export const expoLegacyPresent = async (): Promise<boolean> => {
  const folder = expoFolder();
  if (folder === null) return false;
  return folder.files.exists(`${folder.dir}/${LEGACY_SOURCES[0]}`).catch(() => false);
};

/**
 * « Reprendre les anciennes données » (111m, EX-44) : copie octet pour octet de `source` (une des
 * anciennes bases) et de ses annexes en `restauration.db` (nom de `restoreFlow`) dans `target`,
 * enfant direct de `cache/restauration`. La source n'est jamais ouverte, aucune copie n'est écrasée, chaque taille est
 * comparée. Avant toute copie : taille non nulle, au plus `MAX_LEGACY_BYTES`, place libre d'au moins
 * 2 × la taille (annexes comprises) + `SPACE_MARGIN`, sinon `UpgradeFailure`. Erreurs sans chemin.
 */
export const expoCopyForResume = async (source: LegacySource, target: string): Promise<string> => {
  const folder = expoFolder();
  if (folder === null || !LEGACY_SOURCES.includes(source)) throw refused();
  checkChild(uriToPath(new Directory(Paths.cache, 'restauration').uri), target);
  const from = (suffix: string) => fileAt(`${folder.dir}/${source}${suffix}`);
  const copy = `${target}/restauration.db`;
  const sizes = await guarded(() =>
    ['', ...ANNEXES]
      .filter((suffix) => from(suffix).exists)
      .map((suffix) => ({ suffix, size: from(suffix).size })),
  );
  const base = sizes.find(({ suffix }) => suffix === '')?.size ?? 0;
  if (base === 0) failWith('invalid');
  if (base > MAX_LEGACY_BYTES) failWith('too_large');
  const total = sizes.reduce((sum, { size }) => sum + size, 0);
  if ((await folder.files.freeSpace()) < 2 * total + SPACE_MARGIN) failWith('space');
  // Annexes d'abord, la base en dernier.
  const annexes = sizes.filter(({ suffix }) => suffix !== '');
  for (const { suffix, size } of [...annexes, { suffix: '', size: base }]) {
    const to = fileAt(copy + suffix);
    await guarded(async () => {
      if (to.exists) throw new Error('présent');
      await from(suffix).copy(to, NO_OVERWRITE);
      if (to.size !== size) throw new Error('Copie incomplète');
    });
  }
  return copy;
};

/** Mise de côté dans le dossier des bases d'expo ; lève sans chemin si ce dossier est inconnu. */
const inExpoFolder =
  <T>(act: (files: LegacyFiles, dir: string) => Promise<T>) =>
  async (): Promise<T> => {
    const folder = expoFolder();
    if (folder === null) throw new Error('Dossier des bases inconnu');
    return act(folder.files, folder.dir);
  };

/** « Commencer sans les anciennes données » (111b) ; l'appelant tient le verrou de la reprise. */
export const expoSetAsideLegacy = inExpoFolder(setAsideLegacy);

/** Copie de secours mise de côté (111b, 111l : voir `setAsideSafety`) ; l'appelant tient le verrou. */
export const expoSetAsideSafety = inExpoFolder(setAsideSafety);

/**
 * Fichiers de l'ancienne version à la racine du cache (111f) : entrées directes de `Paths.cache`
 * seulement, filtrées par `clearLegacyCache` (motifs exacts, fichiers seulement). Lancé avec le
 * vidage des copies du cache (`clearCacheCopies`), sous le verrou de l'appelant. Rejette sans
 * chemin. Le module rend une liste vide pour une racine absente ou illisible : elle est testée
 * avant, pour ne pas prendre un échec pour un cache vide (revue de sécurité du 111f).
 */
export const expoClearLegacyCache = (): Promise<void> =>
  clearLegacyCache(() => {
    const root = new Directory(Paths.cache);
    if (!root.exists) throw new Error('Cache introuvable');
    return root.list().map((entry) => ({
      name: entry.name,
      isFile: () => entry instanceof File && entry.exists,
      remove: () => entry.delete(),
    }));
  });
