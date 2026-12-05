// Reprise des données de l'ancienne version au démarrage (ticket 110b, EX-44 ; zone sensible),
// lancée par useDatabase avant toute ouverture de `kila.db`. Un seul appel à la fois (décision du
// porteur du 2026-12-04) : le garde d'`opener` et l'état de useDatabase l'assurent déjà ; la
// promesse partagée `running` en est la seconde défense. Toute autre entrée dans la reprise
// (« Reprendre les anciennes données », 111b) passe par `runUpgrade`, donc par ce même verrou.
// Ticket 111b (EX-22) : la mise de côté de l'ancienne base (« Commencer sans les anciennes
// données ») et celle de la copie de secours passent par le même verrou, `exclusive` : une seule
// opération sur les fichiers hérités à la fois, dans l'ordre des appels.
// Ticket 111c (EX-22, EX-20) : la restauration depuis « Reprise impossible », une fois confirmée,
// passe aussi par ce verrou (`restoreOverLegacyLocked`, dans legacyRestoreLocked.ts depuis le 111l).
// Ticket 111l (ABS-05) : copie de secours après une restauration et avant d'effacer `kila.db` ;
// marque de `kila.db` qui bloque son effacement tant qu'une mise de côté reste à faire (décision du
// porteur du 2026-12-05). La file n'est pas réentrante : sous `exclusive`, appels `expo…` directs,
// jamais une action `…Locked`.
// Ticket 111m : « Reprendre les anciennes données » (legacyResumeLocked.ts) est refusé pendant une
// reprise (`upgradeRunning`) ; sa validation change la génération des effacements de la copie
// (safetyGeneration.ts) : un effacement demandé avant et exécuté après rend `skipped`.

import type { Db } from '@/data/db';
import { expoEraseLegacy } from '@/data/legacy/expoLegacyErase';
import {
  expoLegacyPresent,
  expoSetAsideLegacy,
  expoSetAsideSafety,
  expoUpgradePresence,
} from '@/data/legacy/expoLegacyFiles';
import { expoEraseSafetyCopy } from '@/data/legacy/expoSafetyErase';
import { LegacyEraseFailure } from '@/data/legacy/legacyErase';
import type { LegacySetAsideOutcome } from '@/data/legacy/legacySetAside';
import type { UpgradeResult } from '@/data/legacy/presenceUpgrade';
import { log } from '@/data/log';
import { settingsRepo } from '@/data/settingsRepo';
import { resetSafetyGenerationForTests, safetyGeneration } from '@/hooks/safetyGeneration';

/** Issue de la reprise qui mène à l'ouverture de `kila.db` (tout sauf l'échec). */
export type StartupUpgrade = Exclude<UpgradeResult, { status: 'failed' }>;
export type Upgrade = () => Promise<UpgradeResult>;
/** Issue d'une mise de côté ; `failed` : un renommage a échoué (ou une erreur inattendue). */
export type SetAsideChoice = LegacySetAsideOutcome | 'failed';

// Code de journal de chaque issue (ABS-04 : jamais de message).
export const OUTCOME_CODES: Record<SetAsideChoice, string> = {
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
export const exclusive = <T>(work: () => T | Promise<T>): Promise<T> => {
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

/** 111m : vrai tant qu'une reprise lancée par `runUpgrade` n'est pas finie. */
export const upgradeRunning = (): boolean => running !== null;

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
 * Issue de l'effacement de la copie de secours (111k) ; `skipped` : le témoin existe, ou des annexes
 * mises de côté sans leur base, ou « Reprendre » validé depuis la demande (111m) ; `none` : aucun fichier n'existait ; `blocked` : une mise de côté
 * reste à faire (marque du 111l), rien n'est effacé.
 */
export type SafetyErase = 'erased' | 'none' | 'skipped' | 'blocked' | 'failed';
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

/** 111l : marque de `kila.db` posée, ou illisible (par prudence). Partagée avec le 111m. */
export const shelterPending = (db: Db) =>
  settingsRepo(db)
    .safetyShelterPending()
    .catch(() => true);

/**
 * ADR-010 point 8 (ticket 111k) : copie de secours et `jvp.preferences` effacés sous le verrou,
 * jamais pendant une reprise, une mise de côté ou Tout effacer ; rien tant que le témoin existe, ni
 * tant que la marque du 111l est posée dans `db` (`blocked`). Entrée commune de la sauvegarde, du
 * nouvel essai au démarrage, et des 111l et 111g. `since` (111m) : génération du moment de la
 * demande ; une validation de « Reprendre » survenue depuis rend `skipped`. Ne rejette jamais ; un
 * code au journal, avec l'étape de l'échec (`stepId`, ABS-04).
 */
export const eraseSafetyCopyLocked = (
  db: Db,
  since: number = safetyGeneration(),
): Promise<SafetyErase> =>
  exclusive(async (): Promise<SafetyErase> => {
    if (since !== safetyGeneration()) {
      log('LEGACY_SAFETY_SUPERSEDED');
      return 'skipped';
    }
    if (!(await shelterPending(db))) return eraseSafetyNow();
    log('LEGACY_SAFETY_BLOCKED');
    return 'blocked';
  });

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

/** 111l : mise de côté de la copie restée à faire ; vrai si la marque peut être retirée. */
const reshelter = async (): Promise<boolean> => {
  // `presence.db` encore là : la copie n'est pas la dernière trace.
  if (await expoLegacyPresent()) return true;
  const aside = await Promise.resolve()
    .then(expoSetAsideSafety)
    .catch((): SetAsideChoice => 'failed');
  log(`LEGACY_SAFETY_RESHELTER_${OUTCOME_CODES[aside]}`);
  return aside !== 'failed';
};

/**
 * Démarrage, base prête (111l, décision du porteur du 2026-12-05) : si la marque est posée dans
 * `db`, la mise de côté est retentée sous le verrou ; réussie, la marque est retirée ; en échec, elle
 * reste. Ne rejette jamais.
 */
export const reshelterSafetyCopyLocked = (db: Db): Promise<void> =>
  exclusive(async () => {
    const repo = settingsRepo(db);
    if (!(await repo.safetyShelterPending())) return;
    if (await reshelter()) await repo.clearSafetyShelterPending();
  }).catch(() => log('LEGACY_SAFETY_RESHELTER_FAILED'));

/** Tests seulement : oublie la reprise retenue, celle en cours et le verrou. */
export const resetUpgradeForTests = (): void => {
  upgrader = null;
  running = null;
  tail = Promise.resolve();
  resetSafetyGenerationForTests();
};
