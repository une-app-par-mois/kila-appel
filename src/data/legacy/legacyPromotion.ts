// Promotion de l'ancienne base en copie de secours (ticket 111m, EX-44, ABS-05 ; décisions du
// porteur du 2026-12-04 et du 2026-12-05) : après « Reprendre les anciennes données », la source
// devient `presence-secours.db`. Ticket 111q : promotion coupée dans le repli « copie puis
// effacement » de `File.move`. Ticket 111r (décisions du porteur du 2026-12-05) : la marque
// `promotion-en-cours`, posée avant le premier renommage et retirée quand la promotion est finie,
// dit seule qu'une promotion est inachevée ; sans elle, les noms ne bloquent rien, et seul le
// démarrage répare une promotion coupée dont la copie est le début exact de la source (`sameStart`).
// Sorti de `legacySetAside.ts` (111r) ; le journal ne reçoit que des codes (ABS-04).
import { log } from '@/data/log';
import {
  ANNEXES,
  inDir,
  LEGACY_SOURCES,
  type LegacyFiles,
  type LegacySource,
  PROMOTION_MARK,
  SAFETY,
} from './presenceUpgradeFiles';

const [LEGACY, ASIDE] = LEGACY_SOURCES;
/** Opérations dont la détection a besoin (l'adaptateur d'effacement de la copie n'a qu'elles). */
type ReadableFiles = Pick<LegacyFiles, 'exists' | 'read'>;

/** Source déduite par les noms (111q) : `presence-illisible.db`, sinon `presence.db`. */
const sourceByNames = async (files: ReadableFiles, dir: string): Promise<LegacySource> =>
  (await files.exists(`${dir}/${ASIDE}`)) ? ASIDE : LEGACY;

/**
 * Source indiquée par la marque, ou null sans marque. Marque illisible ou inconnue : posée par
 * prudence, source déduite par les noms, un code (décision automatique du 111r, à relire).
 */
const markedSource = async (files: ReadableFiles, dir: string): Promise<LegacySource | null> => {
  const mark = `${dir}/${PROMOTION_MARK}`;
  if (!(await files.exists(mark))) return null;
  let text: string | null = null;
  try {
    text = new TextDecoder().decode(await files.read(mark));
  } catch {
    // Lecture en échec : comme une marque illisible.
  }
  const source = LEGACY_SOURCES.find((name) => name === text);
  if (source !== undefined) return source;
  log('LEGACY_PROMOTION_MARK_UNREADABLE');
  return sourceByNames(files, dir);
};

/**
 * Promotion coupée (111q) : `presence-secours.db` et `source` existent toutes deux, et la copie a
 * une annexe que la source n'a pas. Les noms seuls, sans aucune lecture.
 */
const promotionCut = async (files: ReadableFiles, dir: string, source: LegacySource) => {
  const at = (name: string) => `${dir}/${name}`;
  if (!(await files.exists(at(SAFETY))) || !(await files.exists(at(source)))) return false;
  for (const suffix of ANNEXES) {
    if ((await files.exists(at(SAFETY + suffix))) && !(await files.exists(at(source + suffix)))) {
      return true;
    }
  }
  return false;
};

/** Promotion interrompue (111m) : annexes de la copie sans sa base, à côté de `source`. */
const promotionInterrupted = async (files: ReadableFiles, dir: string, source: LegacySource) => {
  const at = (name: string) => `${dir}/${name}`;
  if ((await files.exists(at(SAFETY))) || !(await files.exists(at(source)))) return false;
  for (const suffix of ANNEXES) if (await files.exists(at(SAFETY + suffix))) return true;
  return false;
};

/**
 * Promotion inachevée, interrompue ou coupée, **seulement si la marque est posée** (111r) : son
 * `-wal` serait perdu par un effacement de la copie. `exists` et `read` seuls : partagé avec
 * l'adaptateur d'effacement de la copie.
 */
