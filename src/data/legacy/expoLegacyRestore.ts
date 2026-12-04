// Adaptateurs expo de la restauration depuis « Reprise impossible » (ticket 111c, EX-22, EX-45 ;
// zone sensible : fichiers de l'ancienne version, ABS-05). Tout passe par `expoLegacyFiles` (liste
// blanche de noms fixes, erreurs sans chemin) ; ce module n'importe pas expo-file-system. `kila.db`
// n'est jamais ouverte par ce module : sa présence seule est lue. L'appelant tient le verrou de la
// reprise (`startupUpgrade.ts`).
import { expoFolder } from './expoLegacyFiles';
import { clearUpgradeFiles, type LegacySetAsideOutcome, setAsideLegacy } from './legacySetAside';
import { MMKV_MAX_BYTES, readMmkv } from './mmkvRead';
import { KILA_DEFAULT_SETTINGS } from './presenceBackup';
import { PRESENCE_SETTING_KEYS, type PresenceSettings, presenceSettings } from './presenceSettings';
import { APP, type LegacyFiles } from './presenceUpgradeFiles';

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

/**
 * Après une restauration réussie : `presence.db` mise de côté, annexes d'abord, sans écrasement
 * (`kept` si une base l'est déjà). Les effacements de `clearUpgradeFiles`, déjà faits, ne trouvent
 * plus rien. Un renommage en échec lève, sans chemin.
 */
export const expoSetAsideRestored = async (): Promise<LegacySetAsideOutcome> => {
  const { files, dir } = knownFolder();
  return setAsideLegacy(files, dir);
};

/** Réglages lus par le lecteur MMKV ; null si le fichier manque, est trop gros ou illisible. */
const readSettings = async (files: LegacyFiles, path: string) => {
  if (!(await files.exists(path))) return null;
  if ((await files.size(path)) > MMKV_MAX_BYTES) return null;
  return readMmkv(await files.read(path), PRESENCE_SETTING_KEYS);
};

/**
 * Réglages écrits par la restauration d'un `.jvpresence` (ticket 116) : ceux de `jvp.preferences`,
 * `kila.db` ne pouvant être lue ici ; sinon les valeurs par défaut de Ki&La (décision du porteur du
 * 2026-12-04).
 */
export const expoLegacySettings = async (): Promise<PresenceSettings> => {
  const folder = expoFolder();
  if (folder === null) return KILA_DEFAULT_SETTINGS;
  const map = await readSettings(folder.files, folder.settingsPath).catch(() => null);
  return map === null ? KILA_DEFAULT_SETTINGS : presenceSettings(map);
};
