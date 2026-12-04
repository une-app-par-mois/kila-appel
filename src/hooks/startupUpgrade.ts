// Reprise des données de l'ancienne version au démarrage (ticket 110b, EX-44 ; zone sensible),
// lancée par useDatabase avant toute ouverture de `kila.db`. Un seul appel à la fois (décision du
// porteur du 2026-12-04) : le garde d'`opener` et l'état de useDatabase l'assurent déjà ; la
// promesse partagée `running` en est la seconde défense. Toute autre entrée dans la reprise
// (« Reprendre les anciennes données », 111b) passe par `runUpgrade`, donc par ce même verrou.
// Ticket 111b (EX-22) : la mise de côté de l'ancienne base (« Commencer sans les anciennes
// données ») et celle de la copie de secours passent par le même verrou, `exclusive` : une seule
// opération sur les fichiers hérités à la fois, dans l'ordre des appels.
// Ticket 111c (EX-22, EX-20) : la restauration depuis « Reprise impossible », une fois confirmée,
// passe aussi par ce verrou (`restoreOverLegacyLocked`).

import type { Db } from '@/data/db';
import { deleteAppDatabase } from '@/data/expoDb';
import {
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from '@/data/legacy/expoLegacyFiles';
import {
  expoAppPresent,
  expoClearUpgradeFiles,
  expoSetAsideRestored,
} from '@/data/legacy/expoLegacyRestore';
import type { LegacySetAsideOutcome } from '@/data/legacy/legacySetAside';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { log } from '@/data/log';
import { openAppDatabase } from '@/data/open';

/** Issue de la reprise qui mène à l'ouverture de `kila.db` (tout sauf l'échec). */
export type StartupUpgrade = Exclude<UpgradeResult, { status: 'failed' }>;
export type Upgrade = () => Promise<UpgradeResult>;
/** Issue d'une mise de côté ; `failed` : un renommage a échoué (ou une erreur inattendue). */
export type SetAsideChoice = LegacySetAsideOutcome | 'failed';

// Code de journal de chaque issue (ABS-04 : jamais de message).
const OUTCOME_CODES: Record<SetAsideChoice, string> = {
  done: 'DONE',
  none: 'NONE',
  kept: 'KEPT',
  failedBeforeMarker: 'FAILED_BEFORE_MARKER',
  failed: 'FAILED',
};

let upgrader: Upgrade | null = null;
let running: Promise<UpgradeResult> | null = null;
// Fin de la dernière opération acceptée : la suivante ne commence qu'après elle.
let tail: Promise<unknown> = Promise.resolve();

/** Verrou commun : `work` attend la fin de l'opération précédente, réussie ou non. */
const exclusive = <T>(work: () => T | Promise<T>): Promise<T> => {
  const next = tail.then(work);
  tail = next.catch(() => undefined);
  return next;
};

/** Reprise retenue au premier démarrage (tests : une reprise injectée). */
export const setUpgrader = (upgrade: Upgrade): void => {
  upgrader = upgrade;
};

/**
 * Lance la reprise, ou rend celle en cours. Ne rejette jamais : une reprise qui lève, même de
 * façon synchrone, donne `failed`/`invalid` et le code `LEGACY_UPGRADE_THREW` (ABS-04 : sans le
 * message).
 */
export const runUpgrade = (): Promise<UpgradeResult> => {
  if (running === null) {
    running = exclusive(() => (upgrader ?? expoUpgradePresence)())
      .catch((): UpgradeResult => {
        log('LEGACY_UPGRADE_THREW');
        return { status: 'failed', cause: 'invalid' };
      })
      .finally(() => {
        running = null;
      });
  }
  return running;
};

/** Mise de côté sous le verrou ; issue au journal par un code (ABS-04 : jamais le message). */
const setAsideWith = (code: string, act: () => Promise<LegacySetAsideOutcome>) =>
  exclusive(act)
    .catch((): SetAsideChoice => 'failed')
    .then((outcome): SetAsideChoice => {
      log(`${code}_${OUTCOME_CODES[outcome]}`);
      return outcome;
    });

/**
 * « Commencer sans les anciennes données » (EX-22), sous le verrou : efface l'import, la copie de
 * travail et le témoin, puis met `presence.db` de côté. Ne rejette jamais.
 */
export const setAsideLegacyLocked = (): Promise<SetAsideChoice> =>
  setAsideWith('LEGACY_SET_ASIDE', expoSetAsideLegacy);

/** Base abîmée juste après la reprise : copie de secours mise de côté. Ne rejette jamais. */
export const setAsideSafetyCopy = (): Promise<SetAsideChoice> =>
  setAsideWith('LEGACY_SAFETY_ASIDE', expoSetAsideSafety);

/** Issue de la restauration depuis « Reprise impossible » : base remplie, à publier, ou échec. */
export type LegacyRestore = { status: 'restored'; db: Db } | { status: 'failed' };
const RESTORE_FAILED: LegacyRestore = { status: 'failed' };

/** Base vide créée par la restauration, effacée : « Réessayer » relance une vraie reprise. */
const dropCreated = (created: boolean) =>
  created ? deleteAppDatabase().catch(() => log('LEGACY_RESTORE_DROP_FAILED')) : undefined;

/** Séquence de `restoreOverLegacyLocked`, sous le verrou. */
const restoreSequence = async (
  open: () => Promise<Db>,
  fill: (db: Db) => Promise<void>,
): Promise<LegacyRestore> => {
  // ADR-010 point 4 : `kila.db` ne s'ouvre qu'une fois le témoin effacé.
  if (!(await expoClearUpgradeFiles())) {
    log('LEGACY_RESTORE_FAILED_BEFORE_MARKER');
    return RESTORE_FAILED;
  }
  // Présence lue avant l'ouverture, qui crée le fichier au besoin ; inconnue : jamais effacée.
  const created = !(await expoAppPresent().catch(() => true));
  let db: Db;
  try {
    db = await openAppDatabase(open);
  } catch {
    log('LEGACY_RESTORE_OPEN_FAILED');
    await dropCreated(created);
    return RESTORE_FAILED;
  }
  try {
    await fill(db);
  } catch {
    // Transaction annulée (restoreBackup) : une `kila.db` qui existait reste intacte.
    log('LEGACY_RESTORE_FILL_FAILED');
    await db.close().catch(() => undefined);
    await dropCreated(created);
    return RESTORE_FAILED;
  }
  // Données restaurées : un renommage en échec ne les retire pas, `presence.db` reste (`kept`).
  const aside = await expoSetAsideRestored().catch((): SetAsideChoice => 'failed');
  log(`LEGACY_RESTORE_ASIDE_${OUTCOME_CODES[aside]}`);
  return { status: 'restored', db };
};

/**
 * Restauration confirmée depuis « Reprise impossible » (111c, EX-22, EX-20), sous le verrou de la
 * reprise : efface l'import, la copie de travail et le témoin (un échec n'ouvre rien), ouvre
 * `kila.db` par `open` (créée au besoin), la remplit par `fill` en une transaction, puis met
 * `presence.db` de côté. Après un échec, une base créée ici est fermée puis effacée. La base
 * remplie n'est pas publiée : l'appelant le fait. Ne rejette jamais.
 */
export const restoreOverLegacyLocked = (
  open: () => Promise<Db>,
  fill: (db: Db) => Promise<void>,
): Promise<LegacyRestore> =>
  exclusive(() => restoreSequence(open, fill)).catch((): LegacyRestore => {
    log('LEGACY_RESTORE_THREW');
    return RESTORE_FAILED;
  });

/** Tests seulement : oublie la reprise retenue, celle en cours et le verrou. */
export const resetUpgradeForTests = (): void => {
  upgrader = null;
  running = null;
  tail = Promise.resolve();
};
