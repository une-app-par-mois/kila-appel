// Effacement des fichiers de l'ancienne version (ticket 111e, EX-23, ABS-05, SEC-11, ADR-010
// points 4, 5 et 8 ; zone sensible). Ordre décidé par le porteur le 2026-12-04 : fichiers de
// travail, témoin, anciennes bases, copie de secours, puis réglages MMKV ; les annexes avant
// chaque base, la base en dernier ; arrêt au premier échec (un fichier absent n'en est pas un).
// La marque « promotion en cours » (111r) en dernier. `kila.db` n'est jamais nommée ici. Aucun
// journal : l'appelant ne note qu'un code (ABS-04).
import {
  ANNEXES,
  IMPORT,
  LEGACY_SOURCES,
  type LegacyFiles,
  MARKER,
  PROMOTION_MARK,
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
 * Étape de l'effacement, notée au journal (`stepId`, contradicteur du 111e) : 0 dossier des bases
 * inconnu, 1 fichiers de travail, 2 témoin, 3 anciennes bases, 4 copie de secours, 5 réglages,
 * 6 marque « promotion en cours » (111r).
 */
export type EraseStep = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Échec de l'effacement, sans chemin (ABS-04) : l'étape, et si un fichier a déjà été effacé. */
export class LegacyEraseFailure extends Error {
  constructor(
    readonly step: EraseStep,
    readonly erased = false,
  ) {
    super(`Effacement interrompu à l'étape ${step}`);
  }
}

/** Lance `work` ; une erreur devient l'échec de l'étape `step`, sauf si c'en est déjà un. */
const stepped = async (step: EraseStep, work: () => Promise<void>) => {
  try {
    await work();
  } catch (error) {
    throw error instanceof LegacyEraseFailure ? error : new LegacyEraseFailure(step);
  }
};

/**
 * ADR-010 point 8 : efface la copie de secours (annexes, puis la base), puis `jvp.preferences.crc`
 * et `jvp.preferences`. Rien tant que le témoin existe. Lève au premier échec
 * (`LegacyEraseFailure`, étape 4 ou 5).
 */
export const eraseSafetyCopy = async (
  files: ErasableFiles,
  dir: string,
  settingsPath: string,
  { keepSettings }: { keepSettings: KeepSettings },
): Promise<SafetyEraseOutcome> => {
  const folder = folderOf(files, dir);
  let skipped = false;
  await stepped(4, async () => {
    skipped = await folder.exists(MARKER);
    if (!skipped) await folder.removeAll(SAFETY);
  });
  if (skipped) return 'skipped';
  await stepped(5, async () => {
    if (keepSettings === 'whileLegacyBase') {
      for (const source of LEGACY_SOURCES) if (await folder.exists(source)) return;
    }
    await files.remove(`${settingsPath}.crc`);
    await files.remove(settingsPath);
  });
  return 'erased';
};

/** `files` qui retient si un fichier présent a été effacé (pour le texte d'un échec, 111i). */
const counting = (files: ErasableFiles) => {
  let erased = false;
  const remove = async (path: string) => {
    if (!(await files.exists(path))) return;
    await files.remove(path);
    erased = true;
  };
  return { files: { exists: files.exists, remove }, erased: () => erased };
};

/**
 * EX-23 : efface tous les fichiers de l'ancienne version et de la reprise, `kila.db` exceptée.
 * Rend `erased` vrai si au moins un fichier a été effacé. Lève `LegacyEraseFailure` au premier
 * échec : l'appelant n'efface alors pas la base de Ki&La (décision du porteur du 2026-12-04).
 */
export const eraseLegacy = async (
  files: ErasableFiles,
  dir: string,
  settingsPath: string,
): Promise<{ erased: boolean }> => {
  const counted = counting(files);
  const folder = folderOf(counted.files, dir);
  try {
    // (a) Fichiers de travail de la reprise.
    await stepped(1, async () => {
      await folder.removeAll(IMPORT);
      await folder.removeAll(WORK);
      for (const suffix of [...ANNEXES, '']) await folder.remove(SAFETY + suffix + TMP);
      await folder.remove(MARKER + TMP);
    });
    // (b) Le témoin, (c) les anciennes bases, (d) la copie de secours et les réglages.
    await stepped(2, () => folder.remove(MARKER));
    await stepped(3, async () => {
      for (const source of LEGACY_SOURCES) await folder.removeAll(source);
    });
    const outcome = await eraseSafetyCopy(counted.files, dir, settingsPath, {
      keepSettings: 'never',
    });
    // Défense : le témoin vient d'être effacé ; s'il est encore là, rien n'est fini.
    if (outcome !== 'erased') throw new LegacyEraseFailure(2);
    // (e) La marque « promotion en cours », après les anciennes bases et la copie (111r).
    await stepped(6, () => folder.remove(PROMOTION_MARK));
  } catch (error) {
    const step = error instanceof LegacyEraseFailure ? error.step : 1;
    throw new LegacyEraseFailure(step, counted.erased());
  }
  return { erased: counted.erased() };
};
