// Effacement des fichiers de l'ancienne version (ticket 111e, EX-23, ABS-05, SEC-11, ADR-010
// points 4, 5 et 8 ; zone sensible). Ordre décidé par le porteur le 2026-12-04 : fichiers de
// travail, témoin, anciennes bases, copie de secours, puis réglages MMKV ; les annexes avant
// chaque base, la base en dernier ; arrêt au premier échec (un fichier absent n'en est pas un).
// `kila.db` n'est jamais nommée ici. Aucun journal : l'appelant ne note qu'un code (ABS-04).
import {
  ANNEXES,
  IMPORT,
  LEGACY_SOURCES,
  type LegacyFiles,
  MARKER,
  SAFETY,
  WORK,
} from './presenceUpgradeFiles';

/** Seules opérations dont l'effacement a besoin (l'adaptateur expo n'a que celles-là). */
export type ErasableFiles = Pick<LegacyFiles, 'exists' | 'remove'>;

const TMP = '.tmp';

/**
 * `never` : Tout effacer, les réglages partent toujours. `whileLegacyBase` (111f, 111g) :
 * `jvp.preferences` est gardé tant qu'une ancienne base non reprise existe (décision du porteur du
 * 2026-12-04).
 */
export type KeepSettings = 'never' | 'whileLegacyBase';
/** `skipped` : le témoin existe, une reprise n'est pas finie, rien n'est effacé. */
export type SafetyEraseOutcome = 'erased' | 'skipped';

const folderOf = (files: ErasableFiles, dir: string) => {
  const at = (name: string) => `${dir}/${name}`;
  return {
    exists: (name: string) => files.exists(at(name)),
    remove: (name: string) => files.remove(at(name)),
    /** Annexes d'abord, la base en dernier. */
    removeAll: async (name: string) => {
      for (const suffix of ANNEXES) await files.remove(at(name + suffix));
      await files.remove(at(name));
    },
  };
};

/**
 * ADR-010 point 8 : efface la copie de secours (annexes, puis la base), puis `jvp.preferences.crc`
 * et `jvp.preferences`. Rien tant que le témoin existe. Lève au premier échec.
 */
export const eraseSafetyCopy = async (
  files: ErasableFiles,
  dir: string,
  settingsPath: string,
  { keepSettings }: { keepSettings: KeepSettings },
): Promise<SafetyEraseOutcome> => {
  const folder = folderOf(files, dir);
  if (await folder.exists(MARKER)) return 'skipped';
  await folder.removeAll(SAFETY);
  if (keepSettings === 'whileLegacyBase') {
    for (const source of LEGACY_SOURCES) if (await folder.exists(source)) return 'erased';
  }
  await files.remove(`${settingsPath}.crc`);
  await files.remove(settingsPath);
  return 'erased';
};

/**
 * EX-23 : efface tous les fichiers de l'ancienne version et de la reprise, `kila.db` exceptée.
 * Lève au premier échec : l'appelant n'efface alors pas la base de Ki&La (décision du porteur du
 * 2026-12-04).
 */
export const eraseLegacy = async (
  files: ErasableFiles,
  dir: string,
  settingsPath: string,
): Promise<void> => {
  const folder = folderOf(files, dir);
  // (a) Fichiers de travail de la reprise.
  await folder.removeAll(IMPORT);
  await folder.removeAll(WORK);
  for (const suffix of [...ANNEXES, '']) await folder.remove(SAFETY + suffix + TMP);
  await folder.remove(MARKER + TMP);
  // (b) Le témoin, (c) les anciennes bases, (d) la copie de secours et les réglages.
  await folder.remove(MARKER);
  for (const source of LEGACY_SOURCES) await folder.removeAll(source);
  const outcome = await eraseSafetyCopy(files, dir, settingsPath, { keepSettings: 'never' });
  // Défense : le témoin vient d'être effacé ; s'il est encore là, rien n'est fini.
  if (outcome !== 'erased') throw new Error('Témoin encore présent');
};
