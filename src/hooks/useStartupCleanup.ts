// Nettoyage des dossiers temporaires au démarrage de l'appli (ticket 014c ; revues de sécurité du
// 014b et du 014e) : après un arrêt brutal pendant un partage ou une restauration, des copies en
// clair resteraient dans le cache (`sauvegardes/`, `restauration/`, `exports/`, `Print/` (PDF
// d'expo-print, 040a), `DocumentPicker/`) ou, sur iOS, dans `tmp/<identifiant>-Inbox/`. Une fois par processus, sous le verrou commun :
// jamais pendant une opération en cours, qui efface elle-même ses copies.
// Ticket 111k (ADR-010 point 8) : une fois la base prête, nouvel essai de l'effacement de la copie
// de secours si la marque d'une sauvegarde faite dans Ki&La est posée (`useSafetyCopyRetry`,
// appelé par le layout avec la base prête). Ticket 111l : avant lui, la mise de côté de la copie
// restée à faire est retentée (`reshelterSafetyCopyLocked`). Ticket 111m : la génération est
// retenue dès la demande (un « Reprendre » validé ensuite rend l'effacement `skipped`), et
// « Reprendre » est refusé tant que le nouvel essai n'est pas fini (`safetyRetryRunning`).
import { useEffect, useState } from 'react';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { settingsRepo } from '@/data/settingsRepo';
import { clearCacheCopies } from '@/hooks/cacheCopies';
import type { DatabaseState } from '@/hooks/databaseState';
import { fileLock } from '@/hooks/fileLock';
import { safetyGeneration } from '@/hooks/safetyGeneration';
import { eraseSafetyCopyLocked, reshelterSafetyCopyLocked } from '@/hooks/startupUpgrade';

let running: Promise<void> | null = null;
let safetyRetried = false;
let safetyRetrying = false;

/**
 * Efface (file `exclusive`) ; la marque n'est retirée que si l'effacement a abouti. `since` :
 * génération retenue à la demande (111m).
 */
const eraseMarkedSafetyCopy = async (db: Db, since: number): Promise<void> => {
  const outcome = await eraseSafetyCopyLocked(db, since);
  if (outcome !== 'erased' && outcome !== 'none') return;
  await settingsRepo(db)
    .clearSafetyErasePending()
    .catch(() => log('LEGACY_SAFETY_PENDING_CLEAR_FAILED'));
};

/**
 * ADR-010 point 8 (111k) : après une sauvegarde faite dans Ki&La, date notée : marque posée, puis
 * effacement. Une marque non posée n'empêche pas l'effacement. 111m : si « Reprendre » a été validé
 * pendant l'écriture de la marque, la demande ne vise plus la copie : marque retirée, rien n'est
 * effacé. Ne rejette jamais.
 */
export const eraseSafetyCopyAfterBackup = async (db: Db): Promise<void> => {
  const since = safetyGeneration();
  const repo = settingsRepo(db);
  await repo.setSafetyErasePending().catch(() => log('LEGACY_SAFETY_PENDING_SAVE_FAILED'));
  if (since !== safetyGeneration()) {
    log('LEGACY_SAFETY_SUPERSEDED');
    await repo.clearSafetyErasePending().catch(() => log('LEGACY_SAFETY_PENDING_CLEAR_FAILED'));
    return;
  }
  await eraseMarkedSafetyCopy(db, since);
};

/**
 * ADR-010 point 8 (111k) : si la marque est posée, relance l'effacement de la copie de secours,
 * une fois par processus. `last_backup_at` n'y suffit pas : une restauration le ramène, sans la
 * marque (décision du porteur du 2026-12-04). Ne rejette jamais.
 */
export const retrySafetyEraseAtStartup = async (db: Db): Promise<void> => {
  if (safetyRetried) return;
  safetyRetried = true;
  safetyRetrying = true;
  try {
    const since = safetyGeneration();
    await reshelterSafetyCopyLocked(db);
    let pending: boolean;
    try {
      pending = await settingsRepo(db).safetyErasePending();
    } catch {
      log('LEGACY_SAFETY_RETRY_READ_FAILED');
      return;
    }
    if (pending) await eraseMarkedSafetyCopy(db, since);
  } finally {
    safetyRetrying = false;
  }
};

/** 111m : vrai tant que le nouvel essai du démarrage (`retrySafetyEraseAtStartup`) tourne. */
export const safetyRetryRunning = (): boolean => safetyRetrying;

/** Vide les dossiers temporaires ; un échec est écrit (code seul) et ne bloque rien. */
const cleanupOnce = async (): Promise<void> => {
  if (!fileLock.acquire('cleanup')) return;
  try {
    if (!(await clearCacheCopies())) log('STARTUP_CLEANUP_FAILED');
  } finally {
    fileLock.release('cleanup');
  }
};

/**
 * Nettoyage, une fois par processus : sauté pour de bon si le verrou est pris. Rend la même
 * promesse à chaque appel ; elle ne rejette jamais.
 */
export const cleanupAtStartup = (): Promise<void> => {
  running ??= cleanupOnce().catch(() => log('STARTUP_CLEANUP_FAILED'));
  return running;
};

/** Tests seulement : permet un nouveau nettoyage. */
export const resetStartupCleanupForTests = (): void => {
  running = null;
  safetyRetried = false;
  safetyRetrying = false;
};

/**
 * Layout racine (111k) : nouvel essai dès que `db`, la base prête, est donnée. La base vient du
 * layout et non de useDatabase : celui-ci importe ce module (par upgradeChoices), et l'inverse
 * ferait un cycle d'import (décision du porteur du 2026-12-04).
 */
/**
 * Base à passer à `useSafetyCopyRetry` : seulement une base prête. `restoreFailed` porte aussi une
 * base, vide et non publiée, qui ne doit déclencher aucun effacement.
 */
export const readyDb = (state: DatabaseState): Db | null =>
  state.status === 'ready' ? state.db : null;

export const useSafetyCopyRetry = (db: Db | null): void => {
  useEffect(() => {
    if (db) void retrySafetyEraseAtStartup(db);
  }, [db]);
};

/**
 * Layout racine : nettoyage au premier montage. Rend vrai une fois fini (réussi, en échec ou
 * sauté) : la pile n'est montée qu'ensuite, aucun écran Export ou Restauration ne s'ouvre pendant.
 */
export const useStartupCleanup = (): boolean => {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let active = true;
    void cleanupAtStartup().then(() => {
      if (active) setDone(true);
    });
    return () => {
      active = false;
    };
  }, []);
  return done;
};
