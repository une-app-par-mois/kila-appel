// Restauration depuis « Reprise impossible », sous le verrou de la reprise (ticket 111c, EX-22,
// EX-20 ; zone sensible), sortie de startupUpgrade.ts au 111l pour le garder sous 300 lignes.
// Ticket 111l (ABS-05, décision du porteur du 2026-12-05) : la copie de secours est mise de côté
// quand l'ancienne base a disparu ; si cette mise de côté échoue, une marque posée dans `kila.db`
// bloque tout effacement de la copie jusqu'à une mise de côté réussie (`reshelterSafetyCopyLocked`).
// La file n'est pas réentrante : la séquence appelle les fonctions `expo…` directement.
import type { Db } from '@/data/db';
import { deleteAppDatabase } from '@/data/expoDb';
import { expoSetAsideSafety } from '@/data/legacy/expoLegacyFiles';
import {
  expoAppPresent,
  expoClearUpgradeFiles,
  expoDropImport,
  expoOpenImport,
  expoPublishImport,
  expoSetAsideRestored,
} from '@/data/legacy/expoLegacyRestore';
import { log } from '@/data/log';
import { openAppDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { exclusive, OUTCOME_CODES, type SetAsideChoice } from '@/hooks/startupUpgrade';

/** Copie de secours après la restauration : `kept`, gardée ; `erase`, à effacer après publication. */
export type SafetyAfterRestore = 'kept' | 'erase';
/** Issue de la restauration depuis « Reprise impossible » : base remplie, à publier, ou échec. */
export type LegacyRestore =
  | { status: 'restored'; db: Db; safety: SafetyAfterRestore }
  | { status: 'failed' };
const RESTORE_FAILED: LegacyRestore = { status: 'failed' };

type Fill = (db: Db) => Promise<void>;

// Base créée par la restauration, effacée après un échec : « Réessayer » relance une vraie reprise.
const dropImport = () => expoDropImport().catch(() => log('LEGACY_RESTORE_DROP_FAILED'));
const dropApp = () => deleteAppDatabase().catch(() => log('LEGACY_RESTORE_DROP_FAILED'));
const keep = async () => undefined;

/**
 * Ouvre par `openDb` et remplit par `fill` (une transaction, annulée en entier par restoreBackup).
 * Après un échec : base fermée, puis `drop` ; null.
 */
const openAndFill = async (
  openDb: () => Promise<Db>,
  fill: Fill,
  drop: () => Promise<unknown>,
): Promise<Db | null> => {
  let db: Db;
  try {
    db = await openDb();
  } catch {
    log('LEGACY_RESTORE_OPEN_FAILED');
    await drop();
    return null;
  }
  try {
    await fill(db);
  } catch {
    log('LEGACY_RESTORE_FILL_FAILED');
    await db.close().catch(() => undefined);
    await drop();
    return null;
  }
  return db;
};

/**
 * Sans `kila.db` (constat 1 de la revue de sécurité) : recopie dans `kila-import.db`, que la reprise
 * suivante efface s'il reste après un arrêt brutal ; une fois la transaction validée, l'import est
 * fermé, renommé en `kila.db` sans écrasement, puis ouvert par l'ouverture normale.
 */
const fillThroughImport = async (open: () => Promise<Db>, fill: Fill): Promise<Db | null> => {
  const db = await openAndFill(expoOpenImport, fill, dropImport);
  if (db === null) return null;
  try {
    await db.close();
    await expoPublishImport();
  } catch {
    log('LEGACY_RESTORE_RENAME_FAILED');
    await dropImport();
    return null;
  }
  try {
    return await openAppDatabase(open);
  } catch {
    log('LEGACY_RESTORE_OPEN_FAILED');
    await dropApp();
    return null;
  }
};

/** Séquence de `restoreOverLegacyLocked`, sous le verrou. */
const restoreSequence = async (open: () => Promise<Db>, fill: Fill): Promise<LegacyRestore> => {
  // ADR-010 point 4 : `kila.db` ne s'ouvre qu'une fois le témoin effacé.
  if (!(await expoClearUpgradeFiles())) {
    log('LEGACY_RESTORE_FAILED_BEFORE_MARKER');
    return RESTORE_FAILED;
  }
  // Présence inconnue : comptée présente, remplie en place, jamais effacée.
  const present = await expoAppPresent().catch(() => true);
  const db = present
    ? await openAndFill(() => openAppDatabase(open), fill, keep)
    : await fillThroughImport(open, fill);
  if (db === null) return RESTORE_FAILED;
  // Données restaurées : un renommage en échec ne les retire pas, `presence.db` reste (`kept`).
  const aside = await expoSetAsideRestored().catch((): SetAsideChoice => 'failed');
  log(`LEGACY_RESTORE_ASIDE_${OUTCOME_CODES[aside]}`);
  const step = await safetyAfterRestore(aside);
  if (step === 'shelterFailed') await blockSafetyErase(db);
  return { status: 'restored', db, safety: step === 'erase' ? 'erase' : 'kept' };
};

/**
 * 111l (décisions du porteur du 2026-12-04 et du 2026-12-05) : ancienne base là, copie à effacer
 * après la publication ; disparue (`none`), copie mise de côté si aucune base ne l'est (`kept`).
 * Une mise de côté en échec (`shelterFailed`) garde la copie et bloque son effacement.
 */
const safetyAfterRestore = async (
  aside: SetAsideChoice,
): Promise<SafetyAfterRestore | 'shelterFailed'> => {
  if (aside === 'done' || aside === 'kept') return 'erase';
  if (aside !== 'none') return 'shelterFailed';
  const safety = await expoSetAsideSafety().catch((): SetAsideChoice => 'failed');
  log(`LEGACY_RESTORE_SAFETY_ASIDE_${OUTCOME_CODES[safety]}`);
  if (safety === 'failed') return 'shelterFailed';
  return safety === 'done' ? 'kept' : 'erase';
};

/** Marque qui bloque l'effacement de la copie ; une écriture en échec n'est qu'un code au journal. */
const blockSafetyErase = (db: Db) =>
  settingsRepo(db)
    .setSafetyShelterPending()
    .catch(() => log('LEGACY_SAFETY_SHELTER_PENDING_SAVE_FAILED'));

/**
 * Restauration confirmée depuis « Reprise impossible » (111c, EX-22, EX-20), sous le verrou de la
 * reprise : efface l'import, la copie de travail et le témoin (un échec n'ouvre rien), remplit
 * `kila.db` par `fill` en une transaction (en place si elle existe, sinon par `kila-import.db`),
 * puis met `presence.db` de côté. Après un échec, une base créée ici est fermée puis effacée. La
 * base remplie n'est pas publiée : l'appelant le fait. Ne rejette jamais.
 */
export const restoreOverLegacyLocked = (
  open: () => Promise<Db>,
  fill: Fill,
): Promise<LegacyRestore> =>
  exclusive(() => restoreSequence(open, fill)).catch((): LegacyRestore => {
    log('LEGACY_RESTORE_THREW');
    return RESTORE_FAILED;
  });
