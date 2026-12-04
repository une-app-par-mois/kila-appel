// Restauration d'une sauvegarde `.jvpresence` de l'ancienne version (ticket 116, EX-45, EX-20,
// EX-22, SEC-10 ; zone sensible : fichier venu de l'extérieur, données de mineurs). Le fichier
// choisi est copié sous un nom fixe dans le sous-dossier de la restauration ; seule la copie est
// lue (108), convertie (109) dans une base Ki&La vide et migrée, puis cette base passe par
// verifyBackup comme toute sauvegarde : aucun contrôle n'est affaibli, et seule verifyBackup pose
// la marque d'une copie vérifiée. L'appelant efface le sous-dossier dans tous les cas.
// ABS-04, SEC-12 : le journal ne reçoit que des codes et des comptes ; aucune valeur lue.
import {
  type BackupFiles,
  type OpenDb,
  type VerifiedBackup,
  verifyBackup,
} from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { migrate } from '@/data/migrations';
import {
  ALERT_THRESHOLD_DEFAULT,
  REMINDER_DELAY_DEFAULT,
  RETENTION_DEFAULT,
  settingsRepo,
} from '@/data/settingsRepo';
import type { Corrections } from './presenceClean';
import { convertPresence } from './presenceConvert';
import { MAX_LEGACY_BYTES, readPresence } from './presenceRead';
import type { PresenceSettings } from './presenceSettings';
import { PRESENCE_VERSION } from './presenceTypes';

/** Ce que la carte « Sauvegarde de l'ancienne version » annonce en plus des comptes. */
export type LegacyNotice = {
  /** AAAA-MM-JJ de la dernière séance enregistrée après conversion, ou null s'il n'y en a pas. */
  lastSession: string | null;
  corrections: Corrections;
};

/**
 * `unknown` : pas une base de l'ancienne version (la cause de verifyBackup reste affichée) ;
 * `rejected` : reconnue (version 8) mais impossible à reprendre ; `ok` : copie vérifiée.
 */
export type LegacyCheck =
  | { kind: 'unknown' }
  | { kind: 'rejected' }
  | { kind: 'ok'; backup: VerifiedBackup; legacy: LegacyNotice };

export type LegacyDeps = {
  files: BackupFiles;
  open: OpenDb;
  /** Jour de la restauration, AAAA-MM-JJ. */
  today: string;
  /** Réglages écrits dans la base convertie : ceux de Ki&La, un `.jvpresence` n'en porte pas. */
  settings: PresenceSettings;
};

// Noms fixes dans le sous-dossier de la restauration (jamais `presence.db`, refusé par le 108).
const COPY = 'ancienne.db';
const CONVERTED = 'conversion.db';
const VERIFIED = 'verifiee.db';

// En-tête d'un fichier SQLite : « SQLite format 3 » et un octet nul, puis `user_version` sur
// 4 octets gros-boutiens à l'octet 60 (format de fichier de SQLite).
const SQLITE_HEADER = 'SQLite format 3\u0000';
const VERSION_OFFSET = 60;
const HEAD_BYTES = VERSION_OFFSET + 4;

/** Réglages d'une base Ki&La sans réglage écrit (valeurs lues par settingsRepo). */
export const KILA_DEFAULT_SETTINGS: PresenceSettings = {
  alertThreshold: ALERT_THRESHOLD_DEFAULT,
  retentionSeasons: RETENTION_DEFAULT,
  reminderEnabled: false,
  reminderDelayMin: REMINDER_DELAY_DEFAULT,
  corrections: 0,
  unreadable: false,
};

/** Les 4 réglages actuels de Ki&La, gardés par une restauration d'un `.jvpresence`. */
export const currentSettings = async (db: Db): Promise<PresenceSettings> => {
  const repo = settingsRepo(db);
  const reminder = await repo.reminderSettings();
  return {
    alertThreshold: await repo.alertThreshold(),
    retentionSeasons: await repo.retentionSeasons(),
    reminderEnabled: reminder.enabled,
    reminderDelayMin: reminder.delayMin,
    corrections: 0,
    unreadable: false,
  };
};

/**
 * Vrai si la copie porte l'en-tête SQLite et la version de l'ancienne version, lue dans l'en-tête
 * sans ouvrir la base : c'est le contrôle de version du 108, fait avant lui.
 */
const isPresenceVersion = async (files: BackupFiles, path: string) => {
  if ((await files.size(path)) > MAX_LEGACY_BYTES) return false;
  const head = await files.readHead(path, HEAD_BYTES);
  if (head.length < HEAD_BYTES) return false;
  if (String.fromCharCode(...head.slice(0, SQLITE_HEADER.length)) !== SQLITE_HEADER) return false;
  const view = new DataView(head.buffer, head.byteOffset, head.length);
  return view.getInt32(VERSION_OFFSET) === PRESENCE_VERSION;
};

const lastRecorded = async (db: Db) =>
  (
    await db.query<{ last: string | null }>(
      "SELECT max(date) AS last FROM sessions WHERE state = 'recorded'",
    )
  )[0]?.last ?? null;

const unknown = (): LegacyCheck => {
  log('RESTORE_LEGACY_UNKNOWN');
  return { kind: 'unknown' };
};

const rejected = (): LegacyCheck => {
  log('RESTORE_LEGACY_REJECTED');
  return { kind: 'rejected' };
};

/**
 * Essaie le fichier choisi `picked` comme sauvegarde de l'ancienne version, dans le sous-dossier
 * `dir` de la restauration. Une erreur de fichier ou de SQLite (disque plein) remonte : l'appelant
 * montre « La restauration n'a pas abouti ». Ni le fichier choisi ni la base de l'appareil ne sont
 * ouverts en écriture.
 */
export const verifyLegacyBackup = async (
  picked: string,
  dir: string,
  { files, open, today, settings }: LegacyDeps,
): Promise<LegacyCheck> => {
  const copy = `${dir}/${COPY}`;
  await files.copy(picked, copy);
  if (!(await isPresenceVersion(files, copy))) return unknown();
  const read = await readPresence(open, copy);
  if (!read.ok) return read.reason === 'version' ? unknown() : rejected();
  const target = await open(`${dir}/${CONVERTED}`);
  let legacy: LegacyNotice;
  try {
    await migrate(target);
    const result = await convertPresence(target, read.rows, settings, { today });
    if (!result.ok) return rejected();
    legacy = { lastSession: await lastRecorded(target), corrections: result.corrections };
  } finally {
    // Une fermeture qui échoue ne change pas le résultat.
    await target.close().catch(() => undefined);
  }
  const check = await verifyBackup(`${dir}/${CONVERTED}`, `${dir}/${VERIFIED}`, {
    files,
    open,
    today,
  });
  if (!check.ok) return rejected();
  log('RESTORE_LEGACY_VERIFIED');
  return { kind: 'ok', backup: check.backup, legacy };
};
