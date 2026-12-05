// Adaptateurs expo de la restauration depuis « Reprise impossible » (ticket 111c, EX-22, EX-45 ;
// zone sensible : fichiers de l'ancienne version, ABS-05). Tout passe par `expoLegacyFiles` (liste
// blanche de noms fixes, erreurs sans chemin) ; ce module n'importe pas expo-file-system. `kila.db`
// n'est jamais ouverte par ce module : sa présence seule est lue. Sans `kila.db`, la recopie se fait
// dans `kila-import.db`, renommé en `kila.db` une fois rempli : un arrêt brutal ne laisse qu'un
// import, effacé par la reprise suivante (constat 1 de la revue de sécurité). L'appelant tient le
// verrou de la reprise (`startupUpgrade.ts`).
import type { Db } from '@/data/db';
import { openAppDatabase } from '@/data/open';
import { expoFolder, expoLegacyOpener } from './expoLegacyFiles';
import { promoteToSafety, promotionUnfinished } from './legacyPromotion';
import { clearUpgradeFiles, type LegacySetAsideOutcome, setAsideLegacy } from './legacySetAside';
import { MMKV_MAX_BYTES, readMmkv } from './mmkvRead';
import { KILA_DEFAULT_SETTINGS } from './presenceBackup';
import { PRESENCE_SETTING_KEYS, type PresenceSettings, presenceSettings } from './presenceSettings';
import {
  APP,
  IMPORT,
  inDir,
  LEGACY_SOURCES,
  type LegacyFiles,
  type LegacySource,
} from './presenceUpgradeFiles';

/** Dossier des bases d'expo ; lève sans chemin s'il est inconnu. */
const knownFolder = () => {
  const folder = expoFolder();
  if (folder === null) throw new Error('Dossier des bases inconnu');
  return folder;
};

/**
 * Efface l'import, la copie de travail et le témoin (contrat du 110a), avant toute ouverture de
 * `kila.db`. Faux si un effacement échoue ou si le dossier des bases est inconnu.
 */
export const expoClearUpgradeFiles = async (): Promise<boolean> => {
  const folder = expoFolder();
  if (folder === null) return false;
  return clearUpgradeFiles(folder.files, folder.dir);
};

/** Présence de `kila.db` (décision du porteur du 2026-12-04) : le fichier n'est jamais ouvert. */
export const expoAppPresent = async (): Promise<boolean> => {
  const { files, dir } = knownFolder();
  return files.exists(`${dir}/${APP}`);
};

/** Base neuve `kila-import.db`, préparée comme `kila.db` (migrations), à remplir. */
export const expoOpenImport = async (): Promise<Db> => {
  const { dir } = knownFolder();
  return openAppDatabase(() => expoLegacyOpener(dir)(`${dir}/${IMPORT}`));
};

/** Efface `kila-import.db` et ses annexes ; la base doit être fermée. */
export const expoDropImport = async (): Promise<void> => {
  const { files, dir } = knownFolder();
  await inDir(files, dir).removeAll(IMPORT);
};

/** Renomme `kila-import.db`, fermé, en `kila.db` : annexes d'abord, jamais par-dessus un fichier. */
export const expoPublishImport = async (): Promise<void> => {
  const { files, dir } = knownFolder();
  const folder = inDir(files, dir);
  for (const suffix of await folder.annexes(IMPORT)) {
    await files.move(folder.at(IMPORT + suffix), folder.at(APP + suffix));
  }
  await files.move(folder.at(IMPORT), folder.at(APP));
};

/**
 * Après une restauration réussie : `presence.db` mise de côté, annexes d'abord, sans écrasement
 * (`kept` si une base l'est déjà). Les effacements de `clearUpgradeFiles`, déjà faits, ne trouvent
 * plus rien. Un renommage en échec lève, sans chemin.
 */
export const expoSetAsideRestored = async (): Promise<LegacySetAsideOutcome> => {
  const { files, dir } = knownFolder();
  return setAsideLegacy(files, dir);
};

/**
 * Comme `readSettings` de la reprise (presenceUpgrade.ts) : fichier absent, défauts de l'ancienne
 * version ; trop gros ou illisible, les mêmes, marqués illisibles.
 */
const readSettings = async (files: LegacyFiles, path: string): Promise<PresenceSettings> => {
  try {
    if (!(await files.exists(path))) return presenceSettings(new Map());
    if ((await files.size(path)) > MMKV_MAX_BYTES) return presenceSettings(null);
    return presenceSettings(readMmkv(await files.read(path), PRESENCE_SETTING_KEYS));
  } catch {
    return presenceSettings(null);
  }
};

/**
 * Réglages écrits par la restauration d'un `.jvpresence` (ticket 116) : ceux de `jvp.preferences`,
 * lus comme à la reprise, `kila.db` ne pouvant être lue ici (changé après contradiction) ; seul un
 * dossier des bases inconnu donne les valeurs par défaut de Ki&La.
 */
export const expoLegacySettings = async (): Promise<PresenceSettings> => {
  const folder = expoFolder();
  if (folder === null) return KILA_DEFAULT_SETTINGS;
  return readSettings(folder.files, folder.settingsPath);
};

/**
 * Ancienne base que « Reprendre les anciennes données » reprend (111m) : `presence-illisible.db`
 * si elle existe, sinon `presence.db` à côté de `kila.db` (cas `kept`) ; null sinon. Donne aussi la
 * présence de la ligne des Paramètres (111n). Dossier inconnu ou lecture en échec : null. Aucun
 * fichier n'est ouvert.
 */
export const expoResumeSource = async (): Promise<LegacySource | null> => {
  const folder = expoFolder();
  if (folder === null) return null;
  const { exists } = inDir(folder.files, folder.dir);
  const [legacy, aside] = LEGACY_SOURCES;
  try {
    if (await exists(aside)) return aside;
    if ((await exists(legacy)) && (await exists(APP))) return legacy;
  } catch {
    return null;
  }
  return null;
};

/** 111m : promotion interrompue (`promotionUnfinished`) ; lève sans chemin si le dossier est inconnu. */
export const expoPromotionUnfinished = async (): Promise<boolean> => {
  const { files, dir } = knownFolder();
  return promotionUnfinished(files, dir);
};

/**
 * 111m : `source` devient `presence-secours.db` (`promoteToSafety`) ; l'appelant tient le verrou et
 * a effacé la copie de secours. Lève sans chemin.
 */
export const expoPromoteToSafety = async (source: LegacySource): Promise<void> => {
  const { files, dir } = knownFolder();
  await promoteToSafety(files, dir, source);
};
