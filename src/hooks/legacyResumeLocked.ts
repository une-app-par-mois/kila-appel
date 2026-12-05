// « Reprendre les anciennes données », partie sous le verrou de la reprise (ticket 111m, EX-44,
// EX-22, EX-20, ABS-05 ; zone sensible ; décisions du porteur du 2026-12-04 et du 2026-12-05) :
// restauration de la copie vérifiée dans `kila.db` en une transaction, qui retire aussi la marque
// d'effacement de la copie de secours ; puis la copie de secours existante est effacée et
// l'ancienne base devient la copie de secours (annexes d'abord, base en dernier, sans écrasement).
// Un échec avant la validation ne modifie rien ; après, la restauration reste et un code va au
// journal. La file n'est pas réentrante : la séquence appelle les fonctions `expo…` directement,
// jamais une action `…Locked`. ABS-04 : le journal ne reçoit que des codes.
import { restoreBackup } from '@/data/backup';
import type { VerifiedBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import {
  expoPromoteToSafety,
  expoPromotionUnfinished,
  expoResumeSource,
} from '@/data/legacy/expoLegacyRestore';
import { expoEraseSafetyCopy, type SafetyCopyErase } from '@/data/legacy/expoSafetyErase';
import type { LegacySource } from '@/data/legacy/presenceUpgradeFiles';
import { log } from '@/data/log';
import { settingsRepo } from '@/data/settingsRepo';
import { supersedeSafetyErases } from '@/hooks/safetyGeneration';
import { exclusive, shelterPending } from '@/hooks/startupUpgrade';

/**
 * Issue de la séquence : `restored`, données reprises (promotion faite ou non, voir le journal) ;
 * `refused`, un garde a refusé, rien n'est touché ; `failed`, rien n'est modifié.
 */
export type LegacyResumeApply = 'restored' | 'refused' | 'failed';

/** Gardes repris sous le verrou (défense : ils ont pu changer pendant la confirmation). */
const guard = async (db: Db, source: LegacySource): Promise<string | null> => {
  if (await shelterPending(db)) return 'SHELTER';
  if (await expoPromotionUnfinished().catch(() => true)) return 'PROMOTION';
  if ((await expoResumeSource()) !== source) return 'NONE';
  return null;
};

/**
 * Copie de secours effacée (« toute restauration efface », décision du porteur du 2026-12-04),
 * puis `source` promue. Effacement `skipped` ou en échec : pas de promotion, la source reste.
 */
const promote = async (source: LegacySource): Promise<void> => {
  const erased = await Promise.resolve()
    .then(expoEraseSafetyCopy)
    .catch((): SafetyCopyErase | 'failed' => 'failed');
  if (erased === 'skipped' || erased === 'failed') {
    log(erased === 'skipped' ? 'LEGACY_RESUME_PROMOTE_SKIPPED' : 'LEGACY_RESUME_ERASE_FAILED');
    return;
  }
  try {
    await expoPromoteToSafety(source);
    log('LEGACY_RESUME_PROMOTED');
  } catch {
    log('LEGACY_RESUME_PROMOTE_FAILED');
  }
};

const resumeSequence = async (
  db: Db,
  backup: VerifiedBackup,
  source: LegacySource,
): Promise<LegacyResumeApply> => {
  const refusal = await guard(db, source);
  if (refusal !== null) {
    log(`LEGACY_RESUME_REFUSED_${refusal}`);
    return 'refused';
  }
  try {
    // Report du 111d (revue de sécurité du 111k) : marque retirée dans la même transaction.
    await restoreBackup(db, backup, (tx) => settingsRepo(tx).clearSafetyErasePending());
  } catch {
    log('LEGACY_RESUME_FILL_FAILED');
    return 'failed';
  }
  supersedeSafetyErases();
  await promote(source);
  return 'restored';
};

/**
 * Restauration de `backup` (copie vérifiée de `source`) dans `db`, la base prête, sous le verrou de
 * la reprise, puis promotion de `source` en copie de secours. Ne rejette jamais.
 */
export const resumeLegacyLocked = (
  db: Db,
  backup: VerifiedBackup,
  source: LegacySource,
): Promise<LegacyResumeApply> =>
  exclusive(() => resumeSequence(db, backup, source)).catch((): LegacyResumeApply => {
    log('LEGACY_RESUME_THREW');
    return 'failed';
  });
