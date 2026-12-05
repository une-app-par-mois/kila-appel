// Ticket 111g (ABS-05, EX-44, ADR-010 point 8 ; zone sensible) : point d'accroche commun des
// suppressions et des corrections de l'organisation (membres, inscriptions, contacts, groupes,
// créneaux, saisons, purge). Les séances et les présences sont au 111o.
// Décisions du porteur du 2026-12-04 (lot J6-6d) : la copie de secours de l'ancienne version est
// effacée, sans mise de côté, après l'écriture réussie et le rechargement des écrans ; la marque
// `legacy_safety_erase_pending` est posée d'abord, pour que le démarrage reprenne un effacement
// interrompu (111k). Même cycle qu'après une sauvegarde : `eraseSafetyCopyAfterBackup`.
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { eraseSafetyCopyAfterBackup } from '@/hooks/useStartupCleanup';

/**
 * Marque posée, effacement par la file `exclusive` de la reprise, marque retirée sur `erased` ou
 * `none`, gardée sur `failed` ou `skipped`. Appelé sans être attendu par l'écran ; ne rejette
 * jamais : un code seul au journal (ABS-04). La marque part tout de suite, à l'appel : l'appelant
 * l'appelle donc après avoir rendu le verrou commun et prévenu les écrans (revue du 111g).
 */
export const afterErasingChange = (db: Db): Promise<void> =>
  eraseSafetyCopyAfterBackup(db).catch(() => log('LEGACY_SAFETY_TRIGGER_FAILED'));

/**
 * À chaîner après l'écriture (`change(…).then(thenEraseSafetyCopy(db))`) : une fois l'écriture
 * réussie et les écrans prévenus, lance l'effacement sans l'attendre et rend le résultat. Une
 * écriture en échec rejette comme avant et n'efface rien.
 */
export const thenEraseSafetyCopy =
  (db: Db | null) =>
  <T>(result: T): T => {
    if (db) void afterErasingChange(db);
    return result;
  };
