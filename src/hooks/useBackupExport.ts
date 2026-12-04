// Export de la sauvegarde pour l'écran Sauvegarde (ticket 014b, EX-19, EX-21 ; zone sensible).
// Les fichiers, le partage et l'ouverture brute d'une copie sont passés en paramètre (expo dans
// l'appli, node:fs et node:sqlite dans les tests) : le même cycle est testé et livré.
// SEC-10 (ticket 014g) : le dossier dédié n'est vidé que sous le verrou commun, au début de chaque
// export, jamais au montage de l'écran. ABS-04 : le journal ne reçoit que des codes.
import { useCallback, useMemo, useRef, useState } from 'react';
import type { LastBackup } from '@/config/libelles';
import { exportBackup } from '@/data/backup';
import { verifyBackup } from '@/data/backupCheck';
import type { Db } from '@/data/db';
import type { BackupDeps } from '@/data/expoFiles';
import { log } from '@/data/log';
import { settingsRepo } from '@/data/settingsRepo';
import { daysSince, toDisplayDate, toIsoDate } from '@/domain/formats';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { eraseSafetyCopyAfterBackup } from '@/hooks/useStartupCleanup';

/** Date stockée de la dernière sauvegarde → ce que l'écran en dit, vu de `today`. */
export const toLastBackup = (date: string | null, today: string): LastBackup =>
  date === null ? null : { days: daysSince(date, today), date: toDisplayDate(date) };

/** EX-21 : date de la dernière sauvegarde (AAAA-MM-JJ) ; `loaded` distingue « aucune ». */
export const useLastBackup = () => {
  const db = useDatabase();
  const load = useMemo(() => (db ? () => settingsRepo(db).lastBackupDate() : null), [db]);
  const { value, loaded, loadFailed } = useLoaded(load, 'LAST_BACKUP_LOAD_FAILED');
  return { lastBackup: value, loaded, loadFailed };
};

/**
 * Appelé sous le verrou 'export'. Rend faux si aucun fichier n'a été partagé. Vide d'abord le
 * dossier dédié (copies restées d'un arrêt brutal) ; un échec, même levé tout de suite, est
 * journalisé sans empêcher l'export.
 */
const exportOnce = async (db: Db, deps: BackupDeps): Promise<boolean> => {
  await Promise.resolve()
    .then(() => deps.files.clear())
    .catch(() => log('BACKUP_CLEAR_FAILED'));
  const today = toIsoDate(new Date());
  let dir: string | null = null;
  try {
    dir = await deps.files.newDir();
    const path = `${dir}/kila-sauvegarde-${today}.db`;
    await exportBackup(db, path, today);
    // La copie produite doit pouvoir être restaurée : vérifiée sur une seconde copie.
    const check = await verifyBackup(path, `${dir}/verification.db`, { ...deps, today });
    if (!check.ok) throw new Error('Sauvegarde refusée par la vérification');
    await deps.share(path);
    log('BACKUP_SHARED');
  } catch {
    log('BACKUP_EXPORT_FAILED');
    return false;
  } finally {
    if (dir !== null) {
      await deps.files.removeDir(dir).catch(() => log('BACKUP_CLEANUP_FAILED'));
    }
  }
  // Le fichier est parti : un échec ici n'annonce pas une sauvegarde manquée.
  let dated = false;
  try {
    await settingsRepo(db).setLastBackupDate(today);
    dated = true;
    notifyDataChanged();
  } catch {
    log('LAST_BACKUP_SAVE_FAILED');
  }
  // ADR-010 point 8 (ticket 111k) : copie de secours de l'ancienne version effacée seulement une
  // fois la date notée, après la marque qui permet au démarrage de réessayer. Une feuille de
  // partage fermée compte comme une sauvegarde réussie, comme pour la date (décision du porteur du
  // 2026-12-04). Ne rejette jamais, rien à l'écran : un code au journal.
  if (dated) await eraseSafetyCopyAfterBackup(db);
  return true;
};

/**
 * EX-19 : copie datée dans un sous-dossier neuf du dossier dédié, vérifiée, partagée ; la date
 * est notée quand la feuille de partage se ferme sans erreur (un partage annulé ne se détecte
 * pas : décision du porteur du 2026-11-27). Le sous-dossier est effacé dès la fin, réussite ou
 * échec ; le dossier dédié est vidé au début de chaque export, sous le verrou (SEC-10).
 */
export const useBackupExport = (deps: BackupDeps) => {
  const db = useDatabase();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  // Un seul export à la fois dans l'appli, et jamais pendant une restauration, une purge ou le
  // nettoyage au démarrage (verrou commun, revues du 014b et du 014e) : un second écran
  // Sauvegarde, monté pendant un partage, ne vide pas le dossier et ne lance pas un autre export.
  const exportNow = useCallback(async () => {
    if (!db || !fileLock.acquire('export')) return;
    setBusy(true);
    setFailed(false);
    try {
      if (!(await exportOnce(db, depsRef.current))) setFailed(true);
    } finally {
      fileLock.release('export');
      setBusy(false);
    }
  }, [db]);

  return { exportNow, busy, failed };
};
