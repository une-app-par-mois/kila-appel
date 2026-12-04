// Restauration d'une sauvegarde `.jvpresence` de l'ancienne version (ticket 116, EX-45, EX-20,
// EX-22, SEC-10 ; zone sensible : fichier venu de l'extérieur, données de mineurs). La copie du
// fichier choisi faite par verifyBackup, dans le sous-dossier de la restauration, est reconnue à
// ses tables, puis lue (108), convertie (109) dans une base Ki&La vide et migrée, puis cette base passe par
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
import { readPresence } from './presenceRead';
import type { PresenceSettings } from './presenceSettings';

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
  /**
   * Réglages écrits dans la base convertie : ceux de Ki&La, un `.jvpresence` n'en porte pas.
   * Demandés seulement une fois l'ancienne version reconnue.
   */
  settings(): Promise<PresenceSettings>;
};

// Noms fixes dans le sous-dossier de la restauration (jamais `presence.db`, refusé par le 108).
const CONVERTED = 'conversion.db';
const VERIFIED = 'verifiee.db';

/**
 * Tables qui font reconnaître une base de l'ancienne version, quelle que soit sa version
 * (décision du porteur du 2026-12-04) : noms propres à l'ancienne version, absents de Ki&La.
 */
const LEGACY_TABLES = ['membre', 'groupe', 'seance', 'presence'];

/** Erreur de la copie vers `verifiee.db` (place, droits) : « n'a pas abouti », pas un refus. */
export const VERIFIED_COPY_FAILED = 'Copie de la base convertie impossible';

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
 * Vrai si la copie porte les tables de l'ancienne version. Lecture des seuls noms dans
 * `sqlite_master`, sans écrire, sans fonction du schéma ni CHECK évalués (mêmes réglages que le
 * 108). Une copie qui ne s'ouvre pas ou ne se lit pas n'est pas reconnue.
 */
const hasLegacyTables = async (open: OpenDb, path: string) => {
  let db: Db;
  try {
    db = await open(path);
  } catch {
    return false;
  }
  try {
    await db.query('PRAGMA query_only = ON');
    await db.query('PRAGMA trusted_schema = OFF');
    await db.query('PRAGMA ignore_check_constraints = ON');
    const rows = await db.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    const names = new Set(rows.map((row) => row.name));
    return LEGACY_TABLES.every((name) => names.has(name));
  } catch {
    return false;
  } finally {
    await db.close().catch(() => undefined);
  }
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
 * Essaie `copy`, copie du fichier choisi déjà faite par verifyBackup dans le sous-dossier `dir` de
 * la restauration, comme sauvegarde de l'ancienne version. Rien n'est copié ni demandé avant que
 * ses tables la fassent reconnaître. Une erreur de fichier ou de SQLite (disque plein) remonte :
 * l'appelant montre « La restauration n'a pas abouti ». Ni le fichier choisi ni la base de
 * l'appareil ne sont ouverts.
 */
export const verifyLegacyBackup = async (
  copy: string,
  dir: string,
  { files, open, today, settings }: LegacyDeps,
): Promise<LegacyCheck> => {
  if (!(await hasLegacyTables(open, copy))) return unknown();
  // Reconnue : toute autre version que 8 est refusée par le 108 (cause `version`).
  const read = await readPresence(open, copy);
  if (!read.ok) return rejected();
  const current = await settings();
  const target = await open(`${dir}/${CONVERTED}`);
  let legacy: LegacyNotice;
  try {
    await migrate(target);
    const result = await convertPresence(target, read.rows, current, { today });
    if (!result.ok) return rejected();
    legacy = { lastSession: await lastRecorded(target), corrections: result.corrections };
  } finally {
    // Une fermeture qui échoue ne change pas le résultat.
    await target.close().catch(() => undefined);
  }
  let copyFailed = false;
  const watched: BackupFiles = {
    ...files,
    copy: (from, to) =>
      files.copy(from, to).catch((error: unknown) => {
        copyFailed = true;
        throw error;
      }),
  };
  const check = await verifyBackup(`${dir}/${CONVERTED}`, `${dir}/${VERIFIED}`, {
    files: watched,
    open,
    today,
  });
  // verifyBackup rapporte une copie impossible comme un fichier abîmé : ici, c'est la place.
  if (!check.ok && copyFailed) throw new Error(VERIFIED_COPY_FAILED);
  if (!check.ok) return rejected();
  log('RESTORE_LEGACY_VERIFIED');
  return { kind: 'ok', backup: check.backup, legacy };
};
