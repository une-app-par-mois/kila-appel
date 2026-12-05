// Effacement des fichiers de l'ancienne version par Tout effacer, sur expo-file-system (ticket
// 111e, EX-23, ABS-04, ABS-05, SEC-11 ; zone sensible). Passe par les fichiers de l'adaptateur de
// la reprise (`fileAt`, `guarded`), sans importer expo-file-system. Liste blanche : `ERASABLE`
// dans le dossier exact des bases, et les deux fichiers MMKV exacts ; `exists` et `remove`
// seulement. Erreurs sans chemin ; le journal ne reçoit que des codes.
import { checkSystemPath } from '@/data/expoDb';
import { refused } from '@/data/expoFiles';
import { log } from '@/data/log';
import { expoFolder, fileAt } from './expoLegacyFiles';
import { type ErasableFiles, eraseLegacy, LegacyEraseFailure } from './legacyErase';
import { guarded } from './legacyGuarded';
import {
  ANNEXES,
  IMPORT,
  LEGACY_SOURCES,
  MARKER,
  PROMOTION_MARK,
  SAFETY,
  WORK,
} from './presenceUpgradeFiles';

const TMP = '.tmp';
const withAnnexes = (name: string) => [name, ...ANNEXES.map((suffix) => name + suffix)];

/**
 * Noms que Tout effacer peut effacer : ceux de la reprise (`LEGACY_NAMES`), sauf `kila.db` et ses
 * annexes (111e) ; l'égalité est vérifiée par un test. Écrite sans `LEGACY_NAMES`, pour qu'une
 * imitation de `expoLegacyFiles` dans un test ne la casse pas au chargement.
 */
export const ERASABLE: ReadonlySet<string> = new Set([
  ...[...LEGACY_SOURCES, SAFETY, WORK, IMPORT].flatMap(withAnnexes),
  MARKER,
  MARKER + TMP,
  PROMOTION_MARK,
  ...withAnnexes(SAFETY).map((name) => name + TMP),
]);

/**
 * `exists` et `remove` seulement, limités à la liste `ERASABLE` du dossier `dir`, et aux deux
 * fichiers MMKV exacts (`settingsPath` et son `.crc`). Erreurs sans chemin (ABS-04).
 */
export const expoEraseFiles = (dir: string, settingsPath: string): ErasableFiles => {
  const settings = new Set([settingsPath, `${settingsPath}.crc`]);
  const allowed = (path: string) => {
    checkSystemPath(path);
    const cut = path.lastIndexOf('/');
    const inDir = path.slice(0, cut) === dir && ERASABLE.has(path.slice(cut + 1));
    if (!settings.has(path) && !inDir) throw refused();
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

/** Dossier des bases et adaptateur de l'effacement ; échec de l'étape 0 si le dossier est inconnu. */
const eraseFolder = () => {
  const folder = expoFolder();
  if (folder === null) throw new LegacyEraseFailure(0);
  const { dir, settingsPath } = folder;
  return { dir, settingsPath, files: expoEraseFiles(dir, settingsPath) };
};

/**
 * Tout effacer (EX-23) : fichiers de l'ancienne version, `kila.db` exceptée ; `erased` vrai si un
 * fichier a été effacé. Lève `LegacyEraseFailure` au premier échec, ou si le dossier des bases est
 * inconnu (décision du porteur du 2026-12-04). `jvp.preferences` absent : un code, pour vérifier
 * son chemin sur l'appareil (113).
 */
export const expoEraseLegacy = async (): Promise<{ erased: boolean }> => {
  const { dir, settingsPath, files } = eraseFolder();
  if (!(await files.exists(settingsPath).catch(() => true))) log('LEGACY_ERASE_SETTINGS_ABSENT');
  return eraseLegacy(files, dir, settingsPath);
};

/**
 * Un fichier de l'ancienne version existe-t-il (phrase de Tout effacer, 111i) ? Lève sans chemin si
 * le dossier des bases est inconnu ou si un test échoue.
 */
export const expoLegacyFilesPresent = async (): Promise<boolean> => {
  const { dir, settingsPath, files } = eraseFolder();
  const names = [...ERASABLE].map((name) => `${dir}/${name}`);
  for (const path of [...names, settingsPath, `${settingsPath}.crc`]) {
    if (await files.exists(path)) return true;
  }
  return false;
};
