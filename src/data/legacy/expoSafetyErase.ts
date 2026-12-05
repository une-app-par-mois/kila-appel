// Effacement de la copie de secours de l'ancienne version et de `jvp.preferences`, sur
// expo-file-system (ticket 111k, ADR-010 point 8, ABS-04, ABS-05 ; zone sensible) : après une
// sauvegarde réussie, au nouvel essai du démarrage, et pour les 111l et 111g. Adaptateur dédié,
// plus étroit que celui de Tout effacer (`expoEraseFiles`) : il n'efface que la copie de secours,
// ses annexes et leurs `.tmp`, et les deux fichiers MMKV exacts ; il ne peut effacer ni `kila.db`,
// ni `presence.db`, ni `presence-illisible.db`, dont il ne fait que tester la présence. Passe par
// `fileAt` et `guarded`, sans importer expo-file-system. Erreurs sans chemin. Ticket 111l (revue de
// sécurité, défense b) : rien non plus si des annexes de `presence-illisible.db` existent sans leur
// base (mise de côté de la copie interrompue, que la reprise suivante termine). Ticket 111m
// (décision du porteur du 2026-12-05) : rien non plus si des annexes de la copie existent sans leur
// base à côté d'une ancienne base (promotion interrompue, terminée au démarrage suivant). Ticket
// 111q : rien non plus après une promotion coupée (`promotionUnfinished`). Ticket 111r : la marque
// « promotion en cours » est seulement testée et lue, jamais effacée ici.
import { checkSystemPath } from '@/data/expoDb';
import { refused } from '@/data/expoFiles';
import { log } from '@/data/log';
import { expoFolder, fileAt } from './expoLegacyFiles';
import {
  type ErasableFiles,
  eraseSafetyCopy,
  LegacyEraseFailure,
  type SafetyEraseOutcome,
} from './legacyErase';
import { guarded } from './legacyGuarded';
import { promotionUnfinished } from './legacyPromotion';
import {
  ANNEXES,
  LEGACY_SOURCES,
  type LegacyFiles,
  MARKER,
  PROMOTION_MARK,
  SAFETY,
} from './presenceUpgradeFiles';

const TMP = '.tmp';
/** Copies en `.tmp` d'une mise de côté interrompue : annexes d'abord, la base en dernier. */
const SAFETY_TMP = [...ANNEXES.map((suffix) => SAFETY + suffix), SAFETY].map((name) => name + TMP);

/** Seuls noms que cet adaptateur efface dans le dossier des bases. */
export const SAFETY_REMOVABLE: ReadonlySet<string> = new Set([
  SAFETY,
  ...ANNEXES.map((suffix) => SAFETY + suffix),
  ...SAFETY_TMP,
]);
const [LEGACY, ASIDE] = LEGACY_SOURCES;
const ASIDE_ANNEXES = ANNEXES.map((suffix) => ASIDE + suffix);
/**
 * Noms dont il teste la présence : en plus, le témoin, les anciennes bases (règle des réglages),
 * les annexes de la base mise de côté (111l), celles de `presence.db` (promotion coupée, 111q) et
 * la marque « promotion en cours » (111r).
 */
const TESTABLE: ReadonlySet<string> = new Set([
  ...SAFETY_REMOVABLE,
  MARKER,
  ...LEGACY_SOURCES,
  ...ASIDE_ANNEXES,
  ...ANNEXES.map((suffix) => LEGACY + suffix),
  PROMOTION_MARK,
]);
/** Seul nom qu'il lit : la marque « promotion en cours » (111r), jamais les réglages. */
const READABLE: ReadonlySet<string> = new Set([PROMOTION_MARK]);

/** Adaptateur de l'effacement de la copie : tester, effacer, et lire la marque (111r). */
export type SafetyEraseFiles = ErasableFiles & Pick<LegacyFiles, 'read'>;

/** 111l : annexes de `presence-illisible.db` sans leur base (mise de côté interrompue). */
const asideUnfinished = async (files: ErasableFiles, dir: string): Promise<boolean> => {
  if (await files.exists(`${dir}/${ASIDE}`)) return false;
  for (const name of ASIDE_ANNEXES) if (await files.exists(`${dir}/${name}`)) return true;
  return false;
};

