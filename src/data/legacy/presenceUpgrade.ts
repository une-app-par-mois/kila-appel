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
import type { Corrections } from './presenceClean';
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
  LEGACY_SOURCES,
  type LegacyFiles,
  type LegacySource,
  MARKER,
  removeLeftovers,
  SAFETY,
  SPACE_MARGIN,
  safetyCopy,
  totalSize,
  type UpgradeCause,
  WORK,
  workCopy,
  writeMarker,
} from './presenceUpgradeFiles';

export type UpgradeSummary = {
  counts: ConvertCounts;
  corrections: Corrections;
  settings: { corrections: number; unreadable: boolean };
};

/**
 * Issue de la reprise, rendue à l'appelant et jamais gardée sur le disque :
 * - `none` : pas d'ancienne base, rien à faire ;
 * - `kept` : `kila.db` sans témoin à côté de l'ancienne base, rien n'est touché (111b) ;
 * - `done` ou `empty` (ancienne base sans aucune ligne) : reprise faite, avec ses comptes ;
 * - `resumed` : reprise finie après une interruption, comptes perdus ;
 * - `failed` : rien n'est effacé ; un nouvel essai reprend où il faut.
 */
export type UpgradeResult =
  | { status: 'none' | 'kept' | 'resumed' }
  | { status: 'done' | 'empty'; summary: UpgradeSummary }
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

type Context = UpgradeOptions & { folder: Folder; source: LegacySource };

/** Réglages du 108b : fichier absent, défauts de l'ancienne version ; trop gros, illisible. */
const readSettings = async ({ files, settingsPath }: Context): Promise<PresenceSettings> => {
  if (!(await files.exists(settingsPath))) return presenceSettings(new Map());
  if ((await files.size(settingsPath)) > MMKV_MAX_BYTES) return presenceSettings(null);
  return presenceSettings(readMmkv(await files.read(settingsPath), PRESENCE_SETTING_KEYS));
};

/** Taille et place libre, contrôlées avant toute écriture. */
const checkSource = async ({ files, folder, source }: Context) => {
  const size = await files.size(folder.at(source));
  if (size === 0) failWith('invalid');
  if (size > MAX_LEGACY_BYTES) failWith('too_large');
  const copies = (await folder.exists(SAFETY)) ? 2 : 3;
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
  if (!converted.ok) return failWith('invalid');
  if ((await ctx.folder.annexes(IMPORT)).length > 0) failWith('invalid');
  const { counts, corrections } = converted;
  return { counts, corrections, settings: converted.settings };
};

/** `kila.db` lisible et à la dernière version, avant d'effacer l'ancienne base. */
const checkApp = async ({ openDb, folder }: Context) => {
  const db = await openDb(folder.at(APP));
  try {
    const check = await db.query<{ quick_check: string }>('PRAGMA quick_check');
    const [version] = await db.query<{ user_version: number }>('PRAGMA user_version');
    const ok = check.length === 1 && check[0]?.quick_check === 'ok';
    if (!ok || version?.user_version !== LATEST_VERSION) failWith('invalid');
  } finally {
    await db.close();
  }
};

/** Étapes 5 et 6, après le témoin : déplacement sans écrasement, vérification, effacements. */
const install = async (ctx: Context, source: LegacySource) => {
  const { files, folder } = ctx;
  if (await folder.exists(IMPORT)) {
    // Témoin et kila-import.db présents : une kila.db est une copie partielle du déplacement.
    await folder.removeAll(APP);
    await files.move(folder.at(IMPORT), folder.at(APP));
  } else if (!(await folder.exists(APP))) {
    failWith('invalid');
  }
  await checkApp(ctx);
  await folder.removeAll(WORK);
  await folder.removeAll(source);
  await files.remove(folder.at(MARKER));
};

/** Le témoin porte le nom de l'ancienne base à effacer, contrôlé contre la liste fermée. */
const markedSource = async ({ files, folder }: Context): Promise<LegacySource> => {
  const text = new TextDecoder().decode(await files.read(folder.at(MARKER)));
  const source = LEGACY_SOURCES.find((name) => name === text);
  return source ?? failWith('invalid');
};

const isEmpty = (counts: ConvertCounts) =>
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
  };
  const { files, folder, source } = ctx;
  let step = 1;
  let marked = false;
  try {
    if (await folder.exists(MARKER)) {
      marked = true;
      step = 5;
      await install(ctx, await markedSource(ctx));
      log('LEGACY_UPGRADE_RESUMED');
      return { status: 'resumed' };
    }
    if (!(await folder.exists(source))) return { status: 'none' };
    if (await folder.exists(APP)) {
      log('LEGACY_UPGRADE_KEPT');
      return { status: 'kept' };
    }
    log('LEGACY_UPGRADE_START');
    await removeLeftovers(files, folder);
    await checkSource(ctx);
    step = 2;
    await safetyCopy(files, folder, source);
    step = 3;
    const { rows, settings } = await readSource(ctx);
    step = 4;
    const summary = await buildImport(ctx, rows, settings);
    step = 5;
    await writeMarker(files, folder, source);
    marked = true;
    await install(ctx, source);
    const status = isEmpty(summary.counts) ? 'empty' : 'done';
    log(status === 'empty' ? 'LEGACY_UPGRADE_EMPTY' : 'LEGACY_UPGRADE_DONE');
    return { status, summary };
  } catch (error) {
    const cause = causeOf(error);
    log(`LEGACY_UPGRADE_FAILED_${cause.toUpperCase()}`, { stepId: step });
    // Avant le témoin (ou s'il n'a pas pu être écrit en entier), les restes sont effacés ; après
    // lui, ils servent au nouvel essai.
    if (!marked) {
      await files.remove(folder.at(MARKER)).catch(() => undefined);
      await removeLeftovers(files, folder).catch(() => undefined);
    }
    return { status: 'failed', cause };
  }
};
