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
// Ticket 111l (ABS-05) : copie de secours après une restauration et avant d'effacer `kila.db`. La
// file n'est pas réentrante : sous `exclusive`, appels `expo…` directs, jamais une action `…Locked`.

import type { Db } from '@/data/db';
import { deleteAppDatabase } from '@/data/expoDb';
import { expoEraseLegacy } from '@/data/legacy/expoLegacyErase';
import {
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from '@/data/legacy/expoLegacyFiles';
import {
  expoAppPresent,
  expoClearUpgradeFiles,
  expoDropImport,
  expoOpenImport,
  expoPublishImport,
  expoSetAsideRestored,
} from '@/data/legacy/expoLegacyRestore';
import { expoEraseSafetyCopy } from '@/data/legacy/expoSafetyErase';
import { LegacyEraseFailure } from '@/data/legacy/legacyErase';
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

/**
 * « Commencer sans les anciennes données » (EX-22), sous le verrou : efface l'import, la copie de
 * travail et le témoin, puis met `presence.db` de côté. Ne rejette jamais ; issue au journal par un
 * code (ABS-04 : jamais le message).
 */
export const setAsideLegacyLocked = (): Promise<SetAsideChoice> =>
  exclusive(expoSetAsideLegacy)
    .catch((): SetAsideChoice => 'failed')
    .then((outcome): SetAsideChoice => {
      log(`LEGACY_SET_ASIDE_${OUTCOME_CODES[outcome]}`);
      return outcome;
    });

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
  return { status: 'restored', db, safety: await safetyAfterRestore(aside) };
};

// 111l (décision du porteur du 2026-12-04) : ancienne base là, copie à effacer après publication ;
// disparue (`none`), copie mise de côté si aucune ne l'est. Une mise de côté en échec la garde.
const safetyAfterRestore = async (aside: SetAsideChoice): Promise<SafetyAfterRestore> => {
  if (aside !== 'none') return aside === 'done' || aside === 'kept' ? 'erase' : 'kept';
  const safety = await expoSetAsideSafety().catch((): SetAsideChoice => 'failed');
  log(`LEGACY_RESTORE_SAFETY_ASIDE_${OUTCOME_CODES[safety]}`);
  return safety === 'done' || safety === 'failed' ? 'kept' : 'erase';
};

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

/**
 * Issue de l'effacement des fichiers hérités par Tout effacer (111e) ; `erased` : un fichier a été
 * effacé (vrai par prudence après une erreur inattendue).
 */
export type LegacyErase = { outcome: 'done' | 'failed'; erased: boolean };

/**
 * Tout effacer (EX-23, ticket 111e) : fichiers de l'ancienne version effacés sous le verrou, jamais
 * pendant une reprise ni une mise de côté. Ne rejette jamais ; un code au journal, avec l'étape de
 * l'échec (`stepId`, ABS-04).
 */
export const eraseLegacyLocked = (): Promise<LegacyErase> =>
  exclusive(expoEraseLegacy).then(
    ({ erased }): LegacyErase => {
      log('LEGACY_ERASE_DONE');
      return { outcome: 'done', erased };
    },
    (error: unknown): LegacyErase => {
      if (!(error instanceof LegacyEraseFailure)) {
        log('LEGACY_ERASE_FAILED');
        return { outcome: 'failed', erased: true };
      }
      log('LEGACY_ERASE_FAILED', { stepId: error.step });
      return { outcome: 'failed', erased: error.erased };
    },
  );

/**
 * Issue de l'effacement de la copie de secours (111k) ; `skipped` : le témoin existe ; `none` :
 * aucun fichier n'existait.
 */
export type SafetyErase = 'erased' | 'none' | 'skipped' | 'failed';
const SAFETY_CODES = {
  erased: 'LEGACY_SAFETY_ERASED',
  none: 'LEGACY_SAFETY_NONE',
  skipped: 'LEGACY_SAFETY_SKIPPED',
} as const;

/** Effacement de la copie de secours pour qui tient déjà le verrou ; codes au journal (ABS-04). */
const eraseSafetyNow = (): Promise<SafetyErase> =>
  Promise.resolve()
    .then(expoEraseSafetyCopy)
    .then(
      (outcome): SafetyErase => {
        log(SAFETY_CODES[outcome]);
        return outcome;
      },
      (error: unknown): SafetyErase => {
        if (error instanceof LegacyEraseFailure)
          log('LEGACY_SAFETY_FAILED', { stepId: error.step });
        else log('LEGACY_SAFETY_FAILED');
        return 'failed';
      },
    );

/**
 * ADR-010 point 8 (ticket 111k) : copie de secours et `jvp.preferences` effacés sous le verrou,
 * jamais pendant une reprise, une mise de côté ou Tout effacer ; rien tant que le témoin existe.
 * Entrée commune de la sauvegarde, du nouvel essai au démarrage, et des 111l et 111g. Ne rejette
 * jamais ; un code au journal, avec l'étape de l'échec (`stepId`, ABS-04).
 */
export const eraseSafetyCopyLocked = (): Promise<SafetyErase> => exclusive(eraseSafetyNow);

export type SafetyShelter = 'done' | 'none' | 'erased' | 'failed';

const shelterSafety = async (): Promise<SafetyShelter> => {
  const aside = await Promise.resolve()
    .then(expoSetAsideSafety)
    .catch((): SetAsideChoice => 'failed');
  if (aside !== 'none') log(`LEGACY_SAFETY_ASIDE_${OUTCOME_CODES[aside]}`);
  if (aside !== 'kept') return aside === 'done' || aside === 'none' ? aside : 'failed';
  const erased = await eraseSafetyNow();
  return erased === 'erased' || erased === 'none' ? 'erased' : 'failed';
};

/**
 * Avant tout effacement de `kila.db` (111l, décision du porteur du 2026-12-04), en une entrée du
 * verrou : copie mise de côté si aucune base ne l'est, sinon effacée (doublon). Ne rejette jamais ;
 * `failed` (`skipped` compris) : rien ne doit être effacé. Sans copie (cas courant), rien au journal.
 */
export const shelterSafetyCopyLocked = (): Promise<SafetyShelter> => exclusive(shelterSafety);

/** Tests seulement : oublie la reprise retenue, celle en cours et le verrou. */
export const resetUpgradeForTests = (): void => {
  upgrader = null;
  running = null;
  tail = Promise.resolve();
};
