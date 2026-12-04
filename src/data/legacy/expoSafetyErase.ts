// Effacement de la copie de secours de l'ancienne version et de `jvp.preferences`, sur
// expo-file-system (ticket 111k, ADR-010 point 8, ABS-04, ABS-05 ; zone sensible) : après une
// sauvegarde réussie, au nouvel essai du démarrage, et pour les 111l et 111g. Adaptateur dédié,
// plus étroit que celui de Tout effacer (`expoEraseFiles`) : il n'efface que la copie de secours,
// ses annexes et leurs `.tmp`, et les deux fichiers MMKV exacts ; il ne peut effacer ni `kila.db`,
// ni `presence.db`, ni `presence-illisible.db`, dont il ne fait que tester la présence. Passe par
// `fileAt` et `guarded`, sans importer expo-file-system. Erreurs sans chemin.
import { checkSystemPath } from '@/data/expoDb';
import { refused } from '@/data/expoFiles';
import { expoFolder, fileAt, guarded } from './expoLegacyFiles';
import {
  type ErasableFiles,
  eraseSafetyCopy,
  LegacyEraseFailure,
  type SafetyEraseOutcome,
} from './legacyErase';
import { ANNEXES, LEGACY_SOURCES, MARKER, SAFETY } from './presenceUpgradeFiles';

const TMP = '.tmp';
/** Copies en `.tmp` d'une mise de côté interrompue : annexes d'abord, la base en dernier. */
const SAFETY_TMP = [...ANNEXES.map((suffix) => SAFETY + suffix), SAFETY].map((name) => name + TMP);

/** Seuls noms que cet adaptateur efface dans le dossier des bases. */
export const SAFETY_REMOVABLE: ReadonlySet<string> = new Set([
  SAFETY,
  ...ANNEXES.map((suffix) => SAFETY + suffix),
  ...SAFETY_TMP,
]);
/** Noms dont il teste la présence : en plus, le témoin et les anciennes bases (règle des réglages). */
const TESTABLE: ReadonlySet<string> = new Set([...SAFETY_REMOVABLE, MARKER, ...LEGACY_SOURCES]);

/**
 * `exists` limité à `TESTABLE`, `remove` à `SAFETY_REMOVABLE`, dans le dossier exact `dir`, et les
 * deux aux fichiers MMKV exacts (`settingsPath` et son `.crc`). Erreurs sans chemin (ABS-04).
 */
export const expoSafetyEraseFiles = (dir: string, settingsPath: string): ErasableFiles => {
  const settings = new Set([settingsPath, `${settingsPath}.crc`]);
  const allowed = (path: string, names: ReadonlySet<string>) => {
    checkSystemPath(path);
    const cut = path.lastIndexOf('/');
    const inDir = path.slice(0, cut) === dir && names.has(path.slice(cut + 1));
    if (!settings.has(path) && !inDir) throw refused();
    return fileAt(path);
  };
  return {
    exists: async (path) => {
      const file = allowed(path, TESTABLE);
      return guarded(() => file.exists);
    },
    remove: async (path) => {
      const file = allowed(path, SAFETY_REMOVABLE);
      await guarded(() => {
        if (file.exists) file.delete();
      });
    },
  };
};

/**
 * ADR-010 point 8 : rien tant que le témoin existe (`skipped`) ; sinon les `.tmp`, puis la copie de
 * secours (annexes, puis la base), puis `jvp.preferences`, gardé tant qu'une ancienne base existe.
 * Lève `LegacyEraseFailure` au premier échec : étape 0 (dossier des bases inconnu), 4 ou 5. Un
 * fichier absent n'est pas une erreur. L'appelant passe par la file `exclusive`.
 */
export const expoEraseSafetyCopy = async (): Promise<SafetyEraseOutcome> => {
  const folder = expoFolder();
  if (folder === null) throw new LegacyEraseFailure(0);
  const { dir, settingsPath } = folder;
  const files = expoSafetyEraseFiles(dir, settingsPath);
  try {
    if (await files.exists(`${dir}/${MARKER}`)) return 'skipped';
    for (const name of SAFETY_TMP) await files.remove(`${dir}/${name}`);
  } catch {
    throw new LegacyEraseFailure(4);
  }
  return eraseSafetyCopy(files, dir, settingsPath, { keepSettings: 'whileLegacyBase' });
};
