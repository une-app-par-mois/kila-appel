// Ancienne base mise de côté (ticket 111b, EX-22, ADR-010 point 5 ; zone sensible, ABS-05) :
// « Commencer sans les anciennes données » renomme `presence.db` en `presence-illisible.db`, sans
// l'ouvrir ni la modifier (SHA-256 identique) ; une base abîmée juste après la reprise fait de même
// avec la copie de secours (décision du porteur du 2026-12-04). Les annexes d'abord, la base en
// dernier, jamais par-dessus un fichier existant (`LegacyFiles.move`). Un renommage interrompu
// (annexes mises de côté sans leur base) est terminé avant la reprise suivante (`finishSetAside`).
// Tout passe par l'interface `LegacyFiles` ; l'appelant tient le verrou de la reprise.
import { log } from '@/data/log';
import {
  ANNEXES,
  IMPORT,
  inDir,
  type LegacyFiles,
  type LegacySource,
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
 * interrompue).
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

// Ticket 111m (EX-44, ABS-05 ; décisions du porteur du 2026-12-04 et du 2026-12-05) : après
// « Reprendre les anciennes données », l'ancienne base devient la copie de secours.

/**
 * Promotion coupée dans le repli « copie puis effacement » de `File.move` (111q, décision du
 * porteur du 2026-12-05) : `presence-secours.db` et la source (`presence-illisible.db`, sinon
 * `presence.db`) existent toutes deux, et la copie a une annexe que la source n'a pas. Les noms
 * seuls, sans aucune lecture. Rend la source, ou null.
 */
const promotionCut = async (files: Pick<LegacyFiles, 'exists'>, dir: string) => {
  const at = (name: string) => `${dir}/${name}`;
  if (!(await files.exists(at(SAFETY)))) return null;
  const source = (await files.exists(at(ASIDE))) ? ASIDE : LEGACY;
  if (!(await files.exists(at(source)))) return null;
  for (const suffix of ANNEXES) {
    if ((await files.exists(at(SAFETY + suffix))) && !(await files.exists(at(source + suffix)))) {
      return source;
    }
  }
  return null;
};

/**
 * Promotion interrompue : annexes de `presence-secours.db` sans leur base, alors qu'une ancienne
 * base existe (son `-wal` serait perdu par un effacement de la copie), ou promotion coupée
 * (`promotionCut`, 111q). `exists` seul : partagé avec l'adaptateur d'effacement.
 */
export const promotionUnfinished = async (
  files: Pick<LegacyFiles, 'exists'>,
  dir: string,
): Promise<boolean> => {
  const at = (name: string) => `${dir}/${name}`;
  if (await files.exists(at(SAFETY))) return (await promotionCut(files, dir)) !== null;
  let annex = false;
  for (const suffix of ANNEXES) annex = annex || (await files.exists(at(SAFETY + suffix)));
  if (!annex) return false;
  for (const source of [ASIDE, LEGACY]) if (await files.exists(at(source))) return true;
  return false;
};

/**
 * Annexes de la copie remises : une annexe aussi présente sous le nom de la source est un doublon
 * (copie ou déplacement coupé pendant sa copie), effacé ; les autres reprennent le nom de la source.
 */
const putAnnexesBack = async (files: LegacyFiles, dir: string, source: string) => {
  const folder = inDir(files, dir);
  for (const suffix of await folder.annexes(SAFETY)) {
    const [copy, original] = [folder.at(SAFETY + suffix), folder.at(source + suffix)];
    if (await files.exists(original)) await files.remove(copy);
    else await files.move(copy, original);
  }
};

/**
 * Promotion en échec : base pas renommée (source encore là), la copie présente est une copie
 * partielle faite par ce déplacement (son absence a été vérifiée avant) : effacée, puis les
 * annexes reprennent le nom de la source (constat 2 de la revue de sécurité du 111m).
 */
