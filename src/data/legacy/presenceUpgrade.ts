// Reprise des données de l'ancienne version au premier lancement (ticket 110a, EX-44, EX-22,
// ADR-010 point 4 ; zone sensible : effacement de l'ancienne base, données de mineurs, ABS-05).
// Les étapes se décident d'après les fichiers présents : un arrêt brutal à n'importe quel moment
// se reprend au lancement suivant. L'ancienne base n'est jamais ouverte par SQLite (un journal
// resté là y serait rejoué) et n'est effacée qu'à la fin, après le témoin.
// ABS-04 : le journal ne reçoit que des codes LEGACY_UPGRADE_* et des comptes.
import type { OpenDb } from '@/data/backupCheck';
import { log } from '@/data/log';
import { LATEST_VERSION } from '@/data/migrations';
import { prepareDatabase } from '@/data/open';
import { MMKV_MAX_BYTES, readMmkv } from './mmkvRead';
import { type ConvertCounts, convertPresence } from './presenceConvert';
import { MAX_LEGACY_BYTES, readPresence } from './presenceRead';
import { PRESENCE_SETTING_KEYS, type PresenceSettings, presenceSettings } from './presenceSettings';
import type { PresenceRows } from './presenceTypes';
import {
  APP,
  causeOf,
  type Folder,
  failWith,
  IMPORT,
  inDir,
  type LegacyFiles,
  type LegacySource,
  MARKER,
  type Marker,
  parseMarker,
  removeLeftovers,
  SPACE_MARGIN,
  safetyCopy,
  safetyMatches,
  totalSize,
  type UpgradeCause,
  type UpgradeSummary,
  WORK,
  workCopy,
  writeMarker,
} from './presenceUpgradeFiles';

export type { UpgradeSummary } from './presenceUpgradeFiles';

/**
 * Issue de la reprise, rendue à l'appelant (le résumé n'est sur le disque que dans le témoin,
 * effacé à la fin) :
 * - `none` : pas d'ancienne base, rien à faire ;
 * - `kept` : `kila.db` sans témoin à côté de l'ancienne base, rien n'est touché (111b) ;
 * - `done` ou `empty` (ancienne base sans aucune ligne) : reprise faite, avec son résumé ;
 * - `resumed` : reprise finie après une interruption, résumé relu dans le témoin ;
 * - `failed` : rien n'est effacé ; un nouvel essai reprend où il faut.
 */
export type UpgradeResult =
  | { status: 'none' | 'kept' }
  | { status: 'done' | 'empty' | 'resumed'; summary: UpgradeSummary }
  | { status: 'failed'; cause: UpgradeCause };

export type UpgradeOptions = {
  files: LegacyFiles;
  /** Ouvre une base par son chemin, telle quelle (expo : `openExpoCopy`). */
  openDb: OpenDb;
  /** Dossier des bases (`SQLite/`), chemin absolu sans `/` final. */
  dir: string;
  /** Chemin du fichier MMKV `jvp.preferences`. */
  settingsPath: string;
  /** Jour de la reprise, AAAA-MM-JJ. */
  today: string;
  source?: LegacySource;
};

type Context = UpgradeOptions & {
  folder: Folder;
  source: LegacySource;
  /** Étape en cours (journal) ; `marked` : le témoin est (peut-être) là, rien n'est effacé. */
  state: { step: number; marked: boolean };
};

/**
 * Réglages du 108b. Fichier trop gros ou qui ne se lit pas : défauts, `unreadable` ; la reprise
 * des membres n'échoue jamais à cause de lui (changée après contradiction).
 */
const readSettings = async ({ files, settingsPath }: Context): Promise<PresenceSettings> => {
  try {
    // Absent : défauts de l'ancienne version, pas illisible (décision du porteur du 2026-12-04).
    if (!(await files.exists(settingsPath))) return presenceSettings(new Map());
    if ((await files.size(settingsPath)) > MMKV_MAX_BYTES) return presenceSettings(null);
    return presenceSettings(readMmkv(await files.read(settingsPath), PRESENCE_SETTING_KEYS));
  } catch {
    return presenceSettings(null);
  }
};

