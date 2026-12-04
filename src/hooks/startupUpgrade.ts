// Reprise des données de l'ancienne version au démarrage (ticket 110b, EX-44 ; zone sensible),
// lancée par useDatabase avant toute ouverture de `kila.db`. Un seul appel à la fois (décision du
// porteur du 2026-12-04) : le garde d'`opener` et l'état de useDatabase l'assurent déjà ; la
// promesse partagée `running` en est la seconde défense. Toute autre entrée dans la reprise
// (« Reprendre les anciennes données », 111b) passe par `runUpgrade`, donc par ce même verrou.
// Ticket 111b (EX-22) : la mise de côté de l'ancienne base (« Commencer sans les anciennes
// données ») et celle de la copie de secours passent par le même verrou, `exclusive` : une seule
// opération sur les fichiers hérités à la fois, dans l'ordre des appels.

import {
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from '@/data/legacy/expoLegacyFiles';
import type { SetAsideOutcome } from '@/data/legacy/legacySetAside';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { log } from '@/data/log';

/** Issue de la reprise qui mène à l'ouverture de `kila.db` (tout sauf l'échec). */
export type StartupUpgrade = Exclude<UpgradeResult, { status: 'failed' }>;
export type Upgrade = () => Promise<UpgradeResult>;
/** Issue d'une mise de côté ; `failed` : un fichier n'a pu être ni effacé ni renommé. */
export type SetAsideChoice = SetAsideOutcome | 'failed';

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
const setAsideWith = (code: string, act: () => Promise<SetAsideOutcome>) =>
  exclusive(act).then(
    (outcome): SetAsideChoice => {
      log(`${code}_${outcome.toUpperCase()}`);
      return outcome;
    },
    (): SetAsideChoice => {
      log(`${code}_FAILED`);
      return 'failed';
    },
  );

/**
 * « Commencer sans les anciennes données » (EX-22) : efface l'import et le témoin, puis met
 * `presence.db` de côté. Ne rejette jamais.
 */
export const startWithoutLegacy = (): Promise<SetAsideChoice> =>
  setAsideWith('LEGACY_SET_ASIDE', expoSetAsideLegacy);

/** Base abîmée juste après la reprise : copie de secours mise de côté. Ne rejette jamais. */
export const setAsideSafetyCopy = (): Promise<SetAsideChoice> =>
  setAsideWith('LEGACY_SAFETY_ASIDE', expoSetAsideSafety);

/** Tests seulement : oublie la reprise retenue, celle en cours et le verrou. */
export const resetUpgradeForTests = (): void => {
  upgrader = null;
  running = null;
  tail = Promise.resolve();
};
