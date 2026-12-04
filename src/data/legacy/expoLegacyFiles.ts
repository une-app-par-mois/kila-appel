// Adaptateur expo de la reprise des données de l'ancienne version (ticket 110b, EX-44 ; zone
// sensible : fichiers de l'ancienne version, ABS-01, ABS-05, SEC-11). Troisième fichier autorisé à
// importer expo-file-system (décision du porteur du 2026-12-04), avec les mêmes interdits : ni
// téléchargement, ni envoi, ni sous-chemin (src/staticChecksFiles.test.ts).
// Liste blanche : le dossier exact des bases d'expo-sqlite et des noms fixes, comparés tels quels,
// sans préfixe ni motif ; le fichier des réglages en lecture seule. Erreurs sans chemin (ABS-04).
import { File, Paths } from 'expo-file-system';
import { defaultDatabaseDirectory } from 'expo-sqlite';
import type { OpenDb } from '@/data/backupCheck';
import { checkSystemPath, openExpoCopy } from '@/data/expoDb';
import { pathToUri, refused } from '@/data/expoFiles';
import { log } from '@/data/log';
import { toIsoDate } from '@/domain/formats';
import { type ErasableFiles, eraseLegacy } from './legacyErase';
import { finishSetAside, setAsideLegacy, setAsideSafety } from './legacySetAside';
import { sqliteCode } from './presenceConvert';
import { type UpgradeResult, upgradePresence } from './presenceUpgrade';
import {
  ANNEXES,
  APP,
  IMPORT,
  LEGACY_SOURCES,
  type LegacyFiles,
  MARKER,
  SAFETY,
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

/** Noms que Tout effacer peut effacer : ceux de la reprise, sauf `kila.db` et ses annexes (111e). */
export const ERASABLE: ReadonlySet<string> = new Set(
  [...LEGACY_NAMES].filter((name) => !withAnnexes(APP).includes(name)),
);

/** Seules bases que SQLite ouvre : jamais l'ancienne base ni sa copie de secours (110a). */
const OPENABLE = new Set([WORK, IMPORT, APP]);

/** Fichier MMKV de l'ancienne version, à côté du dossier des bases (à confirmer au 113). */
const SETTINGS = 'mmkv/jvp.preferences';

const SPACE = /ENOSPC|No space left on device/;

/** Erreur native remplacée : elle peut citer le chemin. Disque plein : code `ENOSPC` seul. */
const clean = (error: unknown): Error => {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  if (code === 'ENOSPC' || (typeof message === 'string' && SPACE.test(message))) {
    return Object.assign(new Error('Place insuffisante'), { code: 'ENOSPC' });
  }
  return new Error('Opération sur un fichier impossible');
};

const guarded = async <T>(work: () => T | Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    throw clean(error);
  }
};

/** Nom d'un chemin de la liste blanche du dossier `dir` ; sinon refus, sans le chemin. */
const nameIn = (dir: string, path: string): string => {
  checkSystemPath(path);
  const cut = path.lastIndexOf('/');
  const name = path.slice(cut + 1);
  if (path.slice(0, cut) !== dir || !LEGACY_NAMES.has(name)) throw refused();
  return name;
};

const fileAt = (path: string) => new File(pathToUri(path));
const NO_OVERWRITE = { overwrite: false };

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
    freeSpace: async () => {
      const free = await guarded(() => Paths.availableDiskSpace);
      if (!Number.isFinite(free) || free < 0) throw new Error('Place libre inconnue');
      return free;
    },
  };
};

/**
 * Effacement des fichiers hérités (111e, EX-23) : `exists` et `remove` seulement, limités à la
 * liste `ERASABLE` du dossier `dir`, et aux deux fichiers MMKV exacts (`settingsPath` et son
 * `.crc`). Erreurs sans chemin (ABS-04).
 */
export const expoEraseFiles = (dir: string, settingsPath: string): ErasableFiles => {
  const settings = new Set([settingsPath, `${settingsPath}.crc`]);
  const allowed = (path: string) => {
    checkSystemPath(path);
    const cut = path.lastIndexOf('/');
    if (!settings.has(path) && (path.slice(0, cut) !== dir || !ERASABLE.has(path.slice(cut + 1)))) {
      throw refused();
    }
    return fileAt(path);
  };
  return {
    exists: async (path) => {
      const file = allowed(path);
      return guarded(() => file.exists);
    },
    remove: async (path) => {
      const file = allowed(path);
      await guarded(() => {
        if (file.exists) file.delete();
      });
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
const expoFolder = () => {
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

/** Copie de secours mise de côté, base abîmée juste après la reprise (111b). */
export const expoSetAsideSafety = inExpoFolder(setAsideSafety);

/** Dossier des bases et adaptateur de l'effacement ; lève sans chemin si le dossier est inconnu. */
const eraseFolder = () => {
  const folder = expoFolder();
  if (folder === null) throw new Error('Dossier des bases inconnu');
  const { dir, settingsPath } = folder;
  return { dir, settingsPath, files: expoEraseFiles(dir, settingsPath) };
};

/**
 * Tout effacer (111e, EX-23) : fichiers de l'ancienne version, `kila.db` exceptée. Lève sans chemin
 * au premier échec, ou si le dossier des bases est inconnu (décision du porteur du 2026-12-04).
 */
export const expoEraseLegacy = async (): Promise<void> => {
  const { dir, settingsPath, files } = eraseFolder();
  await eraseLegacy(files, dir, settingsPath);
};

/**
 * Un fichier de l'ancienne version existe-t-il (phrase de Tout effacer, 111i) ? Lève sans chemin si
 * le dossier des bases est inconnu ou si un test échoue.
 */
export const expoLegacyFilesPresent = async (): Promise<boolean> => {
  const { dir, settingsPath, files } = eraseFolder();
  const paths = [
    ...[...ERASABLE].map((name) => `${dir}/${name}`),
    settingsPath,
    `${settingsPath}.crc`,
  ];
  for (const path of paths) if (await files.exists(path)) return true;
  return false;
};