/** Taille et place libre, contrôlées avant toute écriture. */
const checkSource = async ({ files, folder, source }: Context, safetyOk: boolean) => {
  const size = await files.size(folder.at(source));
  if (size === 0) failWith('invalid');
  if (size > MAX_LEGACY_BYTES) failWith('too_large');
  const copies = safetyOk ? 2 : 3;
  const needed = copies * (await totalSize(files, folder, source)) + SPACE_MARGIN;
  if ((await files.freeSpace()) < needed) failWith('space');
};

/** Étape 3 : lecture de la copie de travail (108), effacée aussitôt, et des réglages (108b). */
const readSource = async (ctx: Context) => {
  const path = await workCopy(ctx.files, ctx.folder);
  let read: Awaited<ReturnType<typeof readPresence>>;
  try {
    read = await readPresence(ctx.openDb, path);
  } finally {
    await ctx.folder.removeAll(WORK);
  }
  if (!read.ok) return failWith(read.reason === 'too_large' ? 'too_large' : 'invalid');
  return { rows: read.rows, settings: await readSettings(ctx) };
};

/** Étape 4 : conversion (109) dans `kila-import.db` neuve, fermée sans journal restant. */
const buildImport = async (ctx: Context, rows: PresenceRows, settings: PresenceSettings) => {
  const db = await ctx.openDb(ctx.folder.at(IMPORT));
  let converted: Awaited<ReturnType<typeof convertPresence>>;
  try {
    await prepareDatabase(db);
    converted = await convertPresence(db, rows, settings, { today: ctx.today });
  } finally {
    await db.close();
  }
  // `too_long` : un nouvel essai serait vain, comme pour `too_large` (en attente du porteur).
  if (!converted.ok) return failWith(converted.reason === 'too_long' ? 'too_large' : 'invalid');
  if ((await ctx.folder.annexes(IMPORT)).length > 0) failWith('invalid');
  const { counts, corrections } = converted;
  return { counts, corrections, settings: converted.settings };
};

/** `kila.db` lisible (`quick_check`) et à la dernière version ; toute erreur de SQLite : non. */
const appReadable = async ({ openDb, folder }: Context): Promise<boolean> => {
  let db: Awaited<ReturnType<OpenDb>>;
  try {
    db = await openDb(folder.at(APP));
  } catch {
    return false;
  }
  try {
    const check = await db.query<{ quick_check: string }>('PRAGMA quick_check');
    const [version] = await db.query<{ user_version: number }>('PRAGMA user_version');
    const ok = check.length === 1 && check[0]?.quick_check === 'ok';
    return ok && version?.user_version === LATEST_VERSION;
  } catch {
    return false;
  } finally {
    await db.close().catch(() => undefined);
  }
};

/**
 * Étapes 5 et 6, après le témoin : déplacement sans écrasement, puis `kila.db` doit être l'import
 * du témoin (taille et empreinte) et se lire ; alors seulement l'ancienne base est effacée.
 */
const install = async (ctx: Context, marker: Marker) => {
  const { files, folder, state } = ctx;
  if (await folder.exists(IMPORT)) {
    // Témoin et kila-import.db présents. Une kila.db lisible n'est jamais effacée (contrat A,
    // décision du porteur du 2026-12-04 : saisie après « Commencer sans ») ; une kila.db illisible
    // est une copie partielle du déplacement, effacée avec ses annexes.
    if ((await folder.exists(APP)) && (await appReadable(ctx))) failWith('invalid');
    await folder.removeAll(APP);
    await files.move(folder.at(IMPORT), folder.at(APP));
  }
  const size = await files.size(folder.at(APP));
  if (size !== marker.size || (await files.digest(folder.at(APP))) !== marker.digest) {
    failWith('invalid');
  }
  if (!(await appReadable(ctx))) failWith('invalid');
  state.step = 6;
  await folder.removeAll(WORK);
  await folder.removeAll(marker.source);
  log('LEGACY_UPGRADE_SOURCE_REMOVED', { stepId: 6 });
  await files.remove(folder.at(MARKER));
};