const undoPromotion = async (files: LegacyFiles, dir: string, source: LegacySource) => {
  const folder = inDir(files, dir);
  if (!(await folder.exists(source))) return;
  await files.remove(folder.at(SAFETY));
  await putAnnexesBack(files, dir, source);
};

/**
 * Renomme `source` en `presence-secours.db` : annexes, puis la base, jamais par-dessus un fichier
 * (copie et annexes déjà effacées par l'appelant). Échec : `undoPromotion` si c'est possible
 * (sinon le démarrage termine la promotion), puis l'erreur remonte.
 */
export const promoteToSafety = async (
  files: LegacyFiles,
  dir: string,
  source: LegacySource,
): Promise<void> => {
  const folder = inDir(files, dir);
  if ((await folder.exists(SAFETY)) || (await folder.annexes(SAFETY)).length > 0) {
    throw new Error('Copie de secours présente');
  }
  try {
    for (const suffix of await folder.annexes(source)) {
      await files.move(folder.at(source + suffix), folder.at(SAFETY + suffix));
    }
    await files.move(folder.at(source), folder.at(SAFETY));
  } catch (error) {
    await undoPromotion(files, dir, source).catch(() => {});
    throw error;
  }
};

/** `sameStart` ; null si la lecture échoue (code `LEGACY_PROMOTION_CUT_READ_FAILED`). */
const sameStartOrLog = async (files: LegacyFiles, copy: string, source: string) => {
  try {
    return await files.sameStart(copy, source);
  } catch {
    log('LEGACY_PROMOTION_CUT_READ_FAILED');
    return null;
  }
};

/**
 * Démarrage, sous le verrou de la reprise, après `finishSetAside` et avant toute ouverture de
 * `kila.db` : termine une promotion interrompue (source : `presence-illisible.db`, sinon
 * `presence.db`, comme « Reprendre »). Une promotion coupée (`promotionCut`) est d'abord ramenée à
 * une promotion interrompue en effaçant seulement la base de la copie, le doublon, et seulement si
 * ses octets sont le début de la source (`sameStart`) ; sinon rien n'est effacé, un code va au
 * journal et l'état reste bloqué par `promotionUnfinished`. La source n'est jamais effacée (111q,
 * décisions du porteur du 2026-12-05). Puis les annexes en double sont effacées (celle de la
 * source fait foi) ; s'il n'en reste aucune, rien n'est renommé (restes d'une copie, source
 * intacte). Rend `finished`, `repaired` (promotion coupée réparée puis terminée), ou null si rien
 * n'a été renommé. Une lecture en échec rend null, avec un code, sans rien effacer ; les autres
 * échecs lèvent (l'appelant les note et continue : décision du porteur du 2026-12-05).
 */
export const finishPromotion = async (
  files: LegacyFiles,
  dir: string,
): Promise<'finished' | 'repaired' | null> => {
  const folder = inDir(files, dir);
  const cut = await promotionCut(files, dir);
  if (cut !== null) {
    const same = await sameStartOrLog(files, folder.at(SAFETY), folder.at(cut));
    if (same !== true) {
      if (same === false) log('LEGACY_PROMOTION_CUT_MISMATCH');
      return null;
    }
    await files.remove(folder.at(SAFETY));
  }
  if (!(await promotionUnfinished(files, dir))) return null;
  const source = (await folder.exists(ASIDE)) ? ASIDE : LEGACY;
  for (const suffix of await folder.annexes(SAFETY)) {
    if (await folder.exists(source + suffix)) await files.remove(folder.at(SAFETY + suffix));
  }
  if ((await folder.annexes(SAFETY)).length === 0) return null;
  for (const suffix of await folder.annexes(source)) {
    await files.move(folder.at(source + suffix), folder.at(SAFETY + suffix));
  }
  await files.move(folder.at(source), folder.at(SAFETY));
  return cut === null ? 'finished' : 'repaired';
};
