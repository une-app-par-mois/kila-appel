// Cycle d'une restauration (ticket 014e, sorti de useRestore au ticket 014f ; EX-20, SEC-10 ; zone
// sensible) : vidage des dossiers, sélecteur, vérification sur une copie à part, confirmation,
// étape finale, copies effacées. Partagé par l'écran Restauration (useRestore) et l'écran de
// récupération (useRecovery). L'appelant tient le verrou commun (fileLock) pendant tout le cycle.
// EX-14 : l'appel en cours n'est lu que par l'appelant (rappel `draft`) ; ce module n'importe pas
// sa lecture. ABS-04 : le journal ne reçoit que des codes. Ticket 116 (EX-45) : un fichier qui
// n'est pas une sauvegarde Ki&La est essayé comme sauvegarde de l'ancienne version (`.jvpresence`).
import {
  type BackupSummary,
  type RejectReason,
  type VerifiedBackup,
  verifyBackup,
} from '@/data/backupCheck';
import type { RestoreDeps } from '@/data/expoFiles';
import {
  KILA_DEFAULT_SETTINGS,
  type LegacyNotice,
  verifyLegacyBackup,
} from '@/data/legacy/presenceBackup';
import type { PresenceSettings } from '@/data/legacy/presenceSettings';
import { log } from '@/data/log';
import { toIsoDate } from '@/domain/formats';

/** Appel en cours annoncé à la confirmation : `groupName` nul si son groupe a été supprimé. */
export type DraftNotice = { groupName: string | null } | null;
/** Résumé annoncé ; `legacy` : sauvegarde de l'ancienne version (carte propre, ticket 116). */
export type RestoreSummaryInfo = BackupSummary & { legacy?: LegacyNotice };
export type Notice = { summary: RestoreSummaryInfo; draft: DraftNotice };
/** Causes d'un refus : celles de verifyBackup, ou ancienne version reconnue mais refusée. */
export type RefusalReason = RejectReason | 'LEGACY_REFUSED';

export type RestoreState =
  | { step: 'picking' }
  | { step: 'verifying' }
  | ({ step: 'confirm' } & Notice)
  | ({ step: 'restoring' } & Notice)
  /** Réussite : l'écran part vers l'accueil (le retour n'est plus bloqué). */
  | ({ step: 'done' } & Notice)
  | { step: 'rejected'; reason: RefusalReason }
  /** Sélecteur en échec, ou restauration qui n'a pas abouti : rien n'a été modifié. */
  | { step: 'failed' };

/**
 * Fin d'un cycle, appliquée par l'appelant une fois les copies effacées et le verrou rendu :
 * sélecteur annulé, confirmation refusée, ou état à montrer.
 */
export type Outcome<Final = RestoreState> =
  | { kind: 'cancelled' }
  | { kind: 'declined' }
  | { kind: 'show'; state: RestoreState | Final };

/** `Final` : état propre à l'appelant que l'étape finale peut rendre (récupération : `idle`). */
export type RestoreSteps<Final = RestoreState> = {
  show(state: RestoreState): void;
  /** Décision de l'encadrant : « non » par Annuler, le retour ou la fermeture de l'écran. */
  decide(): Promise<boolean>;
  /** Appel en cours remplacé, lu par l'appelant (EX-14) ; null : rien à annoncer. */
  draft(): Promise<DraftNotice>;
  /** Étape finale, après la confirmation : remplace les données, rend l'état à montrer. */
  apply(backup: VerifiedBackup, notice: Notice): Promise<RestoreState | Final>;
  /**
   * Réglages actuels de Ki&La, gardés par une sauvegarde de l'ancienne version (ticket 116) ;
   * absent (base illisible de l'écran de récupération) : valeurs par défaut de Ki&La.
   */
  settings?(): Promise<PresenceSettings>;
};

// Causes après lesquelles la copie est essayée comme sauvegarde de l'ancienne version : un
// `.jvpresence` porte `user_version` 4 à 8, pris par verifyBackup pour une version plus récente.
const LEGACY_CANDIDATES: ReadonlySet<RejectReason> = new Set(['NOT_A_BACKUP', 'NEWER_VERSION']);