/**
 * Témoin présent. Lisible, avec l'import ou `kila.db` : reprise des étapes 5 et 6. Illisible, ou
 * sans import ni `kila.db` : effacé, et la reprise repart de l'étape 1 (changée après
 * contradiction) ; mais illisible à côté d'une `kila.db` : échec, rien n'est effacé.
 */
const resume = async (ctx: Context): Promise<UpgradeResult | null> => {
  const { files, folder, state } = ctx;
  const marker = parseMarker(await files.read(folder.at(MARKER)));
  if (marker !== null && ((await folder.exists(IMPORT)) || (await folder.exists(APP)))) {
    state.step = 5;
    await install(ctx, marker);
    log('LEGACY_UPGRADE_RESUMED');
    return { status: 'resumed', summary: marker.summary };
  }
  if (await folder.exists(APP)) failWith('invalid');
  await files.remove(folder.at(MARKER));
  log('LEGACY_UPGRADE_MARKER_RESET');
  return null;
};

/** Reprise sans aucune ligne, hors réglages (`empty` ; aussi le message du 111d). */
export const isEmpty = (counts: ConvertCounts) =>
  Object.entries(counts).every(([table, n]) => table === 'settings' || n === 0);

/**
 * Lance ou reprend la reprise (110b l'appelle avant toute ouverture de `kila.db`). Ne lève pas :
 * rend l'issue, ou la cause d'un échec ; un code au journal.
 */
export const upgradePresence = async (options: UpgradeOptions): Promise<UpgradeResult> => {
  const ctx: Context = {
    ...options,
    folder: inDir(options.files, options.dir),
    source: options.source ?? 'presence.db',
    // Constat 4 de la revue : rien n'est effacé tant que l'absence du témoin n'est pas constatée.
    state: { step: 1, marked: true },
  };
  const { files, folder, source, state } = ctx;
  try {
    if (await folder.exists(MARKER)) {
      const resumed = await resume(ctx);
      if (resumed !== null) return resumed;
    }
    state.marked = false;
    if (!(await folder.exists(source))) return { status: 'none' };
    if (await folder.exists(APP)) {
      log('LEGACY_UPGRADE_KEPT');
      return { status: 'kept' };
    }
    log('LEGACY_UPGRADE_START');
    await removeLeftovers(files, folder);
    const safetyOk = await safetyMatches(files, folder, source);
    await checkSource(ctx, safetyOk);
    state.step = 2;
    await safetyCopy(files, folder, source, safetyOk);
    state.step = 3;
    const { rows, settings } = await readSource(ctx);
    state.step = 4;
    const summary = await buildImport(ctx, rows, settings);
    state.step = 5;
    const importPath = folder.at(IMPORT);
    const size = await files.size(importPath);
    const marker = { source, size, digest: await files.digest(importPath), summary };
    await writeMarker(files, folder, marker);
    state.marked = true;
    await install(ctx, marker);
    const status = isEmpty(summary.counts) ? 'empty' : 'done';
    log(status === 'empty' ? 'LEGACY_UPGRADE_EMPTY' : 'LEGACY_UPGRADE_DONE');
    return { status, summary };
  } catch (error) {
    const cause = causeOf(error);
    log(`LEGACY_UPGRADE_FAILED_${cause.toUpperCase()}`, { stepId: state.step });
    // Avant le témoin (ou s'il n'a pas pu être posé en entier), les restes sont effacés, témoin
    // compris ; après lui, ils servent au nouvel essai.
    if (!state.marked) {
      await files.remove(folder.at(MARKER)).catch(() => undefined);
      await removeLeftovers(files, folder).catch(() => undefined);
    }
    return { status: 'failed', cause };
  }
};
