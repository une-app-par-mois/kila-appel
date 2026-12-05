// Choix de l'écran « Reprise impossible » (EX-22, EX-44 ; zone sensible), sortis de useDatabase
// pour le garder sous 300 lignes (ticket 111c, décision du porteur du 2026-12-04) : « Réessayer »,
// « Commencer sans les anciennes données » et « Restaurer une sauvegarde ». useDatabase leur confie
// son état par `DatabaseControl` (aucun import en retour, donc aucun cycle).
// Ticket 111c (EX-20, EX-45, SEC-10) : `restoreOverLegacy` est l'action que l'écran du 111j
// branchera ; elle est déjà testée à ce niveau (src/hooks/upgradeChoicesRestore.test.tsx).
// Ticket 111l (ABS-05) : après la publication, la copie de secours est effacée, sauf quand la
// séquence l'a mise de côté ou gardée. ABS-04 : le journal ne reçoit que des codes.
import { restoreBackup } from '@/data/backup';
import type { Db } from '@/data/db';
import type { RestoreDeps } from '@/data/expoFiles';
import { cancelAllReminders, dismissAllReminders } from '@/data/expoNotifications';
import { expoAppPresent, expoLegacySettings } from '@/data/legacy/expoLegacyRestore';
import { log } from '@/data/log';
import type { DatabaseState } from '@/hooks/databaseState';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import {
  type LegacyFill,
  type LegacyRestore,
  restoreOverLegacyLocked,
} from '@/hooks/legacyRestoreLocked';
import { type Outcome, type RestoreState, restoreOnce } from '@/hooks/restoreFlow';
import { eraseSafetyCopyLocked, setAsideLegacyLocked } from '@/hooks/startupUpgrade';
import { cleanupAtStartup } from '@/hooks/useStartupCleanup';

/** Ce que useDatabase confie à ces choix. */
export type DatabaseControl = {
  state(): DatabaseState;
  setState(next: DatabaseState): void;
  /** Ouvre `kila.db` et publie `ready` (avec l'issue de la reprise retenue). */
  openNow(): Promise<void>;
  /** Reprise, puis ouverture ; `retry` : état `upgrading` publié d'emblée. */
  upgradeThenOpen(retry: boolean): Promise<void>;
  /** Ouverture normale de `kila.db`, sans la préparer (openAppDatabase le fait). */
  open(): Promise<Db>;
};

/**
 * État montré pendant la restauration ; `replaces` (confirmation et recopie) : une `kila.db`
 * existe, la carte dit « remplacées » et le bouton « Remplacer mes données » en Marge (décision
 * du porteur du 2026-12-04).
 */
export type LegacyRestoreState = RestoreState & { replaces?: boolean };

/** Écran qui suit la restauration : il montre chaque état et rend la décision de l'encadrant. */
export type LegacyRestoreUi = {
  show(state: LegacyRestoreState): void;
  decide(): Promise<boolean>;
};

/** Fin de la restauration ; `ignored` : hors de « Reprise impossible », ou une autre en cours. */
export type LegacyRestoreOutcome = Outcome | { kind: 'ignored' };

const FAILED: RestoreState = { step: 'failed' };
type Restored = Extract<LegacyRestore, { status: 'restored' }>;

export const upgradeChoices = (control: DatabaseControl) => {
  /** Échec de la reprise sans choix en cours, ou null. */
  const idleUpgradeFailure = () => {
    const current = control.state();
    return current.status === 'upgradeFailed' && !current.pending ? current : null;
  };

  /** Nouvel essai de la reprise après un échec, une fois même après plusieurs appuis. */
  const retryUpgrade = (): void => {
    if (idleUpgradeFailure() === null) return;
    void control.upgradeThenOpen(true);
  };

  /**
   * « Commencer sans les anciennes données » (EX-22) : met l'ancienne base de côté (sous le verrou
   * de la reprise), puis ouvre `kila.db` telle quelle, ou une base neuve. `kila.db` ne s'ouvre
   * qu'une fois le témoin disparu (ADR-010 point 4, décision du porteur du 2026-12-04) : un échec
   * avant garde l'écran, choix de nouveau possible ; un échec au renommage ouvre (issue `kept`
   * ensuite).
   */
  const startWithoutLegacy = async (): Promise<void> => {
    const failed = idleUpgradeFailure();
    if (failed === null) return;
    control.setState({ ...failed, pending: true });
    if ((await setAsideLegacyLocked()) === 'failedBeforeMarker') {
      control.setState({ ...failed, pending: false });
      return;
    }
    await control.openNow();
  };

  /** Étape finale, après la confirmation : séquence sous le verrou de la reprise. */
  const applyRestore = async (fill: LegacyFill) => {
    const failed = idleUpgradeFailure();
    // Un autre choix a abouti pendant la vérification : rien n'est touché.
    if (failed === null) return null;
    control.setState({ ...failed, pending: true });
    const result = await restoreOverLegacyLocked(control.open, fill);
    if (result.status === 'failed') {
      control.setState({ ...failed, pending: false });
      return null;
    }
    return result;
  };

  /**
   * « Restaurer une sauvegarde » depuis « Reprise impossible » (111c, EX-22, EX-20, EX-45) : même
   * cycle que l'écran Restauration (restoreOnce), sauvegarde Ki&La ou `.jvpresence`. Rien n'est
   * touché avant la confirmation ; le verrou commun est tenu du choix du fichier jusqu'à la fin, et
   * jamais pris pendant le nettoyage du démarrage (SEC-10). Après une réussite, une fois le verrou
   * rendu : relances annulées et retirées (B2), `ready` publié sans issue de reprise, puis chaque
   * écran prévenu, et seulement ensuite la copie de secours effacée si elle n'est pas gardée (111l).
   * Un échec garde « Reprise impossible » : « Rien n'a été modifié ».
   */
  const restoreOverLegacy = async (
    deps: RestoreDeps,
    ui: LegacyRestoreUi,
  ): Promise<LegacyRestoreOutcome> => {
    if (idleUpgradeFailure() === null) return { kind: 'ignored' };
    await cleanupAtStartup();
    if (!fileLock.acquire('restore')) return { kind: 'ignored' };
    let replaces = false;
    const restored: { result: Restored | null } = { result: null };
    let outcome: Outcome;
    try {
      outcome = await restoreOnce(deps, {
        show: (next) =>
          ui.show(
            next.step === 'confirm' || next.step === 'restoring' ? { ...next, replaces } : next,
          ),
        decide: ui.decide,
        // `kila.db` n'est pas ouverte ici : aucun appel en cours à annoncer. Sa présence est lue
        // juste avant la confirmation ; une lecture en échec l'annonce, par prudence.
        draft: async () => {
          replaces = await expoAppPresent().catch(() => true);
          return null;
        },
        settings: expoLegacySettings,
        apply: async (backup, notice) => {
          restored.result = await applyRestore((db, mark) => restoreBackup(db, backup, mark));
          return restored.result === null ? FAILED : { step: 'done', ...notice };
        },
      });
    } finally {
      fileLock.release('restore');
    }
    const done = restored.result;
    if (done !== null) {
      await cancelAllReminders();
      await dismissAllReminders();
      log('LEGACY_RESTORE_DONE');
      control.setState({ status: 'ready', db: done.db });
      notifyDataChanged();
      // Après une restauration réussie, un effacement en échec ne la défait pas (code au journal).
      if (done.safety === 'erase') await eraseSafetyCopyLocked(done.db);
    }
    return outcome;
  };

  return { retryUpgrade, startWithoutLegacy, restoreOverLegacy };
};
