// Reprise des données de l'ancienne version au démarrage (ticket 110b, EX-44 ; zone sensible),
// lancée par useDatabase avant toute ouverture de `kila.db`. Un seul appel à la fois (décision du
// porteur du 2026-12-04) : le garde d'`opener` et l'état de useDatabase l'assurent déjà ; la
// promesse partagée `running` en est la seconde défense. Toute autre entrée dans la reprise
// (« Reprendre les anciennes données », 111b) passe par `runUpgrade`, donc par ce même verrou.
// Ticket 111b (EX-22) : la mise de côté de l'ancienne base (« Commencer sans les anciennes
// données ») et celle de la copie de secours passent par le même verrou, `exclusive` : une seule
// opération sur les fichiers hérités à la fois, dans l'ordre des appels.

import { expoEraseLegacy } from '@/data/legacy/expoLegacyErase';
import {
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from '@/data/legacy/expoLegacyFiles';
import { LegacyEraseFailure } from '@/data/legacy/legacyErase';
import type { LegacySetAsideOutcome } from '@/data/legacy/legacySetAside';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { log } from '@/data/log';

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

/** Tests seulement : oublie la reprise retenue, celle en cours et le verrou. */
export const resetUpgradeForTests = (): void => {
  upgrader = null;
  running = null;
  tail = Promise.resolve();
};