export const promotionUnfinished = async (files: ReadableFiles, dir: string): Promise<boolean> => {
  const source = await markedSource(files, dir);
  if (source === null) return false;
  return (
    (await promotionCut(files, dir, source)) || (await promotionInterrupted(files, dir, source))
  );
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
 * annexes reprennent le nom de la source (constat 2 de la revue de sécurité du 111m). Vrai si
 * l'état d'avant la promotion est rétabli.
 */
const undoPromotion = async (files: LegacyFiles, dir: string, source: LegacySource) => {
  const folder = inDir(files, dir);
  if (!(await folder.exists(source))) return false;
  await files.remove(folder.at(SAFETY));
  await putAnnexesBack(files, dir, source);
  return true;
};

/**
 * Renomme `source` en `presence-secours.db` : la marque (son nom seul, aucune donnée personnelle),
 * puis les annexes, puis la base, jamais par-dessus un fichier (copie et annexes déjà effacées par
 * l'appelant) ; la marque est retirée ensuite. Marque non écrite : rien n'est renommé, l'erreur
 * remonte. Échec d'un renommage : `undoPromotion`, et la marque retirée s'il a réussi (sinon elle
 * reste et le démarrage termine la promotion), puis l'erreur remonte. Retrait final en échec : un
 * code, la marque périmée est retirée au démarrage.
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
  const mark = folder.at(PROMOTION_MARK);
  try {
    await files.write(mark, source);
  } catch (error) {
    await files.remove(mark).catch(() => {});
    throw error;
  }
  try {
    for (const suffix of await folder.annexes(source)) {
      await files.move(folder.at(source + suffix), folder.at(SAFETY + suffix));
    }
    await files.move(folder.at(source), folder.at(SAFETY));
  } catch (error) {
    if (await undoPromotion(files, dir, source).catch(() => false)) {
      await files.remove(mark).catch(() => {});
    }
    throw error;
  }
  await files.remove(mark).catch(() => log('LEGACY_PROMOTION_MARK_REMOVE_FAILED'));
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
 * `kila.db`. Avec la marque, la source est celle qu'elle indique ; sans marque, celle des noms.
 * Une promotion coupée est d'abord ramenée à une promotion interrompue en effaçant seulement la
 * base de la copie, le doublon, et seulement si ses octets sont le début de la source
 * (`sameStart`) ; sinon rien n'est effacé (avec la marque, un code, et l'état reste bloqué). Sans
 * marque, c'est le filet du 111r : la marque est d'abord posée, pour qu'un arrêt pendant la
 * réparation la laisse terminer au démarrage suivant. Sans marque et sans promotion coupée, rien
 * (le 110a gère ses propres restes). La source n'est jamais effacée. Puis les annexes en double
 * sont effacées (celle de la source fait foi) ; s'il n'en reste aucune, rien n'est renommé. La
 * promotion finie, la marque est retirée. Rend `finished`, `repaired`, ou null si rien n'a été
 * renommé. Une lecture en échec rend null, avec un code ; les autres échecs lèvent.
 */
export const finishPromotion = async (
  files: LegacyFiles,
  dir: string,
): Promise<'finished' | 'repaired' | null> => {
  const folder = inDir(files, dir);
  const marked = await markedSource(files, dir);
  const source = marked ?? (await sourceByNames(files, dir));
  const cut = await promotionCut(files, dir, source);
  if (cut) {
    const same = await sameStartOrLog(files, folder.at(SAFETY), folder.at(source));
    if (same !== true) {
      if (same === false && marked !== null) log('LEGACY_PROMOTION_CUT_MISMATCH');
      return null;
    }
    if (marked === null) await files.write(folder.at(PROMOTION_MARK), source);
    await files.remove(folder.at(SAFETY));
  } else if (marked === null) return null;
  if (!(await promotionInterrupted(files, dir, source))) return null;
  for (const suffix of await folder.annexes(SAFETY)) {
    if (await folder.exists(source + suffix)) await files.remove(folder.at(SAFETY + suffix));
  }
  if ((await folder.annexes(SAFETY)).length === 0) return null;
  for (const suffix of await folder.annexes(source)) {
    await files.move(folder.at(source + suffix), folder.at(SAFETY + suffix));
  }
  await files.move(folder.at(source), folder.at(SAFETY));
  await files.remove(folder.at(PROMOTION_MARK));
  return cut ? 'repaired' : 'finished';
};
