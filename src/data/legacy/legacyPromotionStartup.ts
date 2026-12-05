// Promotion inachevée au démarrage (tickets 111m et 111q, ABS-05 ; décisions du porteur du
// 2026-12-05) : sous le verrou de la reprise, après `finishSetAside` et avant toute ouverture de
// `kila.db`. Le journal ne reçoit que des codes (ABS-04).
import { log } from '@/data/log';
import { finishPromotion, promotionUnfinished } from './legacySetAside';
import { APP, type LegacyFiles } from './presenceUpgradeFiles';

/**
 * Termine une promotion interrompue ou coupée (`finishPromotion`). En échec, un code, rien n'est
 * effacé et l'état reste bloqué (`promotionUnfinished`) : l'appli s'ouvre. Vrai si la reprise ne
 * doit pas partir : promotion encore inachevée et `kila.db` absente, car la reprise du 110a
 * pourrait effacer le `-wal` d'origine (décision automatique du 111q, à relire). Ne lève pas.
 */
export const promotionBlocksStartup = async (files: LegacyFiles, dir: string): Promise<boolean> => {
  try {
    const promotion = await finishPromotion(files, dir);
    if (promotion === 'finished') log('LEGACY_PROMOTION_FINISHED');
    if (promotion === 'repaired') log('LEGACY_PROMOTION_REPAIRED');
  } catch {
    log('LEGACY_PROMOTION_FINISH_FAILED');
  }
  try {
    if (!(await promotionUnfinished(files, dir))) return false;
    if (await files.exists(`${dir}/${APP}`)) return false;
  } catch {
    // Présence illisible : par prudence, pas de reprise.
  }
  log('LEGACY_PROMOTION_UNFINISHED_NO_APP');
  return true;
};