/**
 * `exists` limité à `TESTABLE`, `remove` à `SAFETY_REMOVABLE`, `read` à `READABLE`, dans le dossier
 * exact `dir` ; `exists` et `remove` aussi aux fichiers MMKV exacts (`settingsPath` et son `.crc`).
 * Erreurs sans chemin (ABS-04).
 */
export const expoSafetyEraseFiles = (dir: string, settingsPath: string): SafetyEraseFiles => {
  const settings = new Set([settingsPath, `${settingsPath}.crc`]);
  const allowed = (path: string, names: ReadonlySet<string>, withSettings = true) => {
    checkSystemPath(path);
    const cut = path.lastIndexOf('/');
    const inDir = path.slice(0, cut) === dir && names.has(path.slice(cut + 1));
    if (!(withSettings && settings.has(path)) && !inDir) throw refused();
    return fileAt(path);
  };
  return {
    exists: async (path) => {
      const file = allowed(path, TESTABLE);
      return guarded(() => file.exists);
    },
    read: async (path) => {
      const file = allowed(path, READABLE, false);
      return guarded(() => file.bytes());
    },
    remove: async (path) => {
      const file = allowed(path, SAFETY_REMOVABLE);
      await guarded(() => {
        if (file.exists) file.delete();
      });
    },
  };
};

/** `none` : aucun des fichiers n'existait (contradicteur du 111k). */
export type SafetyCopyErase = SafetyEraseOutcome | 'none';

/**
 * `files` qui retient si un fichier présent a été effacé (comme `counting()` de legacyErase), et si
 * `jvp.preferences` manquait quand l'étape 5 a voulu l'effacer (il n'était donc pas gardé).
 */
const watched = (files: SafetyEraseFiles, settingsPath: string) => {
  const seen = { erased: false, settingsAbsent: false };
  const remove = async (path: string) => {
    if (!(await files.exists(path))) {
      if (path === settingsPath) seen.settingsAbsent = true;
      return;
    }
    await files.remove(path);
    seen.erased = true;
  };
  return { files: { exists: files.exists, read: files.read, remove }, seen };
};

/**
 * ADR-010 point 8 : rien tant que le témoin existe, ni si des annexes mises de côté sont sans leur
 * base (`skipped`, 111l), ni pendant une promotion interrompue (111m) ; sinon les `.tmp`, puis la copie de
 * secours (annexes, puis la base), puis `jvp.preferences`, gardé tant qu'une ancienne base existe.
 * `none` si aucun fichier n'existait. Lève `LegacyEraseFailure` au premier échec : étape 0
 * (dossier des bases inconnu), 4 ou 5. L'appelant passe par la file `exclusive`.
 */
export const expoEraseSafetyCopy = async (): Promise<SafetyCopyErase> => {
  const folder = expoFolder();
  if (folder === null) throw new LegacyEraseFailure(0);
  const { dir, settingsPath } = folder;
  const { files, seen } = watched(expoSafetyEraseFiles(dir, settingsPath), settingsPath);
  try {
    if (await files.exists(`${dir}/${MARKER}`)) return 'skipped';
    if (await asideUnfinished(files, dir)) {
      log('LEGACY_SAFETY_ASIDE_UNFINISHED');
      return 'skipped';
    }
    if (await promotionUnfinished(files, dir)) {
      log('LEGACY_SAFETY_PROMOTION_UNFINISHED');
      return 'skipped';
    }
    for (const name of SAFETY_TMP) await files.remove(`${dir}/${name}`);
  } catch {
    throw new LegacyEraseFailure(4);
  }
  const outcome = await eraseSafetyCopy(files, dir, settingsPath, {
    keepSettings: 'whileLegacyBase',
  });
  if (outcome === 'skipped') return outcome;
  if (!seen.erased) return 'none';
  // Chemin des réglages à vérifier sur l'appareil (113), comme `LEGACY_ERASE_SETTINGS_ABSENT`.
  if (seen.settingsAbsent) log('LEGACY_SAFETY_SETTINGS_ABSENT');
  return 'erased';
};
