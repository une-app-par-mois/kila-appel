// « Reprendre les anciennes données » (ticket 111m, EX-44, EX-22, EX-20, ABS-05 ; zone sensible ;
// décisions du porteur du 2026-12-04 et du 2026-12-05), l'action que l'écran du 111n branche.
// Refusée sans attente si une autre opération tourne. L'ancienne base et ses annexes sont copiées
// octet pour octet dans le dossier de la restauration ; seule cette copie est ouverte, vérifiée
// comme une sauvegarde de l'ancienne version (116), avec les réglages de `jvp.preferences`. Après la
// confirmation, la séquence sous le verrou (legacyResumeLocked.ts) restaure et promeut l'ancienne
// base en copie de secours. ABS-04 : le journal ne reçoit que des codes.
import type { VerifiedBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import { draftGroupName } from '@/data/draftGroupName';
import type { RestoreDeps } from '@/data/expoFiles';
import { cancelAllReminders, dismissAllReminders } from '@/data/expoNotifications';
import { expoCopyForResume } from '@/data/legacy/expoLegacyFiles';
import {
  expoLegacySettings,
  expoPromotionUnfinished,
  expoResumeSource,
} from '@/data/legacy/expoLegacyRestore';
import { verifyLegacyBackup } from '@/data/legacy/presenceBackup';
import { causeOf, type LegacySource } from '@/data/legacy/presenceUpgradeFiles';
import { log } from '@/data/log';
import { toIsoDate } from '@/domain/formats';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { resumeLegacyLocked } from '@/hooks/legacyResumeLocked';
import type { Notice, Outcome } from '@/hooks/restoreFlow';
import { shelterPending, upgradeRunning } from '@/hooks/startupUpgrade';
import type { LegacyRestoreState } from '@/hooks/upgradeChoices';
import { safetyRetryRunning } from '@/hooks/useStartupCleanup';

/**
 * États montrés : vérification, confirmation et recopie (`replaces` toujours vrai : Ki&La n'est
 * jamais vide à ce moment, maquette `reprendre-anciennes`), réussite (comptes et corrections pour le
 * message du 111d dans `summary`), échec. Aucun refus distinct : la carte d'échec dit tout.
 */
export type LegacyResumeState = LegacyRestoreState;

/** Écran qui suit la reprise : il montre chaque état et rend la décision de l'encadrant. */
export type LegacyResumeUi = {
  show(state: LegacyResumeState): void;
  decide(): Promise<boolean>;
};

/** Ce dont la reprise a besoin : le dossier de la restauration et l'ouverture brute d'une copie. */
export type LegacyResumeDeps = Pick<RestoreDeps, 'files' | 'open'>;

const FAILED: Outcome = { kind: 'show', state: { step: 'failed' } };

/** Premier refus constaté, sans rien attendre ni toucher ; null si la reprise peut commencer. */
const refusal = async (db: Db): Promise<string | null> => {
  if (upgradeRunning()) return 'UPGRADE';
  if (safetyRetryRunning()) return 'RETRY';
  if (await shelterPending(db)) return 'SHELTER';
  if (await expoPromotionUnfinished().catch(() => true)) return 'PROMOTION';
  return null;
};

/** Copie de `source` dans un sous-dossier neuf, vérifiée ; null (code au journal) si refusée. */
const verify = async (deps: LegacyResumeDeps, dir: string, source: LegacySource) => {
  let copy: string;
  try {
    copy = await expoCopyForResume(source, dir);
  } catch (error) {
    log(`LEGACY_RESUME_COPY_${causeOf(error).toUpperCase()}`);
    return null;
  }
  const today = toIsoDate(new Date());
  const settings = expoLegacySettings;
  const checked = await verifyLegacyBackup(copy, dir, { ...deps, today, settings });
  if (checked.kind !== 'ok') {
    log('LEGACY_RESUME_VERIFY_FAILED');
    return null;
  }
  return { ...checked, summary: { ...checked.backup.summary, legacy: checked.legacy } };
};

/** Verrou des fichiers tenu : vérification, confirmation, séquence sous le verrou de la reprise. */
const resumeOnce = async (
  deps: LegacyResumeDeps,
  db: Db,
  ui: LegacyResumeUi,
  source: LegacySource,
): Promise<Outcome> => {
  let dir: string | null = null;
  try {
    await deps.files.clear();
    dir = await deps.files.newDir();
    ui.show({ step: 'verifying' });
    const checked = await verify(deps, dir, source);
    if (checked === null) return FAILED;
    // EX-14, maquette `reprendre-anciennes` (décision du porteur du 2026-12-05) : l'existence de
    // l'appel en cours seulement, jamais le nom de ses groupes.
    const draft = (await draftGroupName(db)) === null ? null : { groupName: null };
    const notice: Notice = { summary: checked.summary, draft };
    ui.show({ step: 'confirm', ...notice, replaces: true });
    if (!(await ui.decide())) {
      log('LEGACY_RESUME_CANCELLED');
      return { kind: 'declined' };
    }
    ui.show({ step: 'restoring', ...notice, replaces: true });
    return await apply(db, checked.backup, source, notice);
  } catch {
    log('LEGACY_RESUME_UNEXPECTED');
    return FAILED;
  } finally {
    if (dir !== null) await deps.files.removeDir(dir).catch(() => log('RESTORE_CLEANUP_FAILED'));
  }
};

/** Après une réussite : relances retirées (B2), puis chaque écran prévenu. */
const apply = async (db: Db, backup: VerifiedBackup, source: LegacySource, notice: Notice) => {
  if ((await resumeLegacyLocked(db, backup, source)) !== 'restored') return FAILED;
  await cancelAllReminders();
  await dismissAllReminders();
  log('LEGACY_RESUME_DONE');
  notifyDataChanged();
  const done: Outcome = { kind: 'show', state: { step: 'done', ...notice } };
  return done;
};

/**
 * « Reprendre les anciennes données » sur `db`, la base prête. Refus sans attente (code au journal,
 * rien n'est montré) : verrou des fichiers pris (export, restauration, nettoyage du démarrage…),
 * reprise du démarrage en cours, nouvel essai de l'effacement de la copie en cours, marque de
 * blocage du 111l posée, promotion interrompue, ou aucune ancienne base. Sinon la copie est
 * vérifiée, puis confirmée ; Annuler ne touche à rien. Le sous-dossier de la copie est effacé
 * dans tous les cas. Ne rejette pas.
 */
export const resumeLegacy = async (
  deps: LegacyResumeDeps,
  db: Db,
  ui: LegacyResumeUi,
): Promise<Outcome> => {
  if (!fileLock.acquire('restore')) {
    log('LEGACY_RESUME_REFUSED_BUSY');
    return FAILED;
  }
  try {
    const refused = await refusal(db);
    const source = refused === null ? await expoResumeSource() : null;
    if (refused !== null || source === null) {
      log(`LEGACY_RESUME_REFUSED_${refused ?? 'NONE'}`);
      return FAILED;
    }
    return await resumeOnce(deps, db, ui, source);
  } finally {
    fileLock.release('restore');
  }
};
