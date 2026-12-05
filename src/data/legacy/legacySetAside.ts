// Ancienne base mise de côté (ticket 111b, EX-22, ADR-010 point 5 ; zone sensible, ABS-05) :
// « Commencer sans les anciennes données » renomme `presence.db` en `presence-illisible.db`, sans
// l'ouvrir ni la modifier (SHA-256 identique) ; une base abîmée juste après la reprise fait de même
// avec la copie de secours (décision du porteur du 2026-12-04). Les annexes d'abord, la base en
// dernier, jamais par-dessus un fichier existant (`LegacyFiles.move`). Un renommage interrompu
// (annexes mises de côté sans leur base) est terminé avant la reprise suivante (`finishSetAside`).
// Tout passe par l'interface `LegacyFiles` ; l'appelant tient le verrou de la reprise. La
// promotion en copie de secours (111m, 111q, 111r) vit dans `legacyPromotion.ts`.
import { promotionUnfinished } from './legacyPromotion';
import {
  ANNEXES,
  IMPORT,
  inDir,
  type LegacyFiles,
  MARKER,
  SAFETY,
  WORK,
} from './presenceUpgradeFiles';

const LEGACY = 'presence.db';
const ASIDE = 'presence-illisible.db';

/**
 * `done` : mise de côté faite ; `none` : rien à mettre de côté ; `kept` : une base est déjà mise
 * de côté, la source reste où elle est (rien n'est écrasé).
 */
export type SetAsideOutcome = 'done' | 'none' | 'kept';
/**
 * Issue de « Commencer sans » ; `failedBeforeMarker` : un effacement a échoué avant la disparition
 * du témoin, rien n'est renommé et `kila.db` ne doit pas s'ouvrir (ADR-010 point 4, décision du
 * porteur du 2026-12-04).
 */
export type LegacySetAsideOutcome = SetAsideOutcome | 'failedBeforeMarker';

/**
 * Renomme `source` en `presence-illisible.db` : annexes présentes, puis la base. Une annexe déjà
 * mise de côté alors que celle de la source existe encore vient d'un déplacement interrompu
 * pendant sa copie : celle de la source fait foi, l'autre est effacée et le déplacement rejoué
 * (décision du porteur du 2026-12-04, 111e). Seulement si la source est la seule candidate : avec
 * `presence.db` et la copie de secours toutes deux présentes, l'annexe peut venir de l'autre, et
 * c'est un échec sans rien effacer ni déplacer (revue de sécurité du 111e, constat 4).
 */
const moveAside = async (files: LegacyFiles, dir: string, source: string) => {
  const folder = inDir(files, dir);
  const present: string[] = [];
  let doubled = false;
  for (const suffix of ANNEXES) {
    if (!(await folder.exists(source + suffix))) continue;
    present.push(suffix);
    doubled = doubled || (await folder.exists(ASIDE + suffix));
  }
  if (doubled && (await folder.exists(LEGACY)) && (await folder.exists(SAFETY))) {
    throw new Error('Annexe en double, source incertaine');
  }
  for (const suffix of present) {
    if (await folder.exists(ASIDE + suffix)) await files.remove(folder.at(ASIDE + suffix));
    await files.move(folder.at(source + suffix), folder.at(ASIDE + suffix));
  }
  await files.move(folder.at(source), folder.at(ASIDE));
};

/** Met `source` de côté s'il existe et que la base mise de côté n'existe pas encore. */
const setAside = async (files: LegacyFiles, dir: string, source: string) => {
  const folder = inDir(files, dir);
  if (!(await folder.exists(source))) return 'none';
  if (await folder.exists(ASIDE)) return 'kept';
  await moveAside(files, dir, source);
  return 'done';
};

/**
 * Contrat du 110a : efface `kila-import.db`, la copie de travail (décision du porteur du
 * 2026-12-04) et leurs annexes, puis le témoin ; ensuite seulement `kila.db` peut s'ouvrir
 * (ADR-010 point 4). Faux si un effacement échoue. Partagé par « Commencer sans » et la
 * restauration depuis « Reprise impossible » (111c).
 */
export const clearUpgradeFiles = async (files: LegacyFiles, dir: string): Promise<boolean> => {
  const folder = inDir(files, dir);
  try {
    await folder.removeAll(IMPORT);
    await folder.removeAll(WORK);
    await files.remove(folder.at(MARKER));
  } catch {
    return false;
  }
  return true;
};

/**
 * « Commencer sans les anciennes données » : `clearUpgradeFiles`, et seulement ensuite met
 * `presence.db` de côté. `kila.db` n'est jamais touchée. Un effacement en échec rend
 * `failedBeforeMarker` ; un renommage en échec lève.
 */
export const setAsideLegacy = async (
  files: LegacyFiles,
  dir: string,
): Promise<LegacySetAsideOutcome> => {
  if (!(await clearUpgradeFiles(files, dir))) return 'failedBeforeMarker';
  return setAside(files, dir, LEGACY);
};

/**
 * Copie de secours mise de côté : avant tout effacement de `kila.db` (111h, 111l), après une
 * restauration depuis « Reprise impossible » si l'ancienne base a disparu, et au démarrage quand
 * cette mise de côté avait échoué (111l). `failed` pendant une promotion inachevée, interrompue
 * ou coupée, sans rien déplacer (111q, décision du porteur du 2026-12-05 étendue à la promotion
 * interrompue) ; seulement avec la marque `promotion-en-cours` (111r).
 */
export const setAsideSafety = async (
  files: LegacyFiles,
  dir: string,
): Promise<SetAsideOutcome | 'failed'> => {
  if (await promotionUnfinished(files, dir)) return 'failed';
  return setAside(files, dir, SAFETY);
};

/**
 * Termine un renommage interrompu : annexes de `presence-illisible.db` sans leur base, à côté de
 * `presence.db` (sinon de la copie de secours). Vrai si un renommage a été terminé ; rien n'est
 * touché sinon.
 */
export const finishSetAside = async (files: LegacyFiles, dir: string): Promise<boolean> => {
  const folder = inDir(files, dir);
  if (await folder.exists(ASIDE)) return false;
  if ((await folder.annexes(ASIDE)).length === 0) return false;
  for (const source of [LEGACY, SAFETY]) {
    if (await folder.exists(source)) {
      await moveAside(files, dir, source);
      return true;
    }
  }
  return false;
};
