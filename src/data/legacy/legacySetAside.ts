// Ancienne base mise de côté (ticket 111b, EX-22, ADR-010 point 5 ; zone sensible, ABS-05) :
// « Commencer sans les anciennes données » renomme `presence.db` en `presence-illisible.db`, sans
// l'ouvrir ni la modifier (SHA-256 identique) ; une base abîmée juste après la reprise fait de même
// avec la copie de secours (décision du porteur du 2026-12-04). Les annexes d'abord, la base en
// dernier, jamais par-dessus un fichier existant (`LegacyFiles.move`). Un renommage interrompu
// (annexes mises de côté sans leur base) est terminé avant la reprise suivante (`finishSetAside`).
// Tout passe par l'interface `LegacyFiles` ; l'appelant tient le verrou de la reprise.
import { ANNEXES, IMPORT, inDir, type LegacyFiles, MARKER, SAFETY } from './presenceUpgradeFiles';

const LEGACY = 'presence.db';
const ASIDE = 'presence-illisible.db';

/**
 * `done` : mise de côté faite ; `none` : rien à mettre de côté ; `kept` : une base est déjà mise
 * de côté, la source reste où elle est (rien n'est écrasé).
 */
export type SetAsideOutcome = 'done' | 'none' | 'kept';

/** Renomme `source` en `presence-illisible.db` : annexes présentes, puis la base. */
const moveAside = async (files: LegacyFiles, dir: string, source: string) => {
  const folder = inDir(files, dir);
  for (const suffix of ANNEXES) {
    if (await folder.exists(source + suffix)) {
      await files.move(folder.at(source + suffix), folder.at(ASIDE + suffix));
    }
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
 * « Commencer sans les anciennes données » (contrat du 110a) : efface `kila-import.db` et ses
 * annexes, puis le témoin, et seulement ensuite met `presence.db` de côté. `kila.db` n'est jamais
 * touchée. Lève si un fichier ne peut être ni effacé ni renommé.
 */
export const setAsideLegacy = async (files: LegacyFiles, dir: string): Promise<SetAsideOutcome> => {
  const folder = inDir(files, dir);
  await folder.removeAll(IMPORT);
  await files.remove(folder.at(MARKER));
  return setAside(files, dir, LEGACY);
};

/** Base abîmée juste après la reprise : la copie de secours est mise de côté (avant l'effacement). */
export const setAsideSafety = (files: LegacyFiles, dir: string): Promise<SetAsideOutcome> =>
  setAside(files, dir, SAFETY);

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