type Checked =
  | { ok: true; backup: VerifiedBackup; summary: RestoreSummaryInfo }
  | { ok: false; reason: RefusalReason };

/**
 * Vérification de Ki&La, puis, si le fichier n'en est pas une, celle de l'ancienne version sur la
 * même copie, dans le sous-dossier `dir`.
 */
const check = async <Final>(
  picked: string,
  dir: string,
  deps: RestoreDeps,
  steps: RestoreSteps<Final>,
): Promise<Checked> => {
  const today = toIsoDate(new Date());
  const copy = `${dir}/restauration.db`;
  const kila = await verifyBackup(picked, copy, { ...deps, today });
  if (kila.ok) return { ok: true, backup: kila.backup, summary: kila.backup.summary };
  if (!LEGACY_CANDIDATES.has(kila.reason)) return kila;
  // La copie refusée n'a pas été migrée (refus avant toute écriture) : relue, pas recopiée.
  const settings = async () =>
    steps.settings === undefined ? KILA_DEFAULT_SETTINGS : steps.settings();
  const legacy = await verifyLegacyBackup(copy, dir, { ...deps, today, settings });
  if (legacy.kind === 'unknown') return kila;
  if (legacy.kind === 'rejected') return { ok: false, reason: 'LEGACY_REFUSED' };
  const summary = { ...legacy.backup.summary, legacy: legacy.legacy };
  return { ok: true, backup: legacy.backup, summary };
};

/**
 * Copies restées d'un arrêt brutal, vidées sous le verrou de la restauration, avant le sélecteur
 * (revue de sécurité du 014c ; le nettoyage au démarrage le fait aussi, ticket 014c).
 */
const clearDirs = (deps: RestoreDeps) =>
  Promise.all([deps.files.clear(), deps.clearPicked()]).then(
    () => undefined,
    () => log('RESTORE_CLEANUP_FAILED'),
  );

const removePicked = (deps: RestoreDeps, path: string) =>
  deps.removePicked(path).catch(() => log('RESTORE_CLEANUP_FAILED'));

/**
 * Choix, vérification sur une copie à part (sans la base de l'appli : `deps.open` et le schéma de
 * référence), confirmation, étape finale. La copie du sélecteur est effacée dès la vérification
 * faite, et le sous-dossier de la copie vérifiée (avec ses fichiers `-wal`, `-shm`, `-journal`)
 * dans tous les cas, refus, Annuler et écran fermé compris.
 */
export const restoreOnce = async <Final = RestoreState>(
  deps: RestoreDeps,
  steps: RestoreSteps<Final>,
): Promise<Outcome<Final>> => {
  await clearDirs(deps);
  let picked: string | null = null;
  try {
    const result = await deps.pick();
    if (result === null) {
      log('RESTORE_CANCELLED');
      return { kind: 'cancelled' };
    }
    if ('reason' in result) return { kind: 'show', state: { step: 'rejected', ...result } };
    picked = result.path;
  } catch {
    log('RESTORE_PICK_FAILED');
    return { kind: 'show', state: { step: 'failed' } };
  }
  log('RESTORE_PICKED');
  let dir: string | null = null;
  try {
    steps.show({ step: 'verifying' });
    dir = await deps.files.newDir();
    const checked = await check(picked, dir, deps, steps);
    const done = picked;
    picked = null;
    await removePicked(deps, done);
    if (!checked.ok) return { kind: 'show', state: { step: 'rejected', reason: checked.reason } };
    const notice = { summary: checked.summary, draft: await steps.draft() };
    steps.show({ step: 'confirm', ...notice });
    if (!(await steps.decide())) {
      log('RESTORE_CANCELLED');
      return { kind: 'declined' };
    }
    steps.show({ step: 'restoring', ...notice });
    return { kind: 'show', state: await steps.apply(checked.backup, notice) };
  } catch {
    log('RESTORE_UNEXPECTED');
    return { kind: 'show', state: { step: 'failed' } };
  } finally {
    if (picked !== null) await removePicked(deps, picked);
    if (dir !== null) {
      await deps.files.removeDir(dir).catch(() => log('RESTORE_CLEANUP_FAILED'));
    }
  }
};
